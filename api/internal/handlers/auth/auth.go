package auth

import (
	"crypto/rand"
	"encoding/base64"
	"fmt"
	"log"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"kubey/api/internal/auth"
	"kubey/api/internal/config"
)

// Handler handles auth-related HTTP requests
type Handler struct {
	authService *auth.Service
	config      *config.ApiConfig
}

// NewHandler creates a new auth handler
func NewHandler(authService *auth.Service, config *config.ApiConfig) *Handler {
	return &Handler{
		authService: authService,
		config:      config,
	}
}

// ModeResponse represents the auth mode response
type ModeResponse struct {
	Mode           string   `json:"mode"`
	Providers      []string `json:"providers,omitempty"`
	EnabledGitHub  bool     `json:"enabledGitHub,omitempty"`
	EnabledGoogle  bool     `json:"enabledGoogle,omitempty"`
	NeedsSetup     bool     `json:"needsSetup,omitempty"`
}

// GetMode returns the current authentication mode
func (h *Handler) GetMode(c *gin.Context) {
	mode := h.authService.GetMode()
	response := ModeResponse{
		Mode: string(mode),
	}

	// Check if setup is needed (no users exist in multi-user mode)
	if mode != auth.AuthModeSingle {
		response.NeedsSetup = h.authService.NeedsSetup()

		if h.authService.GetGitHubOAuth() != nil {
			response.Providers = append(response.Providers, "github")
			response.EnabledGitHub = true
		}
		if h.authService.GetGoogleOAuth() != nil {
			response.Providers = append(response.Providers, "google")
			response.EnabledGoogle = true
		}
	}

	c.JSON(http.StatusOK, response)
}

// GitHubLogin initiates GitHub OAuth flow
func (h *Handler) GitHubLogin(c *gin.Context) {
	github := h.authService.GetGitHubOAuth()
	if github == nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "GitHub OAuth not configured"})
		return
	}

	state := generateState()
	// Store state in cookie for CSRF protection
	c.SetCookie("oauth_state", state, 600, "/", "", h.isSecure(), true)

	url := github.GetAuthURL(state)
	c.Redirect(http.StatusTemporaryRedirect, url)
}

// GoogleLogin initiates Google OAuth flow
func (h *Handler) GoogleLogin(c *gin.Context) {
	google := h.authService.GetGoogleOAuth()
	if google == nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Google OAuth not configured"})
		return
	}

	state := generateState()
	// Store state in cookie for CSRF protection
	c.SetCookie("oauth_state", state, 600, "/", "", h.isSecure(), true)

	url := google.GetAuthURL(state)
	c.Redirect(http.StatusTemporaryRedirect, url)
}

// GitHubCallback handles GitHub OAuth callback
func (h *Handler) GitHubCallback(c *gin.Context) {
	github := h.authService.GetGitHubOAuth()
	if github == nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "GitHub OAuth not configured"})
		return
	}

	// Verify state for CSRF protection
	state := c.Query("state")
	storedState, err := c.Cookie("oauth_state")
	if err != nil || state != storedState {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid state"})
		return
	}
	c.SetCookie("oauth_state", "", -1, "/", "", h.isSecure(), true)

	// Check for error from provider
	if errCode := c.Query("error"); errCode != "" {
		c.Redirect(http.StatusTemporaryRedirect, "/login?error="+errCode)
		return
	}

	code := c.Query("code")
	if code == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "missing code"})
		return
	}

	// Exchange code for user info
	githubUser, err := github.Exchange(c.Request.Context(), code)
	if err != nil {
		log.Printf("[GitHub OAuth] Failed to exchange code: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to exchange code"})
		return
	}
	log.Printf("[GitHub OAuth] Got user: ID=%d, Email=%s, Name=%s", githubUser.ID, githubUser.Email, githubUser.Name)

	// Find or create user
	user, _, err := h.authService.FindOrCreateOAuthUser(
		"github",
		fmt.Sprintf("%d", githubUser.ID),
		githubUser.Email,
		githubUser.Name,
		githubUser.AvatarURL,
	)
	if err != nil {
		log.Printf("[GitHub OAuth] Failed to create user: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to create user"})
		return
	}
	log.Printf("[GitHub OAuth] User created/found: ID=%s, Email=%s, Role=%s", user.ID, user.Email, user.Role)

	// Create session
	tokens, err := h.authService.CreateSession(user, c.Request.UserAgent(), c.ClientIP())
	if err != nil {
		log.Printf("[GitHub OAuth] Failed to create session: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to create session"})
		return
	}

	// Set cookies and redirect to frontend
	h.setAuthCookies(c, tokens)
	redirectURL := "/"
	if h.config.FrontendURL != "" {
		redirectURL = h.config.FrontendURL
	}
	c.Redirect(http.StatusTemporaryRedirect, redirectURL)
}

// GoogleCallback handles Google OAuth callback
func (h *Handler) GoogleCallback(c *gin.Context) {
	google := h.authService.GetGoogleOAuth()
	if google == nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Google OAuth not configured"})
		return
	}

	// Verify state for CSRF protection
	state := c.Query("state")
	storedState, err := c.Cookie("oauth_state")
	if err != nil || state != storedState {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid state"})
		return
	}
	c.SetCookie("oauth_state", "", -1, "/", "", h.isSecure(), true)

	// Check for error from provider
	if errCode := c.Query("error"); errCode != "" {
		c.Redirect(http.StatusTemporaryRedirect, "/login?error="+errCode)
		return
	}

	code := c.Query("code")
	if code == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "missing code"})
		return
	}

	// Exchange code for user info
	googleUser, err := google.Exchange(c.Request.Context(), code)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to exchange code"})
		return
	}

	// Find or create user
	user, _, err := h.authService.FindOrCreateOAuthUser(
		"google",
		googleUser.ID,
		googleUser.Email,
		googleUser.Name,
		googleUser.Picture,
	)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to create user"})
		return
	}

	// Create session
	tokens, err := h.authService.CreateSession(user, c.Request.UserAgent(), c.ClientIP())
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to create session"})
		return
	}

	// Set cookies and redirect to frontend
	h.setAuthCookies(c, tokens)
	redirectURL := "/"
	if h.config.FrontendURL != "" {
		redirectURL = h.config.FrontendURL
	}
	c.Redirect(http.StatusTemporaryRedirect, redirectURL)
}

// LoginRequest represents a local login request
type LoginRequest struct {
	Email    string `json:"email" binding:"required,email"`
	Password string `json:"password" binding:"required,min=6"`
}

// SetupRequest represents the initial setup request
type SetupRequest struct {
	Email    string `json:"email" binding:"required,email"`
	Name     string `json:"name" binding:"required"`
	Password string `json:"password" binding:"required,min=6"`
}

// Setup creates the first admin user during initial setup
func (h *Handler) Setup(c *gin.Context) {
	// Only allow setup in multi-user modes
	if h.authService.GetMode() == auth.AuthModeSingle {
		c.JSON(http.StatusBadRequest, gin.H{"error": "setup not available in single-user mode"})
		return
	}

	var req SetupRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid request: email, name, and password required"})
		return
	}

	// Create the first admin user
	user, err := h.authService.SetupFirstAdmin(req.Email, req.Name, req.Password)
	if err != nil {
		if err == auth.ErrSetupAlreadyComplete {
			c.JSON(http.StatusConflict, gin.H{"error": "setup already complete"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to create admin user"})
		return
	}

	// Create session and log user in
	tokens, err := h.authService.CreateSession(user, c.Request.UserAgent(), c.ClientIP())
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to create session"})
		return
	}

	// Set cookies
	h.setAuthCookies(c, tokens)

	c.JSON(http.StatusCreated, gin.H{
		"user": gin.H{
			"id":        user.ID,
			"email":     user.Email,
			"name":      user.Name,
			"avatarUrl": user.AvatarURL,
			"provider":  user.Provider,
			"role":      user.Role,
			"isEnabled": user.IsEnabled,
		},
		"accessToken": tokens.AccessToken,
		"expiresAt":   tokens.ExpiresAt,
	})
}

// Login handles local authentication (email/password)
func (h *Handler) Login(c *gin.Context) {
	var req LoginRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid request: email and password required"})
		return
	}

	// Authenticate user
	user, err := h.authService.LoginWithPassword(req.Email, req.Password)
	if err != nil {
		if err == auth.ErrInvalidCredentials {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "invalid email or password"})
			return
		}
		if err == auth.ErrUserDisabled {
			c.JSON(http.StatusForbidden, gin.H{"error": "account is disabled"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "authentication failed"})
		return
	}

	// Create session
	tokens, err := h.authService.CreateSession(user, c.Request.UserAgent(), c.ClientIP())
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to create session"})
		return
	}

	// Set cookies
	h.setAuthCookies(c, tokens)

	c.JSON(http.StatusOK, gin.H{
		"user": gin.H{
			"id":        user.ID,
			"email":     user.Email,
			"name":      user.Name,
			"avatarUrl": user.AvatarURL,
			"provider":  user.Provider,
			"role":      user.Role,
			"isEnabled": user.IsEnabled,
		},
		"accessToken": tokens.AccessToken,
		"expiresAt":   tokens.ExpiresAt,
	})
}

// Refresh refreshes the access token
func (h *Handler) Refresh(c *gin.Context) {
	sessionID, err := c.Cookie(auth.SessionIDCookie)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "no session"})
		return
	}

	refreshToken, err := c.Cookie(auth.RefreshTokenCookie)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "no refresh token"})
		return
	}

	tokens, err := h.authService.RefreshSession(sessionID, refreshToken)
	if err != nil {
		auth.ClearAuthCookies(c)
		c.JSON(http.StatusUnauthorized, gin.H{"error": "invalid session"})
		return
	}

	h.setAuthCookies(c, tokens)
	c.JSON(http.StatusOK, gin.H{
		"accessToken": tokens.AccessToken,
		"expiresAt":   tokens.ExpiresAt,
	})
}

// Logout logs out the current session
func (h *Handler) Logout(c *gin.Context) {
	claims := auth.GetClaims(c)
	if claims != nil {
		h.authService.Logout(claims.SessionID)
	}

	auth.ClearAuthCookies(c)
	c.JSON(http.StatusOK, gin.H{"message": "logged out"})
}

// GetCurrentUser returns the current user
func (h *Handler) GetCurrentUser(c *gin.Context) {
	user := auth.GetUser(c)
	if user == nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "not authenticated"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"id":        user.ID,
		"email":     user.Email,
		"name":      user.Name,
		"avatarUrl": user.AvatarURL,
		"provider":  user.Provider,
		"role":      user.Role,
		"isEnabled": user.IsEnabled,
	})
}

func (h *Handler) setAuthCookies(c *gin.Context, tokens *auth.TokenPair) {
	secure := h.isSecure()
	accessMaxAge := int(time.Until(tokens.ExpiresAt).Seconds())
	refreshMaxAge := 60 * 60 * 24 * 7 // 7 days

	c.SetCookie(auth.AccessTokenCookie, tokens.AccessToken, accessMaxAge, "/", "", secure, true)
	c.SetCookie(auth.RefreshTokenCookie, tokens.RefreshToken, refreshMaxAge, "/auth", "", secure, true)
	c.SetCookie(auth.SessionIDCookie, tokens.SessionID, refreshMaxAge, "/auth", "", secure, true)
}

func (h *Handler) isSecure() bool {
	return h.config.Environment == "production"
}

func generateState() string {
	b := make([]byte, 16)
	rand.Read(b)
	return base64.URLEncoding.EncodeToString(b)
}
