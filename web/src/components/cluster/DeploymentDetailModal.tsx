import { useState, useEffect } from 'react'
import { X, FileText, ScrollText, AlertCircle } from 'lucide-react'
import { getDeploymentPods, getDeploymentEvents } from '@/services'
import type { KubeDeployment, KubePod, KubeEvent } from '@/types/kube'
import { PodLogViewer } from './PodLogViewer'
import { EventViewer } from './EventViewer'
import { cn } from '@/lib/utils'

type TabType = 'details' | 'logs' | 'events'

interface DeploymentDetailModalProps {
  deployment: KubeDeployment
  namespace: string
  clusterId: string
  onClose: () => void
}

export function DeploymentDetailModal({
  deployment,
  namespace,
  clusterId,
  onClose,
}: DeploymentDetailModalProps) {
  const [activeTab, setActiveTab] = useState<TabType>('details')
  const [pods, setPods] = useState<KubePod[]>([])
  const [podsLoading, setPodsLoading] = useState(false)
  const [events, setEvents] = useState<KubeEvent[]>([])
  const [eventsLoading, setEventsLoading] = useState(false)
  const [eventsError, setEventsError] = useState<string | null>(null)

  // Fetch pods when switching to logs tab
  useEffect(() => {
    if (activeTab === 'logs' && pods.length === 0 && !podsLoading) {
      setPodsLoading(true)
      getDeploymentPods(clusterId, namespace, deployment.name)
        .then(setPods)
        .catch(console.error)
        .finally(() => setPodsLoading(false))
    }
  }, [activeTab, pods.length, podsLoading, clusterId, namespace, deployment.name])

  // Fetch events when switching to events tab
  const fetchEvents = async () => {
    setEventsLoading(true)
    setEventsError(null)
    try {
      const data = await getDeploymentEvents(clusterId, namespace, deployment.name)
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

  // Generate YAML representation
  const generateYAML = () => {
    const labels = Object.entries(deployment.labels || {})
      .map(([key, value]) => `    ${key}: ${value}`)
      .join('\n')

    return `apiVersion: apps/v1
kind: Deployment
metadata:
  name: ${deployment.name}
  namespace: ${namespace}
  createdAt: ${deployment.createdAt}
  labels:
${labels || '    {}'}
spec:
  replicas: ${deployment.replicas}
  selector:
    ${deployment.selector}
  strategy: ${deployment.strategy}
  template:
    ${deployment.template}
status:
  readyReplicas: ${deployment.readyReplicas}
  availableReplicas: ${deployment.availableReplicas}
  phase: ${deployment.status.phase}
  ready: ${deployment.status.ready}${deployment.status.reason ? `
  reason: ${deployment.status.reason}` : ''}${deployment.status.message ? `
  message: ${deployment.status.message}` : ''}`
  }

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

  // Extract image from template (simplified)
  const imageMatch = deployment.template?.match(/image[:\s]+([^\s,]+)/)
  const image = imageMatch?.[1] || 'N/A'

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={handleBackdropClick}
      onKeyDown={handleKeyDown}
      role="dialog"
      aria-modal="true"
      aria-labelledby="deployment-modal-title"
    >
      <div className="bg-card border border-border rounded-lg shadow-lg max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-border">
          <div>
            <h2 id="deployment-modal-title" className="text-2xl font-semibold text-foreground">
              {deployment.name}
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
              title="Deployment Events"
              emptyMessage="No events found for this deployment"
            />
          ) : activeTab === 'logs' ? (
            podsLoading ? (
              <div className="flex items-center justify-center py-12 text-muted-foreground">
                Loading pods...
              </div>
            ) : (
              <PodLogViewer
                clusterId={clusterId}
                pods={pods}
                namespace={namespace}
              />
            )
          ) : (
            <>
          {/* Summary Section */}
          <div>
            <h3 className="text-lg font-semibold text-foreground mb-3">Summary</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <div className="text-muted-foreground mb-1">Name</div>
                <div className="font-medium text-foreground">{deployment.name}</div>
              </div>
              <div>
                <div className="text-muted-foreground mb-1">Namespace</div>
                <div className="font-medium text-foreground">{namespace}</div>
              </div>
              <div>
                <div className="text-muted-foreground mb-1">Replicas</div>
                <div className="font-medium text-foreground">
                  {deployment.readyReplicas} / {deployment.replicas}
                  {deployment.availableReplicas !== deployment.replicas && (
                    <span className="text-yellow-600 dark:text-yellow-400 ml-2">
                      ({deployment.availableReplicas} available)
                    </span>
                  )}
                </div>
              </div>
              <div>
                <div className="text-muted-foreground mb-1">Status</div>
                <div className="font-medium text-foreground">
                  <span
                    className={`inline-flex px-2 py-0.5 rounded-full text-xs ${
                      deployment.status.ready
                        ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'
                        : 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400'
                    }`}
                  >
                    {deployment.status.phase}
                  </span>
                </div>
              </div>
              <div className="sm:col-span-2">
                <div className="text-muted-foreground mb-1">Image</div>
                <div className="font-mono text-xs text-foreground bg-muted p-2 rounded">
                  {image}
                </div>
              </div>
              <div>
                <div className="text-muted-foreground mb-1">Strategy</div>
                <div className="font-medium text-foreground">{deployment.strategy}</div>
              </div>
              <div>
                <div className="text-muted-foreground mb-1">Created At</div>
                <div className="font-medium text-foreground">
                  {new Date(deployment.createdAt).toLocaleString()}
                </div>
              </div>
              {deployment.labels && Object.keys(deployment.labels).length > 0 && (
                <div className="sm:col-span-2">
                  <div className="text-muted-foreground mb-1">Labels</div>
                  <div className="flex flex-wrap gap-2">
                    {Object.entries(deployment.labels).map(([key, value]) => (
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
            </div>
          </div>

          {/* YAML Section */}
          <div>
            <h3 className="text-lg font-semibold text-foreground mb-3">YAML</h3>
            <div className="bg-muted rounded-lg p-4 overflow-x-auto">
              <pre className="text-xs font-mono text-foreground leading-relaxed">
                {generateYAML()}
              </pre>
            </div>
          </div>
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
