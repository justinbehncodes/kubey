package license

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"kubey/api/internal/database"
	"kubey/api/internal/services/license"
)

// Handler handles license-related HTTP requests
type Handler struct {
	licenseService *license.Service
	kubeconfigRepo *database.KubeconfigRepository
}

// NewHandler creates a new license handler
func NewHandler(licenseService *license.Service) *Handler {
	return &Handler{
		licenseService: licenseService,
		kubeconfigRepo: database.NewKubeconfigRepository(),
	}
}

// GetLicense returns the current license information
func (h *Handler) GetLicense(c *gin.Context) {
	// Get current cluster count
	currentClusters := h.getCurrentClusterCount()

	info := h.licenseService.GetLicenseInfo(currentClusters)

	c.JSON(http.StatusOK, info)
}

// GetFeatures returns the list of available features for the current license
func (h *Handler) GetFeatures(c *gin.Context) {
	license := h.licenseService.GetLicense()

	// Build a map of all features and their availability
	features := map[string]bool{
		database.FeatureOAuth:      h.licenseService.IsFeatureEnabled(database.FeatureOAuth),
		database.FeatureAdminPanel: h.licenseService.IsFeatureEnabled(database.FeatureAdminPanel),
		database.FeatureSSO:        h.licenseService.IsFeatureEnabled(database.FeatureSSO),
		database.FeatureAudit:      h.licenseService.IsFeatureEnabled(database.FeatureAudit),
	}

	c.JSON(http.StatusOK, gin.H{
		"tier":     license.Tier,
		"features": features,
	})
}

// CheckFeature checks if a specific feature is available
func (h *Handler) CheckFeature(c *gin.Context) {
	feature := c.Param("feature")
	if feature == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "feature parameter required"})
		return
	}

	available := h.licenseService.IsFeatureEnabled(feature)

	c.JSON(http.StatusOK, gin.H{
		"feature":   feature,
		"available": available,
		"tier":      h.licenseService.GetTier(),
	})
}

// getCurrentClusterCount returns the current number of clusters/contexts
func (h *Handler) getCurrentClusterCount() int {
	// Try to get from kubeconfig repository
	metas, err := h.kubeconfigRepo.ListAll()
	if err != nil {
		return 0
	}

	count := 0
	for _, meta := range metas {
		if meta.IsActive {
			count++
		}
	}
	return count
}

// UpdateLicenseRequest represents a license update request
type UpdateLicenseRequest struct {
	LicenseKey string `json:"licenseKey"`
}

// UpdateLicense updates the license key at runtime
func (h *Handler) UpdateLicense(c *gin.Context) {
	var req UpdateLicenseRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid request"})
		return
	}

	_, err := h.licenseService.UpdateLicenseKey(req.LicenseKey)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"error":   "invalid license key",
			"details": err.Error(),
		})
		return
	}

	currentClusters := h.getCurrentClusterCount()
	info := h.licenseService.GetLicenseInfo(currentClusters)

	c.JSON(http.StatusOK, gin.H{
		"message": "License updated successfully",
		"license": info,
	})
}
