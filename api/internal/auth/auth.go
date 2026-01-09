package auth

import (
	"time"

	"kubey/api/internal/database"
)

// AuthMode represents the authentication mode
type AuthMode string

const (
	AuthModeSingle AuthMode = "single"
	AuthModeMulti  AuthMode = "multi"
)

// Config holds auth configuration
type Config struct {
	Mode             AuthMode
	JWTSecret        string
	AccessDuration   time.Duration
	RefreshDuration  time.Duration
	GitHubClientID   string
	GitHubSecret     string
	GoogleClientID   string
	GoogleSecret     string
	OAuthCallbackURL string
}

// Service provides authentication functionality
type Service struct {
	config      *Config
	jwt         *JWTService
	userRepo    *database.UserRepository
	sessionRepo *database.SessionRepository
	github      *GitHubOAuth
	google      *GoogleOAuth
}

// NewService creates a new auth service
func NewService(config *Config) *Service {
	s := &Service{
		config:      config,
		jwt:         NewJWTService(config.JWTSecret, config.AccessDuration, config.RefreshDuration),
		userRepo:    database.NewUserRepository(),
		sessionRepo: database.NewSessionRepository(),
	}

	// Initialize OAuth providers if in multi-user mode
	if config.Mode == AuthModeMulti {
		if config.GitHubClientID != "" && config.GitHubSecret != "" {
			s.github = NewGitHubOAuth(config.GitHubClientID, config.GitHubSecret, config.OAuthCallbackURL+"/auth/callback/github")
		}
		if config.GoogleClientID != "" && config.GoogleSecret != "" {
			s.google = NewGoogleOAuth(config.GoogleClientID, config.GoogleSecret, config.OAuthCallbackURL+"/auth/callback/google")
		}
	}

	return s
}

// GetMode returns the current auth mode
func (s *Service) GetMode() AuthMode {
	return s.config.Mode
}

// GetJWTService returns the JWT service
func (s *Service) GetJWTService() *JWTService {
	return s.jwt
}

// GetGitHubOAuth returns the GitHub OAuth provider
func (s *Service) GetGitHubOAuth() *GitHubOAuth {
	return s.github
}

// GetGoogleOAuth returns the Google OAuth provider
func (s *Service) GetGoogleOAuth() *GoogleOAuth {
	return s.google
}

// GetUserByID retrieves a user by ID
func (s *Service) GetUserByID(userID string) (*database.User, error) {
	return s.userRepo.GetByID(userID)
}

// GetLocalUser returns the local user for single-user mode
func (s *Service) GetLocalUser() (*database.User, error) {
	return s.userRepo.GetByID("local")
}

// CreateSession creates a new session and returns tokens
func (s *Service) CreateSession(user *database.User, userAgent, ipAddress string) (*TokenPair, error) {
	// Generate session ID first (we need it for JWT)
	sessionID := generateSessionID()

	// Generate token pair
	tokens, err := s.jwt.GenerateTokenPair(user.ID, user.Email, user.Name, sessionID)
	if err != nil {
		return nil, err
	}

	// Create session in database
	expiresAt := time.Now().Add(s.jwt.GetRefreshDuration())
	_, err = s.sessionRepo.Create(user.ID, tokens.RefreshToken, userAgent, ipAddress, expiresAt)
	if err != nil {
		return nil, err
	}

	// Update last login
	s.userRepo.UpdateLastLogin(user.ID)

	tokens.SessionID = sessionID
	return tokens, nil
}

// RefreshSession refreshes an existing session
func (s *Service) RefreshSession(sessionID, refreshToken string) (*TokenPair, error) {
	// Validate refresh token
	session, err := s.sessionRepo.ValidateRefreshToken(sessionID, refreshToken)
	if err != nil {
		return nil, err
	}
	if session == nil {
		return nil, ErrInvalidToken
	}

	// Get user
	user, err := s.userRepo.GetByID(session.UserID)
	if err != nil {
		return nil, err
	}
	if user == nil {
		return nil, ErrInvalidToken
	}

	// Generate new tokens
	tokens, err := s.jwt.GenerateTokenPair(user.ID, user.Email, user.Name, sessionID)
	if err != nil {
		return nil, err
	}

	// Update session with new refresh token (token rotation)
	expiresAt := time.Now().Add(s.jwt.GetRefreshDuration())
	if err := s.sessionRepo.UpdateRefreshToken(sessionID, tokens.RefreshToken, expiresAt); err != nil {
		return nil, err
	}

	return tokens, nil
}

// Logout invalidates a session
func (s *Service) Logout(sessionID string) error {
	return s.sessionRepo.Delete(sessionID)
}

// LogoutAll invalidates all sessions for a user
func (s *Service) LogoutAll(userID string) error {
	return s.sessionRepo.DeleteAllForUser(userID)
}

// FindOrCreateOAuthUser finds or creates a user from OAuth data
func (s *Service) FindOrCreateOAuthUser(provider, providerID, email, name, avatarURL string) (*database.User, bool, error) {
	return s.userRepo.FindOrCreateByOAuth(provider, providerID, email, name, avatarURL)
}

// CleanupExpiredSessions removes expired sessions
func (s *Service) CleanupExpiredSessions() (int64, error) {
	return s.sessionRepo.DeleteExpired()
}

// generateSessionID generates a unique session ID
func generateSessionID() string {
	token, _ := generateRandomToken(16)
	return token
}
