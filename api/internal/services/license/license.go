package license

import (
	"crypto/rsa"
	"crypto/x509"
	"encoding/base64"
	"encoding/json"
	"encoding/pem"
	"log"
	"strings"
	"sync"
	"time"

	"github.com/golang-jwt/jwt/v5"
	"kubey/api/internal/config"
	"kubey/api/internal/database"
)

// RSA Public Key for license verification (RS256)
// This is the PUBLIC key - safe to embed in the binary
// The PRIVATE key is kept separately and used only for license generation
//
// Generate keypair:
//   openssl genrsa -out license_private.pem 2048
//   openssl rsa -in license_private.pem -pubout -out license_public.pem
const licensePublicKeyPEM = `-----BEGIN PUBLIC KEY-----
MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAxaxcPLjSdduHQ0urd1NL
R0PXTZ3y04KGcgO171m7+DJ+Aw0K9NMm56VbNrsov+2fvyBHCulFwX+qhg1WLXkZ
Uh37u5FXzZKQo+5r7JuMn3sKMTmBdADIT1uKyYKRQ1vbJxNCb/MfWUx+1d996IqO
yVdHn5TVydbVrXX3PfAGCfVuwcpy5/L1EG6S/g9egjVIWUkWiwBiyZNtclMYe0CJ
OGRoGsMg67U5PJNjRsAMVGD/iwK2MRVsLqWIyLqV6pgalGqS8SEVY0nQbRlRHnX/
UbFn4eV73u2WoCS9sjEYK8K/8gxcnDlrxR9wDzekcsDnarEgYOSIN2myadiUq4DG
3wIDAQAB
-----END PUBLIC KEY-----`

var licensePublicKey *rsa.PublicKey

func init() {
	block, _ := pem.Decode([]byte(licensePublicKeyPEM))
	if block == nil {
		log.Fatal("[License] Failed to parse PEM block containing the public key")
	}

	pub, err := x509.ParsePKIXPublicKey(block.Bytes)
	if err != nil {
		log.Fatalf("[License] Failed to parse public key: %v", err)
	}

	var ok bool
	licensePublicKey, ok = pub.(*rsa.PublicKey)
	if !ok {
		log.Fatal("[License] Not an RSA public key")
	}
}

// LicenseClaims represents the JWT claims in a license key
type LicenseClaims struct {
	jwt.RegisteredClaims
	Tier      string   `json:"tier"`
	Features  []string `json:"features,omitempty"`
	MaxClust  int      `json:"max_clusters,omitempty"`
	LicenseID string   `json:"lid,omitempty"`
}

// legacyLicenseClaims is for parsing legacy base64 JSON licenses (unsigned)
type legacyLicenseClaims struct {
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
	// Check for JWT format (contains dots)
	if strings.Count(key, ".") == 2 {
		return s.parseJWTLicense(key)
	}

	// Simple license format for development: KUBEY-TIER-EXPIRY
	if strings.HasPrefix(key, "KUBEY-") {
		return s.parseSimpleLicense(key)
	}

	// Legacy: Try to parse as base64 JSON (unsigned, for backwards compatibility)
	return s.parseEncodedLicense(key)
}

// parseJWTLicense parses and validates a JWT license with RS256 signature
func (s *Service) parseJWTLicense(tokenString string) (*database.License, error) {
	token, err := jwt.ParseWithClaims(tokenString, &LicenseClaims{}, func(token *jwt.Token) (interface{}, error) {
		// Validate the signing method is RS256
		if _, ok := token.Method.(*jwt.SigningMethodRSA); !ok {
			return nil, ErrInvalidLicenseFormat
		}
		return licensePublicKey, nil
	})

	if err != nil {
		log.Printf("[License] JWT parse error: %v", err)
		return nil, ErrInvalidLicenseFormat
	}

	claims, ok := token.Claims.(*LicenseClaims)
	if !ok || !token.Valid {
		return nil, ErrInvalidLicenseFormat
	}

	// Check expiration
	if claims.ExpiresAt != nil && claims.ExpiresAt.Before(time.Now()) {
		license := s.getFreeLicense()
		license.Message = "License expired"
		return license, nil
	}

	// Validate tier
	if !isValidTier(claims.Tier) {
		return nil, ErrInvalidTier
	}

	// Use claims values or defaults for tier
	maxClusters := claims.MaxClust
	if maxClusters == 0 {
		maxClusters = getMaxClustersForTier(claims.Tier)
	}

	features := claims.Features
	if len(features) == 0 {
		features = getFeaturesForTier(claims.Tier)
	}

	var expiresAt time.Time
	if claims.ExpiresAt != nil {
		expiresAt = claims.ExpiresAt.Time
	}

	return &database.License{
		Tier:        claims.Tier,
		MaxClusters: maxClusters,
		Features:    features,
		ExpiresAt:   expiresAt,
		IsValid:     true,
		Message:     "",
	}, nil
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

	var claims legacyLicenseClaims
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

	// Log warning about unsigned license
	log.Println("[License] Warning: Using unsigned legacy license format. Consider upgrading to JWT.")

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
	return tier == database.TierPro || tier == database.TierHosted || tier == database.TierEnterprise
}

// GetLicenseInfo returns full license info including current usage
func (s *Service) GetLicenseInfo(currentClusters int) *database.LicenseInfo {
	license := s.GetLicense()
	return &database.LicenseInfo{
		License:         *license,
		CurrentClusters: currentClusters,
	}
}

// UpdateLicenseKey validates and updates the license key at runtime
// Returns the new license info and any validation error
func (s *Service) UpdateLicenseKey(key string) (*database.License, error) {
	// Empty key means reset to free tier
	if key == "" {
		s.mu.Lock()
		s.config.LicenseKey = ""
		s.license = s.getFreeLicense()
		s.mu.Unlock()
		log.Println("[License] License key cleared, reset to free tier")
		return s.license, nil
	}

	// Validate the new key first (without locking)
	newLicense, err := s.validateLicenseKey(key)
	if err != nil {
		return nil, err
	}

	// Update the cached license
	s.mu.Lock()
	s.config.LicenseKey = key
	s.license = newLicense
	s.mu.Unlock()

	log.Printf("[License] License key updated: %s tier (expires: %s)", newLicense.Tier, newLicense.ExpiresAt.Format("2006-01-02"))
	return newLicense, nil
}

// Helper functions

func isValidTier(tier string) bool {
	switch tier {
	case database.TierFree, database.TierPro, database.TierHosted, database.TierEnterprise:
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
	case database.TierHosted:
		return -1 // Unlimited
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
	case database.TierHosted:
		return []string{database.FeatureOAuth, database.FeatureAdminPanel}
	case database.TierEnterprise:
		return []string{database.FeatureOAuth, database.FeatureAdminPanel, database.FeatureSSO, database.FeatureAudit}
	default:
		return []string{}
	}
}

