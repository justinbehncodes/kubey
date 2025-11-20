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
	WorkloadID  string                          `json:"workload_id"` // Deployment name
	Deployments map[string]DeploymentInstance   `json:"deployments"` // key: cluster name
	Containers  []ContainerComparison           `json:"containers"`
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
