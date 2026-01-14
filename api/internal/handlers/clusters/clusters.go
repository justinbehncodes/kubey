package clusters

import (
	"net/http"
	"sort"
	"strconv"

	"kubey/api/internal/database"
	"kubey/api/internal/models"
	"kubey/api/internal/services/kubernetes"
	"kubey/api/internal/services/license"

	"github.com/gin-gonic/gin"
)

// Handler handles cluster-related HTTP requests
type Handler struct {
	licenseService *license.Service
}

// NewHandler creates a new clusters handler
func NewHandler(licenseService *license.Service) *Handler {
	return &Handler{
		licenseService: licenseService,
	}
}

// GetClusters returns all active clusters (with license limit applied)
func (h *Handler) GetClusters(c *gin.Context) {
	clusters, err := kubernetes.GetClusters()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": err.Error(),
		})
		return
	}

	// Get active contexts from database to filter results
	activeContexts, err := getActiveContextsFromDB()
	if err != nil {
		// If we can't get DB info, apply limit to all clusters
		clusters = h.applyClusterLimit(clusters)
		c.JSON(http.StatusOK, clusters)
		return
	}

	// Filter clusters to only include active ones
	activeClusters := make([]models.KubeCluster, 0)
	for _, cluster := range clusters {
		if activeContexts[cluster.Name] {
			activeClusters = append(activeClusters, cluster)
		}
	}

	// Apply cluster limit based on license
	activeClusters = h.applyClusterLimit(activeClusters)

	c.JSON(http.StatusOK, activeClusters)
}

// applyClusterLimit limits the number of clusters based on license
// Online clusters are shown first, then offline clusters, total respects the limit
// Clusters are sorted alphabetically to ensure consistent ordering
func (h *Handler) applyClusterLimit(clusters []models.KubeCluster) []models.KubeCluster {
	if h.licenseService == nil {
		return clusters
	}

	limit := h.licenseService.GetClusterLimit()
	if limit < 0 {
		// Unlimited
		return clusters
	}

	// Separate online and offline clusters
	var onlineClusters []models.KubeCluster
	var offlineClusters []models.KubeCluster

	for _, cluster := range clusters {
		if cluster.Status.Ready {
			onlineClusters = append(onlineClusters, cluster)
		} else {
			offlineClusters = append(offlineClusters, cluster)
		}
	}

	// Sort alphabetically for consistent ordering
	sort.Slice(onlineClusters, func(i, j int) bool {
		return onlineClusters[i].Name < onlineClusters[j].Name
	})
	sort.Slice(offlineClusters, func(i, j int) bool {
		return offlineClusters[i].Name < offlineClusters[j].Name
	})

	// Build result: online first, then offline, up to the limit
	result := make([]models.KubeCluster, 0, limit)

	// Add online clusters first
	for _, c := range onlineClusters {
		if len(result) >= limit {
			break
		}
		result = append(result, c)
	}

	// Add offline clusters if there's room
	for _, c := range offlineClusters {
		if len(result) >= limit {
			break
		}
		result = append(result, c)
	}

	return result
}

// contextInfo holds database info about a context
type contextInfo struct {
	dbID     string
	isActive bool
}

// getContextInfoFromDB returns a map of context names to their database info
func getContextInfoFromDB() (map[string]contextInfo, error) {
	repo := database.NewKubeconfigRepository()
	kubeconfigs, err := repo.ListAll()
	if err != nil {
		return nil, err
	}

	contexts := make(map[string]contextInfo)
	for _, kc := range kubeconfigs {
		// The cluster name in the API matches the context name stored in the kubeconfig
		contexts[kc.Name] = contextInfo{
			dbID:     kc.ID,
			isActive: kc.IsActive,
		}
	}

	return contexts, nil
}

// getActiveContextsFromDB returns a map of context names that are active in the database (legacy helper)
func getActiveContextsFromDB() (map[string]bool, error) {
	info, err := getContextInfoFromDB()
	if err != nil {
		return nil, err
	}

	activeContexts := make(map[string]bool)
	for name, ctx := range info {
		if ctx.isActive {
			activeContexts[name] = true
		}
	}

	return activeContexts, nil
}

// GetCluster returns a specific cluster by ID
func GetCluster(c *gin.Context) {
	clusterID := c.Param("id")

	cluster, err := kubernetes.GetCluster(clusterID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": err.Error(),
		})
		return
	}

	if cluster == nil {
		c.JSON(http.StatusNotFound, gin.H{
			"error": "Cluster not found",
		})
		return
	}

	c.JSON(http.StatusOK, cluster)
}

// GetClusterNodes returns nodes for a specific cluster
func GetClusterNodes(c *gin.Context) {
	clusterID := c.Param("id")

	nodes, err := kubernetes.GetClusterNodes(clusterID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, nodes)
}

// GetClusterPods returns pods for a specific cluster
func GetClusterPods(c *gin.Context) {
	clusterID := c.Param("id")

	pods, err := kubernetes.GetClusterPods(clusterID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, pods)
}

// GetClusterServices returns services for a specific cluster
func GetClusterServices(c *gin.Context) {
	clusterID := c.Param("id")

	services, err := kubernetes.GetClusterServices(clusterID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, services)
}

// GetClusterDeployments returns deployments for a specific cluster
func GetClusterDeployments(c *gin.Context) {
	clusterID := c.Param("id")

	deployments, err := kubernetes.GetClusterDeployments(clusterID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, deployments)
}

// GetClusterNamespaces returns namespaces for a specific cluster
func GetClusterNamespaces(c *gin.Context) {
	clusterID := c.Param("id")

	namespaces, err := kubernetes.GetClusterNamespaces(clusterID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, namespaces)
}

// GetPodLogs returns logs for a specific pod
func GetPodLogs(c *gin.Context) {
	clusterID := c.Param("id")
	namespace := c.Param("namespace")
	podName := c.Param("podName")
	container := c.Query("container")

	// Parse tail lines (default 100)
	tailLines := int64(100)
	if tail := c.Query("tail"); tail != "" {
		if parsed, err := strconv.ParseInt(tail, 10, 64); err == nil && parsed > 0 {
			tailLines = parsed
		}
	}

	logs, err := kubernetes.GetPodLogs(clusterID, namespace, podName, container, tailLines)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"logs": logs,
	})
}

// GetDeploymentPods returns pods for a specific deployment
func GetDeploymentPods(c *gin.Context) {
	clusterID := c.Param("id")
	namespace := c.Param("namespace")
	deploymentName := c.Param("deploymentName")

	pods, err := kubernetes.GetDeploymentPods(clusterID, namespace, deploymentName)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, pods)
}

// GetSinglePod returns a single pod by namespace and name
func GetSinglePod(c *gin.Context) {
	clusterID := c.Param("id")
	namespace := c.Param("namespace")
	podName := c.Param("podName")

	pod, err := kubernetes.GetSinglePod(clusterID, namespace, podName)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, pod)
}

// GetSingleDeployment returns a single deployment by namespace and name
func GetSingleDeployment(c *gin.Context) {
	clusterID := c.Param("id")
	namespace := c.Param("namespace")
	deploymentName := c.Param("deploymentName")

	deployment, err := kubernetes.GetSingleDeployment(clusterID, namespace, deploymentName)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, deployment)
}

// GetPodEvents returns events for a specific pod
func GetPodEvents(c *gin.Context) {
	clusterID := c.Param("id")
	namespace := c.Param("namespace")
	podName := c.Param("podName")

	events, err := kubernetes.GetPodEvents(clusterID, namespace, podName)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"events": events,
	})
}

// GetNodeEvents returns events for a specific node
func GetNodeEvents(c *gin.Context) {
	clusterID := c.Param("id")
	nodeName := c.Param("nodeName")

	events, err := kubernetes.GetNodeEvents(clusterID, nodeName)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"events": events,
	})
}

// GetDeploymentEvents returns events for a specific deployment
func GetDeploymentEvents(c *gin.Context) {
	clusterID := c.Param("id")
	namespace := c.Param("namespace")
	deploymentName := c.Param("deploymentName")

	events, err := kubernetes.GetDeploymentEvents(clusterID, namespace, deploymentName)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"events": events,
	})
}

// GetNamespaceEvents returns all events in a namespace
func GetNamespaceEvents(c *gin.Context) {
	clusterID := c.Param("id")
	namespace := c.Param("namespace")

	events, err := kubernetes.GetNamespaceEvents(clusterID, namespace)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"events": events,
	})
}

// ClusterManagementInfo represents a cluster for management purposes
type ClusterManagementInfo struct {
	Name        string `json:"name"`
	ID          string `json:"id"`
	IsEnabled   bool   `json:"isEnabled"`   // User's preference (marked active in DB)
	IsDisplayed bool   `json:"isDisplayed"` // Actually shown on home page (within limit)
	IsOnline    bool   `json:"isOnline"`
	Provider    string `json:"provider,omitempty"`
}

// GetClustersManagement returns ALL available clusters with their enabled/displayed status
// Shows which clusters are enabled by user AND which are actually displayed (within license limit)
func (h *Handler) GetClustersManagement(c *gin.Context) {
	// Get all clusters from kubernetes service (no limit applied)
	clusters, err := kubernetes.GetClusters()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": err.Error(),
		})
		return
	}

	// Get context info from database (includes database ID for activate/deactivate)
	contextInfo, _ := getContextInfoFromDB()

	// Get license limit info
	limit := -1
	if h.licenseService != nil {
		limit = h.licenseService.GetClusterLimit()
	}

	// Determine which clusters are actually displayed (same logic as GetClusters)
	// Online clusters first, then offline, up to the limit
	displayedContexts := make(map[string]bool)
	displayedCount := 0

	// Separate enabled clusters into online and offline, sorted alphabetically for consistent ordering
	var enabledOnline []string
	var enabledOffline []string
	for _, cluster := range clusters {
		info, exists := contextInfo[cluster.Name]
		if exists && info.isActive {
			if cluster.Status.Ready {
				enabledOnline = append(enabledOnline, cluster.Name)
			} else {
				enabledOffline = append(enabledOffline, cluster.Name)
			}
		}
	}

	// Sort for consistent ordering (alphabetical)
	sort.Strings(enabledOnline)
	sort.Strings(enabledOffline)

	// Apply limit to total clusters (online first, then offline)
	// Add online clusters first
	for _, name := range enabledOnline {
		if limit >= 0 && displayedCount >= limit {
			break
		}
		displayedContexts[name] = true
		displayedCount++
	}

	// Add offline clusters if there's room
	for _, name := range enabledOffline {
		if limit >= 0 && displayedCount >= limit {
			break
		}
		displayedContexts[name] = true
		displayedCount++
	}

	// Calculate over-limit count (total enabled - displayed)
	totalEnabled := len(enabledOnline) + len(enabledOffline)
	overLimitCount := totalEnabled - displayedCount
	if overLimitCount < 0 {
		overLimitCount = 0
	}

	// Build response with all clusters (using database ID for activate/deactivate)
	response := make([]ClusterManagementInfo, 0, len(clusters))
	for _, cluster := range clusters {
		info := contextInfo[cluster.Name]
		// Use database ID if available, otherwise fall back to cluster ID
		dbID := cluster.ID
		if info.dbID != "" {
			dbID = info.dbID
		}
		response = append(response, ClusterManagementInfo{
			Name:        cluster.Name,
			ID:          dbID,
			IsEnabled:   info.isActive,
			IsDisplayed: displayedContexts[cluster.Name],
			IsOnline:    cluster.Status.Ready,
			Provider:    cluster.Provider,
		})
	}

	c.JSON(http.StatusOK, gin.H{
		"clusters":       response,
		"limit":          limit,
		"displayedCount": displayedCount,   // Total clusters actually shown
		"enabledCount":   totalEnabled,     // Total clusters user wants enabled
		"overLimitCount": overLimitCount,   // Enabled but not shown due to limit
	})
}
