import { Check, AlertCircle } from 'lucide-react'
import { MetricsDisplay } from '@/components/ui/MetricsDisplay'
import type { KubeCluster } from '@/types/kube'

interface KubeClusterListItemProps {
  cluster: KubeCluster
  isSelected?: boolean
  onSelect?: (id: string, selected: boolean) => void
  onClick?: (id: string) => void
  issueCount?: number
}

export default function KubeClusterListItem({
  cluster,
  isSelected = false,
  onSelect,
  onClick,
  issueCount
}: KubeClusterListItemProps) {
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

  const handleRowClick = (e: React.MouseEvent) => {
    // Prevent any action on offline clusters
    if (isOffline) return

    // Don't navigate if clicking the checkbox area
    const target = e.target as HTMLElement
    if (target.closest('[data-checkbox]')) {
      return
    }

    // Navigate on click (unless in selection mode without onClick)
    onClick?.(cluster.id)
  }

  const handleCheckboxClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    // Prevent selection of offline clusters
    if (isOffline) return
    onSelect?.(cluster.id, !isSelected)
  }

  return (
    <div
      className={`flex items-center px-4 py-3 border rounded-lg transition-colors ${
        isOffline ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer hover:bg-muted/50'
      } ${
        onSelect && isSelected ? 'border-primary bg-primary/5' : 'border-border'
      }`}
      onClick={handleRowClick}
    >
      {/* Checkbox */}
      {onSelect && (
        <div className="w-8 flex items-center" data-checkbox onClick={handleCheckboxClick}>
          <div className={`w-4 h-4 border rounded flex items-center justify-center transition-colors ${
            isSelected
              ? 'border-primary bg-primary text-primary-foreground'
              : 'border-muted-foreground/30 bg-background'
          }`}>
            {isSelected && <Check className="w-3 h-3" />}
          </div>
        </div>
      )}

      {/* Cluster Name */}
      <div className="flex-1 min-w-0 flex items-center gap-2">
        <span className="font-medium text-foreground truncate">{cluster.name}</span>
        {issueCount !== undefined && issueCount > 0 && (
          <span className="flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 flex-shrink-0">
            <AlertCircle className="h-3 w-3" />
            {issueCount}
          </span>
        )}
      </div>

      {/* Metrics - Hidden on mobile, shown on larger screens */}
      <div className="hidden md:flex items-center gap-6 text-sm text-muted-foreground">
        <div className="w-16 text-center">
          <span className="font-medium text-foreground">{totalPods}</span>
          <span className="ml-1">pods</span>
        </div>
        <div className="w-16 text-center">
          <span className="font-medium text-foreground">{totalNodes}</span>
          <span className="ml-1">nodes</span>
        </div>
        <div className="w-20 text-center">
          <span className="font-medium text-foreground">{totalNamespaces}</span>
          <span className="ml-1">ns</span>
        </div>
        <div className="w-24 text-center">
          <span className="font-medium text-foreground">{totalDeployments}</span>
          <span className={`ml-1 ${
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
        <div className="w-44">
          {!isOffline && (
            <MetricsDisplay
              cpuPercent={cluster.summary?.cpuUtilization}
              memoryPercent={cluster.summary?.memoryUtilization}
              podPercent={cluster.summary?.podUtilization}
              metricsAvailable={cluster.summary?.metricsAvailable}
              variant="badge"
            />
          )}
        </div>
      </div>

      {/* Status Indicator */}
      <div className="w-8 flex justify-center ml-4">
        <div
          className={`w-2 h-2 rounded-full ${
            isOffline
              ? 'bg-gray-400 dark:bg-gray-500'
              : hasUnhealthyResources
              ? 'bg-yellow-500'
              : 'bg-green-500'
          }`}
          title={
            isOffline
              ? `Offline: ${cluster.status.message || cluster.status.reason || 'Cluster unreachable'}`
              : hasUnhealthyResources
              ? 'Degraded: Some resources unhealthy'
              : 'Healthy: All systems operational'
          }
        />
      </div>

      {/* Mobile Summary - Shown only on mobile */}
      <div className="md:hidden flex items-center gap-2 text-xs text-muted-foreground ml-2">
        <span>{totalPods}p</span>
        <span>•</span>
        <span>{totalNodes}n</span>
        <span>•</span>
        <span>{totalNamespaces}ns</span>
      </div>
    </div>
  )
}