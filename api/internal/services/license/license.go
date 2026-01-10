package license

import (
	"crypto/ed25519"
	"encoding/base64"
	"encoding/json"
	"log"
	"strings"
	"sync"
	"time"

	"kubey/api/internal/config"
	"kubey/api/internal/database"
)

// Public key for license verification (Ed25519)
// This is the PUBLIC key - safe to embed in the binary
// Generate a keypair with: openssl genpkey -algorithm Ed25519 -out private.pem
// Extract public key: openssl pkey -in private.pem -pubout -out public.pem
const licensePublicKey = "MCowBQYDK2VwAyEAKubeyPublicKeyPlaceholderForFutureUse123456="

// LicenseClaims represents the JWT-like claims in a license key
type LicenseClaims struct {
	Tier      string   `json:"tier"`
	Features  []string `json:"features"`
	MaxClust  int      `json:"max_clusters"`
	ExpiresAt int64    `json:"exp"`
	IssuedAt  int64    `json:"iat"`
	LicenseID string   `json:"lid,omitempty"`
}

// Service handles license validation and feature gating
type Service struct {
	config  *config.ApiConfig
	license *database.License
	mu      sync.RWMutex
}

// NewService creates a new license service
func NewService(cfg *config.ApiConfig) *Service {
	s := &Service{
		config: cfg,
	}

	// Validate license on startup
	s.validateAndCache()

	return s
}

// validateAndCache validates the license key and caches the result
func (s *Service) validateAndCache() {
	s.mu.Lock()
	defer s.mu.Unlock()

	if s.config.LicenseKey == "" {
		log.Println("[License] No license key provided, running in free tier")
		s.license = s.getFreeLicense()
		return
	}

	license, err := s.validateLicenseKey(s.config.LicenseKey)
	if err != nil {
		log.Printf("[License] Invalid license key: %v, running in free tier", err)
		s.license = s.getFreeLicense()
		s.license.Message = "Invalid license key"
		return
	}

	s.license = license
	log.Printf("[License] Valid %s license loaded (expires: %s)", license.Tier, license.ExpiresAt.Format("2006-01-02"))
}

// validateLicenseKey validates a license key and returns the license info
func (s *Service) validateLicenseKey(key string) (*database.License, error) {
	// For now, use a simple format: KUBEY-TIER-EXPIRY-SIGNATURE
	// In production, this would be a proper JWT with Ed25519 signature

	// Simple license format: base64(json) or prefixed format
	if strings.HasPrefix(key, "KUBEY-") {
		return s.parseSimpleLicense(key)
	}

	// Try to parse as base64 JSON
	return s.parseEncodedLicense(key)
}

// parseSimpleLicense parses a simple format license: KUBEY-TIER-YYYYMMDD-CHECKSUM
func (s *Service) parseSimpleLicense(key string) (*database.License, error) {
	parts := strings.Split(key, "-")
	if len(parts) < 3 {
		return nil, ErrInvalidLicenseFormat
	}

	tier := strings.ToLower(parts[1])

	// Validate tier
	if !isValidTier(tier) {
		return nil, ErrInvalidTier
	}

	// Parse expiry if present (YYYYMMDD format)
	var expiresAt time.Time
	if len(parts) >= 3 && len(parts[2]) == 8 {
		parsed, err := time.Parse("20060102", parts[2])
		if err == nil {
			expiresAt = parsed
		}
	}

	// If no valid expiry, default to 1 year from now (for dev/testing)
	if expiresAt.IsZero() {
		expiresAt = time.Now().AddDate(1, 0, 0)
	}

	// Check if expired
	if time.Now().After(expiresAt) {
		license := s.getFreeLicense()
		license.Message = "License expired"
		return license, nil
	}

	return &database.License{
		Tier:        tier,
		MaxClusters: getMaxClustersForTier(tier),
		Features:    getFeaturesForTier(tier),
		ExpiresAt:   expiresAt,
		IsValid:     true,
		Message:     "",
	}, nil
}

// parseEncodedLicense parses a base64-encoded JSON license
func (s *Service) parseEncodedLicense(key string) (*database.License, error) {
	decoded, err := base64.StdEncoding.DecodeString(key)
	if err != nil {
		// Try URL-safe base64
		decoded, err = base64.URLEncoding.DecodeString(key)
		if err != nil {
			return nil, ErrInvalidLicenseFormat
		}
	}

	var claims LicenseClaims
	if err := json.Unmarshal(decoded, &claims); err != nil {
		return nil, ErrInvalidLicenseFormat
	}

	// Check expiration
	expiresAt := time.Unix(claims.ExpiresAt, 0)
	if time.Now().After(expiresAt) {
		license := s.getFreeLicense()
		license.Message = "License expired"
		return license, nil
	}

	return &database.License{
		Tier:        claims.Tier,
		MaxClusters: claims.MaxClust,
		Features:    claims.Features,
		ExpiresAt:   expiresAt,
		IsValid:     true,
	}, nil
}

// getFreeLicense returns the default free tier license
func (s *Service) getFreeLicense() *database.License {
	return &database.License{
		Tier:        database.TierFree,
		MaxClusters: 6,
		Features:    []string{}, // No premium features
		IsValid:     true,
		Message:     "",
	}
}

// GetLicense returns the current license
func (s *Service) GetLicense() *database.License {
	s.mu.RLock()
	defer s.mu.RUnlock()

	if s.license == nil {
		return s.getFreeLicense()
	}
	return s.license
}

// GetTier returns the current license tier
func (s *Service) GetTier() string {
	return s.GetLicense().Tier
}

// IsFeatureEnabled checks if a feature is enabled in the current license
func (s *Service) IsFeatureEnabled(feature string) bool {
	license := s.GetLicense()

	for _, f := range license.Features {
		if f == feature {
			return true
		}
	}
	return false
}

// GetClusterLimit returns the max clusters allowed (-1 for unlimited)
func (s *Service) GetClusterLimit() int {
	return s.GetLicense().MaxClusters
}

// IsClusterLimitReached checks if the cluster limit has been reached
func (s *Service) IsClusterLimitReached(currentCount int) bool {
	limit := s.GetClusterLimit()
	if limit < 0 {
		return false // Unlimited
	}
	return currentCount >= limit
}

// CanAddCluster checks if another cluster can be added
func (s *Service) CanAddCluster(currentCount int) bool {
	return !s.IsClusterLimitReached(currentCount)
}

// IsPaidTier returns true if the current tier is a paid tier
func (s *Service) IsPaidTier() bool {
	tier := s.GetTier()
	return tier == database.TierPro || tier == database.TierManaged || tier == database.TierEnterprise
}

// GetLicenseInfo returns full license info including current usage
func (s *Service) GetLicenseInfo(currentClusters int) *database.LicenseInfo {
	license := s.GetLicense()
	return &database.LicenseInfo{
		License:         *license,
		CurrentClusters: currentClusters,
	}
}

// Helper functions

func isValidTier(tier string) bool {
	switch tier {
	case database.TierFree, database.TierPro, database.TierManaged, database.TierEnterprise:
		return true
	default:
		return false
	}
}

func getMaxClustersForTier(tier string) int {
	switch tier {
	case database.TierFree:
		return 6
	case database.TierPro:
		return -1 // Unlimited
	case database.TierManaged:
		return 10
	case database.TierEnterprise:
		return -1 // Unlimited
	default:
		return 6
	}
}

func getFeaturesForTier(tier string) []string {
	switch tier {
	case database.TierFree:
		return []string{}
	case database.TierPro:
		return []string{database.FeatureOAuth, database.FeatureAdminPanel}
	case database.TierManaged:
		return []string{database.FeatureOAuth, database.FeatureAdminPanel}
	case database.TierEnterprise:
		return []string{database.FeatureOAuth, database.FeatureAdminPanel, database.FeatureSSO, database.FeatureAudit}
	default:
		return []string{}
	}
}

// verifySignature verifies an Ed25519 signature (for future JWT-style licenses)
func verifySignature(message, signature []byte) bool {
	pubKeyBytes, err := base64.StdEncoding.DecodeString(licensePublicKey)
	if err != nil {
		return false
	}

	// Ed25519 public keys are 32 bytes
	if len(pubKeyBytes) != ed25519.PublicKeySize {
		return false
	}

	return ed25519.Verify(pubKeyBytes, message, signature)
}
