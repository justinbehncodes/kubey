'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { AlertCircle, AlertTriangle, CheckCircle2, ChevronDown, ChevronRight } from 'lucide-react'

interface ClusterInsight {
  name: string
  critical: number
  questionable: number
  isExpanded: boolean
  issues: { type: 'critical' | 'warning'; resource: string; message: string }[]
}

const initialClusters: ClusterInsight[] = [
  {
    name: 'production-us-east',
    critical: 2,
    questionable: 1,
    isExpanded: false,
    issues: [
      { type: 'critical', resource: 'api-server-7d4f5', message: 'CrashLoopBackOff' },
      { type: 'critical', resource: 'payment-worker-3a1b', message: 'OOMKilled' },
      { type: 'warning', resource: 'cache-redis-2c4d', message: 'High memory usage' },
    ],
  },
  {
    name: 'staging-eu-west',
    critical: 0,
    questionable: 2,
    isExpanded: false,
    issues: [
      { type: 'warning', resource: 'frontend-8e2f1', message: 'Pending for 5m' },
      { type: 'warning', resource: 'worker-queue-1a2b', message: 'High restart count' },
    ],
  },
  {
    name: 'development',
    critical: 0,
    questionable: 0,
    isExpanded: false,
    issues: [],
  },
]

export function InsightsDemo() {
  const [clusters, setClusters] = useState(initialClusters)
  const [summary, setSummary] = useState({ critical: 2, questionable: 3, healthy: 1 })

  // Simulate real-time updates
  useEffect(() => {
    const interval = setInterval(() => {
      setSummary(prev => ({
        critical: Math.max(0, Math.min(5, prev.critical + Math.floor(Math.random() * 3) - 1)),
        questionable: Math.max(0, Math.min(6, prev.questionable + Math.floor(Math.random() * 3) - 1)),
        healthy: Math.max(1, Math.min(3, prev.healthy)),
      }))
    }, 4000)
    return () => clearInterval(interval)
  }, [])

  const toggleCluster = (index: number) => {
    setClusters(prev =>
      prev.map((cluster, i) =>
        i === index ? { ...cluster, isExpanded: !cluster.isExpanded } : cluster
      )
    )
  }

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border bg-muted/50 px-3 py-2 sm:px-4 sm:py-3">
        <div className="flex items-center gap-2">
          <div className="flex gap-1.5">
            <div className="h-2.5 w-2.5 rounded-full bg-red-500/80 sm:h-3 sm:w-3" />
            <div className="h-2.5 w-2.5 rounded-full bg-yellow-500/80 sm:h-3 sm:w-3" />
            <div className="h-2.5 w-2.5 rounded-full bg-green-500/80 sm:h-3 sm:w-3" />
          </div>
          <span className="ml-1 text-xs font-medium text-foreground sm:ml-2 sm:text-sm">Insights</span>
        </div>
        <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground sm:gap-2 sm:text-xs">
          <div className="h-1.5 w-1.5 animate-pulse rounded-full bg-green-500 sm:h-2 sm:w-2" />
          Streaming
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-2 border-b border-border bg-muted/20 p-2 sm:gap-3 sm:p-3">
        <motion.div
          className="flex flex-col items-center rounded-lg bg-red-500/10 p-2 sm:p-3"
          animate={{ scale: summary.critical > 0 ? [1, 1.02, 1] : 1 }}
          transition={{ duration: 0.3 }}
        >
          <AlertCircle className="h-4 w-4 text-red-500 sm:h-5 sm:w-5" />
          <span className="mt-1 text-lg font-bold text-red-500 sm:text-xl">{summary.critical}</span>
          <span className="text-[9px] text-muted-foreground sm:text-xs">Critical</span>
        </motion.div>
        <motion.div
          className="flex flex-col items-center rounded-lg bg-yellow-500/10 p-2 sm:p-3"
          animate={{ scale: summary.questionable > 0 ? [1, 1.02, 1] : 1 }}
          transition={{ duration: 0.3, delay: 0.1 }}
        >
          <AlertTriangle className="h-4 w-4 text-yellow-500 sm:h-5 sm:w-5" />
          <span className="mt-1 text-lg font-bold text-yellow-500 sm:text-xl">{summary.questionable}</span>
          <span className="text-[9px] text-muted-foreground sm:text-xs">Questionable</span>
        </motion.div>
        <div className="flex flex-col items-center rounded-lg bg-green-500/10 p-2 sm:p-3">
          <CheckCircle2 className="h-4 w-4 text-green-500 sm:h-5 sm:w-5" />
          <span className="mt-1 text-lg font-bold text-green-500 sm:text-xl">{summary.healthy}</span>
          <span className="text-[9px] text-muted-foreground sm:text-xs">Healthy</span>
        </div>
      </div>

      {/* Cluster List */}
      <div className="max-h-[200px] overflow-y-auto">
        {clusters.map((cluster, idx) => (
          <div key={cluster.name} className="border-b border-border/50 last:border-b-0">
            <button
              onClick={() => toggleCluster(idx)}
              className="flex w-full items-center justify-between px-3 py-2 text-left transition-colors hover:bg-muted/30 sm:px-4 sm:py-2.5"
            >
              <div className="flex items-center gap-2">
                {cluster.isExpanded ? (
                  <ChevronDown className="h-3 w-3 text-muted-foreground sm:h-4 sm:w-4" />
                ) : (
                  <ChevronRight className="h-3 w-3 text-muted-foreground sm:h-4 sm:w-4" />
                )}
                <span className="text-xs font-medium text-foreground sm:text-sm">{cluster.name}</span>
              </div>
              <div className="flex items-center gap-2">
                {cluster.critical > 0 && (
                  <span className="flex items-center gap-1 rounded bg-red-500/20 px-1.5 py-0.5 text-[10px] text-red-500 sm:text-xs">
                    <AlertCircle className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                    {cluster.critical}
                  </span>
                )}
                {cluster.questionable > 0 && (
                  <span className="flex items-center gap-1 rounded bg-yellow-500/20 px-1.5 py-0.5 text-[10px] text-yellow-500 sm:text-xs">
                    <AlertTriangle className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                    {cluster.questionable}
                  </span>
                )}
                {cluster.critical === 0 && cluster.questionable === 0 && (
                  <span className="flex items-center gap-1 rounded bg-green-500/20 px-1.5 py-0.5 text-[10px] text-green-500 sm:text-xs">
                    <CheckCircle2 className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                    Healthy
                  </span>
                )}
              </div>
            </button>

            {/* Expanded Issues */}
            {cluster.isExpanded && cluster.issues.length > 0 && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="bg-muted/20"
              >
                {cluster.issues.map((issue, issueIdx) => (
                  <div
                    key={issueIdx}
                    className="flex items-center gap-2 border-t border-border/30 px-4 py-1.5 pl-8 sm:px-6 sm:py-2 sm:pl-10"
                  >
                    {issue.type === 'critical' ? (
                      <AlertCircle className="h-3 w-3 shrink-0 text-red-500 sm:h-3.5 sm:w-3.5" />
                    ) : (
                      <AlertTriangle className="h-3 w-3 shrink-0 text-yellow-500 sm:h-3.5 sm:w-3.5" />
                    )}
                    <span className="truncate font-mono text-[10px] text-foreground sm:text-xs">
                      {issue.resource}
                    </span>
                    <span className="truncate text-[10px] text-muted-foreground sm:text-xs">
                      {issue.message}
                    </span>
                  </div>
                ))}
              </motion.div>
            )}

            {cluster.isExpanded && cluster.issues.length === 0 && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                className="flex items-center justify-center bg-muted/20 px-4 py-3 text-[10px] text-muted-foreground sm:text-xs"
              >
                No issues detected
              </motion.div>
            )}
          </div>
        ))}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between border-t border-border bg-muted/30 px-2 py-1.5 text-[10px] text-muted-foreground sm:px-4 sm:py-2 sm:text-xs">
        <span>3 clusters</span>
        <span>Last checked: just now</span>
      </div>
    </div>
  )
}
