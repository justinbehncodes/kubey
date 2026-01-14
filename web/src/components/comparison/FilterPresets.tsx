import { Zap } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { ComparisonFilterOptions } from '@/types/kube'

export interface FilterPresetsProps {
  onPresetSelect: (filters: ComparisonFilterOptions) => void
  className?: string
}

interface Preset {
  name: string
  description: string
  filters: ComparisonFilterOptions
}

const presets: Preset[] = [
  {
    name: 'Exact Match',
    description: 'Show all deployments with exact name matching',
    filters: {
      groupByFamily: false,
      ignoreRegion: false,
      ignoreNamespace: false,
      ignoreEnvironment: false,
      filterEnvironment: '',
      filterRegion: '',
      showOnlyDifferences: false,
    },
  },
  {
    name: 'Cross-Region',
    description: 'Compare deployments across regions (e.g., US vs EU)',
    filters: {
      groupByFamily: true,
      ignoreRegion: true,
      ignoreNamespace: false,
      ignoreEnvironment: false,
      filterEnvironment: '',
      filterRegion: '',
      showOnlyDifferences: false,
    },
  },
  {
    name: 'Cross-Environment',
    description: 'Compare deployments across environments (e.g., Prod vs Stage)',
    filters: {
      groupByFamily: true,
      ignoreRegion: false,
      ignoreNamespace: true,
      ignoreEnvironment: true,
      filterEnvironment: '',
      filterRegion: '',
      showOnlyDifferences: false,
    },
  },
  {
    name: 'Version Drift Only',
    description: 'Show only deployments with version differences',
    filters: {
      groupByFamily: true,
      ignoreRegion: true,
      ignoreNamespace: false,
      ignoreEnvironment: false,
      filterEnvironment: '',
      filterRegion: '',
      showOnlyDifferences: true,
    },
  },
  {
    name: 'Production Only',
    description: 'Show only production deployments',
    filters: {
      groupByFamily: false,
      ignoreRegion: false,
      ignoreNamespace: false,
      ignoreEnvironment: false,
      filterEnvironment: 'prod',
      filterRegion: '',
      showOnlyDifferences: false,
    },
  },
]

/**
 * Quick filter presets for common comparison scenarios
 */
export function FilterPresets({ onPresetSelect, className }: FilterPresetsProps) {
  return (
    <div className={cn('space-y-2', className)}>
      <div className="flex items-center gap-2 mb-3">
        <Zap className="h-4 w-4 text-muted-foreground" />
        <h3 className="text-sm font-semibold text-foreground">Quick Presets</h3>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
        {presets.map((preset) => (
          <button
            key={preset.name}
            onClick={() => onPresetSelect(preset.filters)}
            className="flex flex-col items-start gap-1 rounded-md border border-border/40 dark:border-border/60 bg-card p-3 text-left transition-all hover:bg-accent hover:border-primary/50"
          >
            <span className="text-sm font-medium text-foreground">{preset.name}</span>
            <span className="text-xs text-muted-foreground">{preset.description}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
