package kubernetes

import (
	"context"
	"fmt"
	"slices"
	"strings"
	"sync"
	"time"

	"kubey/api/internal/models"

	v1 "k8s.io/api/core/v1"
	metav1 "k8s.io/apimachinery/pkg/apis/meta/v1"
	"k8s.io/client-go/kubernetes"
)

// GetClusterCount returns the total number of clusters
func GetClusterCount() int {
	if clusterManager == nil {
		return 0
	}
	return len(clusterManager.ListClusters())
}

// GetFilteredClusterCount returns the count of specified clusters
func GetFilteredClusterCount(clusterIDs []string) int {
	return len(clusterIDs)
}

// InsightsCallback is called for each cluster as its insights are ready
type InsightsCallback func(insights models.ClusterInsights)

// StreamInsights fetches insights from all clusters and calls the callback as each completes
func StreamInsights(ctx context.Context, onClusterReady InsightsCallback) (*models.InsightsSummary, error) {
	if clusterManager == nil {
		return nil, fmt.Errorf("kubernetes client not initialized")
	}

	clusters := clusterManager.ListClusters()
	return StreamFilteredInsights(ctx, clusters, onClusterReady)
}

// StreamFilteredInsights fetches insights from specified clusters and calls the callback as each completes
func StreamFilteredInsights(ctx context.Context, clusterIDs []string, onClusterReady InsightsCallback) (*models.InsightsSummary, error) {
	if clusterManager == nil {
		return nil, fmt.Errorf("kubernetes client not initialized")
	}

	if len(clusterIDs) == 0 {
		return &models.InsightsSummary{
			Clusters:    []models.ClusterInsights{},
			LastChecked: time.Now(),
		}, nil
	}

	// Channel to collect results
	results := make(chan models.ClusterInsights, len(clusterIDs))
	var wg sync.WaitGroup

	for _, clusterID := range clusterIDs {
		wg.Add(1)
		go func(cID string) {
			defer wg.Done()
			insights := getClusterInsights(ctx, cID)
			select {
			case results <- insights:
			case <-ctx.Done():
			}
		}(clusterID)
	}

	// Close results channel when all goroutines complete
	go func() {
		wg.Wait()
		close(results)
	}()

	// Aggregate and stream results
	summary := &models.InsightsSummary{
		Clusters:    make([]models.ClusterInsights, 0),
		LastChecked: time.Now(),
	}

	for insights := range results {
		// Call the callback for streaming
		if onClusterReady != nil {
			onClusterReady(insights)
		}

		summary.Clusters = append(summary.Clusters, insights)
		summary.TotalIssues += insights.TotalIssues
		summary.CriticalCount += insights.CriticalCount
		summary.QuestionableCount += insights.QuestionableCount
		if insights.TotalIssues == 0 && insights.IsOnline {
			summary.HealthyClusters++
		}
	}

	return summary, nil
}

// GetInsightsSummary returns aggregated health insights across all active clusters
func GetInsightsSummary() (*models.InsightsSummary, error) {
	if clusterManager == nil {
		return nil, fmt.Errorf("kubernetes client not initialized")
	}

	clusters := clusterManager.ListClusters()
	return GetFilteredInsightsSummary(clusters)
}

// GetFilteredInsightsSummary returns aggregated health insights for specified clusters
func GetFilteredInsightsSummary(clusterIDs []string) (*models.InsightsSummary, error) {
	if clusterManager == nil {
		return nil, fmt.Errorf("kubernetes client not initialized")
	}

	if len(clusterIDs) == 0 {
		return &models.InsightsSummary{
			Clusters:    []models.ClusterInsights{},
			LastChecked: time.Now(),
		}, nil
	}

	// Create a context with timeout for the entire operation
	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()

	// Fetch insights from specified clusters in parallel
	results := make(chan models.ClusterInsights, len(clusterIDs))
	var wg sync.WaitGroup

	for _, clusterID := range clusterIDs {
		wg.Add(1)
		go func(cID string) {
			defer wg.Done()
			insights := getClusterInsights(ctx, cID)
			select {
			case results <- insights:
			case <-ctx.Done():
				// Context cancelled, don't block
			}
		}(clusterID)
	}

	// Wait for all goroutines to complete
	go func() {
		wg.Wait()
		close(results)
	}()

	// Aggregate results
	summary := &models.InsightsSummary{
		Clusters:    make([]models.ClusterInsights, 0),
		LastChecked: time.Now(),
	}

	for insights := range results {
		summary.Clusters = append(summary.Clusters, insights)
		summary.TotalIssues += insights.TotalIssues
		summary.CriticalCount += insights.CriticalCount
		summary.QuestionableCount += insights.QuestionableCount
		if insights.TotalIssues == 0 && insights.IsOnline {
			summary.HealthyClusters++
		}
	}

	return summary, nil
}

// getClusterInsights fetches health insights for a single cluster
func getClusterInsights(ctx context.Context, clusterID string) models.ClusterInsights {
	insights := models.ClusterInsights{
		ClusterID:        clusterID,
		ClusterName:      clusterID,
		IsOnline:         true,
		UnhealthyPods:    make([]models.UnhealthyPod, 0),
		UnhealthyDeploys: make([]models.UnhealthyDeploy, 0),
		RecentWarnings:   make([]models.KubeEvent, 0),
	}

	// Check if context is already cancelled
	if ctx.Err() != nil {
		insights.IsOnline = false
		return insights
	}

	clientset, err := clusterManager.GetClient(clusterID)
	if err != nil {
		insights.IsOnline = false
		return insights
	}

	// Get cluster info for provider
	if cluster, _ := GetCluster(clusterID); cluster != nil {
		insights.ClusterName = cluster.Name
		insights.Provider = cluster.Provider
	}

	// Fetch data in parallel with context
	var wg sync.WaitGroup
	var podsMu, deploysMu, eventsMu sync.Mutex

	// Fetch unhealthy pods
	wg.Add(1)
	go func() {
		defer wg.Done()
		pods := getUnhealthyPods(ctx, clientset, clusterID, insights.ClusterName)
		podsMu.Lock()
		insights.UnhealthyPods = pods
		podsMu.Unlock()
	}()

	// Fetch unhealthy deployments
	wg.Add(1)
	go func() {
		defer wg.Done()
		deploys := getUnhealthyDeployments(ctx, clientset, clusterID, insights.ClusterName)
		deploysMu.Lock()
		insights.UnhealthyDeploys = deploys
		deploysMu.Unlock()
	}()

	// Fetch recent warning events
	wg.Add(1)
	go func() {
		defer wg.Done()
		events := getRecentWarnings(ctx, clientset)
		eventsMu.Lock()
		insights.RecentWarnings = events
		eventsMu.Unlock()
	}()

	wg.Wait()

	// Calculate counts
	for _, pod := range insights.UnhealthyPods {
		if pod.Severity == models.SeverityCritical {
			insights.CriticalCount++
		} else {
			insights.QuestionableCount++
		}
	}
	for _, deploy := range insights.UnhealthyDeploys {
		if deploy.Severity == models.SeverityCritical {
			insights.CriticalCount++
		} else {
			insights.QuestionableCount++
		}
	}
	insights.TotalIssues = insights.CriticalCount + insights.QuestionableCount

	return insights
}

// getUnhealthyPods returns pods with health issues
func getUnhealthyPods(ctx context.Context, clientset *kubernetes.Clientset, clusterID, clusterName string) []models.UnhealthyPod {
	unhealthy := make([]models.UnhealthyPod, 0)

	pods, err := clientset.CoreV1().Pods("").List(ctx, metav1.ListOptions{})
	if err != nil {
		return unhealthy
	}

	for _, pod := range pods.Items {
		// Skip completed jobs
		if pod.Status.Phase == "Succeeded" {
			continue
		}

		// Check pod status
		reason := string(pod.Status.Phase)
		message := pod.Status.Message

		// Get more specific reason from container statuses
		for _, cs := range pod.Status.ContainerStatuses {
			if cs.State.Waiting != nil && cs.State.Waiting.Reason != "" {
				reason = cs.State.Waiting.Reason
				message = cs.State.Waiting.Message
				break
			}
			if cs.State.Terminated != nil && cs.State.Terminated.Reason != "" && cs.State.Terminated.Reason != "Completed" {
				reason = cs.State.Terminated.Reason
				message = cs.State.Terminated.Message
				break
			}
		}

		// Calculate age
		podAge := time.Since(pod.CreationTimestamp.Time)
		age := formatAge(pod.CreationTimestamp.Time)

		// Determine severity based on reason and restart rate
		severity := determinePodSeverity(reason, pod.Status.Phase, getTotalRestartCountFromPod(&pod), podAge)

		if severity == "" {
			continue // Pod is healthy
		}

		unhealthy = append(unhealthy, models.UnhealthyPod{
			Name:         pod.Name,
			Namespace:    pod.Namespace,
			ClusterID:    clusterID,
			ClusterName:  clusterName,
			Phase:        string(pod.Status.Phase),
			Reason:       reason,
			Message:      message,
			RestartCount: getTotalRestartCountFromPod(&pod),
			Age:          age,
			Severity:     severity,
		})
	}

	return unhealthy
}

// getTotalRestartCountFromPod calculates total restarts from a pod
func getTotalRestartCountFromPod(pod *v1.Pod) int32 {
	var total int32
	for _, cs := range pod.Status.ContainerStatuses {
		total += cs.RestartCount
	}
	return total
}

// determinePodSeverity determines if a pod is unhealthy and its severity
// Uses restart rate (restarts per day) rather than absolute count for better accuracy
func determinePodSeverity(reason string, phase v1.PodPhase, restartCount int32, podAge time.Duration) string {
	// Check for critical reasons (always critical regardless of restarts)
	for _, r := range models.CriticalPodReasons {
		if strings.EqualFold(reason, r) {
			return models.SeverityCritical
		}
	}

	// Failed phase is critical
	if phase == v1.PodFailed {
		return models.SeverityCritical
	}

	// Check for questionable reasons
	for _, r := range models.QuestionablePodReasons {
		if strings.EqualFold(reason, r) {
			return models.SeverityQuestionable
		}
	}

	// Calculate restart rate (restarts per day)
	// Minimum 1 hour age to avoid division issues with very new pods
	ageInDays := podAge.Hours() / 24
	if ageInDays < 1.0/24.0 { // Less than 1 hour old
		ageInDays = 1.0 / 24.0
	}
	restartsPerDay := float64(restartCount) / ageInDays

	// Severity based on restart rate:
	// - Critical: More than 2 restarts per day (active instability)
	// - Questionable: More than 0.5 restarts per day (intermittent issues)
	if restartsPerDay > 2.0 {
		return models.SeverityCritical
	}
	if restartsPerDay > 0.5 {
		return models.SeverityQuestionable
	}

	return "" // Pod is healthy
}

// getUnhealthyDeployments returns deployments with health issues
func getUnhealthyDeployments(ctx context.Context, clientset *kubernetes.Clientset, clusterID, clusterName string) []models.UnhealthyDeploy {
	unhealthy := make([]models.UnhealthyDeploy, 0)

	deployments, err := clientset.AppsV1().Deployments("").List(ctx, metav1.ListOptions{})
	if err != nil {
		return unhealthy
	}

	for _, deploy := range deployments.Items {
		desired := int32(1)
		if deploy.Spec.Replicas != nil {
			desired = *deploy.Spec.Replicas
		}

		// Skip deployments scaled to 0
		if desired == 0 {
			continue
		}

		ready := deploy.Status.ReadyReplicas

		// Check if unhealthy
		if ready >= desired {
			continue // Deployment is healthy
		}

		// Determine reason and severity
		reason := "ReplicasUnavailable"
		message := fmt.Sprintf("%d/%d replicas ready", ready, desired)
		severity := models.SeverityQuestionable

		// Check deployment conditions for more info
		for _, cond := range deploy.Status.Conditions {
			if cond.Type == "Progressing" && cond.Status == "False" {
				reason = cond.Reason
				message = cond.Message
				if cond.Reason == "ProgressDeadlineExceeded" {
					severity = models.SeverityCritical
				}
				break
			}
			if cond.Type == "Available" && cond.Status == "False" {
				reason = cond.Reason
				message = cond.Message
				break
			}
		}

		// Zero ready replicas is critical
		if ready == 0 && desired > 0 {
			severity = models.SeverityCritical
		}

		age := formatAge(deploy.CreationTimestamp.Time)

		unhealthy = append(unhealthy, models.UnhealthyDeploy{
			Name:            deploy.Name,
			Namespace:       deploy.Namespace,
			ClusterID:       clusterID,
			ClusterName:     clusterName,
			ReadyReplicas:   ready,
			DesiredReplicas: desired,
			Reason:          reason,
			Message:         message,
			Age:             age,
			Severity:        severity,
		})
	}

	return unhealthy
}

// getRecentWarnings returns warning events from the last hour
func getRecentWarnings(ctx context.Context, clientset *kubernetes.Clientset) []models.KubeEvent {
	warnings := make([]models.KubeEvent, 0)

	events, err := clientset.CoreV1().Events("").List(ctx, metav1.ListOptions{
		FieldSelector: "type=Warning",
	})
	if err != nil {
		return warnings
	}

	oneHourAgo := time.Now().Add(-1 * time.Hour)

	for _, event := range events.Items {
		// Get the most recent timestamp
		lastTime := event.LastTimestamp.Time
		if event.Series != nil {
			lastTime = event.Series.LastObservedTime.Time
		}

		// Skip events older than 1 hour
		if lastTime.Before(oneHourAgo) {
			continue
		}

		warnings = append(warnings, models.KubeEvent{
			Type:           event.Type,
			Reason:         event.Reason,
			Message:        event.Message,
			Count:          event.Count,
			FirstTimestamp: event.FirstTimestamp.Time,
			LastTimestamp:  lastTime,
			Source:         event.Source.Component,
			ObjectKind:     event.InvolvedObject.Kind,
			ObjectName:     event.InvolvedObject.Name,
		})
	}

	// Limit to most recent 50 warnings
	if len(warnings) > 50 {
		// Sort by last timestamp descending
		slices.SortFunc(warnings, func(a, b models.KubeEvent) int {
			return b.LastTimestamp.Compare(a.LastTimestamp)
		})
		warnings = warnings[:50]
	}

	return warnings
}

// formatAge formats a time as a human-readable age string
func formatAge(t time.Time) string {
	duration := time.Since(t)

	if duration < time.Minute {
		return fmt.Sprintf("%ds", int(duration.Seconds()))
	}
	if duration < time.Hour {
		return fmt.Sprintf("%dm", int(duration.Minutes()))
	}
	if duration < 24*time.Hour {
		return fmt.Sprintf("%dh", int(duration.Hours()))
	}
	return fmt.Sprintf("%dd", int(duration.Hours()/24))
}

