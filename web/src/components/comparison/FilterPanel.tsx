import { Filter, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { ComparisonFilterOptions } from '@/types/kube'

export interface FilterPanelProps {
  filters: ComparisonFilterOptions
  onFiltersChange: (filters: ComparisonFilterOptions) => void
  className?: string
}

/**
 * Advanced filter panel for deployment comparison
 * Provides controls for matching strategy, environment/region filters, and difference filters
 */
export function FilterPanel({ filters, onFiltersChange, className }: FilterPanelProps) {
  const updateFilter = <K extends keyof ComparisonFilterOptions>(
    key: K,
    value: ComparisonFilterOptions[K]
  ) => {
    onFiltersChange({ ...filters, [key]: value })
  }

  const hasActiveFilters =
    filters.groupByFamily ||
    filters.ignoreRegion ||
    filters.ignoreNamespace ||
    filters.ignoreEnvironment ||
    filters.filterEnvironment !== '' ||
    filters.filterRegion !== '' ||
    filters.showOnlyDifferences

  const resetFilters = () => {
    onFiltersChange({
      groupByFamily: false,
      ignoreRegion: false,
      ignoreNamespace: false,
      ignoreEnvironment: false,
      filterEnvironment: '',
      filterRegion: '',
      showOnlyDifferences: false,
    })
  }

  return (
    <div className={cn('rounded-lg border border-border/40 dark:border-border/60 bg-card p-4', className)}>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-muted-foreground" />
          <h3 className="text-sm font-semibold text-foreground">Advanced Filters</h3>
          {hasActiveFilters && (
            <span className="text-xs text-muted-foreground">
              ({Object.values(filters).filter(v => v === true || (typeof v === 'string' && v !== '')).length} active)
            </span>
          )}
        </div>
        {hasActiveFilters && (
          <button
            onClick={resetFilters}
            className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            <X className="h-3 w-3" />
            Reset
          </button>
        )}
      </div>

      <div className="space-y-4">
        {/* Matching Strategy Section */}
        <div>
          <h4 className="text-xs font-medium text-foreground mb-2">Matching Strategy</h4>
          <div className="space-y-2">
            <label className="flex items-start gap-2 cursor-pointer group">
              <input
                type="checkbox"
                checked={filters.groupByFamily}
                onChange={(e) => updateFilter('groupByFamily', e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-border/60 text-primary focus:ring-2 focus:ring-primary focus:ring-offset-0"
              />
              <div className="flex-1">
                <span className="text-sm text-foreground group-hover:text-primary transition-colors">
                  Group by deployment family
                </span>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Match variants like "app-us" with "app-eu"
                </p>
              </div>
            </label>

            <label className="flex items-start gap-2 cursor-pointer group">
              <input
                type="checkbox"
                checked={filters.ignoreRegion}
                onChange={(e) => updateFilter('ignoreRegion', e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-border/60 text-primary focus:ring-2 focus:ring-primary focus:ring-offset-0"
              />
              <div className="flex-1">
                <span className="text-sm text-foreground group-hover:text-primary transition-colors">
                  Ignore region context
                </span>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Ignore region differences in deployment names
                </p>
              </div>
            </label>

            <label className="flex items-start gap-2 cursor-pointer group">
              <input
                type="checkbox"
                checked={filters.ignoreNamespace}
                onChange={(e) => updateFilter('ignoreNamespace', e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-border/60 text-primary focus:ring-2 focus:ring-primary focus:ring-offset-0"
              />
              <div className="flex-1">
                <span className="text-sm text-foreground group-hover:text-primary transition-colors">
                  Ignore namespace differences
                </span>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Match deployments across different namespaces
                </p>
              </div>
            </label>

            <label className="flex items-start gap-2 cursor-pointer group">
              <input
                type="checkbox"
                checked={filters.ignoreEnvironment}
                onChange={(e) => updateFilter('ignoreEnvironment', e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-border/60 text-primary focus:ring-2 focus:ring-primary focus:ring-offset-0"
              />
              <div className="flex-1">
                <span className="text-sm text-foreground group-hover:text-primary transition-colors">
                  Ignore environment differences
                </span>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Match deployments across prod/stage/dev
                </p>
              </div>
            </label>
          </div>
        </div>

        {/* Environment Filter Section */}
        <div>
          <h4 className="text-xs font-medium text-foreground mb-2">Environment Filter</h4>
          <select
            value={filters.filterEnvironment}
            onChange={(e) => updateFilter('filterEnvironment', e.target.value)}
            className="w-full rounded-md border border-border/60 bg-background px-3 py-1.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="">All Environments</option>
            <option value="prod">Production</option>
            <option value="production">Production (alt)</option>
            <option value="stage">Staging</option>
            <option value="staging">Staging (alt)</option>
            <option value="stg">Staging (short)</option>
            <option value="dev">Development</option>
            <option value="development">Development (alt)</option>
            <option value="qa">QA/Testing</option>
            <option value="test">Test</option>
          </select>
        </div>

        {/* Region Filter Section */}
        <div>
          <h4 className="text-xs font-medium text-foreground mb-2">Region Filter</h4>
          <select
            value={filters.filterRegion}
            onChange={(e) => updateFilter('filterRegion', e.target.value)}
            className="w-full rounded-md border border-border/60 bg-background px-3 py-1.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="">All Regions</option>
            <option value="us">United States</option>
            <option value="eu">Europe</option>
            <option value="asia">Asia</option>
            <option value="apac">Asia Pacific</option>
            <option value="west">West</option>
            <option value="east">East</option>
            <option value="central">Central</option>
            <option value="north">North</option>
            <option value="south">South</option>
          </select>
        </div>

        {/* Difference Filter Section */}
        <div>
          <h4 className="text-xs font-medium text-foreground mb-2">Display Options</h4>
          <label className="flex items-start gap-2 cursor-pointer group">
            <input
              type="checkbox"
              checked={filters.showOnlyDifferences}
              onChange={(e) => updateFilter('showOnlyDifferences', e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-border/60 text-primary focus:ring-2 focus:ring-primary focus:ring-offset-0"
            />
            <div className="flex-1">
              <span className="text-sm text-foreground group-hover:text-primary transition-colors">
                Show only differences
              </span>
              <p className="text-xs text-muted-foreground mt-0.5">
                Hide deployments that are identical across all clusters
              </p>
            </div>
          </label>
        </div>
      </div>
    </div>
  )
}
