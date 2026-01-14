package kubernetes

import (
	"context"
	"fmt"
	"io"
	"log"
	"strings"
	"time"

	"kubey/api/internal/models"

	appsv1 "k8s.io/api/apps/v1"
	v1 "k8s.io/api/core/v1"
	metav1 "k8s.io/apimachinery/pkg/apis/meta/v1"
	"k8s.io/client-go/kubernetes"
)

// Global ClusterManager instance
var clusterManager *ClusterManager

// InitClient initializes the Kubernetes ClusterManager for multi-cluster support
// Returns nil error even if no clusters are available (clusters can be added via admin panel)
func InitClient(kubeconfig string) error {
	var err error
	clusterManager, err = InitClusterManager(kubeconfig)
	if err != nil {
		// Initialize empty cluster manager if no kubeconfig is available
		log.Printf("No kubeconfig available: %v", err)
		clusterManager = InitEmptyClusterManager()
		log.Printf("Kubernetes ClusterManager initialized with 0 clusters (clusters can be added via admin panel)")
		return fmt.Errorf("no kubeconfig available: %v", err)
	}

	log.Printf("Kubernetes ClusterManager initialized with %d clusters", len(clusterManager.ListClusters()))
	return nil
}

// EnsureClusterManager ensures the cluster manager exists (creates empty if not)
func EnsureClusterManager() *ClusterManager {
	if clusterManager == nil {
		clusterManager = InitEmptyClusterManager()
	}
	return clusterManager
}

// GetClusterManager returns the global ClusterManager instance
func GetClusterManager() *ClusterManager {
	return clusterManager
}

// GetAllContexts returns all context names from the loaded kubeconfig
func GetAllContexts() []string {
	if clusterManager == nil {
		return []string{}
	}
	return clusterManager.ListClusters()
}

// GetClusters returns all clusters from all contexts in the kubeconfig (loaded in parallel)
func GetClusters() ([]models.KubeCluster, error) {
	if clusterManager == nil {
		return []models.KubeCluster{}, nil
	}

	contextNames := clusterManager.ListClusters()

	if len(contextNames) == 0 {
		return []models.KubeCluster{}, nil
	}

	// Process all contexts in parallel using goroutines
	type result struct {
		cluster *models.KubeCluster
		err     error
		name    string
	}

	results := make(chan result, len(contextNames))

	for _, contextName := range contextNames {
		go func(name string) {
			log.Printf("Processing context: %s", name)
			cluster, err := clusterManager.GetClusterDataLightweight(name)
			if err != nil {
				log.Printf("GetClusterDataLightweight returned error for %s: %v", name, err)
			} else if cluster != nil {
				log.Printf("GetClusterDataLightweight returned cluster for %s: ready=%v, phase=%s", name, cluster.Status.Ready, cluster.Status.Phase)
			}
			results <- result{cluster: cluster, err: err, name: name}
		}(contextName)
	}

	// Collect results from all goroutines
	var clusters []models.KubeCluster
	var skippedCount int
	for i := 0; i < len(contextNames); i++ {
		res := <-results
		if res.err != nil {
			// This should not happen since GetClusterDataLightweight now handles offline clusters
			log.Printf("SKIPPING cluster %s due to error: %v", res.name, res.err)
			skippedCount++
			continue
		}
		if res.cluster == nil {
			log.Printf("SKIPPING cluster %s due to nil cluster object", res.name)
			skippedCount++
			continue
		}
		log.Printf("Including cluster %s (ready=%v)", res.name, res.cluster.Status.Ready)
		clusters = append(clusters, *res.cluster)
	}

	log.Printf("GetClusters returning %d clusters (skipped %d out of %d total contexts)", len(clusters), skippedCount, len(contextNames))
	return clusters, nil
}

// GetCluster returns a specific cluster by ID with full namespace/deployment data
func GetCluster(clusterID string) (*models.KubeCluster, error) {
	if clusterManager == nil {
		return nil, fmt.Errorf("kubernetes client not initialized")
	}

	// Extract context name from cluster ID (format: "context-{name}")
	contextName := extractContextName(clusterID)

	// Check if cluster exists
	found := false
	for _, name := range clusterManager.ListClusters() {
		if name == contextName {
			found = true
			break
		}
	}
	if !found {
		return nil, nil // Cluster not found
	}

	// Use full data fetch for single cluster detail view
	return clusterManager.GetClusterData(contextName)
}

// GetClusterNodes returns nodes for a specific cluster
func GetClusterNodes(clusterID string) ([]models.KubeNode, error) {
	if clusterManager == nil {
		return nil, fmt.Errorf("kubernetes client not initialized")
	}

	clientset, err := clusterManager.GetClient(clusterID)
	if err != nil {
		return nil, err
	}

	nodes, err := clientset.CoreV1().Nodes().List(context.TODO(), metav1.ListOptions{})
	if err != nil {
		return nil, fmt.Errorf("failed to list nodes: %v", err)
	}

	// Fetch node metrics (gracefully handles unavailable metrics-server)
	contextName := extractContextName(clusterID)
	metricsManager := GetMetricsManager()
	nodeMetrics, _ := metricsManager.GetNodeMetrics(contextName)

	var kubeNodes []models.KubeNode
	for _, node := range nodes.Items {
		kubeNode := models.KubeNode{
			Name:        node.Name,
			Kubelet:     node.Status.NodeInfo.KubeletVersion,
			Runtime:     node.Status.NodeInfo.ContainerRuntimeVersion,
			Role:        getNodeRole(&node),
			Pods:        []models.KubePod{}, // Will be populated separately
			Labels:      node.Labels,
			Annotations: node.Annotations,
			CreatedAt:   node.CreationTimestamp.Time,
			Status:      getNodeStatus(&node),
			Capacity:    getNodeCapacity(node.Status.Capacity),
			Allocatable: getNodeCapacity(node.Status.Allocatable),
			Conditions:  getNodeConditions(&node),
		}

		// Populate metrics if available
		if nodeMetrics != nil {
			if metrics, exists := nodeMetrics[node.Name]; exists {
				kubeNode.Metrics = metrics
			}
		}

		kubeNodes = append(kubeNodes, kubeNode)
	}

	return kubeNodes, nil
}

// GetClusterPods returns pods for a specific cluster
func GetClusterPods(clusterID string) ([]models.KubePod, error) {
	return GetNamespacePods(clusterID, "")
}

// GetNamespacePods returns pods for a specific namespace (or all if namespace is empty)
func GetNamespacePods(clusterID string, namespace string) ([]models.KubePod, error) {
	if clusterManager == nil {
		return nil, fmt.Errorf("kubernetes client not initialized")
	}

	clientset, err := clusterManager.GetClient(clusterID)
	if err != nil {
		return nil, err
	}

	// Create context with timeout to prevent hanging
	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()

	pods, err := clientset.CoreV1().Pods(namespace).List(ctx, metav1.ListOptions{})
	if err != nil {
		return nil, fmt.Errorf("failed to list pods: %v", err)
	}

	// Fetch pod metrics (gracefully handles unavailable metrics-server)
	contextName := extractContextName(clusterID)
	metricsManager := GetMetricsManager()
	podMetrics, _ := metricsManager.GetPodMetrics(contextName)

	var kubePods []models.KubePod
	for _, pod := range pods.Items {
		kubePod := models.KubePod{
			Name:         pod.Name,
			Namespace:    pod.Namespace,
			Role:         getPodRole(&pod),
			IP:           pod.Status.PodIP,
			Labels:       pod.Labels,
			NodeName:     pod.Spec.NodeName,
			CreatedAt:    pod.CreationTimestamp.Time,
			RestartCount: getTotalRestartCount(&pod),
			Status:       getPodStatus(&pod),
		}

		// Populate pod-level metrics if available
		if podMetrics != nil {
			podKey := fmt.Sprintf("%s/%s", pod.Namespace, pod.Name)
			if metrics, exists := podMetrics[podKey]; exists {
				kubePod.Metrics = metrics
			}
		}

		// Get container-level metrics
		var containerMetrics map[string]*models.ResourceMetrics
		if metricsManager.IsMetricsAvailable(contextName) {
			containerMetrics, _ = metricsManager.GetContainerMetrics(contextName, pod.Namespace, pod.Name)
		}

		// Add containers with status and metrics
		for _, container := range pod.Spec.Containers {
			containerStatus := getContainerStatus(&pod, container.Name)
			kubeContainer := models.KubeContainer{
				Name:   container.Name,
				Image:  container.Image,
				Ready:  containerStatus.Ready,
				Status: containerStatus.Status,
			}

			// Populate container metrics if available
			if containerMetrics != nil {
				if metrics, exists := containerMetrics[container.Name]; exists {
					// Also populate resource requests/limits from pod spec
					metrics.CPURequest = float64(container.Resources.Requests.Cpu().MilliValue())
					metrics.MemoryRequest = container.Resources.Requests.Memory().Value()
					metrics.CPULimit = float64(container.Resources.Limits.Cpu().MilliValue())
					metrics.MemoryLimit = container.Resources.Limits.Memory().Value()
					kubeContainer.Metrics = metrics
				}
			}

			kubePod.Containers = append(kubePod.Containers, kubeContainer)
		}

		// Add volumes
		for _, volume := range pod.Spec.Volumes {
			volumeType := getVolumeType(&volume)
			kubePod.Volumes = append(kubePod.Volumes, models.KubeVolume{
				Name: volume.Name,
				Type: volumeType,
			})
		}

		kubePods = append(kubePods, kubePod)
	}

	return kubePods, nil
}

// GetSinglePod returns a single pod by namespace and name
func GetSinglePod(clusterID, namespace, podName string) (*models.KubePod, error) {
	if clusterManager == nil {
		return nil, fmt.Errorf("kubernetes client not initialized")
	}

	clientset, err := clusterManager.GetClient(clusterID)
	if err != nil {
		return nil, err
	}

	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()

	pod, err := clientset.CoreV1().Pods(namespace).Get(ctx, podName, metav1.GetOptions{})
	if err != nil {
		return nil, fmt.Errorf("failed to get pod: %v", err)
	}

	// Fetch pod metrics
	contextName := extractContextName(clusterID)
	metricsManager := GetMetricsManager()
	podMetrics, _ := metricsManager.GetPodMetrics(contextName)

	kubePod := models.KubePod{
		Name:         pod.Name,
		Namespace:    pod.Namespace,
		Role:         getPodRole(pod),
		IP:           pod.Status.PodIP,
		Labels:       pod.Labels,
		NodeName:     pod.Spec.NodeName,
		CreatedAt:    pod.CreationTimestamp.Time,
		RestartCount: getTotalRestartCount(pod),
		Status:       getPodStatus(pod),
	}

	// Populate pod-level metrics if available
	if podMetrics != nil {
		podKey := fmt.Sprintf("%s/%s", pod.Namespace, pod.Name)
		if metrics, exists := podMetrics[podKey]; exists {
			kubePod.Metrics = metrics
		}
	}

	// Get container-level metrics
	var containerMetrics map[string]*models.ResourceMetrics
	if metricsManager.IsMetricsAvailable(contextName) {
		containerMetrics, _ = metricsManager.GetContainerMetrics(contextName, pod.Namespace, pod.Name)
	}

	// Add containers with status and metrics
	for _, container := range pod.Spec.Containers {
		containerStatus := getContainerStatus(pod, container.Name)
		kubeContainer := models.KubeContainer{
			Name:   container.Name,
			Image:  container.Image,
			Ready:  containerStatus.Ready,
			Status: containerStatus.Status,
		}

		// Populate container metrics if available
		if containerMetrics != nil {
			if metrics, exists := containerMetrics[container.Name]; exists {
				metrics.CPURequest = float64(container.Resources.Requests.Cpu().MilliValue())
				metrics.MemoryRequest = container.Resources.Requests.Memory().Value()
				metrics.CPULimit = float64(container.Resources.Limits.Cpu().MilliValue())
				metrics.MemoryLimit = container.Resources.Limits.Memory().Value()
				kubeContainer.Metrics = metrics
			}
		}

		kubePod.Containers = append(kubePod.Containers, kubeContainer)
	}

	// Add volumes
	for _, volume := range pod.Spec.Volumes {
		volumeType := getVolumeType(&volume)
		kubePod.Volumes = append(kubePod.Volumes, models.KubeVolume{
			Name: volume.Name,
			Type: volumeType,
		})
	}

	return &kubePod, nil
}

// GetSingleDeployment returns a single deployment by namespace and name
func GetSingleDeployment(clusterID, namespace, deploymentName string) (*models.KubeDeployment, error) {
	if clusterManager == nil {
		return nil, fmt.Errorf("kubernetes client not initialized")
	}

	clientset, err := clusterManager.GetClient(clusterID)
	if err != nil {
		return nil, err
	}

	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()

	deployment, err := clientset.AppsV1().Deployments(namespace).Get(ctx, deploymentName, metav1.GetOptions{})
	if err != nil {
		return nil, fmt.Errorf("failed to get deployment: %v", err)
	}

	kubeDeployment := models.KubeDeployment{
		Name:            deployment.Name,
		Namespace:       deployment.Namespace,
		Replicas:        *deployment.Spec.Replicas,
		ReadyReplicas:   deployment.Status.ReadyReplicas,
		Labels:          deployment.Labels,
		Strategy:        string(deployment.Spec.Strategy.Type),
		Selector:        fmt.Sprintf("%v", deployment.Spec.Selector.MatchLabels),
		CreatedAt:       deployment.CreationTimestamp.Time,
		Status:          getDeploymentStatus(deployment),
	}

	return &kubeDeployment, nil
}

// GetClusterServices returns services for a specific cluster
func GetClusterServices(clusterID string) ([]models.KubeService, error) {
	if clusterManager == nil {
		return nil, fmt.Errorf("kubernetes client not initialized")
	}

	clientset, err := clusterManager.GetClient(clusterID)
	if err != nil {
		return nil, err
	}

	services, err := clientset.CoreV1().Services("").List(context.TODO(), metav1.ListOptions{})
	if err != nil {
		return nil, fmt.Errorf("failed to list services: %v", err)
	}

	var kubeServices []models.KubeService
	for _, svc := range services.Items {
		kubeService := models.KubeService{
			Name:        svc.Name,
			Namespace:   svc.Namespace,
			Type:        string(svc.Spec.Type),
			ClusterIP:   svc.Spec.ClusterIP,
			Selector:    fmt.Sprintf("%v", svc.Spec.Selector),
			Role:        getServiceRole(&svc),
			Labels:      svc.Labels,
			CreatedAt:   svc.CreationTimestamp.Time,
			Status:      getServiceStatus(&svc),
			Pods:        []models.KubePod{}, // Can be populated with related pods
			ExternalIPs: svc.Spec.ExternalIPs,
		}

		// Handle LoadBalancer IP
		if len(svc.Status.LoadBalancer.Ingress) > 0 {
			kubeService.LoadBalancerIP = svc.Status.LoadBalancer.Ingress[0].IP
		}

		// Convert ports
		for _, port := range svc.Spec.Ports {
			servicePort := models.ServicePort{
				Name:       port.Name,
				Port:       port.Port,
				TargetPort: port.TargetPort.String(),
				Protocol:   string(port.Protocol),
			}
			if port.NodePort != 0 {
				servicePort.NodePort = port.NodePort
				kubeService.NodePort = &port.NodePort
			}
			kubeService.Ports = append(kubeService.Ports, servicePort)
		}

		kubeServices = append(kubeServices, kubeService)
	}

	return kubeServices, nil
}

// GetClusterDeployments returns deployments for a specific cluster
func GetClusterDeployments(clusterID string) ([]models.KubeDeployment, error) {
	if clusterManager == nil {
		return nil, fmt.Errorf("kubernetes client not initialized")
	}

	clientset, err := clusterManager.GetClient(clusterID)
	if err != nil {
		return nil, err
	}

	deployments, err := clientset.AppsV1().Deployments("").List(context.TODO(), metav1.ListOptions{})
	if err != nil {
		return nil, fmt.Errorf("failed to list deployments: %v", err)
	}

	var kubeDeployments []models.KubeDeployment
	for _, deployment := range deployments.Items {
		kubeDeployment := models.KubeDeployment{
			Name:              deployment.Name,
			Namespace:         deployment.Namespace,
			Replicas:          *deployment.Spec.Replicas,
			ReadyReplicas:     deployment.Status.ReadyReplicas,
			AvailableReplicas: deployment.Status.AvailableReplicas,
			Selector:          fmt.Sprintf("%v", deployment.Spec.Selector.MatchLabels),
			Template:          deployment.Spec.Template.Name,
			Strategy:          string(deployment.Spec.Strategy.Type),
			Role:              getDeploymentRole(&deployment),
			Labels:            deployment.Labels,
			CreatedAt:         deployment.CreationTimestamp.Time,
			Status:            getDeploymentStatus(&deployment),
		}

		kubeDeployments = append(kubeDeployments, kubeDeployment)
	}

	return kubeDeployments, nil
}

// GetClusterNamespaces returns namespaces for a specific cluster
func GetClusterNamespaces(clusterID string) ([]models.KubeNamespace, error) {
	if clusterManager == nil {
		return nil, fmt.Errorf("kubernetes client not initialized")
	}

	clientset, err := clusterManager.GetClient(clusterID)
	if err != nil {
		return nil, err
	}

	return getClusterNamespaces(clientset)
}

// getClusterNamespaces returns namespaces using the provided clientset
func getClusterNamespaces(cs *kubernetes.Clientset) ([]models.KubeNamespace, error) {
	namespaces, err := cs.CoreV1().Namespaces().List(context.TODO(), metav1.ListOptions{})
	if err != nil {
		return nil, fmt.Errorf("failed to list namespaces: %v", err)
	}

	var kubeNamespaces []models.KubeNamespace
	for _, ns := range namespaces.Items {
		// Get deployments for this namespace
		deploymentList, err := cs.AppsV1().Deployments(ns.Name).List(context.TODO(), metav1.ListOptions{})
		if err != nil {
			log.Printf("Failed to get deployments for namespace %s: %v", ns.Name, err)
			continue
		}

		var deployments []models.KubeDeployment
		for _, deployment := range deploymentList.Items {
			// Extract container images for template field
			var images []string
			for _, container := range deployment.Spec.Template.Spec.Containers {
				images = append(images, fmt.Sprintf("image: %s", container.Image))
			}
			templateStr := strings.Join(images, ", ")

			deployments = append(deployments, models.KubeDeployment{
				Name:              deployment.Name,
				Namespace:         deployment.Namespace,
				Replicas:          *deployment.Spec.Replicas,
				ReadyReplicas:     deployment.Status.ReadyReplicas,
				AvailableReplicas: deployment.Status.AvailableReplicas,
				Selector:          fmt.Sprintf("%v", deployment.Spec.Selector.MatchLabels),
				Template:          templateStr,
				Strategy:          string(deployment.Spec.Strategy.Type),
				Role:              getDeploymentRole(&deployment),
				Labels:            deployment.Labels,
				CreatedAt:         deployment.CreationTimestamp.Time,
				Status:            getDeploymentStatus(&deployment),
			})
		}

		// Get services for this namespace
		serviceList, err := cs.CoreV1().Services(ns.Name).List(context.TODO(), metav1.ListOptions{})
		if err != nil {
			log.Printf("Failed to get services for namespace %s: %v", ns.Name, err)
			continue
		}

		var services []models.KubeService
		for _, svc := range serviceList.Items {
			kubeService := models.KubeService{
				Name:        svc.Name,
				Namespace:   svc.Namespace,
				Type:        string(svc.Spec.Type),
				ClusterIP:   svc.Spec.ClusterIP,
				Selector:    fmt.Sprintf("%v", svc.Spec.Selector),
				Role:        getServiceRole(&svc),
				Labels:      svc.Labels,
				CreatedAt:   svc.CreationTimestamp.Time,
				Status:      getServiceStatus(&svc),
				Pods:        []models.KubePod{},
				ExternalIPs: svc.Spec.ExternalIPs,
			}

			// Convert ports
			for _, port := range svc.Spec.Ports {
				servicePort := models.ServicePort{
					Name:       port.Name,
					Port:       port.Port,
					TargetPort: port.TargetPort.String(),
					Protocol:   string(port.Protocol),
				}
				if port.NodePort != 0 {
					servicePort.NodePort = port.NodePort
					kubeService.NodePort = &port.NodePort
				}
				kubeService.Ports = append(kubeService.Ports, servicePort)
			}

			services = append(services, kubeService)
		}

		// Get pod count for this namespace
		podList, err := cs.CoreV1().Pods(ns.Name).List(context.TODO(), metav1.ListOptions{})
		podCount := 0
		if err == nil {
			podCount = len(podList.Items)
		}

		kubeNamespace := models.KubeNamespace{
			Name:        ns.Name,
			Deployments: deployments,
			Services:    services,
			PodCount:    podCount,
			Labels:      ns.Labels,
			CreatedAt:   ns.CreationTimestamp.Time,
			Status:      getNamespaceStatus(&ns),
		}

		kubeNamespaces = append(kubeNamespaces, kubeNamespace)
	}

	return kubeNamespaces, nil
}

// getClusterDataLightweight returns minimal cluster info without loading all resources
func getClusterDataLightweight(contextName string, cs *kubernetes.Clientset) (*models.KubeCluster, error) {
	// Get basic cluster info
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	version, err := cs.Discovery().ServerVersion()
	if err != nil {
		return nil, fmt.Errorf("failed to get server version: %v", err)
	}

	// Detect region and provider from server URL and node labels
	serverURL := ""
	if clusterManager != nil {
		serverURL = clusterManager.GetServerURL(contextName)
	}
	region := DetectClusterRegion(cs, serverURL, contextName)
	provider := DetectCloudProvider(cs, serverURL)

	cluster := &models.KubeCluster{
		ID:       fmt.Sprintf("context-%s", contextName),
		Name:     contextName,
		Version:  version.GitVersion,
		Region:   region,
		Provider: provider,
		Status: models.ResourceStatus{
			Phase:       "Running",
			Ready:       true,
			LastUpdated: time.Now(),
		},
	}

	// Get quick counts without loading full data
	// Node count - also build node list for metrics calculation
	var kubeNodes []models.KubeNode
	var totalPodCapacity int
	nodes, err := cs.CoreV1().Nodes().List(ctx, metav1.ListOptions{Limit: 1000})
	if err == nil {
		cluster.Summary.TotalNodes = len(nodes.Items)
		for _, node := range nodes.Items {
			if isNodeReady(&node) {
				cluster.Summary.ReadyNodes++
			}
			// Build minimal node info for metrics calculation
			kubeNodes = append(kubeNodes, models.KubeNode{
				Name:        node.Name,
				Capacity:    getNodeCapacity(node.Status.Capacity),
				Allocatable: getNodeCapacity(node.Status.Allocatable),
			})
			// Sum pod capacity from allocatable (not capacity, as allocatable is what's actually available)
			if pods := node.Status.Allocatable.Pods(); pods != nil {
				totalPodCapacity += int(pods.Value())
			}
		}
	}
	cluster.Summary.PodCapacity = totalPodCapacity

	// Namespace count
	namespaces, err := cs.CoreV1().Namespaces().List(ctx, metav1.ListOptions{})
	if err == nil {
		cluster.Summary.TotalNamespaces = len(namespaces.Items)
	}

	// Pod count (just count, don't load full data)
	pods, err := cs.CoreV1().Pods("").List(ctx, metav1.ListOptions{Limit: 10000})
	if err == nil {
		cluster.Summary.TotalPods = len(pods.Items)
		for _, pod := range pods.Items {
			if pod.Status.Phase == v1.PodRunning {
				cluster.Summary.RunningPods++
			} else if pod.Status.Phase == v1.PodPending {
				cluster.Summary.PendingPods++
			}
		}
	}

	// Deployment count
	deployments, err := cs.AppsV1().Deployments("").List(ctx, metav1.ListOptions{Limit: 1000})
	if err == nil {
		cluster.Summary.TotalDeployments = len(deployments.Items)
	}

	// Service count
	services, err := cs.CoreV1().Services("").List(ctx, metav1.ListOptions{Limit: 1000})
	if err == nil {
		cluster.Summary.TotalServices = len(services.Items)
	}

	// Calculate real utilization from metrics
	metricsManager := GetMetricsManager()
	cpuPercent, memPercent, metricsAvailable := metricsManager.CalculateClusterUtilization(contextName, kubeNodes)
	cluster.Summary.CPUUtilization = cpuPercent
	cluster.Summary.MemoryUtilization = memPercent
	cluster.Summary.MetricsAvailable = metricsAvailable

	// Calculate pod utilization
	if cluster.Summary.PodCapacity > 0 {
		cluster.Summary.PodUtilization = (float64(cluster.Summary.TotalPods) / float64(cluster.Summary.PodCapacity)) * 100
	}

	return cluster, nil
}

// isNodeReady checks if a node is ready
func isNodeReady(node *v1.Node) bool {
	for _, condition := range node.Status.Conditions {
		if condition.Type == v1.NodeReady {
			return condition.Status == v1.ConditionTrue
		}
	}
	return false
}

// getClusterData creates a cluster representation from the given clientset
func getClusterData(contextName string, cs *kubernetes.Clientset) (*models.KubeCluster, error) {
	// Get basic cluster info
	version, err := cs.Discovery().ServerVersion()
	if err != nil {
		return nil, fmt.Errorf("failed to get server version: %v", err)
	}

	// Detect region and provider from server URL and node labels
	serverURL := ""
	if clusterManager != nil {
		serverURL = clusterManager.GetServerURL(contextName)
	}
	region := DetectClusterRegion(cs, serverURL, contextName)
	provider := DetectCloudProvider(cs, serverURL)

	cluster := &models.KubeCluster{
		ID:       fmt.Sprintf("context-%s", contextName),
		Name:     contextName,
		Version:  version.GitVersion,
		Region:   region,
		Provider: provider,
		Status:   getClusterStatus(),
	}

	// Get control plane nodes
	controlPlaneNodes, err := getControlPlaneNodes(cs)
	if err != nil {
		log.Printf("Failed to get control plane nodes for %s: %v", contextName, err)
	} else {
		cluster.ControlPlane.Nodes = controlPlaneNodes
	}

	// Get worker nodes
	workerNodes, err := getWorkerNodes(cs)
	if err != nil {
		log.Printf("Failed to get worker nodes for %s: %v", contextName, err)
	} else {
		cluster.Nodes = workerNodes
	}

	// Get namespaces with deployments and services
	namespaces, err := getClusterNamespaces(cs)
	if err != nil {
		log.Printf("Failed to get namespaces for %s: %v", contextName, err)
	} else {
		cluster.Namespaces = namespaces
	}

	// Calculate cluster summary
	cluster.Summary = calculateClusterSummary(cluster)

	return cluster, nil
}

// getControlPlaneNodes returns control plane nodes
func getControlPlaneNodes(cs *kubernetes.Clientset) ([]models.KubeNode, error) {
	nodes, err := cs.CoreV1().Nodes().List(context.TODO(), metav1.ListOptions{
		LabelSelector: "node-role.kubernetes.io/control-plane",
	})
	if err != nil {
		return nil, err
	}

	var controlPlaneNodes []models.KubeNode
	for _, node := range nodes.Items {
		controlPlaneNodes = append(controlPlaneNodes, models.KubeNode{
			Name:        node.Name,
			Kubelet:     node.Status.NodeInfo.KubeletVersion,
			Runtime:     node.Status.NodeInfo.ContainerRuntimeVersion,
			Role:        "control-plane",
			Capacity:    getNodeCapacity(node.Status.Capacity),
			Allocatable: getNodeCapacity(node.Status.Allocatable),
			Labels:      node.Labels,
			Status:      getNodeStatus(&node),
			CreatedAt:   node.CreationTimestamp.Time,
		})
	}

	return controlPlaneNodes, nil
}

// getWorkerNodes returns worker nodes
func getWorkerNodes(cs *kubernetes.Clientset) ([]models.KubeNode, error) {
	nodes, err := cs.CoreV1().Nodes().List(context.TODO(), metav1.ListOptions{})
	if err != nil {
		return nil, err
	}

	var workerNodes []models.KubeNode
	for _, node := range nodes.Items {
		// Skip control plane nodes
		if _, isControlPlane := node.Labels["node-role.kubernetes.io/control-plane"]; isControlPlane {
			continue
		}

		workerNodes = append(workerNodes, models.KubeNode{
			Name:        node.Name,
			Kubelet:     node.Status.NodeInfo.KubeletVersion,
			Runtime:     node.Status.NodeInfo.ContainerRuntimeVersion,
			Role:        "worker",
			Capacity:    getNodeCapacity(node.Status.Capacity),
			Allocatable: getNodeCapacity(node.Status.Allocatable),
			Labels:      node.Labels,
			Status:      getNodeStatus(&node),
			CreatedAt:   node.CreationTimestamp.Time,
		})
	}

	return workerNodes, nil
}

// Helper functions for determining roles
func getNodeRole(node *v1.Node) string {
	if _, ok := node.Labels["node-role.kubernetes.io/control-plane"]; ok {
		return "control-plane"
	}
	return "worker"
}

func getPodRole(pod *v1.Pod) string {
	if app, ok := pod.Labels["app"]; ok {
		return app
	}
	if k8sApp, ok := pod.Labels["k8s-app"]; ok {
		return k8sApp
	}
	return "unknown"
}

func getDeploymentRole(deployment *appsv1.Deployment) string {
	if app, ok := deployment.Labels["app"]; ok {
		return app
	}
	return "unknown"
}

func getServiceRole(service *v1.Service) string {
	if app, ok := service.Labels["app"]; ok {
		return app
	}
	return "unknown"
}

// Helper functions for status and metrics

func getPodStatus(pod *v1.Pod) models.ResourceStatus {
	phase := string(pod.Status.Phase)
	ready := isPodReady(pod)
	reason := pod.Status.Reason
	message := pod.Status.Message

	return models.ResourceStatus{
		Phase:       phase,
		Ready:       ready,
		Reason:      reason,
		Message:     message,
		LastUpdated: time.Now(), // In a real implementation, this would be the last transition time
	}
}

func isPodReady(pod *v1.Pod) bool {
	for _, condition := range pod.Status.Conditions {
		if condition.Type == v1.PodReady {
			return condition.Status == v1.ConditionTrue
		}
	}
	return false
}

func getContainerStatus(pod *v1.Pod, containerName string) struct {
	Ready  bool
	Status models.ResourceStatus
} {
	for _, containerStatus := range pod.Status.ContainerStatuses {
		if containerStatus.Name == containerName {
			status := models.ResourceStatus{
				Ready:       containerStatus.Ready,
				LastUpdated: time.Now(),
			}

			if containerStatus.State.Running != nil {
				status.Phase = "Running"
			} else if containerStatus.State.Waiting != nil {
				status.Phase = "Waiting"
				status.Reason = containerStatus.State.Waiting.Reason
				status.Message = containerStatus.State.Waiting.Message
			} else if containerStatus.State.Terminated != nil {
				status.Phase = "Terminated"
				status.Reason = containerStatus.State.Terminated.Reason
				status.Message = containerStatus.State.Terminated.Message
			} else {
				status.Phase = "Unknown"
			}

			return struct {
				Ready  bool
				Status models.ResourceStatus
			}{
				Ready:  containerStatus.Ready,
				Status: status,
			}
		}
	}

	return struct {
		Ready  bool
		Status models.ResourceStatus
	}{
		Ready: false,
		Status: models.ResourceStatus{
			Phase:       "Unknown",
			Ready:       false,
			LastUpdated: time.Now(),
		},
	}
}

func getTotalRestartCount(pod *v1.Pod) int32 {
	var total int32
	for _, containerStatus := range pod.Status.ContainerStatuses {
		total += containerStatus.RestartCount
	}
	return total
}

func getVolumeType(volume *v1.Volume) string {
	if volume.HostPath != nil {
		return "hostPath"
	} else if volume.ConfigMap != nil {
		return "configMap"
	} else if volume.Secret != nil {
		return "secret"
	} else if volume.PersistentVolumeClaim != nil {
		return "persistentVolumeClaim"
	} else if volume.EmptyDir != nil {
		return "emptyDir"
	} else if volume.Projected != nil {
		return "projected"
	} else if volume.DownwardAPI != nil {
		return "downwardAPI"
	}
	return "unknown"
}

func getNodeStatus(node *v1.Node) models.ResourceStatus {
	ready := false
	reason := ""
	message := ""

	for _, condition := range node.Status.Conditions {
		if condition.Type == v1.NodeReady {
			ready = condition.Status == v1.ConditionTrue
			reason = condition.Reason
			message = condition.Message
			break
		}
	}

	phase := "Ready"
	if !ready {
		phase = "NotReady"
	}

	return models.ResourceStatus{
		Phase:       phase,
		Ready:       ready,
		Reason:      reason,
		Message:     message,
		LastUpdated: time.Now(),
	}
}

func getNodeCapacity(capacity v1.ResourceList) models.NodeCapacity {
	return models.NodeCapacity{
		CPU:              capacity.Cpu().String(),
		Memory:           capacity.Memory().String(),
		Pods:             capacity.Pods().String(),
		EphemeralStorage: capacity.StorageEphemeral().String(),
		Storage:          capacity.Storage().String(),
	}
}

func getNodeConditions(node *v1.Node) []models.NodeCondition {
	var conditions []models.NodeCondition
	for _, condition := range node.Status.Conditions {
		conditions = append(conditions, models.NodeCondition{
			Type:               string(condition.Type),
			Status:             string(condition.Status),
			Reason:             condition.Reason,
			Message:            condition.Message,
			LastTransitionTime: condition.LastTransitionTime.Time,
		})
	}
	return conditions
}

func getServiceStatus(service *v1.Service) models.ResourceStatus {
	// Services are generally always ready if they exist
	return models.ResourceStatus{
		Phase:       "Active",
		Ready:       true,
		LastUpdated: time.Now(),
	}
}

func getDeploymentStatus(deployment *appsv1.Deployment) models.ResourceStatus {
	ready := deployment.Status.ReadyReplicas == *deployment.Spec.Replicas
	phase := "Available"
	reason := ""
	message := ""

	if !ready {
		phase = "Progressing"
		if deployment.Status.ReadyReplicas == 0 {
			phase = "Unavailable"
		}
	}

	// Check deployment conditions for more details
	for _, condition := range deployment.Status.Conditions {
		if condition.Type == appsv1.DeploymentProgressing {
			reason = condition.Reason
			message = condition.Message
			break
		}
	}

	return models.ResourceStatus{
		Phase:       phase,
		Ready:       ready,
		Reason:      reason,
		Message:     message,
		LastUpdated: time.Now(),
	}
}

func getNamespaceStatus(namespace *v1.Namespace) models.ResourceStatus {
	phase := string(namespace.Status.Phase)
	ready := phase == "Active"

	return models.ResourceStatus{
		Phase:       phase,
		Ready:       ready,
		LastUpdated: time.Now(),
	}
}

func getClusterStatus() models.ResourceStatus {
	// Simple cluster status - in a real implementation this would check various cluster components
	return models.ResourceStatus{
		Phase:       "Running",
		Ready:       true,
		LastUpdated: time.Now(),
	}
}

func calculateClusterSummary(cluster *models.KubeCluster) models.ClusterSummary {
	summary := models.ClusterSummary{}

	// Count nodes
	summary.TotalNodes = len(cluster.Nodes) + len(cluster.ControlPlane.Nodes)
	for _, node := range cluster.Nodes {
		if node.Status.Ready {
			summary.ReadyNodes++
		}
	}
	for _, node := range cluster.ControlPlane.Nodes {
		if node.Status.Ready {
			summary.ReadyNodes++
		}
	}

	// Count resources from namespaces
	summary.TotalNamespaces = len(cluster.Namespaces)
	for _, namespace := range cluster.Namespaces {
		summary.TotalDeployments += len(namespace.Deployments)
		summary.TotalServices += len(namespace.Services)
		summary.TotalPods += namespace.PodCount

		// Count pod states (this is simplified - in reality we'd get actual pod status)
		for _, deployment := range namespace.Deployments {
			if deployment.Status.Ready {
				summary.RunningPods += int(deployment.ReadyReplicas)
			} else {
				summary.PendingPods += int(deployment.Replicas - deployment.ReadyReplicas)
			}
		}
	}

	// Calculate real utilization from metrics
	contextName := extractContextName(cluster.ID)
	metricsManager := GetMetricsManager()

	// Combine all nodes for utilization calculation
	allNodes := append(cluster.Nodes, cluster.ControlPlane.Nodes...)
	cpuPercent, memPercent, metricsAvailable := metricsManager.CalculateClusterUtilization(contextName, allNodes)

	summary.CPUUtilization = cpuPercent
	summary.MemoryUtilization = memPercent
	summary.MetricsAvailable = metricsAvailable

	// Calculate pod capacity from node allocatable
	for _, node := range allNodes {
		podCapacity := parsePodCapacity(node.Allocatable.Pods)
		summary.PodCapacity += podCapacity
	}

	// Calculate pod utilization
	if summary.PodCapacity > 0 {
		summary.PodUtilization = (float64(summary.TotalPods) / float64(summary.PodCapacity)) * 100
	}

	return summary
}

// extractContextName extracts the context name from a cluster ID
// Handles legacy format "context-{contextName}" and direct context names
func extractContextName(clusterID string) string {
	if len(clusterID) > 8 && clusterID[:8] == "context-" {
		return clusterID[8:]
	}
	return clusterID
}

// parsePodCapacity parses pod capacity string to int
// Examples: "110" -> 110
func parsePodCapacity(pods string) int {
	if pods == "" {
		return 0
	}
	var capacity int
	fmt.Sscanf(pods, "%d", &capacity)
	return capacity
}

// GetPodLogs fetches logs for a specific pod
func GetPodLogs(clusterID, namespace, podName, container string, tailLines int64) (string, error) {
	if clusterManager == nil {
		return "", fmt.Errorf("kubernetes client not initialized")
	}

	clientset, err := clusterManager.GetClient(clusterID)
	if err != nil {
		return "", err
	}

	opts := &v1.PodLogOptions{}
	if container != "" {
		opts.Container = container
	}
	if tailLines > 0 {
		opts.TailLines = &tailLines
	}

	req := clientset.CoreV1().Pods(namespace).GetLogs(podName, opts)
	stream, err := req.Stream(context.TODO())
	if err != nil {
		return "", fmt.Errorf("failed to get logs stream: %v", err)
	}
	defer stream.Close()

	// Read all logs into a buffer
	buf := new(strings.Builder)
	_, err = io.Copy(buf, stream)
	if err != nil {
		return "", fmt.Errorf("failed to read logs: %v", err)
	}

	return buf.String(), nil
}

// GetPodEvents fetches events for a specific pod
func GetPodEvents(clusterID, namespace, podName string) ([]models.KubeEvent, error) {
	return getResourceEvents(clusterID, namespace, "Pod", podName)
}

// GetNodeEvents fetches events for a specific node
func GetNodeEvents(clusterID, nodeName string) ([]models.KubeEvent, error) {
	// Node events are typically in the default namespace or all namespaces
	return getResourceEvents(clusterID, "", "Node", nodeName)
}

// GetDeploymentEvents fetches events for a deployment and its pods
func GetDeploymentEvents(clusterID, namespace, deploymentName string) ([]models.KubeEvent, error) {
	if clusterManager == nil {
		return nil, fmt.Errorf("kubernetes client not initialized")
	}

	clientset, err := clusterManager.GetClient(clusterID)
	if err != nil {
		return nil, err
	}

	// Get the deployment to find its label selector
	deployment, err := clientset.AppsV1().Deployments(namespace).Get(context.TODO(), deploymentName, metav1.GetOptions{})
	if err != nil {
		return nil, fmt.Errorf("failed to get deployment: %v", err)
	}

	// Get all events in the namespace (we'll filter them)
	allEvents, err := clientset.CoreV1().Events(namespace).List(context.TODO(), metav1.ListOptions{})
	if err != nil {
		return nil, fmt.Errorf("failed to list events: %v", err)
	}

	// Build a set of pod names belonging to this deployment
	labelSelector := metav1.FormatLabelSelector(deployment.Spec.Selector)
	pods, err := clientset.CoreV1().Pods(namespace).List(context.TODO(), metav1.ListOptions{
		LabelSelector: labelSelector,
	})
	if err != nil {
		return nil, fmt.Errorf("failed to list pods: %v", err)
	}

	podNames := make(map[string]bool)
	for _, pod := range pods.Items {
		podNames[pod.Name] = true
	}

	// Also get ReplicaSet names for this deployment
	replicaSets, err := clientset.AppsV1().ReplicaSets(namespace).List(context.TODO(), metav1.ListOptions{
		LabelSelector: labelSelector,
	})
	rsNames := make(map[string]bool)
	if err == nil {
		for _, rs := range replicaSets.Items {
			// Check if this RS is owned by our deployment
			for _, owner := range rs.OwnerReferences {
				if owner.Kind == "Deployment" && owner.Name == deploymentName {
					rsNames[rs.Name] = true
					break
				}
			}
		}
	}

	// Filter events to those related to the deployment, its pods, or its replicasets
	var relevantEvents []v1.Event
	for _, event := range allEvents.Items {
		obj := event.InvolvedObject
		// Include events for: the deployment itself, its pods, or its replicasets
		if (obj.Kind == "Deployment" && obj.Name == deploymentName) ||
			(obj.Kind == "Pod" && podNames[obj.Name]) ||
			(obj.Kind == "ReplicaSet" && rsNames[obj.Name]) {
			relevantEvents = append(relevantEvents, event)
		}
	}

	return convertEvents(relevantEvents), nil
}

// GetNamespaceEvents fetches all events in a namespace
func GetNamespaceEvents(clusterID, namespace string) ([]models.KubeEvent, error) {
	if clusterManager == nil {
		return nil, fmt.Errorf("kubernetes client not initialized")
	}

	clientset, err := clusterManager.GetClient(clusterID)
	if err != nil {
		return nil, err
	}

	// List all events in the namespace
	events, err := clientset.CoreV1().Events(namespace).List(context.TODO(), metav1.ListOptions{})
	if err != nil {
		return nil, fmt.Errorf("failed to list events: %v", err)
	}

	return convertEvents(events.Items), nil
}

// getResourceEvents fetches events for a specific resource
func getResourceEvents(clusterID, namespace, kind, name string) ([]models.KubeEvent, error) {
	if clusterManager == nil {
		return nil, fmt.Errorf("kubernetes client not initialized")
	}

	clientset, err := clusterManager.GetClient(clusterID)
	if err != nil {
		return nil, err
	}

	// Build field selector to filter events by involved object
	fieldSelector := fmt.Sprintf("involvedObject.name=%s,involvedObject.kind=%s", name, kind)

	// For node events, search across all namespaces
	searchNamespace := namespace
	if kind == "Node" {
		searchNamespace = "" // Empty string means all namespaces
	}

	// List events matching the field selector
	events, err := clientset.CoreV1().Events(searchNamespace).List(context.TODO(), metav1.ListOptions{
		FieldSelector: fieldSelector,
	})
	if err != nil {
		return nil, fmt.Errorf("failed to list events: %v", err)
	}

	return convertEvents(events.Items), nil
}

// convertEvents converts Kubernetes events to our model
func convertEvents(events []v1.Event) []models.KubeEvent {
	result := make([]models.KubeEvent, 0, len(events))

	for _, event := range events {
		// Determine timestamps - use EventTime for newer events, fall back to legacy fields
		firstTimestamp := event.FirstTimestamp.Time
		lastTimestamp := event.LastTimestamp.Time

		// If using new event series, use those times
		if event.Series != nil {
			lastTimestamp = event.Series.LastObservedTime.Time
		}
		if !event.EventTime.IsZero() {
			if firstTimestamp.IsZero() {
				firstTimestamp = event.EventTime.Time
			}
			if lastTimestamp.IsZero() {
				lastTimestamp = event.EventTime.Time
			}
		}

		// Determine count
		count := event.Count
		if count == 0 {
			count = 1
		}
		if event.Series != nil && event.Series.Count > count {
			count = event.Series.Count
		}

		// Build source string
		source := event.Source.Component
		if event.Source.Host != "" {
			source = fmt.Sprintf("%s/%s", source, event.Source.Host)
		}
		if source == "" && event.ReportingController != "" {
			source = event.ReportingController
		}

		result = append(result, models.KubeEvent{
			Type:           event.Type,
			Reason:         event.Reason,
			Message:        event.Message,
			Count:          count,
			FirstTimestamp: firstTimestamp,
			LastTimestamp:  lastTimestamp,
			Source:         source,
			ObjectKind:     event.InvolvedObject.Kind,
			ObjectName:     event.InvolvedObject.Name,
		})
	}

	// Sort by last timestamp (newest first)
	for i := 0; i < len(result)-1; i++ {
		for j := i + 1; j < len(result); j++ {
			if result[j].LastTimestamp.After(result[i].LastTimestamp) {
				result[i], result[j] = result[j], result[i]
			}
		}
	}

	return result
}

// GetDeploymentPods fetches pods for a specific deployment
func GetDeploymentPods(clusterID, namespace, deploymentName string) ([]models.KubePod, error) {
	if clusterManager == nil {
		return nil, fmt.Errorf("kubernetes client not initialized")
	}

	clientset, err := clusterManager.GetClient(clusterID)
	if err != nil {
		return nil, err
	}

	// First get the deployment to find its selector
	deployment, err := clientset.AppsV1().Deployments(namespace).Get(context.TODO(), deploymentName, metav1.GetOptions{})
	if err != nil {
		return nil, fmt.Errorf("failed to get deployment: %v", err)
	}

	// Build label selector from deployment's selector
	var selectorParts []string
	for key, value := range deployment.Spec.Selector.MatchLabels {
		selectorParts = append(selectorParts, fmt.Sprintf("%s=%s", key, value))
	}
	labelSelector := strings.Join(selectorParts, ",")

	// List pods matching the selector
	pods, err := clientset.CoreV1().Pods(namespace).List(context.TODO(), metav1.ListOptions{
		LabelSelector: labelSelector,
	})
	if err != nil {
		return nil, fmt.Errorf("failed to list pods: %v", err)
	}

	var kubePods []models.KubePod
	for _, pod := range pods.Items {
		kubePod := models.KubePod{
			Name:         pod.Name,
			Namespace:    pod.Namespace,
			Role:         getPodRole(&pod),
			IP:           pod.Status.PodIP,
			Labels:       pod.Labels,
			NodeName:     pod.Spec.NodeName,
			CreatedAt:    pod.CreationTimestamp.Time,
			RestartCount: getTotalRestartCount(&pod),
			Status:       getPodStatus(&pod),
		}

		// Add containers
		for _, container := range pod.Spec.Containers {
			containerStatus := getContainerStatus(&pod, container.Name)
			kubeContainer := models.KubeContainer{
				Name:   container.Name,
				Image:  container.Image,
				Ready:  containerStatus.Ready,
				Status: containerStatus.Status,
			}
			kubePod.Containers = append(kubePod.Containers, kubeContainer)
		}

		kubePods = append(kubePods, kubePod)
	}

	return kubePods, nil
}
