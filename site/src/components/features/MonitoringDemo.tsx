'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'

interface Pod {
  name: string
  status: 'Running' | 'Pending' | 'Error'
  restarts: number
  cpu: number
  memory: number
  age: string
}

const mockPods: Pod[] = [
  { name: 'api-server-7d4f5', status: 'Running', restarts: 0, cpu: 45, memory: 62, age: '2d' },
  { name: 'api-server-8c2e1', status: 'Running', restarts: 0, cpu: 38, memory: 58, age: '2d' },
  { name: 'worker-9f3a2', status: 'Running', restarts: 1, cpu: 72, memory: 81, age: '5d' },
  { name: 'redis-cache-1a2b3', status: 'Running', restarts: 0, cpu: 12, memory: 45, age: '14d' },
  { name: 'postgres-0', status: 'Running', restarts: 0, cpu: 28, memory: 67, age: '30d' },
]

export function MonitoringDemo() {
  const [pods, setPods] = useState(mockPods)
  const [lastUpdate, setLastUpdate] = useState(new Date())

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
      setLastUpdate(new Date())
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
      <div className="flex items-center justify-between border-b border-border bg-muted/50 px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="flex gap-1.5">
            <div className="h-3 w-3 rounded-full bg-red-500/80" />
            <div className="h-3 w-3 rounded-full bg-yellow-500/80" />
            <div className="h-3 w-3 rounded-full bg-green-500/80" />
          </div>
          <span className="ml-2 text-sm font-medium text-foreground">Pods - production</span>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <div className="h-2 w-2 animate-pulse rounded-full bg-green-500" />
          Live
        </div>
      </div>

      {/* Table */}
      <div>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/30 text-left text-xs font-medium text-muted-foreground">
              <th className="px-4 py-2">Name</th>
              <th className="px-4 py-2">Status</th>
              <th className="px-4 py-2">Restarts</th>
              <th className="px-4 py-2">CPU</th>
              <th className="px-4 py-2">Memory</th>
              <th className="px-4 py-2">Age</th>
            </tr>
          </thead>
          <tbody>
            {pods.map((pod, idx) => (
              <motion.tr
                key={pod.name}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: idx * 0.1 }}
                className="border-b border-border/50 hover:bg-muted/30"
              >
                <td className="px-4 py-2 font-mono text-xs text-foreground">{pod.name}</td>
                <td className="px-4 py-2">
                  <span className="flex items-center gap-1.5">
                    <span className={`h-2 w-2 rounded-full ${getStatusColor(pod.status)}`} />
                    <span className="text-foreground">{pod.status}</span>
                  </span>
                </td>
                <td className="px-4 py-2 text-muted-foreground">{pod.restarts}</td>
                <td className="px-4 py-2">
                  <div className="flex items-center gap-2">
                    <div className="h-1.5 w-16 overflow-hidden rounded-full bg-muted">
                      <motion.div
                        className={`h-full ${getResourceColor(pod.cpu)}`}
                        initial={{ width: 0 }}
                        animate={{ width: `${pod.cpu}%` }}
                        transition={{ duration: 0.5 }}
                      />
                    </div>
                    <span className="w-8 text-xs text-muted-foreground">{pod.cpu}%</span>
                  </div>
                </td>
                <td className="px-4 py-2">
                  <div className="flex items-center gap-2">
                    <div className="h-1.5 w-16 overflow-hidden rounded-full bg-muted">
                      <motion.div
                        className={`h-full ${getResourceColor(pod.memory)}`}
                        initial={{ width: 0 }}
                        animate={{ width: `${pod.memory}%` }}
                        transition={{ duration: 0.5 }}
                      />
                    </div>
                    <span className="w-8 text-xs text-muted-foreground">{pod.memory}%</span>
                  </div>
                </td>
                <td className="px-4 py-2 text-muted-foreground">{pod.age}</td>
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between border-t border-border bg-muted/30 px-4 py-2 text-xs text-muted-foreground">
        <span>5 pods running</span>
        <span>Updated {lastUpdate.toLocaleTimeString()}</span>
      </div>
    </div>
  )
}
