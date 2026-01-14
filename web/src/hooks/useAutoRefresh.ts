import { useState, useEffect, useCallback, useRef } from 'react'

interface UseAutoRefreshOptions {
  /** Refresh interval in milliseconds (default: 30000 = 30s) */
  interval?: number
  /** Whether auto-refresh is enabled (default: true) */
  enabled?: boolean
  /** Pause polling when browser tab is hidden (default: true) */
  onlyWhenVisible?: boolean
  /** Initial data to use before first fetch */
  initialData?: unknown
}

interface UseAutoRefreshResult<T> {
  /** The fetched data */
  data: T | null
  /** Loading state (true during initial fetch and manual refresh) */
  loading: boolean
  /** True during background refresh (doesn't block UI) */
  refreshing: boolean
  /** Error from the last fetch attempt */
  error: Error | null
  /** Manually trigger a refresh */
  refresh: () => Promise<void>
  /** Timestamp of last successful fetch */
  lastUpdated: Date | null
}

export function useAutoRefresh<T>(
  fetchFn: () => Promise<T>,
  options: UseAutoRefreshOptions = {}
): UseAutoRefreshResult<T> {
  const {
    interval = 30000,
    enabled = true,
    onlyWhenVisible = true,
    initialData,
  } = options

  const [data, setData] = useState<T | null>((initialData as T) ?? null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<Error | null>(null)
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const isVisibleRef = useRef(true)
  const isMountedRef = useRef(true)
  const fetchFnRef = useRef(fetchFn)

  // Keep fetchFn ref up to date
  useEffect(() => {
    fetchFnRef.current = fetchFn
  }, [fetchFn])

  const doFetch = useCallback(async (isBackground = false) => {
    if (!isMountedRef.current) return

    try {
      if (isBackground) {
        setRefreshing(true)
      } else {
        setLoading(true)
      }
      setError(null)

      const result = await fetchFnRef.current()

      if (isMountedRef.current) {
        setData(result)
        setLastUpdated(new Date())
      }
    } catch (err) {
      if (isMountedRef.current) {
        setError(err instanceof Error ? err : new Error(String(err)))
      }
    } finally {
      if (isMountedRef.current) {
        setLoading(false)
        setRefreshing(false)
      }
    }
  }, [])

  const refresh = useCallback(async () => {
    await doFetch(false)
  }, [doFetch])

  // Handle visibility changes
  useEffect(() => {
    if (!onlyWhenVisible) return

    const handleVisibilityChange = () => {
      isVisibleRef.current = document.visibilityState === 'visible'
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [onlyWhenVisible])

  // Initial fetch and polling setup
  useEffect(() => {
    isMountedRef.current = true

    if (!enabled) {
      setLoading(false)
      return
    }

    // Initial fetch
    doFetch(false)

    // Set up polling interval
    intervalRef.current = setInterval(() => {
      // Skip if tab is hidden and onlyWhenVisible is true
      if (onlyWhenVisible && !isVisibleRef.current) {
        return
      }
      doFetch(true)
    }, interval)

    return () => {
      isMountedRef.current = false
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
    }
  }, [enabled, interval, onlyWhenVisible, doFetch])

  return {
    data,
    loading,
    refreshing,
    error,
    refresh,
    lastUpdated,
  }
}
