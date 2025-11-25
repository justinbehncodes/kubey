import { useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { RefreshCw, Filter, ChevronDown, ChevronUp } from 'lucide-react'
import { DefaultLayout } from '@/components/layout'
import { ClusterSelector } from '@/components/comparison/ClusterSelector'
import { ComparisonTable } from '@/components/comparison/ComparisonTable'
import { FilterPanel } from '@/components/comparison/FilterPanel'
import { FilterPresets } from '@/components/comparison/FilterPresets'
import { compareDeployments, clearCache } from '@/services/comparison/comparisonService'
import type { ComparisonResponse, ComparisonFilterOptions } from '@/types/kube'
import { cn } from '@/lib/utils'

export function ComparisonPage() {
  const [searchParams] = useSearchParams()
  const [selectedClusters, setSelectedClusters] = useState<string[]>([])
  const [comparisonData, setComparisonData] = useState<ComparisonResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showClusterSelector, setShowClusterSelector] = useState(true)
  const [showFilterPanel, setShowFilterPanel] = useState(false)

  // Filter state
  const [filters, setFilters] = useState<ComparisonFilterOptions>({
    groupByFamily: false,
    ignoreRegion: false,
    ignoreNamespace: false,
    ignoreEnvironment: false,
    filterEnvironment: '',
    filterRegion: '',
    showOnlyDifferences: false,
  })

  // Load clusters from URL params on mount
  useEffect(() => {
    const clusterParams = searchParams.getAll('cluster')
    if (clusterParams.length >= 2) {
      setSelectedClusters(clusterParams)
    }
  }, [searchParams])

  // Auto-compare when clusters selection or filters change (and we have at least 2)
  useEffect(() => {
    if (selectedClusters.length >= 2) {
      handleCompare()
      // Collapse selector after initial selection
      setShowClusterSelector(false)
    } else {
      setComparisonData(null)
      setShowClusterSelector(true)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedClusters, filters])

  const handleCompare = async () => {
    if (selectedClusters.length < 2) {
      setError('Please select at least 2 clusters to compare')
      return
    }

    try {
      setLoading(true)
      setError(null)
      const data = await compareDeployments({
        clusterIds: selectedClusters,
        groupByFamily: filters.groupByFamily,
        ignoreRegion: filters.ignoreRegion,
        ignoreNamespace: filters.ignoreNamespace,
        ignoreEnvironment: filters.ignoreEnvironment,
        filterEnvironment: filters.filterEnvironment,
        filterRegion: filters.filterRegion,
      })
      setComparisonData(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to compare deployments')
      setComparisonData(null)
    } finally {
      setLoading(false)
    }
  }

  const handleRefresh = async () => {
    // Clear cache for selected clusters and re-fetch
    try {
      setLoading(true)
      await Promise.all(selectedClusters.map((id) => clearCache({ clusterId: id })))
      await handleCompare()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to refresh data')
    } finally {
      setLoading(false)
    }
  }

  // Calculate filtered comparison statistics
  const totalDeployments = comparisonData?.comparisons.length || 0
  const differencesCount = comparisonData?.comparisons.filter((c) =>
    c.containers.some((cont) => cont.has_differences)
  ).length || 0

  // Apply client-side filter for display
  const filteredComparisons = comparisonData?.comparisons.filter((comp) => {
    if (!filters.showOnlyDifferences) return true
    return comp.containers.some((container) => container.has_differences)
  }) || []

  const displayedDeployments = filteredComparisons.length

  return (
    <DefaultLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">
              Deployment Comparison
            </h1>
            <p className="text-lg text-muted-foreground">
              Compare deployments across multiple Kubernetes clusters to identify version drift and
              configuration differences.
            </p>
          </div>
        </div>

        {/* Cluster Selector - Collapsible */}
        <div className="rounded-lg border border-border/40 dark:border-border/60 bg-card">
          <button
            type="button"
            onClick={() => setShowClusterSelector(!showClusterSelector)}
            className="w-full flex items-center justify-between p-4 text-left transition-colors hover:bg-accent/50"
          >
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-foreground">
                {selectedClusters.length > 0
                  ? `Comparing ${selectedClusters.length} cluster${selectedClusters.length > 1 ? 's' : ''}`
                  : 'Select Clusters to Compare'}
              </span>
              {selectedClusters.length > 0 && (
                <span className="text-xs text-muted-foreground">
                  (Click to change)
                </span>
              )}
            </div>
            {showClusterSelector ? (
              <ChevronUp className="h-5 w-5 text-muted-foreground" />
            ) : (
              <ChevronDown className="h-5 w-5 text-muted-foreground" />
            )}
          </button>
          {showClusterSelector && (
            <div className="border-t border-border/40 dark:border-border/60 p-6">
              <ClusterSelector
                selectedClusters={selectedClusters}
                onSelectionChange={setSelectedClusters}
                minSelection={2}
                maxSelection={6}
              />
            </div>
          )}
        </div>

      {/* Filter Presets */}
      {selectedClusters.length >= 2 && (
        <FilterPresets onPresetSelect={setFilters} />
      )}

      {/* Filter Panel */}
      {selectedClusters.length >= 2 && (
        <div className="rounded-lg border border-border/40 dark:border-border/60 bg-card">
          <button
            type="button"
            onClick={() => setShowFilterPanel(!showFilterPanel)}
            className="w-full flex items-center justify-between p-4 text-left transition-colors hover:bg-accent/50"
          >
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium text-foreground">Advanced Filters</span>
            </div>
            {showFilterPanel ? (
              <ChevronUp className="h-5 w-5 text-muted-foreground" />
            ) : (
              <ChevronDown className="h-5 w-5 text-muted-foreground" />
            )}
          </button>
          {showFilterPanel && (
            <div className="border-t border-border/40 dark:border-border/60 p-6">
              <FilterPanel filters={filters} onFiltersChange={setFilters} />
            </div>
          )}
        </div>
      )}

      {/* Comparison Stats & Controls */}
      {comparisonData && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border/40 dark:border-border/60 bg-card p-4">
          <div className="flex items-center gap-6">
            {/* Stats */}
            <div className="text-sm">
              <span className="font-semibold text-foreground">{displayedDeployments}</span>
              <span className="ml-1 text-muted-foreground">
                {filters.showOnlyDifferences ? 'showing' : 'deployments'}
              </span>
              {filters.showOnlyDifferences && totalDeployments !== displayedDeployments && (
                <span className="ml-1 text-muted-foreground">
                  of {totalDeployments}
                </span>
              )}
            </div>
            <div className="text-sm">
              <span className="font-semibold text-yellow-600 dark:text-yellow-400">
                {differencesCount}
              </span>
              <span className="ml-1 text-muted-foreground">with differences</span>
            </div>
            {comparisonData.comparisons.length > 0 && comparisonData.comparisons[0].match_strategy && (
              <div className="text-sm">
                <span className="text-muted-foreground">Strategy:</span>
                <span className="ml-1 font-medium text-foreground capitalize">
                  {comparisonData.comparisons[0].match_strategy}
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Refresh Button */}
            <button
              type="button"
              onClick={handleRefresh}
              disabled={loading}
              className="flex items-center gap-2 rounded-md border border-border bg-card text-foreground px-3 py-1.5 text-sm transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} />
              Refresh
            </button>
          </div>
        </div>
      )}

        {/* Error Display */}
        {error && (
          <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <div className="flex-1">
                <h3 className="font-semibold text-destructive mb-1">Error comparing deployments</h3>
                <p className="text-sm text-destructive/80">{error}</p>
                <p className="text-sm text-muted-foreground mt-2">
                  Make sure the backend server is running and the selected clusters are accessible.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Loading State */}
        {loading && !comparisonData && (
          <div className="flex justify-center items-center py-12">
            <div className="text-muted-foreground">Comparing deployments...</div>
          </div>
        )}

      {/* Comparison Table */}
      {comparisonData && !loading && (
        <ComparisonTable
          comparisons={comparisonData.comparisons}
          clusters={comparisonData.metadata.clusters_compared}
          showOnlyDifferences={filters.showOnlyDifferences}
        />
      )}

      {/* Cache Metadata */}
      {comparisonData && (
        <div className="rounded-lg border border-border/40 dark:border-border/60 bg-card p-4">
          <h3 className="mb-2 text-sm font-semibold text-foreground">Cache Information</h3>
          <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2 lg:grid-cols-3">
            {Object.entries(comparisonData.metadata.cached_at).map(([cluster, timestamp]) => (
              <div key={cluster} className="flex items-center justify-between">
                <span className="font-mono text-foreground">{cluster}:</span>
                <span className="text-foreground">
                  {timestamp ? new Date(timestamp).toLocaleString() : 'Failed'}
                </span>
              </div>
            ))}
          </div>
          {comparisonData.metadata.errors && (
            <div className="mt-3 space-y-1 border-t border-border/40 dark:border-border/60 pt-3">
              <div className="text-xs font-semibold text-destructive">Errors:</div>
              {Object.entries(comparisonData.metadata.errors).map(([cluster, errorMsg]) => (
                <div key={cluster} className="text-xs text-destructive">
                  <span className="font-mono text-foreground">{cluster}:</span> {errorMsg}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

        {/* Initial State - No Clusters Selected */}
        {selectedClusters.length < 2 && !loading && (
          <div className="flex justify-center items-center py-12">
            <div className="text-center max-w-md">
              <p className="text-muted-foreground">
                Select at least 2 clusters above to start comparing deployments.
              </p>
            </div>
          </div>
        )}
      </div>
    </DefaultLayout>
  )
}
