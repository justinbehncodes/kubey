package clusters

import (
	"net/http"
	"strconv"

	"kubey/api/internal/services/kubernetes"

	"github.com/gin-gonic/gin"
)

// GetClusters returns all clusters
func GetClusters(c *gin.Context) {
	clusters, err := kubernetes.GetClusters()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, clusters)
}

// GetCluster returns a specific cluster by ID
func GetCluster(c *gin.Context) {
	clusterID := c.Param("id")

	cluster, err := kubernetes.GetCluster(clusterID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": err.Error(),
		})
		return
	}

	if cluster == nil {
		c.JSON(http.StatusNotFound, gin.H{
			"error": "Cluster not found",
		})
		return
	}

	c.JSON(http.StatusOK, cluster)
}

// GetClusterNodes returns nodes for a specific cluster
func GetClusterNodes(c *gin.Context) {
	clusterID := c.Param("id")

	nodes, err := kubernetes.GetClusterNodes(clusterID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, nodes)
}

// GetClusterPods returns pods for a specific cluster
func GetClusterPods(c *gin.Context) {
	clusterID := c.Param("id")

	pods, err := kubernetes.GetClusterPods(clusterID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, pods)
}

// GetClusterServices returns services for a specific cluster
func GetClusterServices(c *gin.Context) {
	clusterID := c.Param("id")

	services, err := kubernetes.GetClusterServices(clusterID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, services)
}

// GetClusterDeployments returns deployments for a specific cluster
func GetClusterDeployments(c *gin.Context) {
	clusterID := c.Param("id")

	deployments, err := kubernetes.GetClusterDeployments(clusterID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, deployments)
}

// GetClusterNamespaces returns namespaces for a specific cluster
func GetClusterNamespaces(c *gin.Context) {
	clusterID := c.Param("id")

	namespaces, err := kubernetes.GetClusterNamespaces(clusterID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, namespaces)
}

// GetPodLogs returns logs for a specific pod
func GetPodLogs(c *gin.Context) {
	clusterID := c.Param("id")
	namespace := c.Param("namespace")
	podName := c.Param("podName")
	container := c.Query("container")

	// Parse tail lines (default 100)
	tailLines := int64(100)
	if tail := c.Query("tail"); tail != "" {
		if parsed, err := strconv.ParseInt(tail, 10, 64); err == nil && parsed > 0 {
			tailLines = parsed
		}
	}

	logs, err := kubernetes.GetPodLogs(clusterID, namespace, podName, container, tailLines)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"logs": logs,
	})
}

// GetDeploymentPods returns pods for a specific deployment
func GetDeploymentPods(c *gin.Context) {
	clusterID := c.Param("id")
	namespace := c.Param("namespace")
	deploymentName := c.Param("deploymentName")

	pods, err := kubernetes.GetDeploymentPods(clusterID, namespace, deploymentName)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, pods)
}
