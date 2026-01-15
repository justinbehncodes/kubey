package insights

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"sort"
	"sync"
	"time"

	"kubey/api/internal/database"
	"kubey/api/internal/models"
	"kubey/api/internal/services/kubernetes"
	"kubey/api/internal/services/license"

	"github.com/gin-gonic/gin"
)

// Handler handles insights-related HTTP requests
type Handler struct {
	licenseService *license.Service
	cache          *models.InsightsSummary
	cacheMu        sync.RWMutex
	cacheTime      time.Time
	cacheTTL       time.Duration
	refreshing     bool
	refreshMu      sync.Mutex
}

// NewHandler creates a new insights handler
func NewHandler(licenseService *license.Service) *Handler {
	return &Handler{
		licenseService: licenseService,
		cacheTTL:       30 * time.Second,
	}
}

// getActiveClusterIDs returns a list of cluster IDs that are active in DB and within license limit
// This mirrors the logic in clusters.GetClusters to ensure consistency
func (h *Handler) getActiveClusterIDs() ([]string, error) {
	// Get all clusters from kubernetes service (same source as home page)
	clusters, err := kubernetes.GetClusters()
	if err != nil {
		return nil, err
	}

	// Get active contexts from database
	repo := database.NewKubeconfigRepository()
	kubeconfigs, err := repo.ListAll()
	if err != nil {
		// If we can't get DB info, just apply limit to all clusters
		return h.applyLimitToClusterIDs(clusters)
	}

	// Build map of active context names
	activeContexts := make(map[string]bool)
	for _, kc := range kubeconfigs {
		if kc.IsActive {
			activeContexts[kc.Name] = true
		}
	}

	// Filter clusters to only include active ones (same as home page)
	activeClusters := make([]models.KubeCluster, 0)
	for _, cluster := range clusters {
		if activeContexts[cluster.Name] {
			activeClusters = append(activeClusters, cluster)
		}
	}

	// Apply license limit
	return h.applyLimitToClusterIDs(activeClusters)
}

// applyLimitToClusterIDs applies the license limit to a list of clusters
// Online clusters first, then offline, total respects the limit
func (h *Handler) applyLimitToClusterIDs(clusters []models.KubeCluster) ([]string, error) {
	// Get license limit
	limit := -1
	if h.licenseService != nil {
		limit = h.licenseService.GetClusterLimit()
	}

	// If unlimited, return all
	if limit < 0 {
		result := make([]string, 0, len(clusters))
		for _, c := range clusters {
			result = append(result, c.ID)
		}
		return result, nil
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
	result := make([]string, 0, limit)

	// Add online clusters first
	for _, c := range onlineClusters {
		if len(result) >= limit {
			break
		}
		result = append(result, c.ID)
	}

	// Add offline clusters if there's room
	for _, c := range offlineClusters {
		if len(result) >= limit {
			break
		}
		result = append(result, c.ID)
	}

	return result, nil
}

// GetSummary returns aggregated health insights across active/licensed clusters (with caching)
func (h *Handler) GetSummary(c *gin.Context) {
	// Check cache first
	h.cacheMu.RLock()
	if h.cache != nil && time.Since(h.cacheTime) < h.cacheTTL {
		cached := h.cache
		h.cacheMu.RUnlock()
		c.JSON(http.StatusOK, cached)
		return
	}
	h.cacheMu.RUnlock()

	// Get filtered cluster IDs (active in DB + within license limit)
	clusterIDs, err := h.getActiveClusterIDs()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": err.Error(),
		})
		return
	}

	// Fetch fresh data for filtered clusters only
	summary, err := kubernetes.GetFilteredInsightsSummary(clusterIDs)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": err.Error(),
		})
		return
	}

	// Update cache
	h.cacheMu.Lock()
	h.cache = summary
	h.cacheTime = time.Now()
	h.cacheMu.Unlock()

	c.JSON(http.StatusOK, summary)
}

// StreamSummary streams insights cluster-by-cluster using Server-Sent Events
func (h *Handler) StreamSummary(c *gin.Context) {
	// Set SSE headers
	c.Header("Content-Type", "text/event-stream")
	c.Header("Cache-Control", "no-cache")
	c.Header("Connection", "keep-alive")
	c.Header("Access-Control-Allow-Origin", "*")

	// Create context with timeout
	ctx, cancel := context.WithTimeout(c.Request.Context(), 60*time.Second)
	defer cancel()

	// Get filtered cluster IDs (active in DB + within license limit)
	clusterIDs, err := h.getActiveClusterIDs()
	if err != nil {
		sendSSE(c, "error", map[string]string{"error": err.Error()})
		return
	}

	// Get total cluster count for progress
	clusterCount := kubernetes.GetFilteredClusterCount(clusterIDs)

	// Send initial event with cluster count
	sendSSE(c, "init", map[string]int{"totalClusters": clusterCount})

	// Track running totals
	var (
		totalIssues       int
		criticalCount     int
		questionableCount int
		healthyClusters   int
		clustersReceived  int
	)

	// Stream each cluster as it completes (using filtered cluster IDs)
	summary, err := kubernetes.StreamFilteredInsights(ctx, clusterIDs, func(insights models.ClusterInsights) {
		clustersReceived++
		totalIssues += insights.TotalIssues
		criticalCount += insights.CriticalCount
		questionableCount += insights.QuestionableCount
		if insights.TotalIssues == 0 && insights.IsOnline {
			healthyClusters++
		}

		// Send cluster data with running totals
		event := map[string]interface{}{
			"cluster":           insights,
			"progress":          clustersReceived,
			"totalClusters":     clusterCount,
			"runningTotals": map[string]int{
				"totalIssues":       totalIssues,
				"criticalCount":     criticalCount,
				"questionableCount": questionableCount,
				"healthyClusters":   healthyClusters,
			},
		}
		sendSSE(c, "cluster", event)
	})

	if err != nil {
		sendSSE(c, "error", map[string]string{"error": err.Error()})
		return
	}

	// Update cache with final result
	h.cacheMu.Lock()
	h.cache = summary
	h.cacheTime = time.Now()
	h.cacheMu.Unlock()

	// Send completion event
	sendSSE(c, "complete", summary)
}

// sendSSE sends a Server-Sent Event
func sendSSE(c *gin.Context, event string, data interface{}) {
	jsonData, err := json.Marshal(data)
	if err != nil {
		return
	}
	fmt.Fprintf(c.Writer, "event: %s\n", event)
	fmt.Fprintf(c.Writer, "data: %s\n\n", jsonData)
	c.Writer.Flush()
}
