package admin

import (
	"encoding/json"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"kubey/api/internal/auth"
	"kubey/api/internal/database"
)

// Handler handles admin-related HTTP requests
type Handler struct {
	authService    *auth.Service
	userRepo       *database.UserRepository
	kubeconfigRepo *database.KubeconfigRepository
	settingsRepo   *database.SettingsRepository
}

// NewHandler creates a new admin handler
func NewHandler(authService *auth.Service) *Handler {
	return &Handler{
		authService:    authService,
		userRepo:       authService.GetUserRepository(),
		kubeconfigRepo: database.NewKubeconfigRepository(),
		settingsRepo:   authService.GetSettingsRepository(),
	}
}

// UserResponse represents a user in the admin panel
type UserResponse struct {
	ID        string  `json:"id"`
	Email     string  `json:"email"`
	Name      string  `json:"name"`
	AvatarURL string  `json:"avatarUrl,omitempty"`
	Provider  string  `json:"provider"`
	Role      string  `json:"role"`
	IsEnabled bool    `json:"isEnabled"`
	CreatedAt string  `json:"createdAt"`
	LastLogin *string `json:"lastLogin,omitempty"`
}

// ListUsers returns all users (GET /api/admin/users)
func (h *Handler) ListUsers(c *gin.Context) {
	users, err := h.userRepo.ListAll()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to list users"})
		return
	}

	response := make([]UserResponse, 0, len(users))
	for _, u := range users {
		// Skip the local user in multi-user mode
		if u.ID == "local" {
			continue
		}

		userResp := UserResponse{
			ID:        u.ID,
			Email:     u.Email,
			Name:      u.Name,
			AvatarURL: u.AvatarURL,
			Provider:  u.Provider,
			Role:      u.Role,
			IsEnabled: u.IsEnabled,
			CreatedAt: u.CreatedAt.Format("2006-01-02T15:04:05Z"),
		}
		if u.LastLogin != nil {
			lastLogin := u.LastLogin.Format("2006-01-02T15:04:05Z")
			userResp.LastLogin = &lastLogin
		}
		response = append(response, userResp)
	}

	c.JSON(http.StatusOK, gin.H{"users": response})
}

// CreateUserRequest represents the request to create a new local user
type CreateUserRequest struct {
	Email    string `json:"email" binding:"required,email"`
	Name     string `json:"name" binding:"required,min=1"`
	Password string `json:"password" binding:"required,min=6"`
	Role     string `json:"role" binding:"required,oneof=admin user"`
}

// CreateUser creates a new local user (POST /api/admin/users)
func (h *Handler) CreateUser(c *gin.Context) {
	var req CreateUserRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid request: email, name, password (min 6 chars), and role (admin/user) required"})
		return
	}

	// Create the user
	user, err := h.authService.CreateLocalUser(req.Email, req.Name, req.Password, req.Role)
	if err != nil {
		if err == auth.ErrEmailExists {
			c.JSON(http.StatusConflict, gin.H{"error": "a user with this email already exists"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to create user"})
		return
	}

	c.JSON(http.StatusCreated, gin.H{
		"user": UserResponse{
			ID:        user.ID,
			Email:     user.Email,
			Name:      user.Name,
			AvatarURL: user.AvatarURL,
			Provider:  user.Provider,
			Role:      user.Role,
			IsEnabled: user.IsEnabled,
			CreatedAt: user.CreatedAt.Format("2006-01-02T15:04:05Z"),
		},
	})
}

// UpdateUserRequest represents the request to update a user
type UpdateUserRequest struct {
	Role      *string `json:"role,omitempty"`
	IsEnabled *bool   `json:"isEnabled,omitempty"`
}

// UpdateUser updates a user's role or enabled status (PATCH /api/admin/users/:id)
func (h *Handler) UpdateUser(c *gin.Context) {
	userID := c.Param("id")
	if userID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "user ID is required"})
		return
	}

	// Prevent modifying local user
	if userID == "local" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "cannot modify local user"})
		return
	}

	// Get current user making the request
	currentUser := auth.GetUser(c)
	if currentUser == nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
		return
	}

	// Prevent admin from disabling themselves
	if userID == currentUser.ID {
		c.JSON(http.StatusBadRequest, gin.H{"error": "cannot modify your own account"})
		return
	}

	var req UpdateUserRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid request body"})
		return
	}

	// Get the user to update
	user, err := h.userRepo.GetByID(userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to get user"})
		return
	}
	if user == nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "user not found"})
		return
	}

	// Update role if provided
	if req.Role != nil {
		if *req.Role != "admin" && *req.Role != "user" {
			c.JSON(http.StatusBadRequest, gin.H{"error": "invalid role (must be 'admin' or 'user')"})
			return
		}

		// Prevent removing the last admin
		if user.Role == "admin" && *req.Role == "user" {
			adminCount, err := h.userRepo.GetAdminCount()
			if err != nil {
				c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to check admin count"})
				return
			}
			if adminCount <= 1 {
				c.JSON(http.StatusBadRequest, gin.H{"error": "cannot remove the last admin"})
				return
			}
		}

		if err := h.userRepo.SetRole(userID, *req.Role); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to update role"})
			return
		}
		user.Role = *req.Role
	}

	// Update enabled status if provided
	if req.IsEnabled != nil {
		if err := h.userRepo.SetEnabled(userID, *req.IsEnabled); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to update enabled status"})
			return
		}
		user.IsEnabled = *req.IsEnabled
	}

	c.JSON(http.StatusOK, gin.H{
		"user": UserResponse{
			ID:        user.ID,
			Email:     user.Email,
			Name:      user.Name,
			AvatarURL: user.AvatarURL,
			Provider:  user.Provider,
			Role:      user.Role,
			IsEnabled: user.IsEnabled,
			CreatedAt: user.CreatedAt.Format("2006-01-02T15:04:05Z"),
		},
	})
}

// DeleteUser deletes a user (DELETE /api/admin/users/:id)
func (h *Handler) DeleteUser(c *gin.Context) {
	userID := c.Param("id")
	if userID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "user ID is required"})
		return
	}

	// Prevent deleting local user
	if userID == "local" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "cannot delete local user"})
		return
	}

	// Get current user making the request
	currentUser := auth.GetUser(c)
	if currentUser == nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
		return
	}

	// Prevent admin from deleting themselves
	if userID == currentUser.ID {
		c.JSON(http.StatusBadRequest, gin.H{"error": "cannot delete your own account"})
		return
	}

	// Get the user to delete
	user, err := h.userRepo.GetByID(userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to get user"})
		return
	}
	if user == nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "user not found"})
		return
	}

	// Prevent deleting the last admin
	if user.Role == "admin" {
		adminCount, err := h.userRepo.GetAdminCount()
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to check admin count"})
			return
		}
		if adminCount <= 1 {
			c.JSON(http.StatusBadRequest, gin.H{"error": "cannot delete the last admin"})
			return
		}
	}

	if err := h.userRepo.Delete(userID); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to delete user"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "user deleted successfully"})
}

// GetStats returns admin statistics (GET /api/admin/stats)
func (h *Handler) GetStats(c *gin.Context) {
	userCount, err := h.userRepo.CountUsers()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to count users"})
		return
	}

	adminCount, err := h.userRepo.GetAdminCount()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to count admins"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"stats": gin.H{
			"totalUsers": userCount,
			"adminUsers": adminCount,
		},
	})
}

// ClusterResponse represents a cluster in the admin panel
type ClusterResponse struct {
	ID        string   `json:"id"`
	Name      string   `json:"name"`
	UserID    string   `json:"userId"`
	Contexts  []string `json:"contexts"`
	IsActive  bool     `json:"isActive"`
	IsShared  bool     `json:"isShared"`
	AddedBy   string   `json:"addedBy,omitempty"`
	CreatedAt string   `json:"createdAt"`
}

// ListClusters returns all clusters (GET /api/admin/clusters)
func (h *Handler) ListClusters(c *gin.Context) {
	clusters, err := h.kubeconfigRepo.ListAll()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to list clusters"})
		return
	}

	response := make([]ClusterResponse, 0, len(clusters))
	for _, kc := range clusters {
		var contexts []string
		if kc.Contexts != "" {
			_ = json.Unmarshal([]byte(kc.Contexts), &contexts)
		}
		if contexts == nil {
			contexts = []string{}
		}

		response = append(response, ClusterResponse{
			ID:        kc.ID,
			Name:      kc.Name,
			UserID:    kc.UserID,
			Contexts:  contexts,
			IsActive:  kc.IsActive,
			IsShared:  kc.IsShared,
			AddedBy:   kc.AddedBy,
			CreatedAt: kc.CreatedAt.Format("2006-01-02T15:04:05Z"),
		})
	}

	c.JSON(http.StatusOK, gin.H{"clusters": response})
}

// UpdateClusterRequest represents the request to update a cluster
type UpdateClusterRequest struct {
	IsShared *bool `json:"isShared,omitempty"`
	IsActive *bool `json:"isActive,omitempty"`
}

// UpdateCluster updates a cluster's shared or active status (PATCH /api/admin/clusters/:id)
func (h *Handler) UpdateCluster(c *gin.Context) {
	clusterID := c.Param("id")
	if clusterID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "cluster ID is required"})
		return
	}

	var req UpdateClusterRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid request body"})
		return
	}

	// Get the cluster
	kc, err := h.kubeconfigRepo.GetByIDForAdmin(clusterID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to get cluster"})
		return
	}
	if kc == nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "cluster not found"})
		return
	}

	// Update shared status if provided
	if req.IsShared != nil {
		if err := h.kubeconfigRepo.SetShared(clusterID, *req.IsShared); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to update shared status"})
			return
		}
		kc.IsShared = *req.IsShared
	}

	// Update active status if provided
	if req.IsActive != nil {
		// Note: SetActive requires userID, but for admin we bypass this
		activeInt := 0
		if *req.IsActive {
			activeInt = 1
		}
		_, err := database.DB().Exec(`UPDATE kubeconfigs SET is_active = ?, updated_at = ? WHERE id = ?`, activeInt, time.Now(), clusterID)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to update active status"})
			return
		}
		kc.IsActive = *req.IsActive
	}

	var contexts []string
	if kc.Contexts != "" {
		_ = json.Unmarshal([]byte(kc.Contexts), &contexts)
	}
	if contexts == nil {
		contexts = []string{}
	}

	c.JSON(http.StatusOK, gin.H{
		"cluster": ClusterResponse{
			ID:        kc.ID,
			Name:      kc.Name,
			UserID:    kc.UserID,
			Contexts:  contexts,
			IsActive:  kc.IsActive,
			IsShared:  kc.IsShared,
			AddedBy:   kc.AddedBy,
			CreatedAt: kc.CreatedAt.Format("2006-01-02T15:04:05Z"),
		},
	})
}

// DeleteCluster deletes a cluster (DELETE /api/admin/clusters/:id)
func (h *Handler) DeleteCluster(c *gin.Context) {
	clusterID := c.Param("id")
	if clusterID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "cluster ID is required"})
		return
	}

	// Get the cluster to verify it exists
	kc, err := h.kubeconfigRepo.GetByIDForAdmin(clusterID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to get cluster"})
		return
	}
	if kc == nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "cluster not found"})
		return
	}

	if err := h.kubeconfigRepo.DeleteByID(clusterID); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to delete cluster"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "cluster deleted successfully"})
}

// SettingsResponse represents the settings in the admin panel
type SettingsResponse struct {
	AllowedDomains []string `json:"allowedDomains"`
	InviteOnly     bool     `json:"inviteOnly"`
}

// GetSettings returns the current settings (GET /api/admin/settings)
func (h *Handler) GetSettings(c *gin.Context) {
	allowedDomains, err := h.settingsRepo.GetAllowedDomains()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to get allowed domains"})
		return
	}

	inviteOnly, err := h.settingsRepo.IsInviteOnly()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to get invite-only setting"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"settings": SettingsResponse{
			AllowedDomains: allowedDomains,
			InviteOnly:     inviteOnly,
		},
	})
}

// UpdateSettingsRequest represents the request to update settings
type UpdateSettingsRequest struct {
	AllowedDomains *[]string `json:"allowedDomains,omitempty"`
	InviteOnly     *bool     `json:"inviteOnly,omitempty"`
}

// UpdateSettings updates the settings (PATCH /api/admin/settings)
func (h *Handler) UpdateSettings(c *gin.Context) {
	var req UpdateSettingsRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid request body"})
		return
	}

	// Update allowed domains if provided
	if req.AllowedDomains != nil {
		if err := h.settingsRepo.SetAllowedDomains(*req.AllowedDomains); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to update allowed domains"})
			return
		}
	}

	// Update invite-only if provided
	if req.InviteOnly != nil {
		if err := h.settingsRepo.SetInviteOnly(*req.InviteOnly); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to update invite-only setting"})
			return
		}
	}

	// Return updated settings
	allowedDomains, _ := h.settingsRepo.GetAllowedDomains()
	inviteOnly, _ := h.settingsRepo.IsInviteOnly()

	c.JSON(http.StatusOK, gin.H{
		"settings": SettingsResponse{
			AllowedDomains: allowedDomains,
			InviteOnly:     inviteOnly,
		},
	})
}
