import { useState, useEffect, useCallback } from 'react'
import { useParams, useNavigate, useSearchParams, Link } from 'react-router-dom'
import { ChevronLeft, ChevronDown, ChevronUp, RefreshCw, MapPin } from 'lucide-react'
import { DefaultLayout } from '@/components/layout'
import { DeploymentDetailModal } from '@/components/cluster/DeploymentDetailModal'
import { PodDetailModal } from '@/components/cluster/PodDetailModal'
import { MetricsDisplay } from '@/components/ui/MetricsDisplay'
import { CloudProviderIcon } from '@/components/ui'
import { getCluster, getClusterPods } from '@/services'
import { useAutoRefresh } from '@/hooks/useAutoRefresh'
import type { KubeCluster, KubeDeployment, KubePod } from '@/types/kube'
import { cn } from '@/lib/utils'

export function ClusterDetailPage() {
  const { id } = useParams<{ id: string }>()
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()
  const [expandedNamespaces, setExpandedNamespaces] = useState<Set<string>>(new Set())
  const [hasInitialized, setHasInitialized] = useState(false)
  const [hasProcessedDeepLink, setHasProcessedDeepLink] = useState(false)
  const [selectedDeployment, setSelectedDeployment] = useState<{
    deployment: KubeDeployment
    namespace: string
  } | null>(null)
  const [selectedPod, setSelectedPod] = useState<{
    pod: KubePod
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

  // Process deep link params (ns, deployment, pod)
  // We store the params in state so they persist even if URL changes
  const [deepLinkParams, setDeepLinkParams] = useState<{
    ns: string | null
    deployment: string | null
    pod: string | null
  } | null>(null)

  // Capture URL params on mount (before they get cleared)
  useEffect(() => {
    if (deepLinkParams !== null) {
      console.log('[DeepLink] Params already captured:', deepLinkParams)
      return
    }

    const nsParam = searchParams.get('ns')
    const deploymentParam = searchParams.get('deployment')
    const podParam = searchParams.get('pod')

    console.log('[DeepLink] Capturing URL params:', { nsParam, deploymentParam, podParam })

    if (nsParam) {
      setDeepLinkParams({
        ns: nsParam,
        deployment: deploymentParam,
        pod: podParam,
      })
      // Clear URL immediately but keep params in state
      setSearchParams({}, { replace: true })
    } else {
      setDeepLinkParams({ ns: null, deployment: null, pod: null })
    }
  }, [searchParams, setSearchParams, deepLinkParams])

  // Process deep link once cluster data is available
  useEffect(() => {
    console.log('[DeepLink] Effect running:', {
      hasCluster: !!cluster,
      hasNamespaces: !!cluster?.namespaces,
      hasProcessedDeepLink,
      deepLinkParams
    })

    if (!cluster || !cluster.namespaces || hasProcessedDeepLink) return
    // Wait for deepLinkParams to be captured (null means not yet captured)
    if (deepLinkParams === null) return
    // If captured but no ns param, mark as processed and exit
    if (!deepLinkParams.ns) {
      setHasProcessedDeepLink(true)
      return
    }

    const { ns: nsParam, deployment: deploymentParam, pod: podParam } = deepLinkParams
    console.log('[DeepLink] Processing:', { nsParam, deploymentParam, podParam, clusterId: id })

    // Make sure the namespace is expanded
    setExpandedNamespaces(prev => {
      const next = new Set(prev)
      next.add(nsParam)
      return next
    })

    // If deployment param exists, find and select it
    if (deploymentParam) {
      const namespace = cluster.namespaces.find(n => n.name === nsParam)
      const deployment = namespace?.deployments?.find(d => d.name === deploymentParam)
      if (deployment) {
        setSelectedDeployment({ deployment, namespace: nsParam })
      }
      setHasProcessedDeepLink(true)
      return
    }

    // If pod param exists, fetch and display the pod
    if (podParam && id) {
      console.log('[DeepLink] Fetching pods for cluster:', id)
      setHasProcessedDeepLink(true) // Mark as processed immediately to prevent re-runs
      getClusterPods(id)
        .then((data) => {
          const pods = data as KubePod[]
          console.log('[DeepLink] Got pods:', pods.length, 'searching for:', podParam, 'in ns:', nsParam)
          const pod = pods.find(p => p.name === podParam && p.namespace === nsParam)
          if (pod) {
            console.log('[DeepLink] Found pod, opening modal')
            setSelectedPod({ pod, namespace: nsParam })
          } else {
            console.warn(`[DeepLink] Pod not found: ${podParam} in namespace ${nsParam}`)
            console.log('[DeepLink] Available pods in namespace:', pods.filter(p => p.namespace === nsParam).map(p => p.name))
          }
        })
        .catch((err) => {
          console.error('[DeepLink] Failed to fetch pods:', err)
        })
      return
    }

    setHasProcessedDeepLink(true)
  }, [cluster, hasProcessedDeepLink, deepLinkParams, id])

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

      {/* Pod Detail Modal */}
      {selectedPod && (
        <PodDetailModal
          pod={selectedPod.pod}
          namespace={selectedPod.namespace}
          clusterId={id!}
          onClose={() => setSelectedPod(null)}
        />
      )}
    </DefaultLayout>
  )
}
