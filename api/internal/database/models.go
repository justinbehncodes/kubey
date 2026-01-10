package database

import "time"

// User represents a user in the system
type User struct {
	ID           string     `json:"id"`
	Email        string     `json:"email"`
	Name         string     `json:"name"`
	AvatarURL    string     `json:"avatarUrl,omitempty"`
	Provider     string     `json:"provider"`     // 'github', 'google', 'local'
	ProviderID   string     `json:"-"`            // Hidden from JSON
	PasswordHash string     `json:"-"`            // Hidden from JSON (for local auth)
	Role         string     `json:"role"`         // 'admin', 'user'
	IsEnabled    bool       `json:"isEnabled"`    // false = disabled by admin
	CreatedAt    time.Time  `json:"createdAt"`
	UpdatedAt    time.Time  `json:"updatedAt"`
	LastLogin    *time.Time `json:"lastLogin,omitempty"`
}

// IsAdmin returns true if the user has admin role
func (u *User) IsAdmin() bool {
	return u.Role == "admin"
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
	IsShared         bool      `json:"isShared"` // true = visible to all users
	AddedBy          string    `json:"addedBy"`  // user who uploaded (for shared clusters)
	CreatedAt        time.Time `json:"createdAt"`
	UpdatedAt        time.Time `json:"updatedAt"`
}

// KubeconfigMeta is the public metadata for a kubeconfig (no secrets)
type KubeconfigMeta struct {
	ID        string    `json:"id"`
	Name      string    `json:"name"`
	Contexts  []string  `json:"contexts"`
	IsActive  bool      `json:"isActive"`
	IsShared  bool      `json:"isShared"`
	AddedBy   string    `json:"addedBy,omitempty"`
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

// License represents the current license state
type License struct {
	Tier        string    `json:"tier"`        // "free", "pro", "managed", "enterprise"
	MaxClusters int       `json:"maxClusters"` // -1 for unlimited
	Features    []string  `json:"features"`    // ["oauth", "admin_panel", "sso", "audit"]
	ExpiresAt   time.Time `json:"expiresAt,omitempty"`
	IsValid     bool      `json:"isValid"`
	Message     string    `json:"message,omitempty"` // Status message (e.g., "License expires in 30 days")
}

// LicenseInfo is the full license info returned by the API
type LicenseInfo struct {
	License
	CurrentClusters int `json:"currentClusters"`
}

// Feature constants
const (
	FeatureOAuth      = "oauth"
	FeatureAdminPanel = "admin_panel"
	FeatureSSO        = "sso"
	FeatureAudit      = "audit"
)

// Tier constants
const (
	TierFree       = "free"
	TierPro        = "pro"
	TierManaged    = "managed"
	TierEnterprise = "enterprise"
)
