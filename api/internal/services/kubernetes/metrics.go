package kubernetes

import (
	"context"
	"fmt"
	"log"
	"sync"

	"kubey/api/internal/models"

	metav1 "k8s.io/apimachinery/pkg/apis/meta/v1"
	"k8s.io/client-go/rest"
	metricsv1beta1 "k8s.io/metrics/pkg/apis/metrics/v1beta1"
	metricsclientset "k8s.io/metrics/pkg/client/clientset/versioned"
)

// MetricsClient wraps the Kubernetes metrics client for a single cluster
type MetricsClient struct {
	clientset *metricsclientset.Clientset
	available bool
}

// MetricsManager manages metrics clients for multiple clusters
type MetricsManager struct {
	clients map[string]*MetricsClient
	mu      sync.RWMutex
}

// Global metrics manager instance
var metricsManager *MetricsManager
var metricsManagerOnce sync.Once

// GetMetricsManager returns the singleton metrics manager
func GetMetricsManager() *MetricsManager {
	metricsManagerOnce.Do(func() {
		metricsManager = &MetricsManager{
			clients: make(map[string]*MetricsClient),
		}
	})
	return metricsManager
}

// InitMetricsClient initializes a metrics client for a specific cluster context
func (mm *MetricsManager) InitMetricsClient(contextName string, config *rest.Config) error {
	mm.mu.Lock()
	defer mm.mu.Unlock()

	// Create metrics clientset
	metricsClient, err := metricsclientset.NewForConfig(config)
	if err != nil {
		log.Printf("[Metrics] Failed to create metrics client for '%s': %v", contextName, err)
		mm.clients[contextName] = &MetricsClient{
			clientset: nil,
			available: false,
		}
		return err
	}

	// Test if metrics-server is available by attempting to list node metrics
	ctx := context.TODO()
	_, err = metricsClient.MetricsV1beta1().NodeMetricses().List(ctx, metav1.ListOptions{Limit: 1})
	if err != nil {
		log.Printf("[Metrics] Metrics-server not available for '%s': %v", contextName, err)
		mm.clients[contextName] = &MetricsClient{
			clientset: metricsClient,
			available: false,
		}
		return nil // Not an error - metrics-server just isn't installed
	}

	log.Printf("[Metrics] ✓ Metrics-server available for '%s'", contextName)
	mm.clients[contextName] = &MetricsClient{
		clientset: metricsClient,
		available: true,
	}
	return nil
}

// IsMetricsAvailable checks if metrics-server is available for a cluster
func (mm *MetricsManager) IsMetricsAvailable(contextName string) bool {
	mm.mu.RLock()
	defer mm.mu.RUnlock()

	client, exists := mm.clients[contextName]
	if !exists {
		return false
	}
	return client.available
}

// GetMetricsClient returns the metrics clientset for a specific cluster
func (mm *MetricsManager) GetMetricsClient(contextName string) (*metricsclientset.Clientset, bool) {
	mm.mu.RLock()
	defer mm.mu.RUnlock()

	client, exists := mm.clients[contextName]
	if !exists || !client.available {
		return nil, false
	}
	return client.clientset, true
}

// GetNodeMetrics fetches metrics for all nodes in a cluster
// Returns a map of node name -> ResourceMetrics
func (mm *MetricsManager) GetNodeMetrics(contextName string) (map[string]*models.ResourceMetrics, error) {
	metricsClient, available := mm.GetMetricsClient(contextName)
	if !available {
		return nil, nil // Graceful degradation - no metrics available
	}

	ctx := context.TODO()
	nodeMetricsList, err := metricsClient.MetricsV1beta1().NodeMetricses().List(ctx, metav1.ListOptions{})
	if err != nil {
		return nil, fmt.Errorf("failed to list node metrics: %v", err)
	}

	result := make(map[string]*models.ResourceMetrics)
	for _, nodeMetrics := range nodeMetricsList.Items {
		result[nodeMetrics.Name] = convertNodeMetrics(&nodeMetrics)
	}

	return result, nil
}

// GetPodMetrics fetches metrics for all pods in a cluster
// Returns a map of "namespace/podName" -> ResourceMetrics
func (mm *MetricsManager) GetPodMetrics(contextName string) (map[string]*models.ResourceMetrics, error) {
	metricsClient, available := mm.GetMetricsClient(contextName)
	if !available {
		return nil, nil // Graceful degradation - no metrics available
	}

	ctx := context.TODO()
	podMetricsList, err := metricsClient.MetricsV1beta1().PodMetricses("").List(ctx, metav1.ListOptions{})
	if err != nil {
		return nil, fmt.Errorf("failed to list pod metrics: %v", err)
	}

	result := make(map[string]*models.ResourceMetrics)
	for _, podMetrics := range podMetricsList.Items {
		key := fmt.Sprintf("%s/%s", podMetrics.Namespace, podMetrics.Name)
		result[key] = aggregatePodContainerMetrics(&podMetrics)
	}

	return result, nil
}

// GetContainerMetrics fetches metrics for all containers in a specific pod
// Returns a map of container name -> ResourceMetrics
func (mm *MetricsManager) GetContainerMetrics(contextName, namespace, podName string) (map[string]*models.ResourceMetrics, error) {
	metricsClient, available := mm.GetMetricsClient(contextName)
	if !available {
		return nil, nil // Graceful degradation
	}

	ctx := context.TODO()
	podMetrics, err := metricsClient.MetricsV1beta1().PodMetricses(namespace).Get(ctx, podName, metav1.GetOptions{})
	if err != nil {
		return nil, fmt.Errorf("failed to get pod metrics for %s/%s: %v", namespace, podName, err)
	}

	result := make(map[string]*models.ResourceMetrics)
	for _, container := range podMetrics.Containers {
		result[container.Name] = convertContainerMetrics(&container)
	}

	return result, nil
}

// CalculateClusterUtilization calculates aggregate CPU and memory utilization for a cluster
// Returns CPU percentage, Memory percentage, and whether metrics are available
func (mm *MetricsManager) CalculateClusterUtilization(contextName string, nodes []models.KubeNode) (float64, float64, bool) {
	if !mm.IsMetricsAvailable(contextName) {
		return 0, 0, false
	}

	nodeMetrics, err := mm.GetNodeMetrics(contextName)
	if err != nil || nodeMetrics == nil || len(nodeMetrics) == 0 {
		return 0, 0, false
	}

	var totalCPUUsage float64
	var totalCPUCapacity float64
	var totalMemoryUsage int64
	var totalMemoryCapacity int64

	for _, node := range nodes {
		// Get metrics for this node
		metrics, exists := nodeMetrics[node.Name]
		if !exists || metrics == nil {
			continue
		}

		// Add CPU usage (in millicores)
		totalCPUUsage += metrics.CPUUsage

		// Parse CPU capacity (e.g., "4" cores = 4000 millicores)
		cpuCapacity := parseCPUCapacity(node.Capacity.CPU)
		totalCPUCapacity += cpuCapacity

		// Add memory usage (in bytes)
		totalMemoryUsage += metrics.MemoryUsage

		// Parse memory capacity (e.g., "8Gi")
		memCapacity := parseMemoryCapacity(node.Capacity.Memory)
		totalMemoryCapacity += memCapacity
	}

	// Calculate percentages
	var cpuPercent, memPercent float64
	if totalCPUCapacity > 0 {
		cpuPercent = (totalCPUUsage / totalCPUCapacity) * 100
	}
	if totalMemoryCapacity > 0 {
		memPercent = (float64(totalMemoryUsage) / float64(totalMemoryCapacity)) * 100
	}

	return cpuPercent, memPercent, true
}

// convertNodeMetrics converts Kubernetes node metrics to our model
func convertNodeMetrics(nodeMetrics *metricsv1beta1.NodeMetrics) *models.ResourceMetrics {
	cpuQuantity := nodeMetrics.Usage.Cpu()
	memQuantity := nodeMetrics.Usage.Memory()

	return &models.ResourceMetrics{
		CPUUsage:    float64(cpuQuantity.MilliValue()),
		MemoryUsage: memQuantity.Value(),
	}
}

// convertContainerMetrics converts Kubernetes container metrics to our model
func convertContainerMetrics(containerMetrics *metricsv1beta1.ContainerMetrics) *models.ResourceMetrics {
	cpuQuantity := containerMetrics.Usage.Cpu()
	memQuantity := containerMetrics.Usage.Memory()

	return &models.ResourceMetrics{
		CPUUsage:    float64(cpuQuantity.MilliValue()),
		MemoryUsage: memQuantity.Value(),
	}
}

// aggregatePodContainerMetrics aggregates container metrics into pod-level metrics
func aggregatePodContainerMetrics(podMetrics *metricsv1beta1.PodMetrics) *models.ResourceMetrics {
	var totalCPU float64
	var totalMemory int64

	for _, container := range podMetrics.Containers {
		totalCPU += float64(container.Usage.Cpu().MilliValue())
		totalMemory += container.Usage.Memory().Value()
	}

	return &models.ResourceMetrics{
		CPUUsage:    totalCPU,
		MemoryUsage: totalMemory,
	}
}

// parseCPUCapacity parses CPU capacity string to millicores
// Examples: "4" -> 4000, "500m" -> 500
func parseCPUCapacity(cpu string) float64 {
	if cpu == "" {
		return 0
	}

	// Check if it's in millicores (ends with 'm')
	if len(cpu) > 0 && cpu[len(cpu)-1] == 'm' {
		var milliCores float64
		fmt.Sscanf(cpu[:len(cpu)-1], "%f", &milliCores)
		return milliCores
	}

	// Otherwise it's in cores
	var cores float64
	fmt.Sscanf(cpu, "%f", &cores)
	return cores * 1000 // Convert to millicores
}

// parseMemoryCapacity parses memory capacity string to bytes
// Examples: "8Gi" -> 8589934592, "1024Mi" -> 1073741824, "1000000Ki" -> 1024000000
func parseMemoryCapacity(memory string) int64 {
	if memory == "" {
		return 0
	}

	var value int64
	var unit string

	// Try to parse with unit
	n, _ := fmt.Sscanf(memory, "%d%s", &value, &unit)
	if n < 1 {
		return 0
	}

	// Apply unit multiplier
	switch unit {
	case "Ki":
		return value * 1024
	case "Mi":
		return value * 1024 * 1024
	case "Gi":
		return value * 1024 * 1024 * 1024
	case "Ti":
		return value * 1024 * 1024 * 1024 * 1024
	case "K":
		return value * 1000
	case "M":
		return value * 1000 * 1000
	case "G":
		return value * 1000 * 1000 * 1000
	case "T":
		return value * 1000 * 1000 * 1000 * 1000
	default:
		return value // Assume bytes if no unit
	}
}
