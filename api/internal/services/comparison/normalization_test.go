package comparison

import (
	"testing"
)

func TestDeploymentNormalization(t *testing.T) {
	config := NormalizationConfig{
		RegionPatterns:      []string{"us", "eu", "asia", "west", "east"},
		EnvironmentPatterns: []string{"prod", "stage", "dev", "qa", "test"},
		DatacenterPatterns:  []string{},
	}

	tests := []struct {
		name          string
		deploymentName string
		namespace      string
		expectedFamily string
		expectedEnv    string
		expectedRegion string
	}{
		{
			name:           "impartner dev deployment",
			deploymentName: "impartner-ms-dev-us-gitlab-agent-v2",
			namespace:      "gitlab-agent",
			expectedFamily: "impartner-ms-us-gitlab-agent-v2",
			expectedEnv:    "dev",
			expectedRegion: "us",
		},
		{
			name:           "impartner stage deployment",
			deploymentName: "impartner-ms-stage-us-gitlab-agent-v2",
			namespace:      "gitlab-agent",
			expectedFamily: "impartner-ms-us-gitlab-agent-v2",
			expectedEnv:    "stage",
			expectedRegion: "us",
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			metadata := ExtractDeploymentMetadata(tt.deploymentName, tt.namespace, config)

			if metadata.FamilyName != tt.expectedFamily {
				t.Errorf("FamilyName = %v, want %v", metadata.FamilyName, tt.expectedFamily)
			}
			if metadata.Environment != tt.expectedEnv {
				t.Errorf("Environment = %v, want %v", metadata.Environment, tt.expectedEnv)
			}
			if metadata.Region != tt.expectedRegion {
				t.Errorf("Region = %v, want %v", metadata.Region, tt.expectedRegion)
			}
		})
	}
}

func TestGroupingKeyGeneration(t *testing.T) {
	config := NormalizationConfig{
		RegionPatterns:      []string{"us", "eu"},
		EnvironmentPatterns: []string{"prod", "stage", "dev"},
		DatacenterPatterns:  []string{},
	}

	devMeta := ExtractDeploymentMetadata("impartner-ms-dev-us-gitlab-agent-v2", "gitlab-agent", config)
	stageMeta := ExtractDeploymentMetadata("impartner-ms-stage-us-gitlab-agent-v2", "gitlab-agent", config)

	// Cross-Environment preset options
	options := ComparisonOptions{
		GroupByFamily:       true,
		IgnoreNamespace:     true,
		IgnoreRegionContext: false,
		IgnoreEnvironment:   true,
		FilterEnvironment:   "",
		FilterRegion:        "",
		RegionPatterns:      config.RegionPatterns,
		EnvironmentPatterns: config.EnvironmentPatterns,
		DatacenterPatterns:  config.DatacenterPatterns,
	}

	devKey := GenerateGroupingKey(devMeta, options)
	stageKey := GenerateGroupingKey(stageMeta, options)

	if devKey != stageKey {
		t.Errorf("Grouping keys should match for Cross-Environment preset:\ndev:   %v\nstage: %v", devKey, stageKey)
	}

	t.Logf("Dev key:   %s", devKey)
	t.Logf("Stage key: %s", stageKey)
}
