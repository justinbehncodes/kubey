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
//   - group_by_family (optional): true to match deployment variants (e.g., "app-us" with "app-eu")
//   - ignore_region (optional): true to ignore region differences in names
//   - ignore_namespace (optional): true to match across namespaces
//   - ignore_environment (optional): true to ignore environment differences
//   - filter_environment (optional): only include deployments in this environment (e.g., "prod", "stage")
//   - filter_region (optional): only include deployments in this region (e.g., "us", "eu")
//
// Examples:
//   Basic: /api/compare/deployments?clusters=dev,stage,prod
//   Cross-region: /api/compare/deployments?clusters=stage-us,stage-eu&group_by_family=true
//   Filtered: /api/compare/deployments?clusters=all-envs&filter_environment=prod&group_by_family=true
func CompareDeployments(c *gin.Context) {
	// Parse query parameters
	clustersParam := c.Query("clusters")
	excludeNamespacesParam := c.Query("exclude_namespaces")

	// Parse comparison options
	groupByFamily := c.Query("group_by_family") == "true"
	ignoreRegion := c.Query("ignore_region") == "true"
	ignoreNamespace := c.Query("ignore_namespace") == "true"
	ignoreEnvironment := c.Query("ignore_environment") == "true"
	filterEnvironment := c.Query("filter_environment")
	filterRegion := c.Query("filter_region")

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

	// Build comparison options
	comparisonOptions := comparison.ComparisonOptions{
		GroupByFamily:       groupByFamily,
		IgnoreNamespace:     ignoreNamespace,
		IgnoreRegionContext: ignoreRegion,
		IgnoreEnvironment:   ignoreEnvironment,
		FilterEnvironment:   filterEnvironment,
		FilterRegion:        filterRegion,
		RegionPatterns:      []string{"us", "eu", "asia", "apac", "west", "east", "central", "north", "south"},
		EnvironmentPatterns: []string{"prod", "production", "stage", "staging", "stg", "dev", "development", "qa", "test"},
		DatacenterPatterns:  []string{},
	}

	log.Printf("[CompareDeployments] Using options: groupByFamily=%v, ignoreRegion=%v, ignoreNamespace=%v, filterEnv=%s, filterRegion=%s",
		groupByFamily, ignoreRegion, ignoreNamespace, filterEnvironment, filterRegion)

	// Match deployments across clusters with options
	comparisons := comparison.MatchDeploymentsWithOptions(clusterSnapshots, comparisonOptions, nil)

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
