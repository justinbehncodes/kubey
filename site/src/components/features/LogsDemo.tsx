'use client'

import { useState, useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import { Pause, Play } from 'lucide-react'

const logMessages = [
  { level: 'info', message: 'Server started on port 8080' },
  { level: 'info', message: 'Connected to database' },
  { level: 'debug', message: 'Loading config' },
  { level: 'info', message: 'GET /api/users' },
  { level: 'debug', message: 'Query: 12ms' },
  { level: 'info', message: '200 OK (45ms)' },
  { level: 'warn', message: 'Pool low (8/10)' },
  { level: 'info', message: 'POST /api/orders' },
  { level: 'error', message: 'Payment timeout' },
  { level: 'warn', message: 'Retry (1/3)' },
  { level: 'info', message: 'Connection restored' },
]

interface LogLine {
  timestamp: string
  level: 'info' | 'debug' | 'warn' | 'error'
  message: string
}

export function LogsDemo() {
  const [logs, setLogs] = useState<LogLine[]>([])
  const [isPaused, setIsPaused] = useState(false)
  const logIndex = useRef(0)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (isPaused) return

    const interval = setInterval(() => {
      const msg = logMessages[logIndex.current % logMessages.length]
      const newLog: LogLine = {
        timestamp: new Date().toISOString().slice(11, 19),
        level: msg.level as LogLine['level'],
        message: msg.message,
      }
      setLogs(prev => [...prev.slice(-8), newLog])
      logIndex.current++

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

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-[#1a1a2e]">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border/50 bg-[#16162a] px-2 py-2 sm:px-4 sm:py-3">
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="flex gap-1.5">
            <div className="h-2.5 w-2.5 rounded-full bg-red-500/80 sm:h-3 sm:w-3" />
            <div className="h-2.5 w-2.5 rounded-full bg-yellow-500/80 sm:h-3 sm:w-3" />
            <div className="h-2.5 w-2.5 rounded-full bg-green-500/80 sm:h-3 sm:w-3" />
          </div>
          <span className="text-[10px] font-medium text-gray-200 sm:text-sm">api-7d4f5</span>
        </div>
        <button
          onClick={() => setIsPaused(!isPaused)}
          className="rounded p-1 text-gray-400 hover:bg-white/10 hover:text-gray-200 sm:p-1.5"
        >
          {isPaused ? <Play className="h-3 w-3 sm:h-4 sm:w-4" /> : <Pause className="h-3 w-3 sm:h-4 sm:w-4" />}
        </button>
      </div>

      {/* Logs */}
      <div
        ref={containerRef}
        className="h-32 overflow-hidden bg-[#0d0d1a] p-1.5 font-mono text-[9px] sm:h-40 sm:p-2 sm:text-xs"
      >
        {logs.map((log, idx) => (
          <motion.div
            key={idx}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            className={`flex gap-1 rounded px-1 py-0.5 sm:gap-2 sm:px-2 ${getLevelBg(log.level)}`}
          >
            <span className="hidden text-gray-500 sm:inline">{log.timestamp}</span>
            <span className={`w-8 shrink-0 sm:w-12 ${getLevelColor(log.level)}`}>[{log.level.toUpperCase().slice(0, 4)}]</span>
            <span className="truncate text-gray-300">{log.message}</span>
          </motion.div>
        ))}
        {logs.length === 0 && (
          <div className="flex h-full items-center justify-center text-gray-500">
            Waiting for logs...
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between border-t border-border/50 bg-[#16162a] px-2 py-1.5 text-[10px] text-gray-500 sm:px-4 sm:py-2 sm:text-xs">
        <span>{isPaused ? 'Paused' : 'Streaming'}</span>
        <span>{logs.length} lines</span>
      </div>
    </div>
  )
}
