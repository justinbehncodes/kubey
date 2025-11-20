package comparison

import (
	"log"
	"sync"
)

// DeploymentCache provides thread-safe caching of deployment snapshots from multiple clusters
type DeploymentCache struct {
	mu        sync.RWMutex
	snapshots map[string]*ClusterSnapshot // key: cluster ID

	// Simple instrumentation counters for monitoring
	hits   uint64
	misses uint64
}

// NewDeploymentCache creates a new deployment cache instance
func NewDeploymentCache() *DeploymentCache {
	return &DeploymentCache{
		snapshots: make(map[string]*ClusterSnapshot),
		hits:      0,
		misses:    0,
	}
}

// Get retrieves a cached snapshot for the specified cluster
// Returns (snapshot, found) where found is false if no cache entry exists
func (c *DeploymentCache) Get(clusterID string) (*ClusterSnapshot, bool) {
	c.mu.RLock()
	defer c.mu.RUnlock()

	snapshot, found := c.snapshots[clusterID]

	if found {
		c.hits++
		log.Printf("[Cache] HIT for cluster '%s' (cached at %s)", clusterID, snapshot.CachedAt.Format("2006-01-02 15:04:05"))
	} else {
		c.misses++
		log.Printf("[Cache] MISS for cluster '%s'", clusterID)
	}

	return snapshot, found
}

// Set stores a snapshot for the specified cluster
func (c *DeploymentCache) Set(clusterID string, snapshot *ClusterSnapshot) {
	c.mu.Lock()
	defer c.mu.Unlock()

	c.snapshots[clusterID] = snapshot
	log.Printf("[Cache] SET for cluster '%s' with %d deployments (cached at %s)",
		clusterID, len(snapshot.Deployments), snapshot.CachedAt.Format("2006-01-02 15:04:05"))
}

// GetMultiple retrieves cached snapshots for multiple clusters
// Returns a map of clusterID -> snapshot for all found clusters
func (c *DeploymentCache) GetMultiple(clusterIDs []string) map[string]*ClusterSnapshot {
	c.mu.RLock()
	defer c.mu.RUnlock()

	results := make(map[string]*ClusterSnapshot)

	for _, clusterID := range clusterIDs {
		if snapshot, found := c.snapshots[clusterID]; found {
			results[clusterID] = snapshot
			c.hits++
		} else {
			c.misses++
		}
	}

	log.Printf("[Cache] GetMultiple: %d/%d clusters found in cache", len(results), len(clusterIDs))

	return results
}

// Clear removes the cached snapshot for a specific cluster
func (c *DeploymentCache) Clear(clusterID string) {
	c.mu.Lock()
	defer c.mu.Unlock()

	delete(c.snapshots, clusterID)
	log.Printf("[Cache] CLEAR for cluster '%s'", clusterID)
}

// ClearAll removes all cached snapshots
func (c *DeploymentCache) ClearAll() {
	c.mu.Lock()
	defer c.mu.Unlock()

	count := len(c.snapshots)
	c.snapshots = make(map[string]*ClusterSnapshot)
	log.Printf("[Cache] CLEAR ALL - removed %d cluster snapshots", count)
}

// Stats returns cache performance statistics
func (c *DeploymentCache) Stats() (hits uint64, misses uint64, hitRate float64) {
	c.mu.RLock()
	defer c.mu.RUnlock()

	hits = c.hits
	misses = c.misses

	total := hits + misses
	if total > 0 {
		hitRate = float64(hits) / float64(total) * 100
	}

	return hits, misses, hitRate
}

// Size returns the number of clusters currently cached
func (c *DeploymentCache) Size() int {
	c.mu.RLock()
	defer c.mu.RUnlock()

	return len(c.snapshots)
}
