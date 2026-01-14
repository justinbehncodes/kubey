import { useState, useEffect } from 'react'
import { X, FileText, ScrollText, AlertCircle } from 'lucide-react'
import { getPodLogs, getPodEvents } from '@/services'
import type { KubePod, KubeEvent } from '@/types/kube'
import { EventViewer } from './EventViewer'
import { cn } from '@/lib/utils'

type TabType = 'details' | 'logs' | 'events'

interface PodDetailModalProps {
  pod: KubePod
  namespace: string
  clusterId: string
  onClose: () => void
}

export function PodDetailModal({
  pod,
  namespace,
  clusterId,
  onClose,
}: PodDetailModalProps) {
  const [activeTab, setActiveTab] = useState<TabType>('details')
  const [logs, setLogs] = useState<string>('')
  const [logsLoading, setLogsLoading] = useState(false)
  const [logsError, setLogsError] = useState<string | null>(null)
  const [selectedContainer, setSelectedContainer] = useState<string>('')
  const [events, setEvents] = useState<KubeEvent[]>([])
  const [eventsLoading, setEventsLoading] = useState(false)
  const [eventsError, setEventsError] = useState<string | null>(null)

  // Set default container when pod data is available
  useEffect(() => {
    if (pod.containers && pod.containers.length > 0 && !selectedContainer) {
      setSelectedContainer(pod.containers[0].name)
    }
  }, [pod.containers, selectedContainer])

  // Fetch logs when switching to logs tab or changing container
  const fetchLogs = async (container: string) => {
    setLogsLoading(true)
    setLogsError(null)
    try {
      const data = await getPodLogs(clusterId, namespace, pod.name, { container, tail: 500 })
      setLogs(data)
    } catch (err) {
      setLogsError(err instanceof Error ? err.message : 'Failed to fetch logs')
    } finally {
      setLogsLoading(false)
    }
  }

  useEffect(() => {
    if (activeTab === 'logs' && selectedContainer && !logs && !logsLoading) {
      fetchLogs(selectedContainer)
    }
  }, [activeTab, selectedContainer])

  // Fetch events when switching to events tab
  const fetchEvents = async () => {
    setEventsLoading(true)
    setEventsError(null)
    try {
      const data = await getPodEvents(clusterId, namespace, pod.name)
      setEvents(data)
    } catch (err) {
      setEventsError(err instanceof Error ? err.message : 'Failed to fetch events')
    } finally {
      setEventsLoading(false)
    }
  }

  useEffect(() => {
    if (activeTab === 'events' && events.length === 0 && !eventsLoading) {
      fetchEvents()
    }
  }, [activeTab])

  // Handle backdrop click
  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      onClose()
    }
  }

  // Handle escape key
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      onClose()
    }
  }

  // Get total restarts from pod-level field
  const totalRestarts = pod.restartCount || 0

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={handleBackdropClick}
      onKeyDown={handleKeyDown}
      role="dialog"
      aria-modal="true"
      aria-labelledby="pod-modal-title"
    >
      <div className="bg-card border border-border rounded-lg shadow-lg max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-border">
          <div>
            <h2 id="pod-modal-title" className="text-2xl font-semibold text-foreground">
              {pod.name}
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              Namespace: {namespace}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground transition-colors p-2 rounded-md hover:bg-accent"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-border px-6">
          <button
            type="button"
            onClick={() => setActiveTab('details')}
            className={cn(
              'flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 -mb-px transition-colors',
              activeTab === 'details'
                ? 'border-primary text-foreground'
                : 'border-transparent text-muted-foreground hover:text-foreground hover:border-border'
            )}
          >
            <FileText className="h-4 w-4" />
            Details
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('logs')}
            className={cn(
              'flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 -mb-px transition-colors',
              activeTab === 'logs'
                ? 'border-primary text-foreground'
                : 'border-transparent text-muted-foreground hover:text-foreground hover:border-border'
            )}
          >
            <ScrollText className="h-4 w-4" />
            Logs
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('events')}
            className={cn(
              'flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 -mb-px transition-colors',
              activeTab === 'events'
                ? 'border-primary text-foreground'
                : 'border-transparent text-muted-foreground hover:text-foreground hover:border-border'
            )}
          >
            <AlertCircle className="h-4 w-4" />
            Events
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {activeTab === 'events' ? (
            <EventViewer
              events={events}
              loading={eventsLoading}
              error={eventsError}
              onRefresh={fetchEvents}
              title="Pod Events"
              emptyMessage="No events found for this pod"
            />
          ) : activeTab === 'logs' ? (
            <div className="space-y-4">
              {/* Container selector */}
              {pod.containers && pod.containers.length > 1 && (
                <div className="flex items-center gap-2">
                  <label className="text-sm text-muted-foreground">Container:</label>
                  <select
                    value={selectedContainer}
                    onChange={(e) => {
                      setSelectedContainer(e.target.value)
                      setLogs('')
                      fetchLogs(e.target.value)
                    }}
                    className="bg-muted border border-border rounded px-2 py-1 text-sm"
                  >
                    {pod.containers.map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {logsLoading ? (
                <div className="flex items-center justify-center py-12 text-muted-foreground">
                  Loading logs...
                </div>
              ) : logsError ? (
                <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4">
                  <p className="text-sm text-destructive">{logsError}</p>
                </div>
              ) : (
                <div className="bg-muted rounded-lg p-4 overflow-x-auto max-h-96">
                  <pre className="text-xs font-mono text-foreground whitespace-pre-wrap">
                    {logs || 'No logs available'}
                  </pre>
                </div>
              )}
            </div>
          ) : (
            <>
              {/* Summary Section */}
              <div>
                <h3 className="text-lg font-semibold text-foreground mb-3">Summary</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                  <div>
                    <div className="text-muted-foreground mb-1">Name</div>
                    <div className="font-medium text-foreground">{pod.name}</div>
                  </div>
                  <div>
                    <div className="text-muted-foreground mb-1">Namespace</div>
                    <div className="font-medium text-foreground">{namespace}</div>
                  </div>
                  <div>
                    <div className="text-muted-foreground mb-1">Phase</div>
                    <div className="font-medium text-foreground">
                      <span
                        className={cn(
                          'inline-flex px-2 py-0.5 rounded-full text-xs',
                          pod.status.phase === 'Running'
                            ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'
                            : pod.status.phase === 'Failed'
                            ? 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400'
                            : 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400'
                        )}
                      >
                        {pod.status.phase}
                      </span>
                    </div>
                  </div>
                  <div>
                    <div className="text-muted-foreground mb-1">Total Restarts</div>
                    <div className={cn(
                      "font-medium",
                      totalRestarts > 5 ? "text-red-500" : totalRestarts > 0 ? "text-amber-500" : "text-foreground"
                    )}>
                      {totalRestarts}
                    </div>
                  </div>
                  {pod.status.reason && (
                    <div>
                      <div className="text-muted-foreground mb-1">Reason</div>
                      <div className="font-medium text-foreground">{pod.status.reason}</div>
                    </div>
                  )}
                  {pod.status.message && (
                    <div className="sm:col-span-2">
                      <div className="text-muted-foreground mb-1">Message</div>
                      <div className="font-medium text-foreground text-sm">{pod.status.message}</div>
                    </div>
                  )}
                  <div>
                    <div className="text-muted-foreground mb-1">Node</div>
                    <div className="font-medium text-foreground">{pod.nodeName || 'N/A'}</div>
                  </div>
                  <div>
                    <div className="text-muted-foreground mb-1">Pod IP</div>
                    <div className="font-mono text-xs text-foreground">{pod.ip || 'N/A'}</div>
                  </div>
                  <div>
                    <div className="text-muted-foreground mb-1">Created At</div>
                    <div className="font-medium text-foreground">
                      {new Date(pod.createdAt).toLocaleString()}
                    </div>
                  </div>
                </div>
              </div>

              {/* Containers Section */}
              {pod.containers && pod.containers.length > 0 && (
                <div>
                  <h3 className="text-lg font-semibold text-foreground mb-3">Containers</h3>
                  <div className="space-y-3">
                    {pod.containers.map((container) => (
                      <div
                        key={container.name}
                        className="bg-muted rounded-lg p-4 text-sm"
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-medium text-foreground">{container.name}</span>
                          <span
                            className={cn(
                              'px-2 py-0.5 rounded-full text-xs',
                              container.ready
                                ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'
                                : 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400'
                            )}
                          >
                            {container.ready ? 'Ready' : 'Not Ready'}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <div className="col-span-2">
                            <span className="text-muted-foreground">Image: </span>
                            <span className="font-mono">{container.image}</span>
                          </div>
                          {container.status.reason && (
                            <div className="col-span-2">
                              <span className="text-muted-foreground">Reason: </span>
                              <span>{container.status.reason}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Labels Section */}
              {pod.labels && Object.keys(pod.labels).length > 0 && (
                <div>
                  <h3 className="text-lg font-semibold text-foreground mb-3">Labels</h3>
                  <div className="flex flex-wrap gap-2">
                    {Object.entries(pod.labels).map(([key, value]) => (
                      <span
                        key={key}
                        className="inline-flex items-center px-2 py-1 rounded text-xs bg-muted text-foreground"
                      >
                        <span className="font-medium">{key}</span>
                        <span className="mx-1">:</span>
                        <span>{value}</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 p-6 border-t border-border">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-md border border-border bg-card text-foreground hover:bg-accent transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}
