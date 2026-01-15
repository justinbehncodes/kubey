import { useState, useEffect, useMemo } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { RefreshCw, AlertTriangle } from 'lucide-react'
import { KubeClusterList } from "@/containers"
import { ViewToggle } from "@/components/ui"
import { DefaultLayout } from "@/components/layout"
import { useKeydownShortcut } from '@/hooks/useKeydownShortcut'
import { useAutoRefresh } from '@/hooks/useAutoRefresh'
import { getClusters, getClustersManagement, getInsightsSummary } from '@/services'
import type { KubeCluster } from '@/types/kube'
import type { InsightsSummary } from '@/types/health'
import { cn } from '@/lib/utils'

export default function HomePage() {
  const navigate = useNavigate()
  const [view, setView] = useState<'card' | 'list'>('card')
  const [clusterLimit, setClusterLimit] = useState<number>(-1)
  const [displayedCount, setDisplayedCount] = useState<number>(0)
  const [overLimitCount, setOverLimitCount] = useState<number>(0)

  const {
    data: clusters,
    loading,
    refreshing,
    error,
    refresh,
    lastUpdated,
  } = useAutoRefresh<KubeCluster[]>(getClusters, {
    interval: 30000,
    enabled: true,
    onlyWhenVisible: true,
  })

  // Fetch insights for issue counts
  const [insights, setInsights] = useState<InsightsSummary | null>(null)
  useEffect(() => {
    const fetchInsights = async () => {
      try {
        const data = await getInsightsSummary()
        setInsights(data)
      } catch {
        // Silently fail - issue counts are optional
      }
    }
    fetchInsights()
    const interval = setInterval(fetchInsights, 30000)
    return () => clearInterval(interval)
  }, [])

  // Create a map of cluster ID to issue count
  const issueCounts = useMemo(() => {
    if (!insights) return undefined
    const counts: Record<string, number> = {}
    for (const cluster of insights.clusters) {
      counts[cluster.clusterId] = cluster.totalIssues
    }
    return counts
  }, [insights])

  // Load cluster management info to show limit
  useEffect(() => {
    getClustersManagement()
      .then(data => {
        setClusterLimit(data.limit)
        setDisplayedCount(data.displayedCount)
        setOverLimitCount(data.overLimitCount)
      })
      .catch(() => {
        // Silently ignore - not critical
      })
  }, [clusters]) // Refresh when clusters change

  const handleClusterClick = (id: string) => {
    navigate(`/cluster/${id}`)
  }

  // Add view toggle keybind
  useKeydownShortcut(
    { key: 'v', ctrl: false, alt: false, shift: false, meta: false },
    () => setView(prev => prev === 'card' ? 'list' : 'card'),
    'Toggle View',
    'Switch between card and list view'
  )

  return (
    <DefaultLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">
              Kubernetes Clusters
            </h1>
            <p className="text-lg text-muted-foreground">
              Monitor and manage your Kubernetes infrastructure across environments.
            </p>
          </div>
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
            <ViewToggle view={view} onViewChange={setView} />
          </div>
        </div>

        {/* Cluster limit info */}
        {clusterLimit > 0 && (
          <div className={cn(
            "flex items-center justify-between rounded-lg border px-4 py-3",
            overLimitCount > 0
              ? "border-amber-500/30 bg-amber-500/5"
              : "border-border bg-muted/30"
          )}>
            <div className="flex items-center gap-3">
              {overLimitCount > 0 && <AlertTriangle className="h-4 w-4 text-amber-500" />}
              <span className="text-sm text-foreground">
                <span className="font-medium">{displayedCount}</span>
                <span className="text-muted-foreground"> / {clusterLimit} clusters displayed</span>
                {overLimitCount > 0 && (
                  <span className="text-amber-600 dark:text-amber-400 ml-2">
                    ({overLimitCount} hidden due to limit)
                  </span>
                )}
              </span>
            </div>
            <Link
              to="/admin"
              className="text-sm text-primary hover:underline"
            >
              Manage clusters
            </Link>
          </div>
        )}

        {loading && (
          <div className="flex justify-center items-center py-12">
            <div className="text-muted-foreground">Loading clusters...</div>
          </div>
        )}

        {error && (
          <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <div className="flex-1">
                <h3 className="font-semibold text-destructive mb-1">Error loading clusters</h3>
                <p className="text-sm text-destructive/80">{error.message}</p>
                <p className="text-sm text-muted-foreground mt-2">
                  Make sure the backend server is running on http://localhost:8080
                </p>
              </div>
            </div>
          </div>
        )}

        {!loading && !error && (
          <KubeClusterList
            clusters={clusters ?? []}
            onClusterClick={handleClusterClick}
            view={view}
            emptyMessage="No clusters available"
            issueCounts={issueCounts}
          />
        )}
      </div>
    </DefaultLayout>
  )
}
