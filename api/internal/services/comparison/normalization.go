package comparison

import (
	"log"
	"regexp"
	"strings"
)

// DeploymentMetadata contains extracted metadata from deployment and cluster names
type DeploymentMetadata struct {
	OriginalName string
	FamilyName   string // Normalized name without region/env/dc
	Environment  string // prod, stage, dev, qa, etc.
	Region       string // us, eu, asia, west, east, etc.
	Datacenter   string // dc1, us-east-1, etc.
	Namespace    string
}

// NormalizationConfig defines patterns and rules for name normalization
type NormalizationConfig struct {
	RegionPatterns      []string
	EnvironmentPatterns []string
	DatacenterPatterns  []string
}

// DefaultNormalizationConfig returns commonly used patterns
func DefaultNormalizationConfig() NormalizationConfig {
	return NormalizationConfig{
		RegionPatterns: []string{
			"us", "eu", "asia", "apac",
			"west", "east", "central", "north", "south",
			"americas", "emea",
		},
		EnvironmentPatterns: []string{
			"prod", "production",
			"stage", "staging", "stg",
			"dev", "development",
			"qa", "test", "testing",
			"demo", "sandbox",
		},
		DatacenterPatterns: []string{
			"dc1", "dc2", "dc3",
			"az1", "az2", "az3",
		},
	}
}

// ExtractDeploymentMetadata analyzes a deployment name and extracts region/environment/datacenter metadata
func ExtractDeploymentMetadata(deploymentName, namespace string, config NormalizationConfig) DeploymentMetadata {
	metadata := DeploymentMetadata{
		OriginalName: deploymentName,
		Namespace:    namespace,
	}

	nameLower := strings.ToLower(deploymentName)
	segments := strings.Split(nameLower, "-")

	// Extract environment
	for _, segment := range segments {
		for _, env := range config.EnvironmentPatterns {
			if segment == env {
				metadata.Environment = env
				break
			}
		}
		if metadata.Environment != "" {
			break
		}
	}

	// Extract region
	for _, segment := range segments {
		for _, region := range config.RegionPatterns {
			if segment == region {
				metadata.Region = region
				break
			}
		}
		if metadata.Region != "" {
			break
		}
	}

	// Extract datacenter (pattern: dc\d+, [region]-[direction]-\d+, az\d+)
	dcRegex := regexp.MustCompile(`(dc\d+|az\d+|[a-z]+-[a-z]+-\d+)`)
	for _, segment := range segments {
		if dcRegex.MatchString(segment) {
			metadata.Datacenter = segment
			break
		}
	}

	// Generate family name by removing environment, region, and datacenter segments
	metadata.FamilyName = generateFamilyName(deploymentName, metadata, config)

	// Debug logging for troubleshooting
	if metadata.Environment != "" || metadata.Region != "" {
		log.Printf("[ExtractDeploymentMetadata] %s -> Family: %s, Env: %s, Region: %s",
			deploymentName, metadata.FamilyName, metadata.Environment, metadata.Region)
	}

	return metadata
}

// generateFamilyName creates a normalized deployment name by stripping environment/region/datacenter segments
func generateFamilyName(originalName string, metadata DeploymentMetadata, config NormalizationConfig) string {
	nameLower := strings.ToLower(originalName)
	segments := strings.Split(nameLower, "-")

	// Build a set of segments to remove
	toRemove := make(map[string]bool)

	if metadata.Environment != "" {
		toRemove[metadata.Environment] = true
	}

	if metadata.Region != "" {
		toRemove[metadata.Region] = true
	}

	if metadata.Datacenter != "" {
		toRemove[metadata.Datacenter] = true
	}

	// Filter out metadata segments
	familySegments := make([]string, 0, len(segments))
	for _, segment := range segments {
		if !toRemove[segment] {
			familySegments = append(familySegments, segment)
		}
	}

	return strings.Join(familySegments, "-")
}

// ExtractClusterMetadata analyzes a cluster name to extract region/environment information
func ExtractClusterMetadata(clusterName string, config NormalizationConfig) DeploymentMetadata {
	metadata := DeploymentMetadata{
		OriginalName: clusterName,
	}

	nameLower := strings.ToLower(clusterName)
	segments := strings.Split(nameLower, "-")

	// Extract environment from cluster name
	for _, segment := range segments {
		for _, env := range config.EnvironmentPatterns {
			if segment == env {
				metadata.Environment = env
				break
			}
		}
		if metadata.Environment != "" {
			break
		}
	}

	// Extract region from cluster name
	for _, segment := range segments {
		for _, region := range config.RegionPatterns {
			if segment == region {
				metadata.Region = region
				break
			}
			// Check for compound regions like "useast", "euwest"
			if strings.Contains(segment, region) {
				metadata.Region = region
				break
			}
		}
		if metadata.Region != "" {
			break
		}
	}

	// Check for datacenter patterns in cluster name
	dcRegex := regexp.MustCompile(`(dc\d+|az\d+|[a-z]+-[a-z]+-\d+)`)
	for _, segment := range segments {
		if dcRegex.MatchString(segment) {
			metadata.Datacenter = segment
			break
		}
	}

	return metadata
}

// GenerateGroupingKey creates a key for grouping deployments based on comparison options
func GenerateGroupingKey(deploymentMeta DeploymentMetadata, options ComparisonOptions) string {
	var parts []string

	// Always include the family name (normalized deployment name)
	if options.GroupByFamily {
		parts = append(parts, deploymentMeta.FamilyName)
	} else {
		parts = append(parts, deploymentMeta.OriginalName)
	}

	// Include namespace unless ignoring it
	if !options.IgnoreNamespace {
		parts = append(parts, deploymentMeta.Namespace)
	}

	// Include environment unless ignoring it
	if !options.IgnoreEnvironment && deploymentMeta.Environment != "" {
		parts = append(parts, deploymentMeta.Environment)
	}

	// Include region unless ignoring it
	if !options.IgnoreRegionContext && deploymentMeta.Region != "" {
		parts = append(parts, deploymentMeta.Region)
	}

	groupingKey := strings.Join(parts, "::")

	// Debug logging
	log.Printf("[GenerateGroupingKey] %s (env=%s, region=%s) -> Key: %s (groupByFamily=%v, ignoreEnv=%v, ignoreRegion=%v)",
		deploymentMeta.OriginalName, deploymentMeta.Environment, deploymentMeta.Region,
		groupingKey, options.GroupByFamily, options.IgnoreEnvironment, options.IgnoreRegionContext)

	return groupingKey
}

// MatchesFilter checks if deployment metadata matches the filter criteria
func MatchesFilter(deploymentMeta DeploymentMetadata, options ComparisonOptions) bool {
	// Filter by environment if specified
	if options.FilterEnvironment != "" && options.FilterEnvironment != deploymentMeta.Environment {
		return false
	}

	// Filter by region if specified
	if options.FilterRegion != "" && options.FilterRegion != deploymentMeta.Region {
		return false
	}

	return true
}
