import { CardItem, CloudProviderIcon } from '@/components/ui'
import { MetricsDisplay } from '@/components/ui/MetricsDisplay'
import type { KubeCluster } from '@/types/kube'
import { Server, Box, Package, Layers, MapPin, AlertCircle } from 'lucide-react'

interface KubeClusterItemProps {
  cluster: KubeCluster
  isSelected?: boolean
  onSelect?: (id: string, selected: boolean) => void
  onClick?: (id: string) => void
  issueCount?: number
}

export default function KubeClusterItem({
  cluster,
  isSelected = false,
  onSelect,
  onClick,
  issueCount
}: KubeClusterItemProps) {
  // Use summary data if available, otherwise calculate from nodes/namespaces
  const totalPods = cluster.summary?.totalPods ?? cluster.nodes?.flatMap(n => n.pods || []).length ?? 0
  const totalNodes = cluster.summary?.totalNodes ?? cluster.nodes?.length ?? 0
  const totalNamespaces = cluster.summary?.totalNamespaces ?? cluster.namespaces?.length ?? 0
  const totalDeployments = cluster.summary?.totalDeployments ?? cluster.namespaces?.flatMap(ns => ns.deployments || []).length ?? 0
  const healthyDeployments = cluster.summary?.runningPods ?? cluster.namespaces
    ?.flatMap(ns => ns.deployments || [])
    .filter(d => d.replicas != null && d.replicas > 0)
    .length ?? 0

  // Check connectivity status from backend
  const isOffline = !cluster.status.ready
  const hasUnhealthyResources = healthyDeployments < totalDeployments


  const title = (
    <div className="space-y-1">
      <div className="flex items-center gap-2">
        <span className="font-semibold">{cluster.name}</span>
        {/* Status badge */}
        <span className={`text-xs px-2 py-0.5 rounded-full ${
          isOffline
            ? 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-400'
            : hasUnhealthyResources
            ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400'
            : 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'
        }`}>
          {isOffline ? 'Offline' : hasUnhealthyResources ? 'Degraded' : 'Healthy'}
        </span>
        {/* Issue count indicator */}
        {issueCount !== undefined && issueCount > 0 && (
          <span className="flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400">
            <AlertCircle className="h-3 w-3" />
            {issueCount} {issueCount === 1 ? 'issue' : 'issues'}
          </span>
        )}
      </div>
      {cluster.region && (
        <div className="flex items-center gap-1 text-xs text-muted-foreground">
          <MapPin className="h-3 w-3" />
          <span>{cluster.region}</span>
        </div>
      )}
    </div>
  )

  const description = (
    <div className="space-y-2 text-sm">
      {isOffline ? (
        <div
          className="text-muted-foreground italic cursor-help"
          title={cluster.status.message || cluster.status.reason || 'Cluster is unreachable'}
        >
          Cluster is unreachable
        </div>
      ) : (
        <>
          <div className="flex items-center gap-2 text-muted-foreground">
            <Box className="h-4 w-4" />
            <span>Pods: <span className="font-medium text-foreground">{totalPods}</span></span>
          </div>
          <div className="flex items-center gap-2 text-muted-foreground">
            <Server className="h-4 w-4" />
            <span>Nodes: <span className="font-medium text-foreground">{totalNodes}</span></span>
            <span className="mx-1">|</span>
            <Layers className="h-4 w-4" />
            <span>Namespaces: <span className="font-medium text-foreground">{totalNamespaces}</span></span>
          </div>
          <div className="flex items-center gap-2 text-muted-foreground">
            <Package className="h-4 w-4" />
            <span>Deployments: <span className="font-medium text-foreground">{totalDeployments}</span></span>
            <span className={`ml-2 ${
              totalDeployments === 0
                ? 'text-muted-foreground'
                : healthyDeployments === totalDeployments
                ? 'text-green-600 dark:text-green-400'
                : 'text-yellow-600 dark:text-yellow-400'
            }`}>
              ({healthyDeployments} healthy)
            </span>
          </div>
          {/* Resource Utilization */}
          <div className="pt-2 mt-2 border-t border-border">
            <MetricsDisplay
              cpuPercent={cluster.summary?.cpuUtilization}
              memoryPercent={cluster.summary?.memoryUtilization}
              podPercent={cluster.summary?.podUtilization}
              podCount={cluster.summary?.totalPods}
              podCapacity={cluster.summary?.podCapacity}
              metricsAvailable={cluster.summary?.metricsAvailable}
              variant="compact"
            />
          </div>
        </>
      )}
    </div>
  )

  const handleSelect = (id: string, selected: boolean) => {
    // Prevent selection of offline clusters
    if (isOffline) return
    onSelect?.(id, selected)
  }

  return (
    <CardItem
      id={cluster.id}
      title={title}
      description={description}
      badge={
        <div title={`Provider: ${cluster.provider || 'undefined'}`}>
          <CloudProviderIcon provider={cluster.provider} className="h-5 w-5" />
        </div>
      }
      isSelected={isSelected}
      onSelect={onSelect ? handleSelect : undefined}
      onClick={onClick}
    />
  )
}
