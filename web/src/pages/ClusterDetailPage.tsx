import { useState, useEffect, useCallback } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { ChevronLeft, ChevronDown, ChevronUp, RefreshCw, MapPin } from 'lucide-react'
import { DefaultLayout } from '@/components/layout'
import { DeploymentDetailModal } from '@/components/cluster/DeploymentDetailModal'
import { MetricsDisplay } from '@/components/ui/MetricsDisplay'
import { CloudProviderIcon } from '@/components/ui'
import { getCluster } from '@/services'
import { useAutoRefresh } from '@/hooks/useAutoRefresh'
import type { KubeCluster, KubeDeployment } from '@/types/kube'
import { cn } from '@/lib/utils'

export function ClusterDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [expandedNamespaces, setExpandedNamespaces] = useState<Set<string>>(new Set())
  const [hasInitialized, setHasInitialized] = useState(false)
  const [selectedDeployment, setSelectedDeployment] = useState<{
    deployment: KubeDeployment
    namespace: string
  } | null>(null)

  const fetchCluster = useCallback(() => {
    if (!id) return Promise.reject(new Error('No cluster ID'))
    return getCluster(id)
  }, [id])

  const {
    data: cluster,
    loading,
    refreshing,
    error,
    refresh,
    lastUpdated,
  } = useAutoRefresh<KubeCluster>(fetchCluster, {
    interval: 30000,
    enabled: !!id,
    onlyWhenVisible: true,
  })

  // Auto-expand namespaces on first load only
  useEffect(() => {
    if (cluster && !hasInitialized && cluster.namespaces && cluster.namespaces.length > 0) {
      setExpandedNamespaces(new Set(cluster.namespaces.map(ns => ns.name)))
      setHasInitialized(true)
    }
  }, [cluster, hasInitialized])

  useEffect(() => {
    if (!id) {
      navigate('/home')
    }
  }, [id, navigate])

  const toggleNamespace = (namespaceName: string) => {
    const newExpanded = new Set(expandedNamespaces)
    if (newExpanded.has(namespaceName)) {
      newExpanded.delete(namespaceName)
    } else {
      newExpanded.add(namespaceName)
    }
    setExpandedNamespaces(newExpanded)
  }

  const handleDeploymentClick = (deployment: KubeDeployment, namespace: string) => {
    setSelectedDeployment({ deployment, namespace })
  }

  if (loading) {
    return (
      <DefaultLayout>
        <div className="flex justify-center items-center py-12">
          <div className="text-muted-foreground">Loading cluster details...</div>
        </div>
      </DefaultLayout>
    )
  }

  if (error || !cluster) {
    return (
      <DefaultLayout>
        <div className="space-y-6">
          <Link
            to="/home"
            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <ChevronLeft className="h-4 w-4" />
            Back to Clusters
          </Link>
          <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <div className="flex-1">
                <h3 className="font-semibold text-destructive mb-1">Error loading cluster</h3>
                <p className="text-sm text-destructive/80">{error?.message || 'Cluster not found'}</p>
              </div>
            </div>
          </div>
        </div>
      </DefaultLayout>
    )
  }

  const totalDeployments = cluster.namespaces?.reduce(
    (acc, ns) => acc + (ns.deployments?.length || 0),
    0
  ) || 0

  return (
    <DefaultLayout>
      <div className="space-y-6">
        {/* Breadcrumb */}
        <div className="flex items-center justify-between">
          <Link
            to="/home"
            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <ChevronLeft className="h-4 w-4" />
            Back to Clusters
          </Link>
          <div className="flex items-center gap-3">
            {lastUpdated && (
              <span className="text-xs text-muted-foreground">
                {refreshing ? 'Updating...' : `Updated ${lastUpdated.toLocaleTimeString()}`}
              </span>
            )}
            <button
              type="button"
              onClick={refresh}
              disabled={loading}
              className="flex items-center gap-2 rounded-md border border-border bg-card text-foreground px-3 py-1.5 text-sm transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RefreshCw className={cn('h-4 w-4', (loading || refreshing) && 'animate-spin')} />
              Refresh
            </button>
          </div>
        </div>

        {/* Header */}
        <div>
          <div className="flex items-center gap-3 mb-2">
            <CloudProviderIcon provider={cluster.provider} className="h-8 w-8" />
            <h1 className="text-3xl font-bold text-foreground">{cluster.name}</h1>
          </div>
          <div className="flex items-center gap-4 text-muted-foreground">
            {cluster.region && (
              <div className="flex items-center gap-1.5">
                <MapPin className="h-4 w-4" />
                <span>{cluster.region}</span>
              </div>
            )}
            <span>Cluster details and deployment overview</span>
          </div>
        </div>

        {/* Control Plane Info */}
        <div className="rounded-lg border border-border/40 dark:border-border/60 bg-card p-6">
          <h2 className="text-lg font-semibold text-foreground mb-4">Control Plane</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
            <div>
              <div className="text-muted-foreground mb-1">Kubernetes Version</div>
              <div className="font-medium text-foreground">{cluster.version}</div>
            </div>
            <div>
              <div className="text-muted-foreground mb-1">Node Count</div>
              <div className="font-medium text-foreground">
                {cluster.summary.readyNodes} / {cluster.summary.totalNodes} ready
              </div>
            </div>
            <div>
              <div className="text-muted-foreground mb-1">Pod Count</div>
              <div className="font-medium text-foreground">
                {cluster.summary.runningPods} / {cluster.summary.totalPods} running
              </div>
            </div>
            <div>
              <div className="text-muted-foreground mb-1">Deployments</div>
              <div className="font-medium text-foreground">{cluster.summary.totalDeployments}</div>
            </div>
          </div>

          {/* Resource Utilization */}
          <div className="mt-6 pt-6 border-t border-border/40 dark:border-border/60">
            <h3 className="text-sm font-medium text-foreground mb-3">Resource Utilization</h3>
            <div className="max-w-md">
              <MetricsDisplay
                cpuPercent={cluster.summary.cpuUtilization}
                memoryPercent={cluster.summary.memoryUtilization}
                podPercent={cluster.summary.podUtilization}
                podCount={cluster.summary.totalPods}
                podCapacity={cluster.summary.podCapacity}
                metricsAvailable={cluster.summary.metricsAvailable}
                variant="full"
              />
            </div>
          </div>
        </div>

        {/* Deployments by Namespace */}
        <div className="rounded-lg border border-border/40 dark:border-border/60 bg-card">
          <div className="p-6 border-b border-border/40 dark:border-border/60">
            <h2 className="text-lg font-semibold text-foreground">
              Deployments by Namespace
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              {totalDeployments} deployment{totalDeployments !== 1 ? 's' : ''} across{' '}
              {cluster.namespaces?.length ?? 0} namespace{(cluster.namespaces?.length ?? 0) !== 1 ? 's' : ''}
            </p>
          </div>

          {!cluster.namespaces || cluster.namespaces.length === 0 ? (
            <div className="p-6 text-center text-muted-foreground">
              No namespaces found in this cluster
            </div>
          ) : (
            <div className="divide-y divide-border/40 dark:divide-border/60">
              {cluster.namespaces.map((namespace) => (
                <div key={namespace.name}>
                  {/* Namespace Header */}
                  <button
                    type="button"
                    onClick={() => toggleNamespace(namespace.name)}
                    className="w-full flex items-center justify-between p-4 text-left transition-colors hover:bg-accent/50"
                  >
                    <div className="flex items-center gap-3">
                      {expandedNamespaces.has(namespace.name) ? (
                        <ChevronDown className="h-5 w-5 text-muted-foreground" />
                      ) : (
                        <ChevronUp className="h-5 w-5 text-muted-foreground" />
                      )}
                      <div>
                        <div className="font-medium text-foreground">{namespace.name}</div>
                        <div className="text-sm text-muted-foreground">
                          {namespace.deployments?.length ?? 0} deployment
                          {(namespace.deployments?.length ?? 0) !== 1 ? 's' : ''}
                        </div>
                      </div>
                    </div>
                  </button>

                  {/* Deployments Table */}
                  {expandedNamespaces.has(namespace.name) && (
                    <div className="px-4 pb-4">
                      {!namespace.deployments || namespace.deployments.length === 0 ? (
                        <div className="text-sm text-muted-foreground text-center py-4">
                          No deployments in this namespace
                        </div>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-sm">
                            <thead>
                              <tr className="border-b border-border/40 dark:border-border/60">
                                <th className="text-left py-2 px-3 font-medium text-muted-foreground">
                                  Name
                                </th>
                                <th className="text-left py-2 px-3 font-medium text-muted-foreground">
                                  Replicas
                                </th>
                                <th className="text-left py-2 px-3 font-medium text-muted-foreground">
                                  Image
                                </th>
                                <th className="text-left py-2 px-3 font-medium text-muted-foreground">
                                  Status
                                </th>
                              </tr>
                            </thead>
                            <tbody>
                              {namespace.deployments.map((deployment) => {
                                // Extract image from template (simplified - may need refinement)
                                const imageMatch = deployment.template?.match(/image[:\s]+([^\s,]+)/)
                                const image = imageMatch?.[1] || 'N/A'

                                return (
                                  <tr
                                    key={deployment.name}
                                    onClick={() => handleDeploymentClick(deployment, namespace.name)}
                                    className="border-b border-border/40 dark:border-border/60 last:border-0 hover:bg-accent/50 cursor-pointer transition-colors"
                                  >
                                    <td className="py-2 px-3 font-medium text-foreground">
                                      {deployment.name}
                                    </td>
                                    <td className="py-2 px-3 text-foreground">
                                      {deployment.readyReplicas} / {deployment.replicas}
                                    </td>
                                    <td className="py-2 px-3 text-muted-foreground font-mono text-xs">
                                      {image}
                                    </td>
                                    <td className="py-2 px-3">
                                      <span
                                        className={cn(
                                          'inline-flex px-2 py-0.5 rounded-full text-xs font-medium',
                                          deployment.readyReplicas === deployment.replicas
                                            ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'
                                            : 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400'
                                        )}
                                      >
                                        {deployment.status.phase}
                                      </span>
                                    </td>
                                  </tr>
                                )
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Deployment Detail Modal */}
      {selectedDeployment && (
        <DeploymentDetailModal
          deployment={selectedDeployment.deployment}
          namespace={selectedDeployment.namespace}
          clusterId={id!}
          onClose={() => setSelectedDeployment(null)}
        />
      )}
    </DefaultLayout>
  )
}
