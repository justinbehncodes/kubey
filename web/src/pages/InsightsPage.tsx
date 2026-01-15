import { useState, useEffect, useCallback } from 'react'
import { RefreshCw, AlertTriangle, AlertCircle, CheckCircle2, ChevronDown, ChevronRight, Loader2 } from 'lucide-react'
import { DefaultLayout } from '@/components/layout'
import { streamInsightsSummary, getInsightsSummary, getSinglePod, getSingleDeployment } from '@/services'
import { PodDetailModal } from '@/components/cluster/PodDetailModal'
import { DeploymentDetailModal } from '@/components/cluster/DeploymentDetailModal'
import type { InsightsSummary, ClusterInsights } from '@/types/health'
import type { KubePod, KubeDeployment } from '@/types/kube'
import { cn } from '@/lib/utils'

export default function InsightsPage() {
  const [expandedClusters, setExpandedClusters] = useState<Set<string>>(new Set())
  const [insights, setInsights] = useState<InsightsSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [streaming, setStreaming] = useState(false)
  const [progress, setProgress] = useState({ current: 0, total: 0 })
  const [error, setError] = useState<Error | null>(null)
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)

  // Modal state for viewing resource details
  const [selectedPod, setSelectedPod] = useState<{ pod: KubePod; namespace: string; clusterId: string } | null>(null)
  const [selectedDeployment, setSelectedDeployment] = useState<{ deployment: KubeDeployment; namespace: string; clusterId: string } | null>(null)
  const [resourceLoading, setResourceLoading] = useState(false)

  const loadWithStreaming = useCallback(() => {
    setLoading(true)
    setStreaming(true)
    setError(null)
    setProgress({ current: 0, total: 0 })

    // Start with empty insights that we'll build up
    const streamingInsights: InsightsSummary = {
      clusters: [],
      totalIssues: 0,
      criticalCount: 0,
      questionableCount: 0,
      healthyClusters: 0,
      lastChecked: new Date().toISOString(),
    }

    const cleanup = streamInsightsSummary({
      onInit: (data) => {
        setProgress({ current: 0, total: data.totalClusters })
      },
      onCluster: (data) => {
        // Add the cluster to our list
        streamingInsights.clusters = [...streamingInsights.clusters, data.cluster]
        streamingInsights.totalIssues = data.runningTotals.totalIssues
        streamingInsights.criticalCount = data.runningTotals.criticalCount
        streamingInsights.questionableCount = data.runningTotals.questionableCount
        streamingInsights.healthyClusters = data.runningTotals.healthyClusters

        // Update state to trigger re-render
        setInsights({ ...streamingInsights })
        setProgress({ current: data.progress, total: data.totalClusters })
      },
      onComplete: (summary) => {
        setInsights(summary)
        setLoading(false)
        setStreaming(false)
        setLastUpdated(new Date())
      },
      onError: (err) => {
        setError(new Error(err))
        setLoading(false)
        setStreaming(false)
      },
    })

    return cleanup
  }, [])

  // Try to load cached data first, then stream fresh data
  useEffect(() => {
    let cleanupStream: (() => void) | undefined

    // First try to get cached data for instant display
    getInsightsSummary()
      .then((cached) => {
        setInsights(cached)
        setLastUpdated(new Date())
        setLoading(false)
        // Then stream fresh data in background
        cleanupStream = loadWithStreaming()
      })
      .catch(() => {
        // No cache, stream from scratch
        cleanupStream = loadWithStreaming()
      })

    return () => {
      cleanupStream?.()
    }
  }, [loadWithStreaming])

  const refresh = () => {
    loadWithStreaming()
  }

  const toggleCluster = (clusterId: string) => {
    setExpandedClusters(prev => {
      const next = new Set(prev)
      if (next.has(clusterId)) {
        next.delete(clusterId)
      } else {
        next.add(clusterId)
      }
      return next
    })
  }

  // Open pod detail modal
  const openPodDetail = async (clusterId: string, namespace: string, podName: string) => {
    setResourceLoading(true)
    try {
      const pod = await getSinglePod(clusterId, namespace, podName)
      setSelectedPod({ pod, namespace, clusterId })
    } catch (err) {
      console.error('Failed to load pod:', err)
    } finally {
      setResourceLoading(false)
    }
  }

  // Open deployment detail modal
  const openDeploymentDetail = async (clusterId: string, namespace: string, deploymentName: string) => {
    setResourceLoading(true)
    try {
      const deployment = await getSingleDeployment(clusterId, namespace, deploymentName)
      setSelectedDeployment({ deployment, namespace, clusterId })
    } catch (err) {
      console.error('Failed to load deployment:', err)
    } finally {
      setResourceLoading(false)
    }
  }

  // Clusters with issues (sorted by issue count)
  const clustersWithIssues = insights?.clusters
    .filter(c => c.totalIssues > 0)
    .sort((a, b) => b.totalIssues - a.totalIssues) ?? []

  return (
    <DefaultLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">
              Insights
            </h1>
            <p className="text-lg text-muted-foreground">
              Health overview across all your Kubernetes clusters.
            </p>
          </div>
          <div className="flex items-center gap-3">
            {streaming && progress.total > 0 && (
              <span className="text-xs text-muted-foreground flex items-center gap-2">
                <Loader2 className="h-3 w-3 animate-spin" />
                Loading {progress.current}/{progress.total} clusters...
              </span>
            )}
            {!streaming && lastUpdated && (
              <span className="text-xs text-muted-foreground">
                Updated {lastUpdated.toLocaleTimeString()}
              </span>
            )}
            <button
              type="button"
              onClick={refresh}
              disabled={streaming}
              className="flex items-center gap-2 rounded-md border border-border bg-card text-foreground px-3 py-1.5 text-sm transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RefreshCw className={cn('h-4 w-4', streaming && 'animate-spin')} />
              Refresh
            </button>
          </div>
        </div>

        {/* Loading state - only show if no data at all */}
        {loading && !insights && (
          <div className="flex justify-center items-center py-12">
            <div className="flex items-center gap-3 text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin" />
              Loading insights...
            </div>
          </div>
        )}

        {/* Error state */}
        {error && (
          <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <div className="flex-1">
                <h3 className="font-semibold text-destructive mb-1">Error loading insights</h3>
                <p className="text-sm text-destructive/80">{error.message}</p>
              </div>
            </div>
          </div>
        )}

        {/* Summary Cards */}
        {insights && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {/* Critical Issues */}
              <div className={cn(
                "rounded-lg border p-6",
                insights.criticalCount > 0
                  ? "bg-red-500/10 border-red-500/30"
                  : "bg-card border-border"
              )}>
                <div className="flex items-center gap-3">
                  <AlertCircle className={cn(
                    "h-8 w-8",
                    insights.criticalCount > 0 ? "text-red-500" : "text-muted-foreground"
                  )} />
                  <div>
                    <div className={cn(
                      "text-3xl font-bold",
                      insights.criticalCount > 0 ? "text-red-500" : "text-muted-foreground"
                    )}>
                      {insights.criticalCount}
                    </div>
                    <div className="text-sm text-muted-foreground">Critical</div>
                  </div>
                </div>
              </div>

              {/* Questionable Issues */}
              <div className={cn(
                "rounded-lg border p-6",
                insights.questionableCount > 0
                  ? "bg-amber-500/10 border-amber-500/30"
                  : "bg-card border-border"
              )}>
                <div className="flex items-center gap-3">
                  <AlertTriangle className={cn(
                    "h-8 w-8",
                    insights.questionableCount > 0 ? "text-amber-500" : "text-muted-foreground"
                  )} />
                  <div>
                    <div className={cn(
                      "text-3xl font-bold",
                      insights.questionableCount > 0 ? "text-amber-500" : "text-muted-foreground"
                    )}>
                      {insights.questionableCount}
                    </div>
                    <div className="text-sm text-muted-foreground">Questionable</div>
                  </div>
                </div>
              </div>

              {/* Healthy Clusters */}
              <div className="rounded-lg border bg-card border-border p-6">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className={cn(
                    "h-8 w-8",
                    insights.healthyClusters > 0 ? "text-green-500" : "text-muted-foreground"
                  )} />
                  <div>
                    <div className={cn(
                      "text-3xl font-bold",
                      insights.healthyClusters > 0 ? "text-green-500" : "text-muted-foreground"
                    )}>
                      {insights.healthyClusters}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      Healthy Clusters
                      {streaming && progress.total > 0 && (
                        <span className="text-xs ml-1">({insights.clusters.length}/{progress.total})</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* All Healthy Message */}
            {!streaming && insights.totalIssues === 0 && insights.clusters.length > 0 && (
              <div className="rounded-lg border border-green-500/30 bg-green-500/10 p-8 text-center">
                <CheckCircle2 className="h-12 w-12 text-green-500 mx-auto mb-4" />
                <h2 className="text-xl font-semibold text-foreground mb-2">All Systems Healthy</h2>
                <p className="text-muted-foreground">
                  No critical or questionable issues detected across your {insights.clusters.length} cluster{insights.clusters.length !== 1 ? 's' : ''}.
                </p>
              </div>
            )}

            {/* Issues by Cluster */}
            {clustersWithIssues.length > 0 && (
              <div className="space-y-4">
                <h2 className="text-xl font-semibold text-foreground">Issues by Cluster</h2>

                {clustersWithIssues.map(cluster => (
                  <ClusterIssueSection
                    key={cluster.clusterId}
                    cluster={cluster}
                    expanded={expandedClusters.has(cluster.clusterId)}
                    onToggle={() => toggleCluster(cluster.clusterId)}
                    onPodClick={openPodDetail}
                    onDeploymentClick={openDeploymentDetail}
                  />
                ))}
              </div>
            )}

            {/* Streaming indicator for clusters still loading */}
            {streaming && progress.current < progress.total && (
              <div className="flex items-center justify-center gap-2 py-4 text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span className="text-sm">
                  Checking {progress.total - progress.current} more cluster{progress.total - progress.current !== 1 ? 's' : ''}...
                </span>
              </div>
            )}
          </>
        )}
      </div>

      {/* Resource loading overlay */}
      {resourceLoading && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/30">
          <div className="bg-card border border-border rounded-lg p-6 flex items-center gap-3">
            <Loader2 className="h-5 w-5 animate-spin text-primary" />
            <span className="text-foreground">Loading resource details...</span>
          </div>
        </div>
      )}

      {/* Pod Detail Modal */}
      {selectedPod && (
        <PodDetailModal
          pod={selectedPod.pod}
          namespace={selectedPod.namespace}
          clusterId={selectedPod.clusterId}
          onClose={() => setSelectedPod(null)}
        />
      )}

      {/* Deployment Detail Modal */}
      {selectedDeployment && (
        <DeploymentDetailModal
          deployment={selectedDeployment.deployment}
          namespace={selectedDeployment.namespace}
          clusterId={selectedDeployment.clusterId}
          onClose={() => setSelectedDeployment(null)}
        />
      )}
    </DefaultLayout>
  )
}

interface ClusterIssueSectionProps {
  cluster: ClusterInsights
  expanded: boolean
  onToggle: () => void
  onPodClick: (clusterId: string, namespace: string, podName: string) => void
  onDeploymentClick: (clusterId: string, namespace: string, deploymentName: string) => void
}

function ClusterIssueSection({ cluster, expanded, onToggle, onPodClick, onDeploymentClick }: ClusterIssueSectionProps) {
  const isExpanded = expanded // No auto-expand - user controls expansion

  return (
    <div className="rounded-lg border border-border bg-card overflow-hidden">
      {/* Cluster Header */}
      <button
        type="button"
        onClick={onToggle}
        className="w-full flex items-center justify-between p-4 hover:bg-accent/50 transition-colors"
      >
        <div className="flex items-center gap-3">
          {isExpanded ? (
            <ChevronDown className="h-5 w-5 text-muted-foreground" />
          ) : (
            <ChevronRight className="h-5 w-5 text-muted-foreground" />
          )}
          <div className="text-left">
            <div className="font-semibold text-foreground">{cluster.clusterName}</div>
            {cluster.provider && (
              <div className="text-xs text-muted-foreground">{cluster.provider}</div>
            )}
          </div>
        </div>
        <div className="flex items-center gap-4">
          {cluster.criticalCount > 0 && (
            <span className="flex items-center gap-1 text-red-500 text-sm">
              <AlertCircle className="h-4 w-4" />
              {cluster.criticalCount} critical
            </span>
          )}
          {cluster.questionableCount > 0 && (
            <span className="flex items-center gap-1 text-amber-500 text-sm">
              <AlertTriangle className="h-4 w-4" />
              {cluster.questionableCount} questionable
            </span>
          )}
        </div>
      </button>

      {/* Issues List */}
      {isExpanded && (
        <div className="border-t border-border divide-y divide-border">
          {/* Unhealthy Pods */}
          {cluster.unhealthyPods.map((pod, idx) => (
            <IssueRow
              key={`pod-${pod.namespace}-${pod.name}-${idx}`}
              type="Pod"
              name={pod.name}
              namespace={pod.namespace}
              reason={pod.reason}
              message={pod.message}
              severity={pod.severity}
              age={pod.age}
              extra={pod.restartCount > 0 ? `${pod.restartCount} restarts` : undefined}
              onClick={() => onPodClick(cluster.clusterId, pod.namespace, pod.name)}
            />
          ))}

          {/* Unhealthy Deployments */}
          {cluster.unhealthyDeploys.map((deploy, idx) => (
            <IssueRow
              key={`deploy-${deploy.namespace}-${deploy.name}-${idx}`}
              type="Deployment"
              name={deploy.name}
              namespace={deploy.namespace}
              reason={deploy.reason}
              message={`${deploy.readyReplicas}/${deploy.desiredReplicas} replicas ready`}
              severity={deploy.severity}
              age={deploy.age}
              onClick={() => onDeploymentClick(cluster.clusterId, deploy.namespace, deploy.name)}
            />
          ))}
        </div>
      )}
    </div>
  )
}

interface IssueRowProps {
  type: 'Pod' | 'Deployment'
  name: string
  namespace: string
  reason: string
  message: string
  severity: 'critical' | 'questionable'
  age: string
  extra?: string
  onClick: () => void
}

function IssueRow({ type, name, namespace, reason, message, severity, age, extra, onClick }: IssueRowProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "w-full flex items-center justify-between p-4 text-left transition-colors hover:bg-accent/50",
        severity === 'critical' ? 'bg-red-500/5' : 'bg-amber-500/5'
      )}
    >
      <div className="flex items-start gap-3 min-w-0 flex-1">
        {severity === 'critical' ? (
          <AlertCircle className="h-5 w-5 text-red-500 flex-shrink-0 mt-0.5" />
        ) : (
          <AlertTriangle className="h-5 w-5 text-amber-500 flex-shrink-0 mt-0.5" />
        )}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-medium text-foreground">{name}</span>
            <span className={cn(
              "px-2 py-0.5 rounded text-xs font-medium",
              severity === 'critical'
                ? 'bg-red-500/20 text-red-600 dark:text-red-400'
                : 'bg-amber-500/20 text-amber-600 dark:text-amber-400'
            )}>
              {reason}
            </span>
            <span className="text-xs text-muted-foreground">{type}</span>
          </div>
          <div className="text-sm text-muted-foreground mt-1">
            <span className="font-mono text-xs">{namespace}</span>
            {' • '}
            <span className="truncate">{message}</span>
          </div>
          <div className="text-xs text-muted-foreground mt-1">
            Age: {age}
            {extra && ` • ${extra}`}
          </div>
        </div>
      </div>
      <span className="text-sm text-primary flex-shrink-0 ml-4">
        View Details →
      </span>
    </button>
  )
}
