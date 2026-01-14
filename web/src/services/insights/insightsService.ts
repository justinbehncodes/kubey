import type { InsightsSummary, ClusterInsights } from '@/types/health'

const API_BASE_URL = import.meta.env.VITE_API_URL || ''

async function fetchApi<T>(endpoint: string): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${endpoint}`)

  if (!response.ok) {
    throw new Error(`API request failed: ${response.statusText}`)
  }

  return response.json()
}

// Get cached insights summary (fast, may be slightly stale)
export const getInsightsSummary = () => fetchApi<InsightsSummary>('/api/insights')

// Stream event types
export interface StreamInitEvent {
  totalClusters: number
}

export interface StreamClusterEvent {
  cluster: ClusterInsights
  progress: number
  totalClusters: number
  runningTotals: {
    totalIssues: number
    criticalCount: number
    questionableCount: number
    healthyClusters: number
  }
}

export interface StreamCallbacks {
  onInit?: (data: StreamInitEvent) => void
  onCluster?: (data: StreamClusterEvent) => void
  onComplete?: (summary: InsightsSummary) => void
  onError?: (error: string) => void
}

// Stream insights cluster-by-cluster using Server-Sent Events
export function streamInsightsSummary(callbacks: StreamCallbacks): () => void {
  const eventSource = new EventSource(`${API_BASE_URL}/api/insights/stream`)

  eventSource.addEventListener('init', (e) => {
    const data = JSON.parse(e.data) as StreamInitEvent
    callbacks.onInit?.(data)
  })

  eventSource.addEventListener('cluster', (e) => {
    const data = JSON.parse(e.data) as StreamClusterEvent
    callbacks.onCluster?.(data)
  })

  eventSource.addEventListener('complete', (e) => {
    const data = JSON.parse(e.data) as InsightsSummary
    callbacks.onComplete?.(data)
    eventSource.close()
  })

  eventSource.addEventListener('error', (e) => {
    if (e instanceof MessageEvent) {
      const data = JSON.parse(e.data)
      callbacks.onError?.(data.error)
    } else {
      callbacks.onError?.('Connection error')
    }
    eventSource.close()
  })

  eventSource.onerror = () => {
    callbacks.onError?.('Connection lost')
    eventSource.close()
  }

  // Return cleanup function
  return () => eventSource.close()
}
