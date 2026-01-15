package kubeconfig

import (
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"strings"

	"github.com/gin-gonic/gin"
	"gopkg.in/yaml.v3"
	"kubey/api/internal/auth"
	"kubey/api/internal/crypto"
	"kubey/api/internal/database"
	"kubey/api/internal/services/license"
)

// Handler handles kubeconfig-related HTTP requests
type Handler struct {
	repo           *database.KubeconfigRepository
	encryptionKey  []byte
	licenseService *license.Service
}

// NewHandler creates a new kubeconfig handler
func NewHandler(encryptionKey []byte, licenseService *license.Service) *Handler {
	return &Handler{
		repo:           database.NewKubeconfigRepository(),
		encryptionKey:  encryptionKey,
		licenseService: licenseService,
	}
}

// UploadRequest represents a kubeconfig upload request
type UploadRequest struct {
	Name    string `json:"name" binding:"required"`
	Content string `json:"content" binding:"required"`
}

// ValidateRequest represents a kubeconfig validation request
type ValidateRequest struct {
	Content string `json:"content" binding:"required"`
}

// ValidateResponse represents a kubeconfig validation response
type ValidateResponse struct {
	Valid    bool     `json:"valid"`
	Contexts []string `json:"contexts,omitempty"`
	Errors   []string `json:"errors,omitempty"`
}

// KubeconfigInfo represents basic info extracted from a kubeconfig
type KubeconfigInfo struct {
	Contexts       []string `json:"contexts"`
	CurrentContext string   `json:"currentContext"`
	Clusters       []string `json:"clusters"`
}

// List returns all kubeconfigs for the current user
func (h *Handler) List(c *gin.Context) {
	userID := auth.GetUserID(c)
	if userID == "" {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
		return
	}

	metas, err := h.repo.ListMetaByUser(userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to list kubeconfigs"})
		return
	}

	if metas == nil {
		metas = []*database.KubeconfigMeta{}
	}

	c.JSON(http.StatusOK, metas)
}

// Upload handles kubeconfig upload (both file and pasted content)
func (h *Handler) Upload(c *gin.Context) {
	userID := auth.GetUserID(c)
	if userID == "" {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
		return
	}

	// Check cluster limit before allowing upload
	if h.licenseService != nil {
		currentCount := h.getCurrentClusterCount(userID)
		limit := h.licenseService.GetClusterLimit()
		if limit >= 0 && currentCount >= limit {
			c.JSON(http.StatusForbidden, gin.H{
				"error":           fmt.Sprintf("Cluster limit reached (%d/%d)", currentCount, limit),
				"currentClusters": currentCount,
				"maxClusters":     limit,
				"currentTier":     h.licenseService.GetTier(),
				"upgradeUrl":      "https://kubey.app/pricing",
			})
			return
		}
	}

	var content string
	var name string

	// Check content type
	contentType := c.GetHeader("Content-Type")

	if strings.Contains(contentType, "multipart/form-data") {
		// File upload
		file, header, err := c.Request.FormFile("file")
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "no file provided"})
			return
		}
		defer file.Close()

		data, err := io.ReadAll(file)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "failed to read file"})
			return
		}
		content = string(data)
		name = c.PostForm("name")
		if name == "" {
			name = header.Filename
		}
	} else {
		// JSON body with pasted content
		var req UploadRequest
		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "invalid request"})
			return
		}
		content = req.Content
		name = req.Name
	}

	// Validate the kubeconfig
	info, errs := validateKubeconfig(content)
	if len(errs) > 0 {
		c.JSON(http.StatusBadRequest, gin.H{
			"error":  "invalid kubeconfig",
			"errors": errs,
		})
		return
	}

	// Encrypt the content
	encrypted, nonce, err := crypto.Encrypt([]byte(content), h.encryptionKey)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to encrypt kubeconfig"})
		return
	}

	// Store contexts as JSON
	contextsJSON, _ := json.Marshal(info.Contexts)

	// Create kubeconfig record
	kc := &database.Kubeconfig{
		UserID:           userID,
		Name:             name,
		EncryptedContent: encrypted,
		Nonce:            nonce,
		Contexts:         string(contextsJSON),
		IsActive:         true,
	}

	if err := h.repo.Create(kc); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to save kubeconfig"})
		return
	}

	c.JSON(http.StatusCreated, database.KubeconfigMeta{
		ID:        kc.ID,
		Name:      kc.Name,
		Contexts:  info.Contexts,
		IsActive:  kc.IsActive,
		CreatedAt: kc.CreatedAt,
		UpdatedAt: kc.UpdatedAt,
	})
}

// Validate validates a kubeconfig without storing it
func (h *Handler) Validate(c *gin.Context) {
	var req ValidateRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid request"})
		return
	}

	info, errs := validateKubeconfig(req.Content)

	response := ValidateResponse{
		Valid:    len(errs) == 0,
		Contexts: info.Contexts,
		Errors:   errs,
	}

	c.JSON(http.StatusOK, response)
}

// Delete deletes a kubeconfig
func (h *Handler) Delete(c *gin.Context) {
	userID := auth.GetUserID(c)
	if userID == "" {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
		return
	}

	id := c.Param("id")
	if id == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "missing id"})
		return
	}

	if err := h.repo.Delete(id, userID); err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "kubeconfig not found"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "deleted"})
}

// Activate activates a kubeconfig
func (h *Handler) Activate(c *gin.Context) {
	user := auth.GetUser(c)
	if user == nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
		return
	}

	id := c.Param("id")
	if id == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "missing id"})
		return
	}

	var err error
	if user.Role == "admin" {
		// Admin can activate any kubeconfig (including system-mounted)
		err = h.repo.SetActiveAdmin(id, true)
	} else {
		// Regular users can only activate their own
		err = h.repo.SetActive(id, user.ID, true)
	}

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to activate"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "activated"})
}

// Deactivate deactivates a kubeconfig
func (h *Handler) Deactivate(c *gin.Context) {
	user := auth.GetUser(c)
	if user == nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
		return
	}

	id := c.Param("id")
	if id == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "missing id"})
		return
	}

	var err error
	if user.Role == "admin" {
		// Admin can deactivate any kubeconfig (including system-mounted)
		err = h.repo.SetActiveAdmin(id, false)
	} else {
		// Regular users can only deactivate their own
		err = h.repo.SetActive(id, user.ID, false)
	}

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to deactivate"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "deactivated"})
}

// kubeconfig represents the structure of a kubeconfig file
type kubeconfig struct {
	APIVersion     string `yaml:"apiVersion"`
	Kind           string `yaml:"kind"`
	CurrentContext string `yaml:"current-context"`
	Clusters       []struct {
		Name    string `yaml:"name"`
		Cluster struct {
			Server string `yaml:"server"`
		} `yaml:"cluster"`
	} `yaml:"clusters"`
	Contexts []struct {
		Name    string `yaml:"name"`
		Context struct {
			Cluster string `yaml:"cluster"`
			User    string `yaml:"user"`
		} `yaml:"context"`
	} `yaml:"contexts"`
	Users []struct {
		Name string `yaml:"name"`
	} `yaml:"users"`
}

// validateKubeconfig validates a kubeconfig and extracts info
func validateKubeconfig(content string) (*KubeconfigInfo, []string) {
	var errors []string
	info := &KubeconfigInfo{
		Contexts: []string{},
		Clusters: []string{},
	}

	// Try to parse as YAML
	var kc kubeconfig
	if err := yaml.Unmarshal([]byte(content), &kc); err != nil {
		errors = append(errors, "Invalid YAML: "+err.Error())
		return info, errors
	}

	// Basic validation
	if kc.APIVersion == "" {
		errors = append(errors, "Missing apiVersion")
	}
	if kc.Kind != "" && kc.Kind != "Config" {
		errors = append(errors, "Invalid kind: expected 'Config'")
	}

	// Extract contexts
	for _, ctx := range kc.Contexts {
		if ctx.Name != "" {
			info.Contexts = append(info.Contexts, ctx.Name)
		}
	}

	// Extract clusters
	for _, cluster := range kc.Clusters {
		if cluster.Name != "" {
			info.Clusters = append(info.Clusters, cluster.Name)
		}
	}

	info.CurrentContext = kc.CurrentContext

	// Validate we have at least one context
	if len(info.Contexts) == 0 {
		errors = append(errors, "No contexts defined")
	}

	// Validate we have at least one cluster
	if len(kc.Clusters) == 0 {
		errors = append(errors, "No clusters defined")
	}

	// Validate we have at least one user
	if len(kc.Users) == 0 {
		errors = append(errors, "No users defined")
	}

	return info, errors
}

// GetDecryptedContent returns the decrypted content of a kubeconfig
// This is used internally by the cluster manager
func (h *Handler) GetDecryptedContent(id, userID string) (string, error) {
	kc, err := h.repo.GetByIDAndUser(id, userID)
	if err != nil {
		return "", err
	}
	if kc == nil {
		return "", nil
	}

	plaintext, err := crypto.Decrypt(kc.EncryptedContent, kc.Nonce, h.encryptionKey)
	if err != nil {
		return "", err
	}

	return string(plaintext), nil
}

// GetAllDecryptedForUser returns all decrypted kubeconfigs for a user
func (h *Handler) GetAllDecryptedForUser(userID string) (map[string]string, error) {
	kubeconfigs, err := h.repo.ListActiveByUser(userID)
	if err != nil {
		return nil, err
	}

	result := make(map[string]string)
	for _, kc := range kubeconfigs {
		plaintext, err := crypto.Decrypt(kc.EncryptedContent, kc.Nonce, h.encryptionKey)
		if err != nil {
			continue // Skip this one
		}
		result[kc.ID] = string(plaintext)
	}

	return result, nil
}

// getCurrentClusterCount returns the number of active kubeconfigs for a user
func (h *Handler) getCurrentClusterCount(userID string) int {
	metas, err := h.repo.ListMetaByUser(userID)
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
