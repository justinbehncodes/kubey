import { useState, useEffect } from 'react'
import { RefreshCw, Copy, Check, AlertCircle } from 'lucide-react'
import { getPodLogs } from '@/services'
import type { KubePod } from '@/types/kube'
import { cn } from '@/lib/utils'

interface PodLogViewerProps {
  clusterId: string
  pods: KubePod[]
  namespace: string
}

const TAIL_OPTIONS = [50, 100, 500, 1000] as const

export function PodLogViewer({ clusterId, pods, namespace }: PodLogViewerProps) {
  const [selectedPod, setSelectedPod] = useState<string>(pods[0]?.name || '')
  const [selectedContainer, setSelectedContainer] = useState<string>('')
  const [tailLines, setTailLines] = useState<number>(100)
  const [logs, setLogs] = useState<string>('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  // Get the selected pod object
  const currentPod = pods.find(p => p.name === selectedPod)
  const containers = currentPod?.containers || []

  // Update container selection when pod changes
  useEffect(() => {
    const pod = pods.find(p => p.name === selectedPod)
    if (pod && pod.containers && pod.containers.length > 0) {
      setSelectedContainer(pod.containers[0].name)
    }
  }, [selectedPod, pods])

  // Fetch logs when selection changes
  useEffect(() => {
    if (selectedPod && (containers.length <= 1 || selectedContainer)) {
      fetchLogs()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedPod, selectedContainer, tailLines])

  const fetchLogs = async () => {
    if (!selectedPod) return

    setLoading(true)
    setError(null)

    try {
      const logContent = await getPodLogs(clusterId, namespace, selectedPod, {
        container: selectedContainer || undefined,
        tail: tailLines,
      })
      setLogs(logContent)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch logs')
      setLogs('')
    } finally {
      setLoading(false)
    }
  }

  const handleCopy = async () => {
    if (!logs) return
    await navigator.clipboard.writeText(logs)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  if (pods.length === 0) {
    return (
      <div className="flex items-center justify-center py-8 text-muted-foreground">
        <AlertCircle className="h-4 w-4 mr-2" />
        No pods found for this deployment
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Controls */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Pod selector */}
        <div className="flex items-center gap-2">
          <label htmlFor="pod-select" className="text-sm text-foreground whitespace-nowrap">
            Pod:
          </label>
          <select
            id="pod-select"
            value={selectedPod}
            onChange={(e) => setSelectedPod(e.target.value)}
            className="h-8 rounded-md border border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-800 text-foreground px-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          >
            {pods.map((pod) => (
              <option key={pod.name} value={pod.name}>
                {pod.name}
              </option>
            ))}
          </select>
        </div>

        {/* Container selector (only if multiple containers) */}
        {containers.length > 1 && (
          <div className="flex items-center gap-2">
            <label htmlFor="container-select" className="text-sm text-foreground whitespace-nowrap">
              Container:
            </label>
            <select
              id="container-select"
              value={selectedContainer}
              onChange={(e) => setSelectedContainer(e.target.value)}
              className="h-8 rounded-md border border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-800 text-foreground px-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {containers.map((container) => (
                <option key={container.name} value={container.name}>
                  {container.name}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Tail lines selector */}
        <div className="flex items-center gap-2">
          <label htmlFor="tail-select" className="text-sm text-foreground whitespace-nowrap">
            Lines:
          </label>
          <select
            id="tail-select"
            value={tailLines}
            onChange={(e) => setTailLines(Number(e.target.value))}
            className="h-8 rounded-md border border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-800 text-foreground px-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          >
            {TAIL_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>

        {/* Action buttons */}
        <div className="flex items-center gap-2 ml-auto">
          <button
            type="button"
            onClick={fetchLogs}
            disabled={loading}
            className="inline-flex items-center gap-1.5 h-8 px-3 text-sm rounded-md border border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-800 text-foreground hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={cn('h-3.5 w-3.5', loading && 'animate-spin')} />
            Refresh
          </button>
          <button
            type="button"
            onClick={handleCopy}
            disabled={!logs}
            className="inline-flex items-center gap-1.5 h-8 px-3 text-sm rounded-md border border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-800 text-foreground hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-colors disabled:opacity-50"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-green-500" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy
              </>
            )}
          </button>
        </div>
      </div>

      {/* Log output */}
      <div className="relative">
        {error ? (
          <div className="rounded-md border border-destructive/50 bg-destructive/10 p-4">
            <div className="flex items-center gap-2 text-destructive">
              <AlertCircle className="h-4 w-4" />
              <span className="text-sm font-medium">Error fetching logs</span>
            </div>
            <p className="mt-1 text-sm text-destructive/80">{error}</p>
          </div>
        ) : (
          <div className="rounded-md border border-border bg-zinc-900 dark:bg-zinc-950 overflow-hidden">
            {loading && !logs ? (
              <div className="flex items-center justify-center py-12 text-zinc-400">
                <RefreshCw className="h-5 w-5 animate-spin mr-2" />
                Loading logs...
              </div>
            ) : logs ? (
              <pre className="p-4 text-xs font-mono leading-relaxed overflow-x-auto max-h-96 whitespace-pre-wrap break-all text-zinc-100">
                {logs}
              </pre>
            ) : (
              <div className="flex items-center justify-center py-12 text-zinc-400">
                No logs available
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
