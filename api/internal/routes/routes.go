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
	"kubey/api/internal/handlers/kubeconfig"

	"github.com/gin-gonic/gin"
)

func Setup(router *gin.Engine, cfg *config.ApiConfig, authService *auth.Service) {
	// Create auth middleware
	authMiddleware := auth.NewMiddleware(authService)

	// Create handlers
	authHandler := authHandlers.NewHandler(authService, cfg)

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
	kubeconfigHandler := kubeconfig.NewHandler(encryptionKey)

	// Public routes
	router.GET("/health", handlers.Health)

	// Auth mode endpoint (public)
	router.GET("/api/mode", authHandler.GetMode)

	// Auth routes (only in multi-user mode, but endpoints exist for API consistency)
	authGroup := router.Group("/auth")
	{
		authGroup.POST("/setup", authHandler.Setup)   // Initial setup (create first admin)
		authGroup.POST("/login", authHandler.Login)   // Local email/password login
		authGroup.GET("/login/github", authHandler.GitHubLogin)
		authGroup.GET("/login/google", authHandler.GoogleLogin)
		authGroup.GET("/callback/github", authHandler.GitHubCallback)
		authGroup.GET("/callback/google", authHandler.GoogleCallback)
		authGroup.POST("/refresh", authHandler.Refresh)
		authGroup.POST("/logout", authMiddleware.RequireAuth(), authHandler.Logout)
	}

	// API routes
	api := router.Group("/api")
	{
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

		// Cluster endpoints (protected with optional auth for now)
		clusterGroup := api.Group("/clusters")
		clusterGroup.Use(authMiddleware.OptionalAuth())
		{
			clusterGroup.GET("", clusters.GetClusters)
			clusterGroup.GET("/:id", clusters.GetCluster)
			clusterGroup.GET("/:id/nodes", clusters.GetClusterNodes)
			clusterGroup.GET("/:id/pods", clusters.GetClusterPods)
			clusterGroup.GET("/:id/services", clusters.GetClusterServices)
			clusterGroup.GET("/:id/deployments", clusters.GetClusterDeployments)
			clusterGroup.GET("/:id/namespaces", clusters.GetClusterNamespaces)

			// Pod logs endpoint
			clusterGroup.GET("/:id/pods/:namespace/:podName/logs", clusters.GetPodLogs)

			// Deployment pods endpoint
			clusterGroup.GET("/:id/deployments/:namespace/:deploymentName/pods", clusters.GetDeploymentPods)
		}

		// Comparison endpoints (protected with optional auth)
		compareGroup := api.Group("/compare")
		compareGroup.Use(authMiddleware.OptionalAuth())
		{
			compareGroup.GET("/deployments", comparison.CompareDeployments)
			compareGroup.DELETE("/cache", comparison.ClearCache)
			compareGroup.GET("/cache/stats", comparison.GetCacheStats)
		}

		// Admin endpoints (require admin role)
		adminHandler := admin.NewHandler(authService)
		adminGroup := api.Group("/admin")
		adminGroup.Use(authMiddleware.RequireAuth())
		adminGroup.Use(authMiddleware.RequireAdmin())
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
