package comparison

import (
	"log"
)

// MatchDeployments groups deployments by name across multiple clusters and creates comparisons
func MatchDeployments(clusterSnapshots map[string]*ClusterSnapshot) []WorkloadComparison {
	// Group deployments by name across all clusters
	// Key: deployment name, Value: map[clusterID]CachedDeployment
	workloadGroups := make(map[string]map[string]CachedDeployment)

	for clusterID, snapshot := range clusterSnapshots {
		if snapshot == nil {
			log.Printf("[MatchDeployments] Skipping nil snapshot for cluster '%s'", clusterID)
			continue
		}

		for _, deployment := range snapshot.Deployments {
			// Initialize the workload group if it doesn't exist
			if workloadGroups[deployment.Name] == nil {
				workloadGroups[deployment.Name] = make(map[string]CachedDeployment)
			}

			// Add this deployment to the group
			workloadGroups[deployment.Name][clusterID] = deployment
		}
	}

	log.Printf("[MatchDeployments] Found %d unique deployment names across %d clusters",
		len(workloadGroups), len(clusterSnapshots))

	// Create WorkloadComparison for each deployment group
	var comparisons []WorkloadComparison

	for deploymentName, clusterDeployments := range workloadGroups {
		comparison := WorkloadComparison{
			WorkloadID:  deploymentName,
			Deployments: make(map[string]DeploymentInstance),
			Containers:  CompareContainers(clusterDeployments),
		}

		// Build deployment instances for each cluster
		for clusterID, deployment := range clusterDeployments {
			comparison.Deployments[clusterID] = DeploymentInstance{
				Namespace:   deployment.Namespace,
				Labels:      deployment.Labels,
				Annotations: deployment.Annotations,
			}
		}

		comparisons = append(comparisons, comparison)
	}

	log.Printf("[MatchDeployments] Created %d workload comparisons", len(comparisons))

	return comparisons
}

// CompareContainers compares containers within a set of deployments across clusters
// Returns a list of container comparisons with difference detection
func CompareContainers(clusterDeployments map[string]CachedDeployment) []ContainerComparison {
	// Group containers by name across all deployments
	// Key: container name, Value: list of container instances
	containerGroups := make(map[string][]ContainerInstance)

	for clusterID, deployment := range clusterDeployments {
		for _, container := range deployment.Containers {
			instance := ContainerInstance{
				ClusterID: clusterID,
				Namespace: deployment.Namespace,
				Image:     container.Image,
			}

			containerGroups[container.Name] = append(containerGroups[container.Name], instance)
		}
	}

	// Build ContainerComparison for each container name
	var containerComparisons []ContainerComparison

	for containerName, instances := range containerGroups {
		comparison := ContainerComparison{
			Name:           containerName,
			Instances:      instances,
			HasDifferences: detectImageDifferences(instances),
		}

		containerComparisons = append(containerComparisons, comparison)
	}

	return containerComparisons
}

// detectImageDifferences checks if container instances have different images
func detectImageDifferences(instances []ContainerInstance) bool {
	if len(instances) <= 1 {
		return false // No differences if only one instance
	}

	// Get the first image as baseline
	baselineImage := instances[0].Image

	// Compare all other images to the baseline
	for i := 1; i < len(instances); i++ {
		if instances[i].Image != baselineImage {
			return true // Found a difference
		}
	}

	return false // All images are the same
}

// BuildComparisonMetadata creates metadata about the comparison operation
func BuildComparisonMetadata(
	requestedClusters []string,
	clusterSnapshots map[string]*ClusterSnapshot,
) ComparisonMetadata {
	metadata := ComparisonMetadata{
		ClustersCompared: requestedClusters,
		CachedAt:         make(map[string]*string),
		Errors:           make(map[string]string),
	}

	for _, clusterID := range requestedClusters {
		snapshot, exists := clusterSnapshots[clusterID]

		if !exists || snapshot == nil {
			// Cluster wasn't fetched or is nil
			metadata.CachedAt[clusterID] = nil
			metadata.Errors[clusterID] = "Failed to fetch cluster data"
		} else if snapshot.Error != "" {
			// Cluster fetch had an error
			metadata.CachedAt[clusterID] = nil
			metadata.Errors[clusterID] = snapshot.Error
		} else {
			// Successful fetch
			timestamp := snapshot.CachedAt.Format("2006-01-02T15:04:05Z07:00")
			metadata.CachedAt[clusterID] = &timestamp
		}
	}

	// Remove Errors field if no errors occurred
	if len(metadata.Errors) == 0 {
		metadata.Errors = nil
	}

	return metadata
}
