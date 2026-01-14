import { cn } from '@/lib/utils'
import { getUtilizationLevel, getUtilizationColorClasses, formatPercent } from '@/lib/metricsUtils'
import { UtilizationBar } from './UtilizationBar'
import { Cpu, MemoryStick, Box } from 'lucide-react'

interface MetricsDisplayProps {
  cpuPercent: number | null | undefined
  memoryPercent: number | null | undefined
  podPercent?: number | null | undefined
  podCount?: number
  podCapacity?: number
  metricsAvailable?: boolean
  variant?: 'compact' | 'full' | 'inline' | 'badge'
  className?: string
}

/**
 * MetricsDisplay component for showing CPU, memory, and pod utilization
 *
 * Variants:
 * - compact: Small display with mini bars (for cluster cards)
 * - full: Full progress bars with labels (for detail pages)
 * - inline: Single line text (for tables)
 * - badge: Small badges with icons (for list views)
 */
export function MetricsDisplay({
  cpuPercent,
  memoryPercent,
  podPercent,
  podCount,
  podCapacity,
  metricsAvailable = true,
  variant = 'compact',
  className,
}: MetricsDisplayProps) {
  // If metrics are not available, show N/A
  if (!metricsAvailable) {
    return <MetricsUnavailable variant={variant} className={className} />
  }

  switch (variant) {
    case 'full':
      return (
        <div className={cn('space-y-3', className)}>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Cpu className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">CPU</span>
            </div>
            <UtilizationBar value={cpuPercent} showPercent />
          </div>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <MemoryStick className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">Memory</span>
            </div>
            <UtilizationBar value={memoryPercent} showPercent />
          </div>
          {podPercent != null && (
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Box className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">
                  Pods {podCount != null && podCapacity != null && (
                    <span className="text-xs">({podCount}/{podCapacity})</span>
                  )}
                </span>
              </div>
              <UtilizationBar value={podPercent} showPercent />
            </div>
          )}
        </div>
      )

    case 'inline':
      return (
        <div className={cn('flex items-center gap-4 text-sm', className)}>
          <MetricInline label="CPU" value={cpuPercent} />
          <MetricInline label="Mem" value={memoryPercent} />
          {podPercent != null && <MetricInline label="Pods" value={podPercent} />}
        </div>
      )

    case 'badge':
      return (
        <div className={cn('flex items-center gap-2', className)}>
          <MetricBadge icon={<Cpu className="h-3 w-3" />} value={cpuPercent} />
          <MetricBadge icon={<MemoryStick className="h-3 w-3" />} value={memoryPercent} />
          {podPercent != null && <MetricBadge icon={<Box className="h-3 w-3" />} value={podPercent} />}
        </div>
      )

    case 'compact':
    default:
      return (
        <div className={cn('space-y-1.5', className)}>
          <UtilizationBar value={cpuPercent} label="CPU" showPercent />
          <UtilizationBar value={memoryPercent} label="Mem" showPercent />
          {podPercent != null && <UtilizationBar value={podPercent} label="Pods" showPercent />}
        </div>
      )
  }
}

function MetricsUnavailable({ variant, className }: { variant: string; className?: string }) {
  if (variant === 'inline') {
    return (
      <span className={cn('text-sm text-muted-foreground italic', className)}>
        Metrics N/A
      </span>
    )
  }

  if (variant === 'badge') {
    return (
      <span className={cn('text-xs px-2 py-0.5 rounded bg-muted text-muted-foreground', className)}>
        N/A
      </span>
    )
  }

  return (
    <div className={cn('text-sm text-muted-foreground italic', className)}>
      Metrics unavailable
    </div>
  )
}

function MetricInline({ label, value }: { label: string; value: number | null | undefined }) {
  if (value == null) {
    return (
      <span className="text-muted-foreground">
        {label}: <span className="italic">N/A</span>
      </span>
    )
  }

  const level = getUtilizationLevel(value)
  const colors = getUtilizationColorClasses(level)

  return (
    <span className="text-muted-foreground">
      {label}: <span className={cn('font-medium', colors.text)}>{formatPercent(value)}</span>
    </span>
  )
}

function MetricBadge({ icon, value }: { icon: React.ReactNode; value: number | null | undefined }) {
  if (value == null) {
    return (
      <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded bg-muted text-muted-foreground">
        {icon}
        <span>N/A</span>
      </span>
    )
  }

  const level = getUtilizationLevel(value)
  const colors = getUtilizationColorClasses(level)

  return (
    <span className={cn('inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded', colors.bg, colors.text)}>
      {icon}
      <span className="font-medium">{formatPercent(value, 0)}</span>
    </span>
  )
}

export { UtilizationBar }
