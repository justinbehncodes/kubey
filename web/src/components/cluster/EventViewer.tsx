import { useState } from 'react'
import { RefreshCw, AlertCircle, AlertTriangle, CheckCircle2, Info } from 'lucide-react'
import type { KubeEvent } from '@/types/kube'
import { cn } from '@/lib/utils'

interface EventViewerProps {
  events: KubeEvent[]
  loading?: boolean
  error?: string | null
  onRefresh?: () => void
  title?: string
  emptyMessage?: string
}

// Format relative time (e.g., "2m ago", "1h ago", "3d ago")
function formatRelativeTime(dateString: string): string {
  if (!dateString) return 'Unknown'

  const date = new Date(dateString)
  if (isNaN(date.getTime())) return 'Unknown'

  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffSeconds = Math.floor(diffMs / 1000)
  const diffMinutes = Math.floor(diffSeconds / 60)
  const diffHours = Math.floor(diffMinutes / 60)
  const diffDays = Math.floor(diffHours / 24)

  if (diffSeconds < 60) return `${diffSeconds}s ago`
  if (diffMinutes < 60) return `${diffMinutes}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays < 7) return `${diffDays}d ago`

  return date.toLocaleDateString()
}

// Format count with occurrence info
function formatCount(event: KubeEvent): string {
  if (event.count <= 1) {
    return formatRelativeTime(event.lastTimestamp)
  }
  return `${formatRelativeTime(event.lastTimestamp)} (x${event.count})`
}

export function EventViewer({
  events,
  loading = false,
  error = null,
  onRefresh,
  title = 'Events',
  emptyMessage = 'No events found'
}: EventViewerProps) {
  const [filter, setFilter] = useState<'all' | 'Warning' | 'Normal'>('all')

  const filteredEvents = events.filter(event => {
    if (filter === 'all') return true
    return event.type === filter
  })

  const warningCount = events.filter(e => e.type === 'Warning').length
  const normalCount = events.filter(e => e.type === 'Normal').length

  return (
    <div className="space-y-4">
      {/* Header with controls */}
      <div className="flex flex-wrap items-center gap-3">
        <h3 className="text-sm font-medium text-foreground">{title}</h3>

        {/* Filter buttons */}
        <div className="flex items-center gap-1 ml-2">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={cn(
              'inline-flex items-center gap-1 h-7 px-2.5 text-xs rounded-md border transition-colors',
              filter === 'all'
                ? 'border-primary bg-primary/10 text-primary'
                : 'border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-800 text-foreground hover:bg-zinc-100 dark:hover:bg-zinc-700'
            )}
          >
            All ({events.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter('Warning')}
            className={cn(
              'inline-flex items-center gap-1 h-7 px-2.5 text-xs rounded-md border transition-colors',
              filter === 'Warning'
                ? 'border-amber-500 bg-amber-500/10 text-amber-600 dark:text-amber-400'
                : 'border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-800 text-foreground hover:bg-zinc-100 dark:hover:bg-zinc-700'
            )}
          >
            <AlertTriangle className="h-3 w-3" />
            Warning ({warningCount})
          </button>
          <button
            type="button"
            onClick={() => setFilter('Normal')}
            className={cn(
              'inline-flex items-center gap-1 h-7 px-2.5 text-xs rounded-md border transition-colors',
              filter === 'Normal'
                ? 'border-green-500 bg-green-500/10 text-green-600 dark:text-green-400'
                : 'border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-800 text-foreground hover:bg-zinc-100 dark:hover:bg-zinc-700'
            )}
          >
            <CheckCircle2 className="h-3 w-3" />
            Normal ({normalCount})
          </button>
        </div>

        {/* Refresh button */}
        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="inline-flex items-center gap-1.5 h-7 px-2.5 text-xs rounded-md border border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-800 text-foreground hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-colors disabled:opacity-50 ml-auto"
          >
            <RefreshCw className={cn('h-3 w-3', loading && 'animate-spin')} />
            Refresh
          </button>
        )}
      </div>

      {/* Error state */}
      {error && (
        <div className="rounded-md border border-destructive/50 bg-destructive/10 p-4">
          <div className="flex items-center gap-2 text-destructive">
            <AlertCircle className="h-4 w-4" />
            <span className="text-sm font-medium">Error fetching events</span>
          </div>
          <p className="mt-1 text-sm text-destructive/80">{error}</p>
        </div>
      )}

      {/* Loading state */}
      {loading && events.length === 0 && !error && (
        <div className="flex items-center justify-center py-8 text-muted-foreground">
          <RefreshCw className="h-4 w-4 animate-spin mr-2" />
          Loading events...
        </div>
      )}

      {/* Empty state */}
      {!loading && !error && events.length === 0 && (
        <div className="flex items-center justify-center py-8 text-muted-foreground">
          <Info className="h-4 w-4 mr-2" />
          {emptyMessage}
        </div>
      )}

      {/* Events table */}
      {!error && filteredEvents.length > 0 && (
        <div className="rounded-md border border-border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="px-3 py-2 text-left font-medium text-muted-foreground w-20">Type</th>
                  <th className="px-3 py-2 text-left font-medium text-muted-foreground w-32">Reason</th>
                  <th className="px-3 py-2 text-left font-medium text-muted-foreground w-28">Age</th>
                  <th className="px-3 py-2 text-left font-medium text-muted-foreground w-32">From</th>
                  <th className="px-3 py-2 text-left font-medium text-muted-foreground">Message</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredEvents.map((event, index) => (
                  <tr
                    key={`${event.objectName}-${event.reason}-${event.lastTimestamp}-${index}`}
                    className={cn(
                      'hover:bg-muted/30 transition-colors',
                      event.type === 'Warning' && 'bg-amber-500/5'
                    )}
                  >
                    <td className="px-3 py-2">
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium',
                          event.type === 'Warning'
                            ? 'bg-amber-500/20 text-amber-600 dark:text-amber-400'
                            : 'bg-green-500/20 text-green-600 dark:text-green-400'
                        )}
                      >
                        {event.type === 'Warning' ? (
                          <AlertTriangle className="h-3 w-3" />
                        ) : (
                          <CheckCircle2 className="h-3 w-3" />
                        )}
                        {event.type}
                      </span>
                    </td>
                    <td className="px-3 py-2 font-mono text-xs text-foreground">{event.reason}</td>
                    <td className="px-3 py-2 text-muted-foreground text-xs whitespace-nowrap">
                      {formatCount(event)}
                    </td>
                    <td className="px-3 py-2 text-muted-foreground text-xs font-mono truncate max-w-32" title={event.source}>
                      {event.source || '-'}
                    </td>
                    <td className="px-3 py-2 text-xs text-foreground">
                      <span className="line-clamp-2" title={event.message}>
                        {event.message}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Filtered empty state */}
      {!error && events.length > 0 && filteredEvents.length === 0 && (
        <div className="flex items-center justify-center py-8 text-muted-foreground">
          <Info className="h-4 w-4 mr-2" />
          No {filter.toLowerCase()} events
        </div>
      )}
    </div>
  )
}
