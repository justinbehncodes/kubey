package models

import "time"

// InsightsSummary represents aggregated health insights across all clusters
type InsightsSummary struct {
	Clusters          []ClusterInsights `json:"clusters"`
	TotalIssues       int               `json:"totalIssues"`
	CriticalCount     int               `json:"criticalCount"`
	QuestionableCount int               `json:"questionableCount"`
	HealthyClusters   int               `json:"healthyClusters"`
	LastChecked       time.Time         `json:"lastChecked"`
}

// ClusterInsights represents health insights for a single cluster
type ClusterInsights struct {
	ClusterID        string             `json:"clusterId"`
	ClusterName      string             `json:"clusterName"`
	IsOnline         bool               `json:"isOnline"`
	Provider         string             `json:"provider,omitempty"`
	UnhealthyPods    []UnhealthyPod     `json:"unhealthyPods"`
	UnhealthyDeploys []UnhealthyDeploy  `json:"unhealthyDeploys"`
	RecentWarnings   []KubeEvent        `json:"recentWarnings"`
	CriticalCount    int                `json:"criticalCount"`
	QuestionableCount int               `json:"questionableCount"`
	TotalIssues      int                `json:"totalIssues"`
}

// UnhealthyPod represents a pod with health issues
type UnhealthyPod struct {
	Name         string `json:"name"`
	Namespace    string `json:"namespace"`
	ClusterID    string `json:"clusterId"`
	ClusterName  string `json:"clusterName"`
	Phase        string `json:"phase"`
	Reason       string `json:"reason"`
	Message      string `json:"message"`
	RestartCount int32  `json:"restartCount"`
	Age          string `json:"age"`
	Severity     string `json:"severity"` // "critical" or "questionable"
}

// UnhealthyDeploy represents a deployment with health issues
type UnhealthyDeploy struct {
	Name            string `json:"name"`
	Namespace       string `json:"namespace"`
	ClusterID       string `json:"clusterId"`
	ClusterName     string `json:"clusterName"`
	ReadyReplicas   int32  `json:"readyReplicas"`
	DesiredReplicas int32  `json:"desiredReplicas"`
	Reason          string `json:"reason"`
	Message         string `json:"message"`
	Age             string `json:"age"`
	Severity        string `json:"severity"` // "critical" or "questionable"
}

// Severity constants
const (
	SeverityCritical     = "critical"
	SeverityQuestionable = "questionable"
)

// Critical pod reasons - immediate attention needed (app is broken)
var CriticalPodReasons = []string{
	"CrashLoopBackOff",
	"Error",
	"OOMKilled",
	"CreateContainerError",
	"InvalidImageName",
	"CreateContainerConfigError",
	"PreCreateHookError",
	"PostStartHookError",
	"PreStopHookError",
	"ImagePullBackOff", // Can't pull image = app won't run
	"ErrImagePull",
	"ErrImageNeverPull",
}

// Questionable pod reasons - should be investigated (may recover or need attention)
var QuestionablePodReasons = []string{
	"Pending",           // Stuck waiting for scheduling/resources
	"ContainerCreating", // Taking too long to create
	"PodInitializing",   // Init containers taking too long
	"Evicted",           // Was kicked out
	"NodeAffinity",      // Can't find suitable node
	"NodeLost",          // Node went away
	"Unschedulable",     // No node matches requirements
	"RegistryUnavailable", // Registry issues (may recover)
}
