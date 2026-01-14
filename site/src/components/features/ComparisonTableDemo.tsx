'use client'

import { motion } from 'framer-motion'
import { Check, AlertCircle } from 'lucide-react'

const deployments = [
  { name: 'api-gateway', prod: 'v2.4.1', staging: 'v2.4.1', dev: 'v2.5.0', hasDiff: true },
  { name: 'auth-svc', prod: 'v1.8.2', staging: 'v1.8.2', dev: 'v1.8.2', hasDiff: false },
  { name: 'payments', prod: 'v3.2.0', staging: 'v3.1.9', dev: 'v3.2.0', hasDiff: true },
  { name: 'notifications', prod: 'v2.1.0', staging: 'v2.1.0', dev: 'v2.2.0', hasDiff: true },
]

const clusters = [
  { name: 'Production', color: 'bg-green-500' },
  { name: 'Staging', color: 'bg-yellow-500' },
  { name: 'Development', color: 'bg-blue-500' },
]

export function ComparisonTableDemo() {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border bg-muted/50 px-3 py-2 sm:px-4 sm:py-3">
        <span className="text-xs font-semibold text-foreground sm:text-sm">Comparison</span>
        <div className="flex items-center gap-2 sm:gap-3">
          {clusters.map(cluster => (
            <div key={cluster.name} className="flex items-center gap-1">
              <div className={`h-2 w-2 rounded-full ${cluster.color}`} />
              <span className="hidden text-xs text-muted-foreground sm:inline">{cluster.name}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Table */}
      <table className="w-full text-xs sm:text-sm">
        <thead>
          <tr className="border-b border-border bg-muted/30 text-left text-[10px] font-medium text-muted-foreground sm:text-xs">
            <th className="px-2 py-2 sm:px-4">Name</th>
            <th className="px-2 py-2 text-center sm:px-4">Prod</th>
            <th className="px-2 py-2 text-center sm:px-4">Stg</th>
            <th className="px-2 py-2 text-center sm:px-4">Dev</th>
          </tr>
        </thead>
        <tbody>
          {deployments.map((dep, idx) => (
            <motion.tr
              key={dep.name}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: idx * 0.1 }}
              className={`border-b border-border/50 ${dep.hasDiff ? 'bg-amber-500/5' : ''}`}
            >
              <td className="px-2 py-2 sm:px-4">
                <div className="flex items-center gap-1 sm:gap-2">
                  <span className="font-mono text-[10px] text-foreground sm:text-xs">{dep.name}</span>
                  {dep.hasDiff && <AlertCircle className="h-3 w-3 text-amber-500" />}
                </div>
              </td>
              <td className="px-2 py-2 text-center sm:px-4">
                <span className="inline-flex items-center gap-0.5 font-mono text-[10px] text-green-500 sm:gap-1 sm:text-xs">
                  <Check className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                  {dep.prod}
                </span>
              </td>
              <td className="px-2 py-2 text-center sm:px-4">
                <span className={`font-mono text-[10px] sm:text-xs ${dep.staging !== dep.prod ? 'text-amber-500' : 'text-muted-foreground'}`}>
                  {dep.staging}
                </span>
              </td>
              <td className="px-2 py-2 text-center sm:px-4">
                <span className={`font-mono text-[10px] sm:text-xs ${dep.dev !== dep.prod ? 'text-blue-400' : 'text-muted-foreground'}`}>
                  {dep.dev}
                </span>
              </td>
            </motion.tr>
          ))}
        </tbody>
      </table>

      {/* Footer */}
      <div className="flex items-center justify-between border-t border-border bg-muted/30 px-2 py-1.5 sm:px-4 sm:py-2">
        <span className="text-[10px] text-muted-foreground sm:text-xs">4 deployments</span>
        <span className="text-[10px] font-medium text-amber-500 sm:text-xs">3 differences</span>
      </div>
    </div>
  )
}
