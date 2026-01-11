'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'

interface Pod {
  name: string
  status: 'Running' | 'Pending' | 'Error'
  cpu: number
  memory: number
  age: string
}

const mockPods: Pod[] = [
  { name: 'api-7d4f5', status: 'Running', cpu: 45, memory: 62, age: '2d' },
  { name: 'api-8c2e1', status: 'Running', cpu: 38, memory: 58, age: '2d' },
  { name: 'worker-9f3a', status: 'Running', cpu: 72, memory: 81, age: '5d' },
  { name: 'redis-1a2b', status: 'Running', cpu: 12, memory: 45, age: '14d' },
]

export function MonitoringDemo() {
  const [pods, setPods] = useState(mockPods)

  // Simulate real-time updates
  useEffect(() => {
    const interval = setInterval(() => {
      setPods(prev =>
        prev.map(pod => ({
          ...pod,
          cpu: Math.max(5, Math.min(95, pod.cpu + Math.floor(Math.random() * 11) - 5)),
          memory: Math.max(20, Math.min(95, pod.memory + Math.floor(Math.random() * 7) - 3)),
        }))
      )
    }, 2000)
    return () => clearInterval(interval)
  }, [])

  const getStatusColor = (status: Pod['status']) => {
    switch (status) {
      case 'Running':
        return 'bg-green-500'
      case 'Pending':
        return 'bg-yellow-500'
      case 'Error':
        return 'bg-red-500'
    }
  }

  const getResourceColor = (value: number) => {
    if (value > 80) return 'bg-red-500'
    if (value > 60) return 'bg-yellow-500'
    return 'bg-green-500'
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
          <span className="ml-1 text-xs font-medium text-foreground sm:ml-2 sm:text-sm">Pods</span>
        </div>
        <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground sm:gap-2 sm:text-xs">
          <div className="h-1.5 w-1.5 animate-pulse rounded-full bg-green-500 sm:h-2 sm:w-2" />
          Live
        </div>
      </div>

      {/* Table */}
      <div>
        <table className="w-full text-xs sm:text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/30 text-left text-[10px] font-medium text-muted-foreground sm:text-xs">
              <th className="px-2 py-1.5 sm:px-4 sm:py-2">Name</th>
              <th className="px-2 py-1.5 sm:px-4 sm:py-2">Status</th>
              <th className="px-2 py-1.5 sm:px-4 sm:py-2">CPU</th>
              <th className="px-2 py-1.5 sm:px-4 sm:py-2">Mem</th>
              <th className="hidden px-2 py-1.5 sm:table-cell sm:px-4 sm:py-2">Age</th>
            </tr>
          </thead>
          <tbody>
            {pods.map((pod, idx) => (
              <motion.tr
                key={pod.name}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: idx * 0.1 }}
                className="border-b border-border/50"
              >
                <td className="px-2 py-1.5 font-mono text-[10px] text-foreground sm:px-4 sm:py-2 sm:text-xs">{pod.name}</td>
                <td className="px-2 py-1.5 sm:px-4 sm:py-2">
                  <span className="flex items-center gap-1">
                    <span className={`h-1.5 w-1.5 rounded-full sm:h-2 sm:w-2 ${getStatusColor(pod.status)}`} />
                    <span className="hidden text-foreground sm:inline">{pod.status}</span>
                  </span>
                </td>
                <td className="px-2 py-1.5 sm:px-4 sm:py-2">
                  <div className="flex items-center gap-1 sm:gap-2">
                    <div className="h-1 w-8 overflow-hidden rounded-full bg-muted sm:h-1.5 sm:w-12">
                      <motion.div
                        className={`h-full ${getResourceColor(pod.cpu)}`}
                        initial={{ width: 0 }}
                        animate={{ width: `${pod.cpu}%` }}
                        transition={{ duration: 0.5 }}
                      />
                    </div>
                    <span className="w-6 text-[10px] text-muted-foreground sm:w-8 sm:text-xs">{pod.cpu}%</span>
                  </div>
                </td>
                <td className="px-2 py-1.5 sm:px-4 sm:py-2">
                  <div className="flex items-center gap-1 sm:gap-2">
                    <div className="h-1 w-8 overflow-hidden rounded-full bg-muted sm:h-1.5 sm:w-12">
                      <motion.div
                        className={`h-full ${getResourceColor(pod.memory)}`}
                        initial={{ width: 0 }}
                        animate={{ width: `${pod.memory}%` }}
                        transition={{ duration: 0.5 }}
                      />
                    </div>
                    <span className="w-6 text-[10px] text-muted-foreground sm:w-8 sm:text-xs">{pod.memory}%</span>
                  </div>
                </td>
                <td className="hidden px-2 py-1.5 text-muted-foreground sm:table-cell sm:px-4 sm:py-2">{pod.age}</td>
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between border-t border-border bg-muted/30 px-2 py-1.5 text-[10px] text-muted-foreground sm:px-4 sm:py-2 sm:text-xs">
        <span>4 pods</span>
        <span className="text-green-500">All healthy</span>
      </div>
    </div>
  )
}
