package kubernetes

import (
	"context"
	"log"
	"strings"

	metav1 "k8s.io/apimachinery/pkg/apis/meta/v1"
	"k8s.io/client-go/kubernetes"
)

// DetectCloudProvider determines the cloud provider from server URL or node labels
func DetectCloudProvider(clientset *kubernetes.Clientset, serverURL string) string {
	serverLower := strings.ToLower(serverURL)
	log.Printf("[Provider Detection] Server URL: %s", serverURL)

	// Azure AKS
	if strings.Contains(serverLower, "azmk8s.io") {
		log.Printf("[Provider Detection] Detected AKS from server URL")
		return "aks"
	}

	// AWS EKS
	if strings.Contains(serverLower, "eks.amazonaws.com") {
		return "eks"
	}

	// GCP GKE
	if strings.Contains(serverLower, "gke.io") || strings.Contains(serverLower, "container.googleapis.com") {
		return "gke"
	}

	// Try to detect from node labels
	if clientset != nil {
		nodes, err := clientset.CoreV1().Nodes().List(context.TODO(), metav1.ListOptions{Limit: 1})
		if err == nil && len(nodes.Items) > 0 {
			labels := nodes.Items[0].Labels
			providerID := nodes.Items[0].Spec.ProviderID
			log.Printf("[Provider Detection] Node ProviderID: %s", providerID)

			// Check for cloud provider labels
			if _, ok := labels["kubernetes.azure.com/cluster"]; ok {
				log.Printf("[Provider Detection] Detected AKS from node label")
				return "aks"
			}
			if _, ok := labels["eks.amazonaws.com/nodegroup"]; ok {
				log.Printf("[Provider Detection] Detected EKS from node label")
				return "eks"
			}
			if _, ok := labels["cloud.google.com/gke-nodepool"]; ok {
				log.Printf("[Provider Detection] Detected GKE from node label")
				return "gke"
			}

			// Check provider ID in node spec
			if strings.HasPrefix(providerID, "azure://") {
				log.Printf("[Provider Detection] Detected AKS from ProviderID")
				return "aks"
			}
			if strings.HasPrefix(providerID, "aws://") {
				log.Printf("[Provider Detection] Detected EKS from ProviderID")
				return "eks"
			}
			if strings.HasPrefix(providerID, "gce://") {
				log.Printf("[Provider Detection] Detected GKE from ProviderID")
				return "gke"
			}
		}
	}
	log.Printf("[Provider Detection] Defaulting to k8s")

	// Default to generic Kubernetes
	return "k8s"
}

// DetectClusterRegion attempts to determine the cluster region from various Kubernetes metadata
func DetectClusterRegion(clientset *kubernetes.Clientset, serverURL, contextName string) string {
	// First try to get region from server URL (often most accurate for cloud providers)
	if region := getRegionFromServerURL(serverURL); region != "" {
		return region
	}

	// Try to get region from node labels (most reliable for metadata)
	if clientset != nil {
		if region := getRegionFromNodes(clientset); region != "" {
			return region
		}
	}

	// Fallback to context name analysis
	return getRegionFromContext(contextName)
}

// getRegionFromServerURL extracts region from Kubernetes API server URL
func getRegionFromServerURL(serverURL string) string {
	if serverURL == "" {
		return ""
	}

	serverLower := strings.ToLower(serverURL)

	// Azure AKS URLs: https://clustername-hash.hcp.REGION.azmk8s.io
	if strings.Contains(serverLower, "azmk8s.io") {
		if parts := strings.Split(serverLower, ".hcp."); len(parts) >= 2 {
			if regionParts := strings.Split(parts[1], "."); len(regionParts) >= 1 {
				return normalizeRegion(regionParts[0])
			}
		}

		// Fallback: Look for known Azure regions in the entire URL
		azureRegions := []string{
			"westeurope", "easteurope", "northeurope", "southeurope", "centraleurope",
			"francecentral", "francesouth", "germanycentral", "germanynorth", "italynorth",
			"norwayeast", "switzerlandnorth", "switzerlandwest", "uksouth", "ukwest",
			"westus", "westus2", "westus3", "eastus", "eastus2", "centralus",
			"southcentralus", "northcentralus", "canadacentral", "canadaeast", "brazilsouth",
			"southeastasia", "eastasia", "australiaeast", "australiasoutheast", "australiacentral",
			"japaneast", "japanwest", "koreacentral", "koreasouth", "southindia", "centralindia", "westindia",
		}
		for _, azureRegion := range azureRegions {
			if strings.Contains(serverLower, azureRegion) {
				return normalizeRegion(azureRegion)
			}
		}
	}

	// AWS EKS URLs: https://hash.gr7.REGION.eks.amazonaws.com
	if strings.Contains(serverLower, "eks.amazonaws.com") {
		parts := strings.Split(serverLower, ".")
		for i, part := range parts {
			if part == "eks" && i > 0 {
				return normalizeRegion(parts[i-1])
			}
		}
	}

	// GCP GKE URLs: https://hash.REGION.container.cluster.gke.io
	if strings.Contains(serverLower, "gke.io") {
		parts := strings.Split(serverLower, ".")
		if len(parts) >= 4 {
			return normalizeRegion(parts[1])
		}
	}

	return ""
}

// getRegionFromNodes attempts to get region from node labels
func getRegionFromNodes(clientset *kubernetes.Clientset) string {
	nodes, err := clientset.CoreV1().Nodes().List(context.TODO(), metav1.ListOptions{Limit: 1})
	if err != nil || len(nodes.Items) == 0 {
		return ""
	}

	node := nodes.Items[0]
	labels := node.Labels

	// Standard Kubernetes topology labels
	if region, ok := labels["topology.kubernetes.io/region"]; ok {
		return normalizeRegion(region)
	}

	// Legacy label
	if region, ok := labels["failure-domain.beta.kubernetes.io/region"]; ok {
		return normalizeRegion(region)
	}

	// Cloud provider specific labels
	if region, ok := labels["eks.amazonaws.com/region"]; ok {
		return normalizeRegion(region)
	}

	return ""
}

// getRegionFromContext extracts region hints from context name
func getRegionFromContext(contextName string) string {
	nameLower := strings.ToLower(contextName)

	// Common region patterns in context names
	regionPatterns := map[string]string{
		"_eu":      "Europe",
		"-eu":      "Europe",
		"_us":      "US",
		"-us":      "US",
		"_asia":    "Asia",
		"-asia":    "Asia",
		"_apac":    "Asia Pacific",
		"-apac":    "Asia Pacific",
		"europe":   "Europe",
		"america":  "Americas",
		"pacific":  "Asia Pacific",
		"west":     "West",
		"east":     "East",
		"central":  "Central",
		"north":    "North",
		"south":    "South",
	}

	for pattern, region := range regionPatterns {
		if strings.Contains(nameLower, pattern) {
			return region
		}
	}

	return ""
}

// normalizeRegion converts cloud provider region codes to human-readable format
func normalizeRegion(region string) string {
	regionLower := strings.ToLower(region)

	// Azure regions
	azureToReadable := map[string]string{
		"westeurope":         "West Europe",
		"easteurope":         "East Europe",
		"northeurope":        "North Europe",
		"southeurope":        "South Europe",
		"centraleurope":      "Central Europe",
		"francecentral":      "France",
		"francesouth":        "France South",
		"germanycentral":     "Germany",
		"germanynorth":       "Germany North",
		"italynorth":         "Italy",
		"norwayeast":         "Norway",
		"switzerlandnorth":   "Switzerland",
		"switzerlandwest":    "Switzerland West",
		"uksouth":            "UK South",
		"ukwest":             "UK West",
		"westus":             "US West",
		"westus2":            "US West 2",
		"westus3":            "US West 3",
		"eastus":             "US East",
		"eastus2":            "US East 2",
		"centralus":          "US Central",
		"southcentralus":     "US South Central",
		"northcentralus":     "US North Central",
		"canadacentral":      "Canada Central",
		"canadaeast":         "Canada East",
		"brazilsouth":        "Brazil South",
		"southeastasia":      "Southeast Asia",
		"eastasia":           "East Asia",
		"australiaeast":      "Australia East",
		"australiasoutheast": "Australia Southeast",
		"australiacentral":   "Australia Central",
		"japaneast":          "Japan East",
		"japanwest":          "Japan West",
		"koreacentral":       "Korea Central",
		"koreasouth":         "Korea South",
		"southindia":         "India South",
		"centralindia":       "India Central",
		"westindia":          "India West",
	}

	if readable, ok := azureToReadable[regionLower]; ok {
		return readable
	}

	// AWS regions
	awsToReadable := map[string]string{
		"us-east-1":      "US East (N. Virginia)",
		"us-east-2":      "US East (Ohio)",
		"us-west-1":      "US West (N. California)",
		"us-west-2":      "US West (Oregon)",
		"eu-west-1":      "EU (Ireland)",
		"eu-west-2":      "EU (London)",
		"eu-west-3":      "EU (Paris)",
		"eu-central-1":   "EU (Frankfurt)",
		"eu-north-1":     "EU (Stockholm)",
		"ap-southeast-1": "Asia Pacific (Singapore)",
		"ap-southeast-2": "Asia Pacific (Sydney)",
		"ap-northeast-1": "Asia Pacific (Tokyo)",
		"ap-northeast-2": "Asia Pacific (Seoul)",
		"ap-south-1":     "Asia Pacific (Mumbai)",
		"sa-east-1":      "South America (São Paulo)",
		"ca-central-1":   "Canada (Central)",
	}

	if readable, ok := awsToReadable[regionLower]; ok {
		return readable
	}

	// GCP regions
	gcpToReadable := map[string]string{
		"us-central1":             "US Central",
		"us-east1":                "US East",
		"us-east4":                "US East (Virginia)",
		"us-west1":                "US West",
		"us-west2":                "US West (LA)",
		"europe-west1":            "EU (Belgium)",
		"europe-west2":            "EU (London)",
		"europe-west3":            "EU (Frankfurt)",
		"europe-west4":            "EU (Netherlands)",
		"europe-north1":           "EU (Finland)",
		"asia-east1":              "Asia East (Taiwan)",
		"asia-east2":              "Asia East (Hong Kong)",
		"asia-northeast1":         "Asia Northeast (Tokyo)",
		"asia-northeast2":         "Asia Northeast (Osaka)",
		"asia-southeast1":         "Asia Southeast (Singapore)",
		"australia-southeast1":    "Australia (Sydney)",
		"southamerica-east1":      "South America (São Paulo)",
	}

	if readable, ok := gcpToReadable[regionLower]; ok {
		return readable
	}

	// Return original if no mapping found (capitalize first letter)
	if len(region) > 0 {
		return strings.ToUpper(region[:1]) + region[1:]
	}
	return region
}
