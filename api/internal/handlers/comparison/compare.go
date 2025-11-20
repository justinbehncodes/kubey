package comparison

import (
	"context"
	"fmt"
	"log"
	"net/http"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"kubey/api/internal/services/comparison"
	"kubey/api/internal/services/kubernetes"
)

// Global cache instance
var deploymentCache *comparison.DeploymentCache

func init() {
	deploymentCache = comparison.NewDeploymentCache()
	log.Println("Deployment cache initialized")
}

// Default namespaces to exclude from comparison
var defaultExcludedNamespaces = []string{
	"kube-system",
	"kube-public",
	"kube-node-lease",
}

// CompareDeployments handles GET /api/compare/deployments
// Query parameters:
//   - clusters (required): comma-separated list of cluster names/context names
//   - exclude_namespaces (optional): comma-separated list of namespaces to exclude
//
// Example: /api/compare/deployments?clusters=dev,stage,prod&exclude_namespaces=kube-system
func CompareDeployments(c *gin.Context) {
	// Parse query parameters
	clustersParam := c.Query("clusters")
	excludeNamespacesParam := c.Query("exclude_namespaces")

	// Validate required parameters
	if clustersParam == "" {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "Missing required query parameter: clusters",
			"usage": "/api/compare/deployments?clusters=cluster1,cluster2,cluster3",
		})
		return
	}

	// Parse cluster list
	requestedClusters := parseCommaSeparated(clustersParam)
	if len(requestedClusters) < 2 {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "At least 2 clusters are required for comparison",
			"usage": "/api/compare/deployments?clusters=cluster1,cluster2",
		})
		return
	}

	// Parse namespace exclusions (use defaults if not specified)
	var excludeNamespaces []string
	if excludeNamespacesParam != "" {
		excludeNamespaces = parseCommaSeparated(excludeNamespacesParam)
	} else {
		excludeNamespaces = defaultExcludedNamespaces
	}

	log.Printf("[CompareDeployments] Comparing %d clusters: %v (excluding namespaces: %v)",
		len(requestedClusters), requestedClusters, excludeNamespaces)

	// Get ClusterManager
	clusterManager := kubernetes.GetClusterManager()
	if clusterManager == nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": "Kubernetes cluster manager not initialized",
		})
		return
	}

	// Fetch deployments for each cluster (with caching)
	clusterSnapshots := make(map[string]*comparison.ClusterSnapshot)
	ctx := context.TODO()

	for _, clusterID := range requestedClusters {
		// Check cache first
		snapshot, found := deploymentCache.Get(clusterID)

		if found {
			// Use cached data
			clusterSnapshots[clusterID] = snapshot
			log.Printf("[CompareDeployments] Using cached data for cluster '%s'", clusterID)
			continue
		}

		// Cache miss - fetch from Kubernetes API
		log.Printf("[CompareDeployments] Cache miss for cluster '%s', fetching from API", clusterID)

		deployments, err := clusterManager.FetchDeployments(ctx, clusterID, excludeNamespaces)
		if err != nil {
			// Handle partial failure - create snapshot with error
			log.Printf("[CompareDeployments] Failed to fetch deployments from cluster '%s': %v", clusterID, err)
			snapshot = &comparison.ClusterSnapshot{
				ClusterID:   clusterID,
				Deployments: []comparison.CachedDeployment{},
				CachedAt:    time.Now(),
				Error:       err.Error(),
			}
		} else {
			// Successful fetch
			snapshot = &comparison.ClusterSnapshot{
				ClusterID:   clusterID,
				Deployments: deployments,
				CachedAt:    time.Now(),
				Error:       "",
			}
		}

		// Store in cache
		deploymentCache.Set(clusterID, snapshot)
		clusterSnapshots[clusterID] = snapshot
	}

	// Match deployments across clusters
	comparisons := comparison.MatchDeployments(clusterSnapshots)

	// Build metadata
	metadata := comparison.BuildComparisonMetadata(requestedClusters, clusterSnapshots)

	// Build response
	response := comparison.ComparisonResponse{
		Comparisons: comparisons,
		Metadata:    metadata,
	}

	log.Printf("[CompareDeployments] Returning %d workload comparisons for %d clusters",
		len(comparisons), len(requestedClusters))

	c.JSON(http.StatusOK, response)
}

// ClearCache handles DELETE /api/compare/cache
// Optional query parameter: cluster (if specified, only clears that cluster's cache)
func ClearCache(c *gin.Context) {
	clusterID := c.Query("cluster")

	if clusterID != "" {
		// Clear specific cluster
		deploymentCache.Clear(clusterID)
		log.Printf("[ClearCache] Cleared cache for cluster '%s'", clusterID)
		c.JSON(http.StatusOK, gin.H{
			"message": fmt.Sprintf("Cache cleared for cluster '%s'", clusterID),
		})
	} else {
		// Clear all
		deploymentCache.ClearAll()
		log.Println("[ClearCache] Cleared all cache entries")
		c.JSON(http.StatusOK, gin.H{
			"message": "All cache entries cleared",
		})
	}
}

// GetCacheStats handles GET /api/compare/cache/stats
// Returns cache performance statistics
func GetCacheStats(c *gin.Context) {
	hits, misses, hitRate := deploymentCache.Stats()
	size := deploymentCache.Size()

	c.JSON(http.StatusOK, gin.H{
		"cache_size":     size,
		"cache_hits":     hits,
		"cache_misses":   misses,
		"cache_hit_rate": fmt.Sprintf("%.2f%%", hitRate),
	})
}

// parseCommaSeparated splits a comma-separated string and trims whitespace
func parseCommaSeparated(input string) []string {
	parts := strings.Split(input, ",")
	result := make([]string, 0, len(parts))

	for _, part := range parts {
		trimmed := strings.TrimSpace(part)
		if trimmed != "" {
			result = append(result, trimmed)
		}
	}

	return result
}
