import { cn } from '@/lib/utils'
import { getUtilizationLevel, getUtilizationColorClasses, formatPercent } from '@/lib/metricsUtils'

interface UtilizationBarProps {
  value: number | null | undefined
  label?: string
  showPercent?: boolean
  className?: string
}

export function UtilizationBar({
  value,
  label,
  showPercent = true,
  className,
}: UtilizationBarProps) {
  const isAvailable = value != null && value >= 0

  if (!isAvailable) {
    return (
      <div className={cn('flex items-center gap-2', className)}>
        {label && <span className="text-xs text-muted-foreground w-12">{label}</span>}
        <div className="flex-1 h-2 bg-muted rounded-full" />
        <span className="text-xs text-muted-foreground w-10 text-right">N/A</span>
      </div>
    )
  }

  const level = getUtilizationLevel(value)
  const colors = getUtilizationColorClasses(level)
  const clampedValue = Math.min(100, Math.max(0, value))

  return (
    <div className={cn('flex items-center gap-2', className)}>
      {label && <span className="text-xs text-muted-foreground w-12">{label}</span>}
      <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
        <div
          className={cn('h-full rounded-full transition-all duration-300', colors.bar)}
          style={{ width: `${clampedValue}%` }}
        />
      </div>
      {showPercent && (
        <span className={cn('text-xs w-10 text-right font-medium', colors.text)}>
          {formatPercent(value)}
        </span>
      )}
    </div>
  )
}
