'use client'

import { useState, useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import { Search, Download, Pause, Play } from 'lucide-react'

const logMessages = [
  { level: 'info', message: 'Server started on port 8080' },
  { level: 'info', message: 'Connected to database cluster' },
  { level: 'debug', message: 'Loading configuration from /etc/config' },
  { level: 'info', message: 'Health check endpoint registered' },
  { level: 'info', message: 'Processing request GET /api/users' },
  { level: 'debug', message: 'Query executed in 12ms' },
  { level: 'info', message: 'Response sent: 200 OK (45ms)' },
  { level: 'warn', message: 'Connection pool running low (8/10)' },
  { level: 'info', message: 'Processing request POST /api/orders' },
  { level: 'info', message: 'Order #12847 created successfully' },
  { level: 'debug', message: 'Cache hit for key: user:1234' },
  { level: 'info', message: 'Processing request GET /api/products' },
  { level: 'error', message: 'Failed to connect to payment gateway: timeout' },
  { level: 'warn', message: 'Retrying payment gateway connection (1/3)' },
  { level: 'info', message: 'Payment gateway connection restored' },
  { level: 'info', message: 'Processing webhook from stripe' },
  { level: 'debug', message: 'Signature verified for webhook' },
  { level: 'info', message: 'Subscription renewed for customer cus_123' },
]

interface LogLine {
  timestamp: string
  level: 'info' | 'debug' | 'warn' | 'error'
  message: string
}

export function LogsDemo() {
  const [logs, setLogs] = useState<LogLine[]>([])
  const [isPaused, setIsPaused] = useState(false)
  const [filter, setFilter] = useState('')
  const logIndex = useRef(0)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (isPaused) return

    const interval = setInterval(() => {
      const msg = logMessages[logIndex.current % logMessages.length]
      const newLog: LogLine = {
        timestamp: new Date().toISOString().slice(11, 23),
        level: msg.level as LogLine['level'],
        message: msg.message,
      }
      setLogs(prev => [...prev.slice(-15), newLog])
      logIndex.current++

      // Auto-scroll
      if (containerRef.current) {
        containerRef.current.scrollTop = containerRef.current.scrollHeight
      }
    }, 800)

    return () => clearInterval(interval)
  }, [isPaused])

  const getLevelColor = (level: LogLine['level']) => {
    switch (level) {
      case 'info':
        return 'text-blue-400'
      case 'debug':
        return 'text-gray-400'
      case 'warn':
        return 'text-yellow-400'
      case 'error':
        return 'text-red-400'
    }
  }

  const getLevelBg = (level: LogLine['level']) => {
    switch (level) {
      case 'error':
        return 'bg-red-500/10'
      case 'warn':
        return 'bg-yellow-500/10'
      default:
        return ''
    }
  }

  const filteredLogs = filter
    ? logs.filter(
        log =>
          log.message.toLowerCase().includes(filter.toLowerCase()) ||
          log.level.includes(filter.toLowerCase())
      )
    : logs

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-[#1a1a2e]">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border/50 bg-[#16162a] px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="flex gap-1.5">
            <div className="h-3 w-3 rounded-full bg-red-500/80" />
            <div className="h-3 w-3 rounded-full bg-yellow-500/80" />
            <div className="h-3 w-3 rounded-full bg-green-500/80" />
          </div>
          <span className="text-sm font-medium text-gray-200">api-server-7d4f5</span>
          <span className="rounded bg-blue-500/20 px-2 py-0.5 text-xs text-blue-400">
            container: app
          </span>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-500" />
            <input
              type="text"
              placeholder="Filter logs..."
              value={filter}
              onChange={e => setFilter(e.target.value)}
              className="h-7 w-32 rounded border border-border/50 bg-[#0d0d1a] pl-7 pr-2 text-xs text-gray-300 placeholder:text-gray-600 focus:outline-none focus:ring-1 focus:ring-blue-500/50"
            />
          </div>
          <button
            onClick={() => setIsPaused(!isPaused)}
            className="rounded p-1.5 text-gray-400 hover:bg-white/10 hover:text-gray-200"
          >
            {isPaused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
          </button>
          <button className="rounded p-1.5 text-gray-400 hover:bg-white/10 hover:text-gray-200">
            <Download className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Logs */}
      <div
        ref={containerRef}
        className="h-48 overflow-hidden bg-[#0d0d1a] p-2 font-mono text-xs"
      >
        {filteredLogs.map((log, idx) => (
          <motion.div
            key={idx}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            className={`flex gap-2 rounded px-2 py-0.5 ${getLevelBg(log.level)}`}
          >
            <span className="text-gray-500">{log.timestamp}</span>
            <span className={`w-12 ${getLevelColor(log.level)}`}>[{log.level.toUpperCase()}]</span>
            <span className="text-gray-300">{log.message}</span>
          </motion.div>
        ))}
        {filteredLogs.length === 0 && (
          <div className="flex h-full items-center justify-center text-gray-500">
            {filter ? 'No logs match your filter' : 'Waiting for logs...'}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between border-t border-border/50 bg-[#16162a] px-4 py-2 text-xs text-gray-500">
        <span>{isPaused ? 'Paused' : 'Streaming...'}</span>
        <span>{filteredLogs.length} lines</span>
      </div>
    </div>
  )
}
