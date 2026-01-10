package auth

import (
	"fmt"
	"net/http"

	"github.com/gin-gonic/gin"
	"kubey/api/internal/database"
	"kubey/api/internal/services/license"
)

// LicenseMiddleware provides license-based feature gating
type LicenseMiddleware struct {
	licenseService *license.Service
}

// NewLicenseMiddleware creates a new license middleware
func NewLicenseMiddleware(licenseService *license.Service) *LicenseMiddleware {
	return &LicenseMiddleware{licenseService: licenseService}
}

// RequireFeature returns a middleware that requires a specific feature
func (m *LicenseMiddleware) RequireFeature(feature string) gin.HandlerFunc {
	return func(c *gin.Context) {
		if !m.licenseService.IsFeatureEnabled(feature) {
			tier := m.licenseService.GetTier()
			requiredTier := getRequiredTierForFeature(feature)

			c.AbortWithStatusJSON(http.StatusForbidden, gin.H{
				"error":        fmt.Sprintf("This feature requires a %s license", requiredTier),
				"feature":      feature,
				"currentTier":  tier,
				"requiredTier": requiredTier,
				"upgradeUrl":   "https://kubey.app/pricing",
			})
			return
		}
		c.Next()
	}
}

// RequirePaidTier returns a middleware that requires any paid tier
func (m *LicenseMiddleware) RequirePaidTier() gin.HandlerFunc {
	return func(c *gin.Context) {
		if !m.licenseService.IsPaidTier() {
			c.AbortWithStatusJSON(http.StatusForbidden, gin.H{
				"error":       "This feature requires a Pro, Managed, or Enterprise license",
				"currentTier": m.licenseService.GetTier(),
				"upgradeUrl":  "https://kubey.app/pricing",
			})
			return
		}
		c.Next()
	}
}

// CheckClusterLimit returns a middleware that checks cluster limits
func (m *LicenseMiddleware) CheckClusterLimit(getCurrentCount func() int) gin.HandlerFunc {
	return func(c *gin.Context) {
		currentCount := getCurrentCount()
		limit := m.licenseService.GetClusterLimit()

		if limit >= 0 && currentCount >= limit {
			c.AbortWithStatusJSON(http.StatusForbidden, gin.H{
				"error":           fmt.Sprintf("Cluster limit reached (%d/%d)", currentCount, limit),
				"currentClusters": currentCount,
				"maxClusters":     limit,
				"currentTier":     m.licenseService.GetTier(),
				"upgradeUrl":      "https://kubey.app/pricing",
			})
			return
		}
		c.Next()
	}
}

// GetLicenseService returns the license service (for handlers that need direct access)
func (m *LicenseMiddleware) GetLicenseService() *license.Service {
	return m.licenseService
}

// getRequiredTierForFeature returns the minimum tier required for a feature
func getRequiredTierForFeature(feature string) string {
	switch feature {
	case database.FeatureOAuth, database.FeatureAdminPanel:
		return "Pro"
	case database.FeatureSSO, database.FeatureAudit:
		return "Enterprise"
	default:
		return "Pro"
	}
}
