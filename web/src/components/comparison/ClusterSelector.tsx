import { useState, useEffect } from 'react'
import { Check, Server } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { KubeCluster } from '@/types/kube'
import { getClusters } from '@/services/cluster/clusterService'

export interface ClusterSelectorProps {
  selectedClusters: string[]
  onSelectionChange: (clusters: string[]) => void
  minSelection?: number
  maxSelection?: number
}

/**
 * Multi-select cluster picker for comparison
 */
export function ClusterSelector({
  selectedClusters,
  onSelectionChange,
  minSelection = 2,
  maxSelection = 10
}: ClusterSelectorProps) {
  const [clusters, setClusters] = useState<KubeCluster[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchClusters = async () => {
      try {
        setLoading(true)
        const data = await getClusters()
        setClusters(data.filter((c) => c.status.ready)) // Only show online clusters
        setError(null)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load clusters')
      } finally {
        setLoading(false)
      }
    }

    fetchClusters()
  }, [])

  const toggleCluster = (clusterId: string) => {
    if (selectedClusters.includes(clusterId)) {
      // Deselect
      if (selectedClusters.length > minSelection) {
        onSelectionChange(selectedClusters.filter((id) => id !== clusterId))
      }
    } else {
      // Select
      if (selectedClusters.length < maxSelection) {
        onSelectionChange([...selectedClusters, clusterId])
      }
    }
  }

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        Loading clusters...
      </div>
    )
  }

  if (error) {
    return (
      <div className="rounded-md border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">
        {error}
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="text-sm font-medium text-foreground">
          Select Clusters to Compare ({selectedClusters.length} selected)
        </label>
        <span className="text-xs text-muted-foreground">
          Min: {minSelection}, Max: {maxSelection}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {clusters.map((cluster) => {
          const isSelected = selectedClusters.includes(cluster.id)
          const canDeselect = selectedClusters.length > minSelection
          const canSelect = selectedClusters.length < maxSelection

          return (
            <button
              key={cluster.id}
              type="button"
              onClick={() => toggleCluster(cluster.id)}
              disabled={isSelected ? !canDeselect : !canSelect}
              className={cn(
                'flex items-center gap-3 rounded-lg border p-3 text-left transition-colors',
                isSelected
                  ? 'border-primary bg-primary/10 ring-1 ring-primary'
                  : 'border-border hover:bg-accent',
                (!canDeselect && isSelected) || (!canSelect && !isSelected)
                  ? 'cursor-not-allowed opacity-50'
                  : 'cursor-pointer'
              )}
            >
              <div
                className={cn(
                  'flex h-5 w-5 shrink-0 items-center justify-center rounded border',
                  isSelected
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-muted-foreground'
                )}
              >
                {isSelected && <Check className="h-3 w-3" />}
              </div>

              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <Server className="h-4 w-4 text-muted-foreground" />
                  <span className="font-medium text-foreground">{cluster.name}</span>
                </div>
                <div className="mt-1 text-xs text-muted-foreground">
                  {cluster.summary.totalDeployments} deployments
                </div>
              </div>
            </button>
          )
        })}
      </div>

      {clusters.length === 0 && (
        <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
          No online clusters available
        </div>
      )}
    </div>
  )
}
