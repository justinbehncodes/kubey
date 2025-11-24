package comparison

import "time"

// ClusterSnapshot represents a cached snapshot of deployments from a single cluster
type ClusterSnapshot struct {
	ClusterID   string              `json:"cluster_id"`
	Deployments []CachedDeployment  `json:"deployments"`
	CachedAt    time.Time           `json:"cached_at"`
	Error       string              `json:"error,omitempty"` // Track fetch errors for partial failure support
}

// CachedDeployment represents a lightweight deployment record optimized for comparison
type CachedDeployment struct {
	Name        string            `json:"name"`
	Namespace   string            `json:"namespace"`
	Labels      map[string]string `json:"labels"`
	Annotations map[string]string `json:"annotations"`
	Containers  []ContainerInfo   `json:"containers"`
}

// ContainerInfo represents minimal container information needed for image comparison
type ContainerInfo struct {
	Name  string `json:"name"`
	Image string `json:"image"` // Full image with registry and tag (e.g., "myregistry/app:v1.2.3")
}

// WorkloadComparison represents the comparison result for a single deployment across multiple clusters
type WorkloadComparison struct {
	WorkloadID     string                        `json:"workload_id"`      // Deployment name (or family name if grouped)
	NormalizedName string                        `json:"normalized_name"`  // Family name without region/env/dc
	Deployments    map[string]DeploymentInstance `json:"deployments"`      // key: cluster name
	Containers     []ContainerComparison         `json:"containers"`
	Variants       []DeploymentVariant           `json:"variants"`         // All deployment variants found
	MatchStrategy  string                        `json:"match_strategy"`   // "exact", "family", "region-aware"
}

// DeploymentInstance represents metadata about a deployment in a specific cluster
type DeploymentInstance struct {
	Namespace   string            `json:"namespace"`
	Labels      map[string]string `json:"labels"`
	Annotations map[string]string `json:"annotations"`
}

// ContainerComparison represents a container's images across multiple clusters
type ContainerComparison struct {
	Name           string              `json:"name"`
	Instances      []ContainerInstance `json:"instances"`
	HasDifferences bool                `json:"has_differences"`
}

// ContainerInstance represents a container instance in a specific cluster
type ContainerInstance struct {
	ClusterID string `json:"cluster"`
	Namespace string `json:"namespace"`
	Image     string `json:"image"`
}

// ComparisonMetadata provides information about the comparison operation
type ComparisonMetadata struct {
	ClustersCompared []string           `json:"clusters_compared"`
	CachedAt         map[string]*string `json:"cached_at"` // Pointer to handle null for failed clusters
	Errors           map[string]string  `json:"errors,omitempty"` // Track per-cluster errors
}

// ComparisonResponse is the top-level response structure for the comparison API
type ComparisonResponse struct {
	Comparisons []WorkloadComparison `json:"comparisons"`
	Metadata    ComparisonMetadata   `json:"metadata"`
}

// DeploymentVariant represents a specific variant of a deployment in a cluster
type DeploymentVariant struct {
	Cluster      string `json:"cluster"`
	OriginalName string `json:"original_name"`
	Region       string `json:"region"`
	Environment  string `json:"environment"`
	Datacenter   string `json:"datacenter"`
}

// ComparisonOptions defines options for advanced deployment comparison and filtering
type ComparisonOptions struct {
	// Matching Options
	GroupByFamily       bool     `json:"groupByFamily"`       // Group deployments by normalized family name
	IgnoreNamespace     bool     `json:"ignoreNamespace"`     // Ignore namespace differences when matching
	IgnoreRegionContext bool     `json:"ignoreRegionContext"` // Ignore region differences in deployment names
	IgnoreEnvironment   bool     `json:"ignoreEnvironment"`   // Ignore environment differences when matching

	// Filter Options
	FilterEnvironment   string   `json:"filterEnvironment"`   // Only include deployments in this environment (e.g., "prod", "stage")
	FilterRegion        string   `json:"filterRegion"`        // Only include deployments in this region (e.g., "us", "eu")

	// Pattern Configuration
	RegionPatterns      []string `json:"regionPatterns"`      // Custom region identifiers (defaults to common patterns)
	EnvironmentPatterns []string `json:"environmentPatterns"` // Custom environment identifiers
	DatacenterPatterns  []string `json:"datacenterPatterns"`  // Custom datacenter identifiers
}

// DefaultComparisonOptions returns the standard comparison options (exact matching, no filters)
func DefaultComparisonOptions() ComparisonOptions {
	return ComparisonOptions{
		GroupByFamily:       false,
		IgnoreNamespace:     false,
		IgnoreRegionContext: false,
		IgnoreEnvironment:   false,
		FilterEnvironment:   "",
		FilterRegion:        "",
		RegionPatterns:      []string{"us", "eu", "asia", "west", "east", "central", "north", "south"},
		EnvironmentPatterns: []string{"prod", "stage", "dev", "qa", "test"},
		DatacenterPatterns:  []string{},
	}
}
