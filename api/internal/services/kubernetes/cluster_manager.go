package kubernetes

import (
	"context"
	"fmt"
	"log"
	"time"

	"kubey/api/internal/models"
	"kubey/api/internal/services/comparison"

	appsv1 "k8s.io/api/apps/v1"
	metav1 "k8s.io/apimachinery/pkg/apis/meta/v1"
	"k8s.io/client-go/kubernetes"
	"k8s.io/client-go/rest"
	"k8s.io/client-go/tools/clientcmd"
)

// ClusterManager manages connections to multiple Kubernetes clusters
type ClusterManager struct {
	clients        map[string]*kubernetes.Clientset // key: context name (only successfully connected)
	configs        map[string]*rest.Config          // key: context name (only successfully connected)
	allContexts    []string                         // all contexts from kubeconfig (including failed ones)
	failedContexts map[string]error                 // contexts that failed to connect with their errors
	kubeconfigPath string
	defaultCluster string // First successfully connected cluster
}

// InitClusterManager initializes a ClusterManager by loading all contexts from kubeconfig
func InitClusterManager(kubeconfig string) (*ClusterManager, error) {
	cm := &ClusterManager{
		clients:        make(map[string]*kubernetes.Clientset),
		configs:        make(map[string]*rest.Config),
		allContexts:    []string{},
		failedContexts: make(map[string]error),
	}

	// Determine kubeconfig path
	if kubeconfig == "" {
		cm.kubeconfigPath = clientcmd.RecommendedHomeFile
	} else {
		cm.kubeconfigPath = kubeconfig
	}

	// Try in-cluster config first (for when running inside K8s)
	if kubeconfig == "" {
		inClusterConfig, err := rest.InClusterConfig()
		if err == nil {
			// Running inside a Kubernetes cluster
			clientset, err := kubernetes.NewForConfig(inClusterConfig)
			if err == nil {
				cm.clients["in-cluster"] = clientset
				cm.configs["in-cluster"] = inClusterConfig
				cm.defaultCluster = "in-cluster"
				log.Println("✓ Successfully connected to in-cluster Kubernetes")
				return cm, nil
			}
		}
	}

	// Load kubeconfig file
	config, err := clientcmd.LoadFromFile(cm.kubeconfigPath)
	if err != nil {
		return nil, fmt.Errorf("failed to load kubeconfig from %s: %v", cm.kubeconfigPath, err)
	}

	if len(config.Contexts) == 0 {
		return nil, fmt.Errorf("no contexts found in kubeconfig")
	}

	// Collect context names
	var contextNames []string
	for contextName := range config.Contexts {
		contextNames = append(contextNames, contextName)
	}

	// Store all contexts (including ones that may fail to connect)
	cm.allContexts = contextNames

	log.Printf("Found %d contexts in kubeconfig: %v", len(contextNames), contextNames)

	// Create clientsets for each context
	successCount := 0
	for _, contextName := range contextNames {
		// Build config for this specific context
		contextConfig, err := clientcmd.NewNonInteractiveDeferredLoadingClientConfig(
			&clientcmd.ClientConfigLoadingRules{ExplicitPath: cm.kubeconfigPath},
			&clientcmd.ConfigOverrides{CurrentContext: contextName},
		).ClientConfig()

		if err != nil {
			log.Printf("✗ Failed to build config for context '%s': %v", contextName, err)
			cm.failedContexts[contextName] = fmt.Errorf("failed to build config: %v", err)
			continue
		}

		// Create clientset with a reasonable timeout
		contextConfig.Timeout = 5 * time.Second
		clientset, err := kubernetes.NewForConfig(contextConfig)
		if err != nil {
			log.Printf("✗ Failed to create clientset for context '%s': %v", contextName, err)
			cm.failedContexts[contextName] = fmt.Errorf("failed to create clientset: %v", err)
			continue
		}

		// Test connectivity with a quick server version check (no context support in Discovery API)
		_, err = clientset.Discovery().ServerVersion()

		if err != nil {
			log.Printf("✗ Failed to connect to context '%s': %v", contextName, err)
			cm.failedContexts[contextName] = fmt.Errorf("failed to connect: %v", err)
			continue
		}

		// Successfully connected
		cm.clients[contextName] = clientset
		cm.configs[contextName] = contextConfig
		successCount++

		// Initialize metrics client for this cluster
		metricsManager := GetMetricsManager()
		if err := metricsManager.InitMetricsClient(contextName, contextConfig); err != nil {
			log.Printf("  Note: Metrics client init failed for '%s': %v", contextName, err)
		}

		// Set first successful cluster as default
		if cm.defaultCluster == "" {
			cm.defaultCluster = contextName
		}

		log.Printf("✓ Successfully connected to context '%s'", contextName)
	}

	if successCount == 0 {
		return nil, fmt.Errorf("failed to connect to any cluster contexts (tried %d contexts)", len(contextNames))
	}

	log.Printf("ClusterManager initialized with %d/%d successful connections (default: %s)",
		successCount, len(contextNames), cm.defaultCluster)

	return cm, nil
}

// GetClient returns the clientset for a specific cluster
// Returns error if cluster ID doesn't exist
func (cm *ClusterManager) GetClient(clusterID string) (*kubernetes.Clientset, error) {
	// Handle legacy cluster ID format: "context-{contextName}"
	contextName := clusterID
	if len(clusterID) > 8 && clusterID[:8] == "context-" {
		contextName = clusterID[8:]
	}

	clientset, exists := cm.clients[contextName]
	if !exists {
		return nil, fmt.Errorf("cluster '%s' not found (available: %v)", clusterID, cm.ListClusters())
	}

	return clientset, nil
}

// GetDefaultClient returns the clientset for the default cluster (first successfully connected)
func (cm *ClusterManager) GetDefaultClient() (*kubernetes.Clientset, error) {
	if cm.defaultCluster == "" {
		return nil, fmt.Errorf("no default cluster available")
	}
	return cm.GetClient(cm.defaultCluster)
}

// ListClusters returns a list of all cluster context names (including failed/offline ones)
func (cm *ClusterManager) ListClusters() []string {
	return cm.allContexts
}

// IsClusterOffline returns true if the cluster failed to connect during initialization
func (cm *ClusterManager) IsClusterOffline(contextName string) bool {
	_, isFailed := cm.failedContexts[contextName]
	return isFailed
}

// GetClusterError returns the error for a failed cluster, or nil if not failed
func (cm *ClusterManager) GetClusterError(contextName string) error {
	return cm.failedContexts[contextName]
}

// GetKubeconfigPath returns the path to the kubeconfig file being used
func (cm *ClusterManager) GetKubeconfigPath() string {
	return cm.kubeconfigPath
}

// GetServerURL returns the API server URL for a given context
func (cm *ClusterManager) GetServerURL(contextName string) string {
	if config, exists := cm.configs[contextName]; exists {
		return config.Host
	}
	return ""
}

// FetchDeployments retrieves deployments from a specific cluster and transforms them
// into the lightweight CachedDeployment format for comparison purposes
func (cm *ClusterManager) FetchDeployments(
	ctx context.Context,
	clusterID string,
	excludeNamespaces []string,
) ([]comparison.CachedDeployment, error) {
	clientset, err := cm.GetClient(clusterID)
	if err != nil {
		return nil, err
	}

	// List all deployments across all namespaces
	deploymentList, err := clientset.AppsV1().Deployments("").List(ctx, metav1.ListOptions{})
	if err != nil {
		return nil, fmt.Errorf("failed to list deployments: %v", err)
	}

	// Build exclusion map for faster lookups
	excludeMap := make(map[string]bool)
	for _, ns := range excludeNamespaces {
		excludeMap[ns] = true
	}

	var cachedDeployments []comparison.CachedDeployment
	for _, deployment := range deploymentList.Items {
		// Skip excluded namespaces
		if excludeMap[deployment.Namespace] {
			continue
		}

		cachedDeploy := comparison.CachedDeployment{
			Name:        deployment.Name,
			Namespace:   deployment.Namespace,
			Labels:      deployment.Labels,
			Annotations: deployment.Annotations,
			Containers:  extractContainerInfo(&deployment),
		}

		cachedDeployments = append(cachedDeployments, cachedDeploy)
	}

	log.Printf("[FetchDeployments] Retrieved %d deployments from cluster '%s' (filtered from %d total)",
		len(cachedDeployments), clusterID, len(deploymentList.Items))

	return cachedDeployments, nil
}

// extractContainerInfo extracts container name and image from a deployment's pod template spec
func extractContainerInfo(deployment *appsv1.Deployment) []comparison.ContainerInfo {
	var containers []comparison.ContainerInfo

	for _, container := range deployment.Spec.Template.Spec.Containers {
		containers = append(containers, comparison.ContainerInfo{
			Name:  container.Name,
			Image: container.Image,
		})
	}

	return containers
}

// GetClusterData creates a full cluster representation for a specific context
// This is used by the GetCluster endpoint
func (cm *ClusterManager) GetClusterData(contextName string) (*models.KubeCluster, error) {
	clientset, err := cm.GetClient(contextName)
	if err != nil {
		return nil, err
	}

	return getClusterData(contextName, clientset)
}

// InitEmptyClusterManager creates an empty ClusterManager with no clusters
// This is used when no kubeconfig is available at startup
func InitEmptyClusterManager() *ClusterManager {
	return &ClusterManager{
		clients:        make(map[string]*kubernetes.Clientset),
		configs:        make(map[string]*rest.Config),
		allContexts:    []string{},
		failedContexts: make(map[string]error),
		kubeconfigPath: "",
	}
}

// LoadFromContent loads kubeconfig from raw YAML bytes
// sourceName is used for logging purposes to identify the source
func (cm *ClusterManager) LoadFromContent(content []byte, sourceName string) error {
	// Parse the kubeconfig content
	config, err := clientcmd.Load(content)
	if err != nil {
		return fmt.Errorf("failed to parse kubeconfig: %v", err)
	}

	if len(config.Contexts) == 0 {
		return fmt.Errorf("no contexts found in kubeconfig")
	}

	// Process each context
	successCount := 0
	for contextName := range config.Contexts {
		// Skip if already loaded
		if _, exists := cm.clients[contextName]; exists {
			log.Printf("  Skipping context '%s' (already loaded)", contextName)
			continue
		}

		// Build client config from the parsed kubeconfig
		clientConfig := clientcmd.NewDefaultClientConfig(*config, &clientcmd.ConfigOverrides{
			CurrentContext: contextName,
		})
		restConfig, err := clientConfig.ClientConfig()
		if err != nil {
			log.Printf("✗ Failed to build config for context '%s': %v", contextName, err)
			cm.failedContexts[contextName] = fmt.Errorf("failed to build config: %v", err)
			continue
		}

		// Create clientset with a reasonable timeout
		restConfig.Timeout = 5 * time.Second
		clientset, err := kubernetes.NewForConfig(restConfig)
		if err != nil {
			log.Printf("✗ Failed to create clientset for context '%s': %v", contextName, err)
			cm.failedContexts[contextName] = fmt.Errorf("failed to create clientset: %v", err)
			continue
		}

		// Test connectivity with a quick server version check
		_, err = clientset.Discovery().ServerVersion()
		if err != nil {
			log.Printf("✗ Failed to connect to context '%s': %v", contextName, err)
			cm.failedContexts[contextName] = fmt.Errorf("failed to connect: %v", err)
			continue
		}

		// Successfully connected
		cm.clients[contextName] = clientset
		cm.configs[contextName] = restConfig
		cm.allContexts = append(cm.allContexts, contextName)
		successCount++

		// Initialize metrics client for this cluster
		metricsManager := GetMetricsManager()
		if err := metricsManager.InitMetricsClient(contextName, restConfig); err != nil {
			log.Printf("  Note: Metrics client init failed for '%s': %v", contextName, err)
		}

		// Set first successful cluster as default
		if cm.defaultCluster == "" {
			cm.defaultCluster = contextName
		}

		log.Printf("✓ Loaded context '%s' from %s", contextName, sourceName)
	}

	if successCount == 0 {
		return fmt.Errorf("failed to connect to any cluster contexts in %s", sourceName)
	}

	log.Printf("Loaded %d contexts from %s", successCount, sourceName)
	return nil
}

// RemoveContext removes a context from the manager
func (cm *ClusterManager) RemoveContext(contextName string) {
	delete(cm.clients, contextName)
	delete(cm.configs, contextName)
	delete(cm.failedContexts, contextName)

	// Remove from allContexts slice
	for i, name := range cm.allContexts {
		if name == contextName {
			cm.allContexts = append(cm.allContexts[:i], cm.allContexts[i+1:]...)
			break
		}
	}

	// Update default cluster if needed
	if cm.defaultCluster == contextName {
		cm.defaultCluster = ""
		if len(cm.clients) > 0 {
			for name := range cm.clients {
				cm.defaultCluster = name
				break
			}
		}
	}

	log.Printf("Removed context '%s' from cluster manager", contextName)
}

// GetConnectedCount returns the number of successfully connected clusters
func (cm *ClusterManager) GetConnectedCount() int {
	return len(cm.clients)
}

// GetClusterDataLightweight returns minimal cluster info for a specific context
// This is used by the GetClusters endpoint for listing multiple clusters
// If the cluster is offline (failed during init), returns a cluster with offline status
func (cm *ClusterManager) GetClusterDataLightweight(contextName string) (*models.KubeCluster, error) {
	// Check if this cluster failed to connect
	if cm.IsClusterOffline(contextName) {
		clusterErr := cm.GetClusterError(contextName)
		return &models.KubeCluster{
			ID:      fmt.Sprintf("context-%s", contextName),
			Name:    contextName,
			Version: "unknown",
			Status: models.ResourceStatus{
				Phase:       "Offline",
				Ready:       false,
				Reason:      "Connection failed",
				Message:     clusterErr.Error(),
				LastUpdated: time.Now(),
			},
			ControlPlane: models.KubeControlPlane{
				Nodes: []models.KubeNode{},
				Status: models.ResourceStatus{
					Ready: false,
				},
			},
			Nodes:      []models.KubeNode{},
			Namespaces: []models.KubeNamespace{},
			Summary:    models.ClusterSummary{}, // All zeros
		}, nil
	}

	// Cluster is online, get the client and fetch data
	clientset, err := cm.GetClient(contextName)
	if err != nil {
		return nil, err
	}

	return getClusterDataLightweight(contextName, clientset)
}
