import { KubeClusterItem, KubeClusterListItem } from '@/components/ui'
import type { KubeCluster } from '@/types/kube'
import { useState, useEffect } from 'react'

interface KubeClusterListProps {
  clusters: KubeCluster[]
  selectedClusters?: string[]
  onSelectionChange?: (selectedIds: string[]) => void
  onClusterClick?: (id: string) => void
  view?: 'card' | 'list'
  emptyMessage?: string
  gridCols?: {
    default: number
    sm?: number
    lg?: number
    xl?: number
  }
  /** Map of cluster ID to issue count for displaying on cards */
  issueCounts?: Record<string, number>
}

const EMPTY_ARRAY: string[] = []

export default function KubeClusterList({
  clusters,
  selectedClusters,
  onSelectionChange,
  onClusterClick,
  view = 'card',
  emptyMessage = "No clusters available",
  issueCounts,
}: KubeClusterListProps) {
  // Use stable empty array reference to prevent infinite re-renders
  const selection = selectedClusters ?? EMPTY_ARRAY
  const [internalSelection, setInternalSelection] = useState<string[]>(selection)

  useEffect(() => {
    setInternalSelection(selection)
  }, [selection])

  const handleClusterSelect = (id: string, selected: boolean) => {
    const newSelection = selected
      ? [...internalSelection, id]
      : internalSelection.filter(clusterId => clusterId !== id)

    setInternalSelection(newSelection)
    onSelectionChange?.(newSelection)
  }

  if (!clusters || clusters.length === 0) {
    return (
      <div className="flex items-center justify-center py-12">
        <p className="text-muted-foreground">{emptyMessage}</p>
      </div>
    )
  }

  if (view === 'list') {
    return (
      <div className="space-y-2">
        {/* Optional header for desktop */}
        <div className="hidden md:flex items-center px-4 py-2 text-sm font-medium text-muted-foreground border-b">
          {onSelectionChange && <div className="w-8" />}
          <div className="flex-1">Cluster</div>
          <div className="flex items-center gap-6">
            <div className="w-16 text-center">Pods</div>
            <div className="w-16 text-center">Nodes</div>
            <div className="w-20 text-center">Namespaces</div>
            <div className="w-24 text-center">Deployments</div>
            <div className="w-44 text-center">Usage</div>
          </div>
          <div className="w-8 ml-4 text-center">Status</div>
        </div>
        {clusters.map((cluster) => (
          <KubeClusterListItem
            key={cluster.id}
            cluster={cluster}
            isSelected={internalSelection.includes(cluster.id)}
            onSelect={onSelectionChange ? handleClusterSelect : undefined}
            onClick={onClusterClick}
            issueCount={issueCounts?.[cluster.id]}
          />
        ))}
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {clusters.map((cluster) => (
          <KubeClusterItem
            key={cluster.id}
            cluster={cluster}
            isSelected={internalSelection.includes(cluster.id)}
            onSelect={onSelectionChange ? handleClusterSelect : undefined}
            onClick={onClusterClick}
            issueCount={issueCounts?.[cluster.id]}
          />
        ))}
      </div>
    </div>
  )
}
