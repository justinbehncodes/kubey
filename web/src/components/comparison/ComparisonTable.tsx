import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { DiffBadge } from './DiffBadge'
import { getShortImageName } from '@/lib/imageUtils'
import type { WorkloadComparison, ContainerInstance } from '@/types/kube'
import { cn } from '@/lib/utils'

export interface ComparisonTableProps {
  comparisons: WorkloadComparison[]
  clusters: string[]
  showOnlyDifferences?: boolean
}

/**
 * Generate a unique key for a comparison that handles duplicate deployment names
 * across different namespaces
 */
function getComparisonKey(comparison: WorkloadComparison): string {
  // Create a unique key from workload_id + all cluster:namespace pairs
  const namespaces = Object.entries(comparison.deployments)
    .map(([cluster, dep]) => `${cluster}:${dep.namespace}`)
    .sort()
    .join('|')
  return `${comparison.workload_id}::${namespaces}`
}

/**
 * Main comparison table showing deployments side-by-side across clusters
 */
export function ComparisonTable({
  comparisons,
  clusters,
  showOnlyDifferences = false
}: ComparisonTableProps) {
  // Filter comparisons if showOnlyDifferences is enabled
  const filteredComparisons = showOnlyDifferences
    ? comparisons.filter((comp) =>
        comp.containers.some((container) => container.has_differences)
      )
    : comparisons

  if (filteredComparisons.length === 0) {
    return (
      <div className="flex justify-center items-center py-12">
        <div className="text-center max-w-md">
          <p className="text-muted-foreground">
            {showOnlyDifferences
              ? 'All deployments are identical across selected clusters.'
              : 'No deployments to compare.'}
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="rounded-lg border border-border/40 dark:border-border/60 bg-card overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[250px]">Deployment</TableHead>
            {clusters.map((cluster) => (
              <TableHead key={cluster} className="min-w-[300px]">
                <div className="flex items-center gap-2">
                  <Badge variant="outline">{cluster}</Badge>
                </div>
              </TableHead>
            ))}
            <TableHead className="w-[120px]">Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filteredComparisons.map((comparison) => (
            <DeploymentRow
              key={getComparisonKey(comparison)}
              comparison={comparison}
              clusters={clusters}
            />
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

interface DeploymentRowProps {
  comparison: WorkloadComparison
  clusters: string[]
}

function DeploymentRow({ comparison, clusters }: DeploymentRowProps) {
  const hasDifferences = comparison.containers.some((c) => c.has_differences)
  const hasVariants = comparison.variants && comparison.variants.length > 0
  const matchStrategy = comparison.match_strategy || 'exact'

  return (
    <TableRow className={cn(hasDifferences && 'bg-accent/50')}>
      {/* Deployment Name Column */}
      <TableCell className="font-medium">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <span className="text-foreground">{comparison.workload_id}</span>
            {matchStrategy !== 'exact' && (
              <span className="inline-flex items-center rounded-md bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                {matchStrategy}
              </span>
            )}
          </div>
          {hasVariants && (
            <span className="text-xs text-muted-foreground">
              {comparison.variants.length} variant{comparison.variants.length !== 1 ? 's' : ''}
            </span>
          )}
          {/* Show variant details */}
          {hasVariants && comparison.variants.length > 1 && (() => {
            // Check if all variants have the same deployment name
            const variantNames = comparison.variants.map(v => v.original_name)
            const allSameName = variantNames.every(name => name === variantNames[0])

            return (
              <div className="flex flex-wrap gap-1 mt-1">
                {comparison.variants.map((variant, idx) => {
                  const deployment = comparison.deployments[variant.cluster]
                  const displayText = allSameName && deployment
                    ? `${variant.original_name} (${deployment.namespace})`
                    : variant.original_name

                  return (
                    <span
                      key={idx}
                      className="text-xs text-muted-foreground font-mono bg-muted/50 px-1.5 py-0.5 rounded"
                      title={`${variant.cluster}: ${variant.original_name}${deployment ? ` in ${deployment.namespace}` : ''}`}
                    >
                      {displayText}
                    </span>
                  )
                })}
              </div>
            )
          })()}
        </div>
      </TableCell>

      {/* Cluster Columns */}
      {clusters.map((cluster) => {
        const deployment = comparison.deployments[cluster]

        if (!deployment) {
          return (
            <TableCell key={cluster}>
              <div className="inline-flex items-center rounded-md bg-muted px-3 py-1.5 text-xs font-medium text-muted-foreground">
                Not deployed
              </div>
            </TableCell>
          )
        }

        // Find variant for this cluster
        const variant = comparison.variants?.find(v => v.cluster === cluster)

        return (
          <TableCell key={cluster}>
            <ClusterDeploymentCell
              deployment={deployment}
              containers={comparison.containers}
              cluster={cluster}
              variant={variant}
              allDeployments={comparison.deployments}
            />
          </TableCell>
        )
      })}

      {/* Status Column */}
      <TableCell>
        <DiffBadge hasDifferences={hasDifferences} />
      </TableCell>
    </TableRow>
  )
}

interface ClusterDeploymentCellProps {
  deployment: { namespace: string }
  containers: Array<{
    name: string
    instances: ContainerInstance[]
    has_differences: boolean
  }>
  cluster: string
  variant?: {
    cluster: string
    original_name: string
    region: string
    environment: string
    datacenter: string
  }
  allDeployments: Record<string, { namespace: string }>
}

function ClusterDeploymentCell({
  deployment,
  containers,
  cluster,
  variant,
  allDeployments
}: ClusterDeploymentCellProps) {
  // Check if there are namespace differences across clusters
  const namespaces = Object.values(allDeployments).map(d => d.namespace)
  const uniqueNamespaces = [...new Set(namespaces)]
  const hasNamespaceDifference = uniqueNamespaces.length > 1

  return (
    <div className="flex flex-col gap-2.5">
      {/* Namespace badge */}
      <div className="flex flex-wrap items-center gap-1.5">
        <div title={hasNamespaceDifference ? `Namespace varies across clusters (${uniqueNamespaces.join(', ')})` : undefined}>
          <Badge
            variant="secondary"
            className={cn(
              "text-xs font-medium",
              hasNamespaceDifference && "ring-1 ring-orange-500/50"
            )}
          >
            {deployment.namespace}
          </Badge>
        </div>
      </div>

      {/* Variant badges (region, environment) */}
      {(variant?.region || variant?.environment) && (
        <div className="flex flex-wrap items-center gap-1.5">
          {variant?.region && (
            <Badge variant="outline" className="text-xs font-medium text-blue-600 dark:text-blue-400">
              {variant.region.toUpperCase()}
            </Badge>
          )}
          {variant?.environment && (
            <Badge
              variant="outline"
              className={cn(
                "text-xs font-medium",
                variant.environment === 'prod' || variant.environment === 'production'
                  ? "text-red-600 dark:text-red-400"
                  : variant.environment === 'stage' || variant.environment === 'staging'
                  ? "text-yellow-600 dark:text-yellow-400"
                  : "text-green-600 dark:text-green-400"
              )}
            >
              {variant.environment}
            </Badge>
          )}
        </div>
      )}

      {/* Container images */}
      <div className="flex flex-col gap-1.5">
        {containers.map((container) => {
          const instance = container.instances.find((i) => i.cluster === cluster)

          if (!instance) {
            return (
              <div key={container.name} className="text-xs text-muted-foreground italic">
                {container.name}: not found
              </div>
            )
          }

          const imageDisplay = getShortImageName(instance.image)
          const isDifferent = container.has_differences

          return (
            <div
              key={container.name}
              className={cn(
                'rounded-md border px-2.5 py-1.5 text-xs',
                isDifferent
                  ? 'bg-muted border-border/40 dark:border-border/60 text-foreground'
                  : 'bg-card border-border/40 dark:border-border/60 text-muted-foreground'
              )}
            >
              <div className="font-semibold mb-0.5 text-foreground">{container.name}</div>
              <div className="font-mono text-[10px] opacity-75 break-all">{imageDisplay}</div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
