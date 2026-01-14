import { AlertCircle, Check } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface DiffBadgeProps {
  hasDifferences: boolean
  className?: string
}

/**
 * Visual indicator showing whether containers have differences across clusters
 */
export function DiffBadge({ hasDifferences, className }: DiffBadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium border',
        hasDifferences
          ? 'bg-muted text-foreground border-border'
          : 'bg-secondary text-secondary-foreground border-border',
        className
      )}
    >
      {hasDifferences ? (
        <>
          <AlertCircle className="h-3 w-3" />
          <span>Different</span>
        </>
      ) : (
        <>
          <Check className="h-3 w-3" />
          <span>Same</span>
        </>
      )}
    </span>
  )
}
