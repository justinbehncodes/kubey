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
              key={comparison.workload_id}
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

  return (
    <TableRow className={cn(hasDifferences && 'bg-accent/50')}>
      {/* Deployment Name Column */}
      <TableCell className="font-medium">
        <div className="flex flex-col gap-1">
          <span className="text-foreground">{comparison.workload_id}</span>
          <span className="text-xs text-muted-foreground">
            {comparison.containers.length} container{comparison.containers.length !== 1 ? 's' : ''}
          </span>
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

        return (
          <TableCell key={cluster}>
            <ClusterDeploymentCell
              deployment={deployment}
              containers={comparison.containers}
              cluster={cluster}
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
}

function ClusterDeploymentCell({
  deployment,
  containers,
  cluster
}: ClusterDeploymentCellProps) {
  return (
    <div className="flex flex-col gap-2.5">
      {/* Namespace badge */}
      <div>
        <Badge variant="secondary" className="text-xs font-medium">
          {deployment.namespace}
        </Badge>
      </div>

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
