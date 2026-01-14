package routes

import (
	"kubey/api/internal/auth"
	"kubey/api/internal/config"
	"kubey/api/internal/crypto"
	"kubey/api/internal/handlers"
	"kubey/api/internal/handlers/admin"
	authHandlers "kubey/api/internal/handlers/auth"
	"kubey/api/internal/handlers/clusters"
	"kubey/api/internal/handlers/comparison"
	"kubey/api/internal/handlers/insights"
	"kubey/api/internal/handlers/kubeconfig"
	licenseHandlers "kubey/api/internal/handlers/license"
	"kubey/api/internal/services/license"

	"github.com/gin-gonic/gin"
)

func Setup(router *gin.Engine, cfg *config.ApiConfig, authService *auth.Service) {
	// Create license service
	licenseService := license.NewService(cfg)

	// Create auth middleware
	authMiddleware := auth.NewMiddleware(authService)

	// Create license middleware
	licenseMiddleware := auth.NewLicenseMiddleware(licenseService)

	// Create handlers
	authHandler := authHandlers.NewHandler(authService, cfg)
	licenseHandler := licenseHandlers.NewHandler(licenseService)

	// Encryption key for kubeconfig
	var encryptionKey []byte
	if cfg.EncryptionKey != "" {
		var err error
		encryptionKey, err = crypto.KeyFromBase64(cfg.EncryptionKey)
		if err != nil {
			// Fall back to deriving key from the string
			salt := []byte("kubey-salt-v1")
			encryptionKey = crypto.DeriveKey(cfg.EncryptionKey, salt)
		}
	} else {
		// Generate a random key for development (not persisted!)
		encryptionKey, _ = crypto.GenerateRandomKey()
	}
	kubeconfigHandler := kubeconfig.NewHandler(encryptionKey, licenseService)

	// Public routes
	router.GET("/health", handlers.Health)

	// Auth mode endpoint (public)
	router.GET("/api/mode", authHandler.GetMode)

	// Auth routes (only in multi-user mode, but endpoints exist for API consistency)
	authGroup := router.Group("/auth")
	{
		authGroup.POST("/setup", authHandler.Setup) // Initial setup (create first admin)
		authGroup.POST("/login", authHandler.Login) // Local email/password login

		// OAuth routes - require oauth feature
		authGroup.GET("/login/github",
			licenseMiddleware.RequireFeature("oauth"),
			authHandler.GitHubLogin)
		authGroup.GET("/login/google",
			licenseMiddleware.RequireFeature("oauth"),
			authHandler.GoogleLogin)
		authGroup.GET("/callback/github", authHandler.GitHubCallback)
		authGroup.GET("/callback/google", authHandler.GoogleCallback)

		authGroup.POST("/refresh", authHandler.Refresh)
		authGroup.POST("/logout", authMiddleware.RequireAuth(), authHandler.Logout)
	}

	// API routes
	api := router.Group("/api")
	{
		// License info (public - returns current tier info)
		api.GET("/license", licenseHandler.GetLicense)
		api.GET("/license/features", licenseHandler.GetFeatures)
		api.GET("/license/features/:feature", licenseHandler.CheckFeature)
		// License update - requires auth but not admin panel (so users can upgrade from free)
		api.PUT("/license", authMiddleware.RequireAuth(), licenseHandler.UpdateLicense)

		// Current user (protected)
		api.GET("/me", authMiddleware.RequireAuth(), authHandler.GetCurrentUser)

		// Kubeconfig management (protected)
		kubeconfigs := api.Group("/kubeconfigs")
		kubeconfigs.Use(authMiddleware.RequireAuth())
		{
			kubeconfigs.GET("", kubeconfigHandler.List)
			kubeconfigs.POST("", kubeconfigHandler.Upload)
			kubeconfigs.POST("/validate", kubeconfigHandler.Validate)
			kubeconfigs.DELETE("/:id", kubeconfigHandler.Delete)
			kubeconfigs.PUT("/:id/activate", kubeconfigHandler.Activate)
			kubeconfigs.PUT("/:id/deactivate", kubeconfigHandler.Deactivate)
		}

		// Insights endpoint (aggregated health across active/licensed clusters)
		insightsHandler := insights.NewHandler(licenseService)
		api.GET("/insights", authMiddleware.OptionalAuth(), insightsHandler.GetSummary)
		api.GET("/insights/stream", authMiddleware.OptionalAuth(), insightsHandler.StreamSummary)

		// Cluster endpoints (protected with optional auth for now)
		clusterHandler := clusters.NewHandler(licenseService)
		clusterGroup := api.Group("/clusters")
		clusterGroup.Use(authMiddleware.OptionalAuth())
		{
			clusterGroup.GET("", clusterHandler.GetClusters)
			clusterGroup.GET("/manage", clusterHandler.GetClustersManagement) // Returns ALL clusters for management (no license limit)
			clusterGroup.GET("/:id", clusters.GetCluster)
			clusterGroup.GET("/:id/nodes", clusters.GetClusterNodes)
			clusterGroup.GET("/:id/pods", clusters.GetClusterPods)
			clusterGroup.GET("/:id/services", clusters.GetClusterServices)
			clusterGroup.GET("/:id/deployments", clusters.GetClusterDeployments)
			clusterGroup.GET("/:id/namespaces", clusters.GetClusterNamespaces)

			// Pod logs endpoint
			clusterGroup.GET("/:id/pods/:namespace/:podName/logs", clusters.GetPodLogs)

			// Single resource endpoints
			clusterGroup.GET("/:id/pods/:namespace/:podName", clusters.GetSinglePod)
			clusterGroup.GET("/:id/deployments/:namespace/:deploymentName", clusters.GetSingleDeployment)

			// Deployment pods endpoint
			clusterGroup.GET("/:id/deployments/:namespace/:deploymentName/pods", clusters.GetDeploymentPods)

			// Event endpoints
			clusterGroup.GET("/:id/pods/:namespace/:podName/events", clusters.GetPodEvents)
			clusterGroup.GET("/:id/nodes/:nodeName/events", clusters.GetNodeEvents)
			clusterGroup.GET("/:id/deployments/:namespace/:deploymentName/events", clusters.GetDeploymentEvents)
			clusterGroup.GET("/:id/namespaces/:namespace/events", clusters.GetNamespaceEvents)
		}

		// Comparison endpoints (protected with optional auth)
		compareGroup := api.Group("/compare")
		compareGroup.Use(authMiddleware.OptionalAuth())
		{
			compareGroup.GET("/deployments", comparison.CompareDeployments)
			compareGroup.DELETE("/cache", comparison.ClearCache)
			compareGroup.GET("/cache/stats", comparison.GetCacheStats)
		}

		// Admin endpoints (require admin role and admin_panel feature)
		adminHandler := admin.NewHandler(authService)
		adminGroup := api.Group("/admin")
		adminGroup.Use(authMiddleware.RequireAuth())
		adminGroup.Use(authMiddleware.RequireAdmin())
		adminGroup.Use(licenseMiddleware.RequireFeature("admin_panel"))
		{
			// User management
			adminGroup.GET("/users", adminHandler.ListUsers)
			adminGroup.POST("/users", adminHandler.CreateUser)
			adminGroup.PATCH("/users/:id", adminHandler.UpdateUser)
			adminGroup.DELETE("/users/:id", adminHandler.DeleteUser)

			// Cluster management
			adminGroup.GET("/clusters", adminHandler.ListClusters)
			adminGroup.PATCH("/clusters/:id", adminHandler.UpdateCluster)
			adminGroup.DELETE("/clusters/:id", adminHandler.DeleteCluster)

			// Admin stats
			adminGroup.GET("/stats", adminHandler.GetStats)

			// Settings management
			adminGroup.GET("/settings", adminHandler.GetSettings)
			adminGroup.PATCH("/settings", adminHandler.UpdateSettings)
		}
	}
}
