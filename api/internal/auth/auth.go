package auth

import (
	"log"
	"strings"
	"time"

	"kubey/api/internal/database"
)

// AuthMode represents the authentication mode
type AuthMode string

const (
	AuthModeSingle AuthMode = "single" // No auth, local user only
	AuthModeShared AuthMode = "shared" // Auth enabled, admin manages all clusters
	AuthModeHybrid AuthMode = "hybrid" // Auth enabled, admin + personal clusters
	AuthModeMulti  AuthMode = "multi"  // Legacy alias for shared mode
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
	AdminEmail       string // Pre-defined admin email (optional)
}

// Service provides authentication functionality
type Service struct {
	config       *Config
	jwt          *JWTService
	userRepo     *database.UserRepository
	sessionRepo  *database.SessionRepository
	settingsRepo *database.SettingsRepository
	github       *GitHubOAuth
	google       *GoogleOAuth
}

// NewService creates a new auth service
func NewService(config *Config) *Service {
	s := &Service{
		config:       config,
		jwt:          NewJWTService(config.JWTSecret, config.AccessDuration, config.RefreshDuration),
		userRepo:     database.NewUserRepository(),
		sessionRepo:  database.NewSessionRepository(),
		settingsRepo: database.NewSettingsRepository(),
	}

	// Initialize OAuth providers if not in single-user mode
	if config.Mode != AuthModeSingle {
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
// Implements first-user-is-admin logic, admin email matching, and domain restrictions
func (s *Service) FindOrCreateOAuthUser(provider, providerID, email, name, avatarURL string) (*database.User, bool, error) {
	// First check if user already exists
	existingUser, err := s.userRepo.GetByProvider(provider, providerID)
	if err != nil {
		return nil, false, err
	}

	// If user exists, just check if enabled and return
	if existingUser != nil {
		if !existingUser.IsEnabled {
			return nil, false, ErrUserDisabled
		}
		// Update user info if changed
		if existingUser.Email != email || existingUser.Name != name || existingUser.AvatarURL != avatarURL {
			existingUser.Email = email
			existingUser.Name = name
			existingUser.AvatarURL = avatarURL
			s.userRepo.Update(existingUser)
		}
		return existingUser, false, nil
	}

	// New user - check domain restrictions and invite-only mode
	if err := s.checkSignupAllowed(email); err != nil {
		return nil, false, err
	}

	// Create the new user
	user, created, err := s.userRepo.FindOrCreateByOAuth(provider, providerID, email, name, avatarURL)
	if err != nil {
		return nil, false, err
	}

	if created {
		// Check if this is the first OAuth user (first-user-is-admin)
		userCount, err := s.userRepo.CountUsers()
		if err != nil {
			log.Printf("Warning: failed to count users: %v", err)
		}

		// Make admin if: first OAuth user OR matches admin email
		shouldBeAdmin := userCount == 1 || (s.config.AdminEmail != "" && email == s.config.AdminEmail)

		if shouldBeAdmin {
			if err := s.userRepo.SetRole(user.ID, "admin"); err != nil {
				log.Printf("Warning: failed to set admin role: %v", err)
			} else {
				user.Role = "admin"
				log.Printf("User %s (%s) granted admin role", user.Email, user.ID)
			}
		}
	}

	return user, created, nil
}

// checkSignupAllowed checks if a new user with the given email is allowed to sign up
func (s *Service) checkSignupAllowed(email string) error {
	// Check invite-only mode
	inviteOnly, err := s.settingsRepo.IsInviteOnly()
	if err != nil {
		log.Printf("Warning: failed to check invite-only setting: %v", err)
	}
	if inviteOnly {
		// In invite-only mode, user must already exist (pre-created by admin)
		existing, _ := s.userRepo.GetByEmail(email)
		if existing == nil {
			return ErrInviteRequired
		}
		return nil // User was pre-created, allow OAuth to link
	}

	// Check domain restrictions
	allowedDomains, err := s.settingsRepo.GetAllowedDomains()
	if err != nil {
		log.Printf("Warning: failed to get allowed domains: %v", err)
		return nil // On error, allow signup
	}

	// If no domains configured, allow all
	if len(allowedDomains) == 0 {
		return nil
	}

	// Extract domain from email
	parts := strings.Split(email, "@")
	if len(parts) != 2 {
		return ErrDomainNotAllowed
	}
	emailDomain := strings.ToLower(parts[1])

	// Check if domain is allowed
	for _, allowed := range allowedDomains {
		if emailDomain == allowed {
			return nil
		}
	}

	return ErrDomainNotAllowed
}

// GetUserRepository returns the user repository (for admin handlers)
func (s *Service) GetUserRepository() *database.UserRepository {
	return s.userRepo
}

// GetSettingsRepository returns the settings repository (for admin handlers)
func (s *Service) GetSettingsRepository() *database.SettingsRepository {
	return s.settingsRepo
}

// LoginWithPassword authenticates a user with email and password
func (s *Service) LoginWithPassword(email, password string) (*database.User, error) {
	user, err := s.userRepo.GetByEmail(email)
	if err != nil {
		return nil, err
	}
	if user == nil {
		return nil, ErrInvalidCredentials
	}

	// Check if user is disabled
	if !user.IsEnabled {
		return nil, ErrUserDisabled
	}

	// Check if user is a local user (has password)
	if user.Provider != "local" || user.PasswordHash == "" {
		return nil, ErrInvalidCredentials
	}

	// Verify password
	if !CheckPassword(password, user.PasswordHash) {
		return nil, ErrInvalidCredentials
	}

	return user, nil
}

// CreateLocalUser creates a new local user with password (admin only)
func (s *Service) CreateLocalUser(email, name, password, role string) (*database.User, error) {
	// Check if email already exists
	existing, err := s.userRepo.GetByEmail(email)
	if err != nil {
		return nil, err
	}
	if existing != nil {
		return nil, ErrEmailExists
	}

	// Hash password
	passwordHash, err := HashPassword(password)
	if err != nil {
		return nil, err
	}

	// Create user
	return s.userRepo.CreateLocalUser(email, name, passwordHash, role)
}

// CleanupExpiredSessions removes expired sessions
func (s *Service) CleanupExpiredSessions() (int64, error) {
	return s.sessionRepo.DeleteExpired()
}

// NeedsSetup returns true if the system needs initial setup (no users exist in multi-user mode)
func (s *Service) NeedsSetup() bool {
	if s.config.Mode == AuthModeSingle {
		return false
	}
	count, err := s.userRepo.CountUsers()
	if err != nil {
		log.Printf("Warning: failed to count users: %v", err)
		return false
	}
	return count == 0
}

// SetupFirstAdmin creates the first admin user during initial setup
// This only works when no users exist in the database
func (s *Service) SetupFirstAdmin(email, name, password string) (*database.User, error) {
	// Check if any users exist
	count, err := s.userRepo.CountUsers()
	if err != nil {
		return nil, err
	}
	if count > 0 {
		return nil, ErrSetupAlreadyComplete
	}

	// Create the first admin user
	passwordHash, err := HashPassword(password)
	if err != nil {
		return nil, err
	}

	user, err := s.userRepo.CreateLocalUser(email, name, passwordHash, "admin")
	if err != nil {
		return nil, err
	}

	log.Printf("Initial setup complete: created admin user %s", email)
	return user, nil
}

// generateSessionID generates a unique session ID
func generateSessionID() string {
	token, _ := generateRandomToken(16)
	return token
}
