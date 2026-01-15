package main

import (
	"context"
	"flag"
	"fmt"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/gin-gonic/gin"
	_ "github.com/joho/godotenv/autoload"
	"kubey/api/internal/auth"
	"kubey/api/internal/config"
	"kubey/api/internal/database"
	"kubey/api/internal/middlewares/logging"
	"kubey/api/internal/middlewares/recovery"
	"kubey/api/internal/middlewares/request"
	"kubey/api/internal/middlewares/security"
	"kubey/api/internal/routes"
	"kubey/api/internal/services/kubernetes"
)

func main() {
	// Command-line flags
	authMode := flag.String("mode", "", "Auth mode: single, shared, or hybrid (overrides AUTH_MODE env)")
	port := flag.String("port", "", "Server port (overrides PORT env)")
	adminEmail := flag.String("admin-email", "", "Admin email address (overrides ADMIN_EMAIL env)")
	showHelp := flag.Bool("help", false, "Show help message")
	flag.Parse()

	if *showHelp {
		fmt.Println("Kubey Server - Kubernetes Cluster Management")
		fmt.Println()
		fmt.Println("Usage: kubey-server [options]")
		fmt.Println()
		fmt.Println("Options:")
		fmt.Println("  -mode string")
		fmt.Println("        Auth mode: single, shared, or hybrid")
		fmt.Println("        - single: No authentication, local admin user (default)")
		fmt.Println("        - shared: OAuth required, admin manages all clusters")
		fmt.Println("        - hybrid: OAuth required, admin + personal clusters")
		fmt.Println("  -port string")
		fmt.Println("        Server port (default: 8080)")
		fmt.Println("  -admin-email string")
		fmt.Println("        Pre-define admin by email (first OAuth user with this email becomes admin)")
		fmt.Println("  -help")
		fmt.Println("        Show this help message")
		fmt.Println()
		fmt.Println("Environment Variables:")
		fmt.Println("  AUTH_MODE         - Same as -mode flag")
		fmt.Println("  PORT              - Same as -port flag")
		fmt.Println("  ADMIN_EMAIL       - Same as -admin-email flag")
		fmt.Println("  GITHUB_CLIENT_ID  - GitHub OAuth client ID")
		fmt.Println("  GITHUB_SECRET     - GitHub OAuth client secret")
		fmt.Println("  GOOGLE_CLIENT_ID  - Google OAuth client ID")
		fmt.Println("  GOOGLE_SECRET     - Google OAuth client secret")
		fmt.Println("  JWT_SECRET        - Secret for JWT tokens")
		fmt.Println("  KUBECONFIG        - Path to kubeconfig file")
		fmt.Println()
		fmt.Println("Examples:")
		fmt.Println("  kubey-server -mode single")
		fmt.Println("  kubey-server -mode shared -port 3000")
		fmt.Println("  kubey-server -mode hybrid -admin-email admin@company.com")
		os.Exit(0)
	}

	cfg := config.LoadApi()

	// Override config with command-line flags
	if *authMode != "" {
		cfg.AuthMode = *authMode
	}
	if *port != "" {
		cfg.Port = *port
	}
	if *adminEmail != "" {
		cfg.AdminEmail = *adminEmail
	}

	// Initialize database
	if err := database.Init(cfg.DatabasePath); err != nil {
		log.Fatalf("Failed to initialize database: %v", err)
	}
	defer database.Close()

	// Initialize auth service
	authConfig := &auth.Config{
		Mode:             auth.AuthMode(cfg.AuthMode),
		JWTSecret:        cfg.JWTSecret,
		AccessDuration:   cfg.AccessDuration,
		RefreshDuration:  cfg.RefreshDuration,
		GitHubClientID:   cfg.GitHubClientID,
		GitHubSecret:     cfg.GitHubClientSecret,
		GoogleClientID:   cfg.GoogleClientID,
		GoogleSecret:     cfg.GoogleClientSecret,
		OAuthCallbackURL: cfg.OAuthCallbackURL,
		AdminEmail:       cfg.AdminEmail,
	}

	// Generate JWT secret if not provided (for development)
	if authConfig.JWTSecret == "" {
		authConfig.JWTSecret = "dev-jwt-secret-change-in-production"
		log.Println("Warning: Using default JWT secret. Set JWT_SECRET in production!")
	}

	authService := auth.NewService(authConfig)

	// Initialize Kubernetes client (non-fatal - clusters can be added via UI)
	if err := kubernetes.InitClient(cfg.KubeConfig); err != nil {
		log.Printf("Kubernetes client initialization: %v (clusters can be added via the admin panel)", err)
	}

	// Register mounted kubeconfig clusters as shared clusters in the database
	if contexts := kubernetes.GetAllContexts(); len(contexts) > 0 {
		kubeconfigRepo := database.NewKubeconfigRepository()

		// Clean up any stale mounted clusters first
		removed, err := kubeconfigRepo.CleanupMountedClusters(contexts)
		if err != nil {
			log.Printf("Warning: failed to cleanup stale mounted clusters: %v", err)
		} else if removed > 0 {
			log.Printf("Removed %d stale mounted cluster entries", removed)
		}

		// Register new clusters
		registered, err := kubeconfigRepo.RegisterMountedClusters(contexts, "kubeconfig")
		if err != nil {
			log.Printf("Warning: failed to register mounted clusters: %v", err)
		} else if registered > 0 {
			log.Printf("Registered %d clusters from mounted kubeconfig as shared clusters", registered)
		}
	}

	if cfg.Environment == "production" {
		gin.SetMode(gin.ReleaseMode)
	}

	router := gin.New()

	// Register middleware in correct order
	// 1. Recovery - must be first to catch panics
	router.Use(recovery.Recover())
	// 2. Request ID - generate/track request IDs
	router.Use(request.RequestID())
	// 3. Logging - log requests after request ID is set
	router.Use(logging.Logger())
	// 4. CORS - handle cross-origin requests
	router.Use(security.CORS(cfg))

	routes.Setup(router, cfg, authService)

	// Serve static files if STATIC_PATH is configured (for Docker deployment)
	if cfg.StaticPath != "" {
		// Serve static files
		router.Static("/assets", cfg.StaticPath+"/assets")
		router.Static("/images", cfg.StaticPath+"/images")

		// Serve favicon and other root-level static files
		router.StaticFile("/kubey.svg", cfg.StaticPath+"/kubey.svg")
		router.StaticFile("/vite.svg", cfg.StaticPath+"/vite.svg")

		// SPA fallback - serve index.html for all non-API routes
		router.NoRoute(func(c *gin.Context) {
			// Don't serve index.html for API routes
			if len(c.Request.URL.Path) >= 4 && c.Request.URL.Path[:4] == "/api" {
				c.JSON(http.StatusNotFound, gin.H{"error": "not found"})
				return
			}
			if len(c.Request.URL.Path) >= 5 && c.Request.URL.Path[:5] == "/auth" {
				c.JSON(http.StatusNotFound, gin.H{"error": "not found"})
				return
			}
			c.File(cfg.StaticPath + "/index.html")
		})

		log.Printf("Serving static files from %s", cfg.StaticPath)
	}

	srv := &http.Server{
		Addr:         cfg.Host + ":" + cfg.Port,
		Handler:      router,
		ReadTimeout:  cfg.HTTPReadTimeout,
		WriteTimeout: cfg.HTTPWriteTimeout,
		IdleTimeout:  cfg.HTTPIdleTimeout,
	}

	go func() {
		log.Printf("Server starting on %s:%s (auth mode: %s)", cfg.Host, cfg.Port, cfg.AuthMode)
		if cfg.AuthMode != "single" {
			log.Printf("OAuth providers: GitHub=%v, Google=%v", cfg.GitHubClientID != "", cfg.GoogleClientID != "")
		}
		if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			log.Fatalf("Server failed to start: %v", err)
		}
	}()

	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
	<-quit

	log.Println("Shutting down server...")
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	if err := srv.Shutdown(ctx); err != nil {
		log.Fatalf("Server forced to shutdown: %v", err)
	}

	log.Println("Server exited")
}
