package database

import "time"

// User represents a user in the system
type User struct {
	ID         string     `json:"id"`
	Email      string     `json:"email"`
	Name       string     `json:"name"`
	AvatarURL  string     `json:"avatarUrl,omitempty"`
	Provider   string     `json:"provider"` // 'github', 'google', 'local'
	ProviderID string     `json:"-"`        // Hidden from JSON
	CreatedAt  time.Time  `json:"createdAt"`
	UpdatedAt  time.Time  `json:"updatedAt"`
	LastLogin  *time.Time `json:"lastLogin,omitempty"`
}

// Kubeconfig represents a stored kubeconfig
type Kubeconfig struct {
	ID               string    `json:"id"`
	UserID           string    `json:"userId"`
	Name             string    `json:"name"`
	EncryptedContent []byte    `json:"-"` // Never exposed in JSON
	Nonce            []byte    `json:"-"` // Never exposed in JSON
	Contexts         string    `json:"contexts"` // JSON array of context names
	IsActive         bool      `json:"isActive"`
	CreatedAt        time.Time `json:"createdAt"`
	UpdatedAt        time.Time `json:"updatedAt"`
}

// KubeconfigMeta is the public metadata for a kubeconfig (no secrets)
type KubeconfigMeta struct {
	ID        string    `json:"id"`
	Name      string    `json:"name"`
	Contexts  []string  `json:"contexts"`
	IsActive  bool      `json:"isActive"`
	CreatedAt time.Time `json:"createdAt"`
	UpdatedAt time.Time `json:"updatedAt"`
}

// Session represents a user session
type Session struct {
	ID               string    `json:"id"`
	UserID           string    `json:"userId"`
	RefreshTokenHash string    `json:"-"` // Never exposed
	ExpiresAt        time.Time `json:"expiresAt"`
	CreatedAt        time.Time `json:"createdAt"`
	UserAgent        string    `json:"userAgent,omitempty"`
	IPAddress        string    `json:"ipAddress,omitempty"`
}
