package database

import (
	"strings"
	"time"
)

// SettingsRepository handles settings database operations
type SettingsRepository struct{}

// NewSettingsRepository creates a new settings repository
func NewSettingsRepository() *SettingsRepository {
	return &SettingsRepository{}
}

// Get retrieves a setting by key
func (r *SettingsRepository) Get(key string) (string, error) {
	var value string
	err := db.QueryRow(`SELECT value FROM settings WHERE key = ?`, key).Scan(&value)
	if err != nil {
		return "", err
	}
	return value, nil
}

// Set updates or inserts a setting
func (r *SettingsRepository) Set(key, value string) error {
	_, err := db.Exec(`
		INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)
		ON CONFLICT(key) DO UPDATE SET value = ?, updated_at = ?
	`, key, value, time.Now(), value, time.Now())
	return err
}

// GetAllowedDomains returns the list of allowed email domains
func (r *SettingsRepository) GetAllowedDomains() ([]string, error) {
	value, err := r.Get("allowed_domains")
	if err != nil || value == "" {
		return []string{}, nil
	}

	// Split by comma and trim
	parts := strings.Split(value, ",")
	domains := make([]string, 0)
	for _, p := range parts {
		trimmed := strings.TrimSpace(strings.ToLower(p))
		if trimmed != "" {
			domains = append(domains, trimmed)
		}
	}
	return domains, nil
}

// SetAllowedDomains sets the list of allowed email domains
func (r *SettingsRepository) SetAllowedDomains(domains []string) error {
	// Normalize and join
	normalized := make([]string, 0)
	for _, d := range domains {
		trimmed := strings.TrimSpace(strings.ToLower(d))
		if trimmed != "" {
			normalized = append(normalized, trimmed)
		}
	}
	return r.Set("allowed_domains", strings.Join(normalized, ","))
}

// IsInviteOnly returns whether invite-only mode is enabled
func (r *SettingsRepository) IsInviteOnly() (bool, error) {
	value, err := r.Get("invite_only")
	if err != nil {
		return false, err
	}
	return value == "true", nil
}

// SetInviteOnly sets invite-only mode
func (r *SettingsRepository) SetInviteOnly(enabled bool) error {
	value := "false"
	if enabled {
		value = "true"
	}
	return r.Set("invite_only", value)
}

// GetAll returns all settings as a map
func (r *SettingsRepository) GetAll() (map[string]string, error) {
	rows, err := db.Query(`SELECT key, value FROM settings`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	settings := make(map[string]string)
	for rows.Next() {
		var key, value string
		if err := rows.Scan(&key, &value); err != nil {
			return nil, err
		}
		settings[key] = value
	}
	return settings, rows.Err()
}
