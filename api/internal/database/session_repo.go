package database

import (
	"crypto/sha256"
	"database/sql"
	"encoding/hex"
	"time"

	"github.com/google/uuid"
)

// SessionRepository handles session database operations
type SessionRepository struct{}

// NewSessionRepository creates a new session repository
func NewSessionRepository() *SessionRepository {
	return &SessionRepository{}
}

// hashToken creates a SHA-256 hash of the token
func hashToken(token string) string {
	hash := sha256.Sum256([]byte(token))
	return hex.EncodeToString(hash[:])
}

// Create creates a new session
func (r *SessionRepository) Create(userID, refreshToken, userAgent, ipAddress string, expiresAt time.Time) (*Session, error) {
	session := &Session{
		ID:               uuid.New().String(),
		UserID:           userID,
		RefreshTokenHash: hashToken(refreshToken),
		ExpiresAt:        expiresAt,
		CreatedAt:        time.Now(),
		UserAgent:        userAgent,
		IPAddress:        ipAddress,
	}

	_, err := db.Exec(`
		INSERT INTO sessions (id, user_id, refresh_token_hash, expires_at, created_at, user_agent, ip_address)
		VALUES (?, ?, ?, ?, ?, ?, ?)
	`, session.ID, session.UserID, session.RefreshTokenHash, session.ExpiresAt, session.CreatedAt, session.UserAgent, session.IPAddress)

	if err != nil {
		return nil, err
	}

	return session, nil
}

// GetByID retrieves a session by ID
func (r *SessionRepository) GetByID(id string) (*Session, error) {
	session := &Session{}
	var userAgent, ipAddress sql.NullString

	err := db.QueryRow(`
		SELECT id, user_id, refresh_token_hash, expires_at, created_at, user_agent, ip_address
		FROM sessions WHERE id = ?
	`, id).Scan(&session.ID, &session.UserID, &session.RefreshTokenHash, &session.ExpiresAt, &session.CreatedAt, &userAgent, &ipAddress)

	if err == sql.ErrNoRows {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}

	if userAgent.Valid {
		session.UserAgent = userAgent.String
	}
	if ipAddress.Valid {
		session.IPAddress = ipAddress.String
	}

	return session, nil
}

// ValidateRefreshToken validates a refresh token against a session
func (r *SessionRepository) ValidateRefreshToken(sessionID, refreshToken string) (*Session, error) {
	session, err := r.GetByID(sessionID)
	if err != nil {
		return nil, err
	}
	if session == nil {
		return nil, nil
	}

	// Check if expired
	if time.Now().After(session.ExpiresAt) {
		// Clean up expired session
		r.Delete(sessionID)
		return nil, nil
	}

	// Validate token hash
	if session.RefreshTokenHash != hashToken(refreshToken) {
		return nil, nil
	}

	return session, nil
}

// ListByUser retrieves all sessions for a user
func (r *SessionRepository) ListByUser(userID string) ([]*Session, error) {
	rows, err := db.Query(`
		SELECT id, user_id, refresh_token_hash, expires_at, created_at, user_agent, ip_address
		FROM sessions WHERE user_id = ? ORDER BY created_at DESC
	`, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var sessions []*Session
	for rows.Next() {
		session := &Session{}
		var userAgent, ipAddress sql.NullString
		if err := rows.Scan(&session.ID, &session.UserID, &session.RefreshTokenHash, &session.ExpiresAt, &session.CreatedAt, &userAgent, &ipAddress); err != nil {
			return nil, err
		}
		if userAgent.Valid {
			session.UserAgent = userAgent.String
		}
		if ipAddress.Valid {
			session.IPAddress = ipAddress.String
		}
		sessions = append(sessions, session)
	}

	return sessions, rows.Err()
}

// Delete deletes a session
func (r *SessionRepository) Delete(id string) error {
	_, err := db.Exec("DELETE FROM sessions WHERE id = ?", id)
	return err
}

// DeleteAllForUser deletes all sessions for a user (logout everywhere)
func (r *SessionRepository) DeleteAllForUser(userID string) error {
	_, err := db.Exec("DELETE FROM sessions WHERE user_id = ?", userID)
	return err
}

// DeleteExpired removes all expired sessions
func (r *SessionRepository) DeleteExpired() (int64, error) {
	result, err := db.Exec("DELETE FROM sessions WHERE expires_at < ?", time.Now())
	if err != nil {
		return 0, err
	}
	return result.RowsAffected()
}

// UpdateRefreshToken updates the refresh token for a session (token rotation)
func (r *SessionRepository) UpdateRefreshToken(sessionID, newRefreshToken string, newExpiresAt time.Time) error {
	_, err := db.Exec(`
		UPDATE sessions SET refresh_token_hash = ?, expires_at = ? WHERE id = ?
	`, hashToken(newRefreshToken), newExpiresAt, sessionID)
	return err
}
