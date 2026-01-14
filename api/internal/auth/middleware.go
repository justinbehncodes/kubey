package auth

import (
	"net/http"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"kubey/api/internal/database"
)

const (
	// Context keys
	ContextKeyUserID = "user_id"
	ContextKeyUser   = "user"
	ContextKeyClaims = "claims"

	// Cookie names
	AccessTokenCookie  = "kubey_access_token"
	RefreshTokenCookie = "kubey_refresh_token"
	SessionIDCookie    = "kubey_session_id"
)

// Middleware provides authentication middleware
type Middleware struct {
	service *Service
}

// NewMiddleware creates a new auth middleware
func NewMiddleware(service *Service) *Middleware {
	return &Middleware{service: service}
}

// RequireAuth returns a middleware that requires authentication
func (m *Middleware) RequireAuth() gin.HandlerFunc {
	return func(c *gin.Context) {
		// Single-user mode: auto-authenticate as local user
		if m.service.GetMode() == AuthModeSingle {
			// When running without database, create a mock local user
			mockUser := &database.User{
				ID:        "local",
				Email:     "local@kubey",
				Name:      "Local User",
				Provider:  "local",
				Role:      "admin",
				IsEnabled: true,
			}
			c.Set(ContextKeyUserID, mockUser.ID)
			c.Set(ContextKeyUser, mockUser)
			c.Next()
			return
		}

		// Multi-user mode: validate JWT
		token := m.extractToken(c)
		if token == "" {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
			return
		}

		claims, err := m.service.GetJWTService().ValidateAccessToken(token)
		if err != nil {
			if err == ErrExpiredToken {
				c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "token expired"})
				return
			}
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "invalid token"})
			return
		}

		// Get user from database to ensure they still exist
		user, err := m.service.GetUserByID(claims.UserID)
		if err != nil {
			c.AbortWithStatusJSON(http.StatusInternalServerError, gin.H{"error": "failed to get user"})
			return
		}
		if user == nil {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "user not found"})
			return
		}

		c.Set(ContextKeyUserID, claims.UserID)
		c.Set(ContextKeyUser, user)
		c.Set(ContextKeyClaims, claims)
		c.Next()
	}
}

// OptionalAuth returns a middleware that optionally authenticates
// Sets user context if valid token is present, but doesn't require it
func (m *Middleware) OptionalAuth() gin.HandlerFunc {
	return func(c *gin.Context) {
		// Single-user mode: always authenticate as local user
		if m.service.GetMode() == AuthModeSingle {
			// When running without database, create a mock local user
			mockUser := &database.User{
				ID:        "local",
				Email:     "local@kubey",
				Name:      "Local User",
				Provider:  "local",
				Role:      "admin",
				IsEnabled: true,
			}
			c.Set(ContextKeyUserID, mockUser.ID)
			c.Set(ContextKeyUser, mockUser)
			c.Next()
			return
		}

		// Multi-user mode: try to validate JWT
		token := m.extractToken(c)
		if token == "" {
			c.Next()
			return
		}

		claims, err := m.service.GetJWTService().ValidateAccessToken(token)
		if err != nil {
			c.Next()
			return
		}

		user, err := m.service.GetUserByID(claims.UserID)
		if err != nil || user == nil {
			c.Next()
			return
		}

		c.Set(ContextKeyUserID, claims.UserID)
		c.Set(ContextKeyUser, user)
		c.Set(ContextKeyClaims, claims)
		c.Next()
	}
}

// RequireAdmin returns a middleware that requires admin role
// Must be used after RequireAuth middleware
func (m *Middleware) RequireAdmin() gin.HandlerFunc {
	return func(c *gin.Context) {
		user := GetUser(c)
		if user == nil {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
			return
		}
		if !user.IsAdmin() {
			c.AbortWithStatusJSON(http.StatusForbidden, gin.H{"error": "admin access required"})
			return
		}
		c.Next()
	}
}

// extractToken extracts the JWT from the request
func (m *Middleware) extractToken(c *gin.Context) string {
	// Try Authorization header first
	authHeader := c.GetHeader("Authorization")
	if authHeader != "" {
		if strings.HasPrefix(authHeader, "Bearer ") {
			return strings.TrimPrefix(authHeader, "Bearer ")
		}
	}

	// Try cookie
	if cookie, err := c.Cookie(AccessTokenCookie); err == nil && cookie != "" {
		return cookie
	}

	return ""
}

// GetUserID gets the user ID from the context
func GetUserID(c *gin.Context) string {
	if userID, exists := c.Get(ContextKeyUserID); exists {
		if id, ok := userID.(string); ok {
			return id
		}
	}
	return ""
}

// GetUser gets the user from the context
func GetUser(c *gin.Context) *database.User {
	if user, exists := c.Get(ContextKeyUser); exists {
		if u, ok := user.(*database.User); ok {
			return u
		}
	}
	return nil
}

// GetClaims gets the JWT claims from the context
func GetClaims(c *gin.Context) *Claims {
	if claims, exists := c.Get(ContextKeyClaims); exists {
		if c, ok := claims.(*Claims); ok {
			return c
		}
	}
	return nil
}

// SetAuthCookies sets the authentication cookies
func SetAuthCookies(c *gin.Context, tokens *TokenPair, secure bool) {
	now := time.Now()
	accessMaxAge := int(tokens.ExpiresAt.Sub(now).Seconds())
	if accessMaxAge < 0 {
		accessMaxAge = 900 // 15 minutes default
	}

	// Access token - short lived, httpOnly
	c.SetCookie(
		AccessTokenCookie,
		tokens.AccessToken,
		accessMaxAge,
		"/",
		"",
		secure,
		true, // httpOnly
	)

	// Refresh token - long lived, httpOnly
	// Note: In production, refresh token should be stored in a more secure way
	c.SetCookie(
		RefreshTokenCookie,
		tokens.RefreshToken,
		60*60*24*7, // 7 days
		"/auth",    // Only sent to auth endpoints
		"",
		secure,
		true, // httpOnly
	)

	// Session ID - for refresh token lookup
	c.SetCookie(
		SessionIDCookie,
		tokens.SessionID,
		60*60*24*7, // 7 days
		"/auth",    // Only sent to auth endpoints
		"",
		secure,
		true, // httpOnly
	)
}

// ClearAuthCookies clears the authentication cookies
func ClearAuthCookies(c *gin.Context) {
	c.SetCookie(AccessTokenCookie, "", -1, "/", "", false, true)
	c.SetCookie(RefreshTokenCookie, "", -1, "/auth", "", false, true)
	c.SetCookie(SessionIDCookie, "", -1, "/auth", "", false, true)
}
