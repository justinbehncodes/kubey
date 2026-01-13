package config

import (
	"log"
	"os"
	"strconv"
	"strings"
	"time"
)

type ApiConfig struct {
	Environment      string
	Host             string
	Port             string
	LogLevel         string
	KubeConfig       string
	HTTPReadTimeout  time.Duration
	HTTPWriteTimeout time.Duration
	HTTPIdleTimeout  time.Duration
	AllowedOrigins   []string
	RequestIDHeader  string

	// Auth
	AuthMode        string // "single", "shared", or "hybrid"
	JWTSecret       string
	AccessDuration  time.Duration
	RefreshDuration time.Duration
	AdminEmail      string // Pre-defined admin email (optional)

	// OAuth
	GitHubClientID     string
	GitHubClientSecret string
	GoogleClientID     string
	GoogleClientSecret string
	OAuthCallbackURL   string
	FrontendURL        string // URL to redirect to after OAuth (e.g., http://localhost:5173)

	// Database
	DatabasePath string

	// Encryption
	EncryptionKey string

	// Static files
	StaticPath string

	// In-cluster
	EnableInCluster bool

	// License
	LicenseKey string
}

func LoadApi() *ApiConfig {
	config := &ApiConfig{
		Environment:      getEnv("ENVIRONMENT", "development"),
		Host:             getEnv("HOST", "localhost"),
		Port:             getEnv("PORT", "8080"),
		LogLevel:         getEnv("LOG_LEVEL", "info"),
		KubeConfig:       getEnv("KUBECONFIG", ""), // Use default kubeconfig if not specified
		HTTPReadTimeout:  getDurationEnv("HTTP_READ_TIMEOUT", 10*time.Second),
		HTTPWriteTimeout: getDurationEnv("HTTP_WRITE_TIMEOUT", 10*time.Second),
		HTTPIdleTimeout:  getDurationEnv("HTTP_IDLE_TIMEOUT", 30*time.Second),
		AllowedOrigins:   getSliceEnv("ALLOWED_ORIGINS", []string{"http://localhost:5173", "http://127.0.0.1:5173"}),
		RequestIDHeader:  getEnv("REQUEST_ID_HEADER", "X-Request-ID"),

		// Auth
		AuthMode:        getEnv("AUTH_MODE", "single"),
		JWTSecret:       getEnv("JWT_SECRET", ""),
		AccessDuration:  getDurationEnv("ACCESS_DURATION", 15*time.Minute),
		RefreshDuration: getDurationEnv("REFRESH_DURATION", 7*24*time.Hour),
		AdminEmail:      getEnv("ADMIN_EMAIL", ""),

		// OAuth
		GitHubClientID:     getEnv("GITHUB_CLIENT_ID", ""),
		GitHubClientSecret: getEnv("GITHUB_CLIENT_SECRET", ""),
		GoogleClientID:     getEnv("GOOGLE_CLIENT_ID", ""),
		GoogleClientSecret: getEnv("GOOGLE_CLIENT_SECRET", ""),
		OAuthCallbackURL:   getEnv("OAUTH_CALLBACK_URL", "http://localhost:8080"),
		FrontendURL:        getEnv("FRONTEND_URL", ""), // Empty means same-origin redirect

		// Database
		DatabasePath: getEnv("DATABASE_PATH", "./data/kubey.db"),

		// Encryption
		EncryptionKey: getEnv("ENCRYPTION_KEY", ""),

		// Static files
		StaticPath: getEnv("STATIC_PATH", ""),

		// In-cluster
		EnableInCluster: getBoolEnv("ENABLE_IN_CLUSTER", true),

		// License
		LicenseKey: getEnv("LICENSE_KEY", ""),
	}

	return config
}

func getBoolEnv(key string, defaultValue bool) bool {
	if value := os.Getenv(key); value != "" {
		return strings.ToLower(value) == "true" || value == "1"
	}
	return defaultValue
}

func getEnv(key, defaultValue string) string {
	if value := os.Getenv(key); value != "" {
		return value
	}
	return defaultValue
}

func getSliceEnv(key string, defaultValue []string) []string {
	if value := os.Getenv(key); value != "" {
		// Split by comma and trim spaces
		items := strings.Split(value, ",")
		slice := make([]string, 0)
		for _, item := range items {
			trimmed := strings.TrimSpace(item)
			if trimmed != "" {
				slice = append(slice, trimmed)
			}
		}
		// If we got valid items, return them; otherwise return default
		if len(slice) > 0 {
			return slice
		}
	}
	return defaultValue
}

func getDurationEnv(key string, defaultValue time.Duration) time.Duration {
	if value := os.Getenv(key); value != "" {
		// Parse as seconds
		if seconds, err := strconv.Atoi(value); err == nil {
			return time.Duration(seconds) * time.Second
		}
		log.Printf("Invalid duration for %s: %s, using default", key, value)
	}
	return defaultValue
}
