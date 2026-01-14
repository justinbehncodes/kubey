package database

import (
	"database/sql"
	"time"

	"github.com/google/uuid"
)

// UserRepository handles user database operations
type UserRepository struct{}

// NewUserRepository creates a new user repository
func NewUserRepository() *UserRepository {
	return &UserRepository{}
}

// Create creates a new user
func (r *UserRepository) Create(user *User) error {
	if user.ID == "" {
		user.ID = uuid.New().String()
	}
	if user.Role == "" {
		user.Role = "user"
	}
	user.IsEnabled = true
	now := time.Now()
	user.CreatedAt = now
	user.UpdatedAt = now

	_, err := db.Exec(`
		INSERT INTO users (id, email, name, avatar_url, provider, provider_id, password_hash, role, is_enabled, created_at, updated_at)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
	`, user.ID, user.Email, user.Name, user.AvatarURL, user.Provider, user.ProviderID, user.PasswordHash, user.Role, user.IsEnabled, user.CreatedAt, user.UpdatedAt)

	return err
}

// CreateLocalUser creates a new local user with password
func (r *UserRepository) CreateLocalUser(email, name, passwordHash, role string) (*User, error) {
	user := &User{
		ID:           uuid.New().String(),
		Email:        email,
		Name:         name,
		Provider:     "local",
		ProviderID:   email, // Use email as provider ID for local users
		PasswordHash: passwordHash,
		Role:         role,
		IsEnabled:    true,
	}
	now := time.Now()
	user.CreatedAt = now
	user.UpdatedAt = now

	_, err := db.Exec(`
		INSERT INTO users (id, email, name, avatar_url, provider, provider_id, password_hash, role, is_enabled, created_at, updated_at)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
	`, user.ID, user.Email, user.Name, "", user.Provider, user.ProviderID, user.PasswordHash, user.Role, user.IsEnabled, user.CreatedAt, user.UpdatedAt)

	if err != nil {
		return nil, err
	}
	return user, nil
}

// GetByID retrieves a user by ID
func (r *UserRepository) GetByID(id string) (*User, error) {
	user := &User{}
	var lastLogin sql.NullTime
	var avatarURL sql.NullString
	var role sql.NullString

	err := db.QueryRow(`
		SELECT id, email, name, avatar_url, provider, provider_id, role, is_enabled, created_at, updated_at, last_login
		FROM users WHERE id = ?
	`, id).Scan(&user.ID, &user.Email, &user.Name, &avatarURL, &user.Provider, &user.ProviderID, &role, &user.IsEnabled, &user.CreatedAt, &user.UpdatedAt, &lastLogin)

	if err == sql.ErrNoRows {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}

	if avatarURL.Valid {
		user.AvatarURL = avatarURL.String
	}
	if role.Valid {
		user.Role = role.String
	} else {
		user.Role = "user"
	}
	if lastLogin.Valid {
		user.LastLogin = &lastLogin.Time
	}

	return user, nil
}

// GetByEmail retrieves a user by email (includes password hash for login)
func (r *UserRepository) GetByEmail(email string) (*User, error) {
	user := &User{}
	var lastLogin sql.NullTime
	var avatarURL sql.NullString
	var role sql.NullString
	var passwordHash sql.NullString

	err := db.QueryRow(`
		SELECT id, email, name, avatar_url, provider, provider_id, password_hash, role, is_enabled, created_at, updated_at, last_login
		FROM users WHERE email = ?
	`, email).Scan(&user.ID, &user.Email, &user.Name, &avatarURL, &user.Provider, &user.ProviderID, &passwordHash, &role, &user.IsEnabled, &user.CreatedAt, &user.UpdatedAt, &lastLogin)

	if err == sql.ErrNoRows {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}

	if avatarURL.Valid {
		user.AvatarURL = avatarURL.String
	}
	if passwordHash.Valid {
		user.PasswordHash = passwordHash.String
	}
	if role.Valid {
		user.Role = role.String
	} else {
		user.Role = "user"
	}
	if lastLogin.Valid {
		user.LastLogin = &lastLogin.Time
	}

	return user, nil
}

// GetByProvider retrieves a user by OAuth provider and provider ID
func (r *UserRepository) GetByProvider(provider, providerID string) (*User, error) {
	user := &User{}
	var lastLogin sql.NullTime
	var avatarURL sql.NullString
	var role sql.NullString

	err := db.QueryRow(`
		SELECT id, email, name, avatar_url, provider, provider_id, role, is_enabled, created_at, updated_at, last_login
		FROM users WHERE provider = ? AND provider_id = ?
	`, provider, providerID).Scan(&user.ID, &user.Email, &user.Name, &avatarURL, &user.Provider, &user.ProviderID, &role, &user.IsEnabled, &user.CreatedAt, &user.UpdatedAt, &lastLogin)

	if err == sql.ErrNoRows {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}

	if avatarURL.Valid {
		user.AvatarURL = avatarURL.String
	}
	if role.Valid {
		user.Role = role.String
	} else {
		user.Role = "user"
	}
	if lastLogin.Valid {
		user.LastLogin = &lastLogin.Time
	}

	return user, nil
}

// Update updates a user
func (r *UserRepository) Update(user *User) error {
	user.UpdatedAt = time.Now()

	_, err := db.Exec(`
		UPDATE users SET email = ?, name = ?, avatar_url = ?, updated_at = ?
		WHERE id = ?
	`, user.Email, user.Name, user.AvatarURL, user.UpdatedAt, user.ID)

	return err
}

// UpdateLastLogin updates the last login time
func (r *UserRepository) UpdateLastLogin(userID string) error {
	now := time.Now()
	_, err := db.Exec(`
		UPDATE users SET last_login = ?, updated_at = ? WHERE id = ?
	`, now, now, userID)
	return err
}

// Delete deletes a user
func (r *UserRepository) Delete(id string) error {
	_, err := db.Exec("DELETE FROM users WHERE id = ?", id)
	return err
}

// FindOrCreateByOAuth finds or creates a user from OAuth data
func (r *UserRepository) FindOrCreateByOAuth(provider, providerID, email, name, avatarURL string) (*User, bool, error) {
	// First try to find by provider
	user, err := r.GetByProvider(provider, providerID)
	if err != nil {
		return nil, false, err
	}
	if user != nil {
		// Update user info if changed
		if user.Email != email || user.Name != name || user.AvatarURL != avatarURL {
			user.Email = email
			user.Name = name
			user.AvatarURL = avatarURL
			if err := r.Update(user); err != nil {
				return nil, false, err
			}
		}
		return user, false, nil
	}

	// Create new user
	user = &User{
		Email:      email,
		Name:       name,
		AvatarURL:  avatarURL,
		Provider:   provider,
		ProviderID: providerID,
	}
	if err := r.Create(user); err != nil {
		return nil, false, err
	}

	return user, true, nil
}

// SetRole updates a user's role
func (r *UserRepository) SetRole(userID, role string) error {
	now := time.Now()
	_, err := db.Exec(`
		UPDATE users SET role = ?, updated_at = ? WHERE id = ?
	`, role, now, userID)
	return err
}

// SetEnabled enables or disables a user
func (r *UserRepository) SetEnabled(userID string, enabled bool) error {
	now := time.Now()
	_, err := db.Exec(`
		UPDATE users SET is_enabled = ?, updated_at = ? WHERE id = ?
	`, enabled, now, userID)
	return err
}

// ListAll returns all users (for admin panel)
func (r *UserRepository) ListAll() ([]*User, error) {
	rows, err := db.Query(`
		SELECT id, email, name, avatar_url, provider, provider_id, role, is_enabled, created_at, updated_at, last_login
		FROM users
		ORDER BY created_at DESC
	`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var users []*User
	for rows.Next() {
		user := &User{}
		var lastLogin sql.NullTime
		var avatarURL sql.NullString
		var role sql.NullString

		err := rows.Scan(&user.ID, &user.Email, &user.Name, &avatarURL, &user.Provider, &user.ProviderID, &role, &user.IsEnabled, &user.CreatedAt, &user.UpdatedAt, &lastLogin)
		if err != nil {
			return nil, err
		}

		if avatarURL.Valid {
			user.AvatarURL = avatarURL.String
		}
		if role.Valid {
			user.Role = role.String
		} else {
			user.Role = "user"
		}
		if lastLogin.Valid {
			user.LastLogin = &lastLogin.Time
		}

		users = append(users, user)
	}

	return users, rows.Err()
}

// CountUsers returns the total number of users (excluding local user)
func (r *UserRepository) CountUsers() (int, error) {
	var count int
	err := db.QueryRow(`SELECT COUNT(*) FROM users WHERE id != 'local'`).Scan(&count)
	return count, err
}

// GetAdminCount returns the number of admin users
func (r *UserRepository) GetAdminCount() (int, error) {
	var count int
	err := db.QueryRow(`SELECT COUNT(*) FROM users WHERE role = 'admin' AND id != 'local'`).Scan(&count)
	return count, err
}
