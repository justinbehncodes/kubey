/**
 * Metrics utility functions for formatting and calculating resource utilization
 */

export type UtilizationLevel = 'low' | 'medium' | 'high' | 'critical'

/**
 * Get the utilization level based on percentage
 * - low: 0-50%
 * - medium: 50-70%
 * - high: 70-85%
 * - critical: 85%+
 */
export function getUtilizationLevel(percent: number): UtilizationLevel {
  if (percent < 50) return 'low'
  if (percent < 70) return 'medium'
  if (percent < 85) return 'high'
  return 'critical'
}

/**
 * Get Tailwind CSS classes for utilization level colors
 */
export function getUtilizationColorClasses(level: UtilizationLevel): {
  bg: string
  text: string
  bar: string
} {
  switch (level) {
    case 'low':
      return {
        bg: 'bg-green-100 dark:bg-green-900/30',
        text: 'text-green-700 dark:text-green-400',
        bar: 'bg-green-500 dark:bg-green-400',
      }
    case 'medium':
      return {
        bg: 'bg-yellow-100 dark:bg-yellow-900/30',
        text: 'text-yellow-700 dark:text-yellow-400',
        bar: 'bg-yellow-500 dark:bg-yellow-400',
      }
    case 'high':
      return {
        bg: 'bg-orange-100 dark:bg-orange-900/30',
        text: 'text-orange-700 dark:text-orange-400',
        bar: 'bg-orange-500 dark:bg-orange-400',
      }
    case 'critical':
      return {
        bg: 'bg-red-100 dark:bg-red-900/30',
        text: 'text-red-700 dark:text-red-400',
        bar: 'bg-red-500 dark:bg-red-400',
      }
  }
}

/**
 * Format bytes to human readable format
 * @param bytes - Number of bytes
 * @param decimals - Number of decimal places (default: 1)
 */
export function formatBytes(bytes: number, decimals: number = 1): string {
  if (bytes === 0) return '0 B'

  const k = 1024
  const dm = decimals < 0 ? 0 : decimals
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB', 'PB']

  const i = Math.floor(Math.log(bytes) / Math.log(k))
  const value = bytes / Math.pow(k, i)

  return `${value.toFixed(dm)} ${sizes[i]}`
}

/**
 * Format CPU millicores to human readable format
 * @param millicores - CPU usage in millicores
 */
export function formatCPU(millicores: number): string {
  if (millicores === 0) return '0m'

  if (millicores >= 1000) {
    const cores = millicores / 1000
    return cores >= 10 ? `${cores.toFixed(0)} cores` : `${cores.toFixed(1)} cores`
  }

  return `${Math.round(millicores)}m`
}

/**
 * Format percentage with appropriate precision
 * @param percent - Percentage value
 * @param decimals - Number of decimal places (default: 1)
 */
export function formatPercent(percent: number, decimals: number = 1): string {
  if (percent === 0) return '0%'
  if (percent < 1) return '<1%'
  if (percent >= 100) return '100%'
  return `${percent.toFixed(decimals)}%`
}

/**
 * Calculate utilization percentage from usage and capacity
 * @param usage - Current usage value
 * @param capacity - Total capacity value
 */
export function calculateUtilizationPercent(usage: number, capacity: number): number {
  if (capacity === 0) return 0
  return (usage / capacity) * 100
}

/**
 * Parse memory string to bytes
 * Handles formats like "8Gi", "1024Mi", "1000000Ki", etc.
 */
export function parseMemoryToBytes(memory: string): number {
  if (!memory) return 0

  const match = memory.match(/^(\d+(?:\.\d+)?)\s*([KMGTPE]i?)?B?$/i)
  if (!match) return parseInt(memory, 10) || 0

  const value = parseFloat(match[1])
  const unit = match[2]?.toUpperCase() || ''

  const multipliers: Record<string, number> = {
    '': 1,
    'K': 1000,
    'KI': 1024,
    'M': 1000 * 1000,
    'MI': 1024 * 1024,
    'G': 1000 * 1000 * 1000,
    'GI': 1024 * 1024 * 1024,
    'T': 1000 * 1000 * 1000 * 1000,
    'TI': 1024 * 1024 * 1024 * 1024,
  }

  return value * (multipliers[unit] || 1)
}

/**
 * Parse CPU string to millicores
 * Handles formats like "4", "500m", "2.5", etc.
 */
export function parseCPUToMillicores(cpu: string): number {
  if (!cpu) return 0

  // Check if it's in millicores (ends with 'm')
  if (cpu.endsWith('m')) {
    return parseFloat(cpu.slice(0, -1)) || 0
  }

  // Otherwise it's in cores, convert to millicores
  return (parseFloat(cpu) || 0) * 1000
}
