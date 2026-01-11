'use client'

import { motion } from 'framer-motion'
import { Check, AlertCircle } from 'lucide-react'

const deployments = [
  { name: 'api-gateway', prod: 'v2.4.1', staging: 'v2.4.1', dev: 'v2.5.0', hasDiff: true },
  { name: 'auth-service', prod: 'v1.8.2', staging: 'v1.8.2', dev: 'v1.8.2', hasDiff: false },
  { name: 'payment-processor', prod: 'v3.2.0', staging: 'v3.1.9', dev: 'v3.2.0', hasDiff: true },
  { name: 'notification-service', prod: 'v2.1.0', staging: 'v2.1.0', dev: 'v2.2.0', hasDiff: true },
  { name: 'user-service', prod: 'v4.0.3', staging: 'v4.0.3', dev: 'v4.0.3', hasDiff: false },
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
      <div className="flex items-center justify-between border-b border-border bg-muted/50 px-4 py-3">
        <span className="text-sm font-semibold text-foreground">Deployment Comparison</span>
        <div className="flex items-center gap-3">
          {clusters.map(cluster => (
            <div key={cluster.name} className="flex items-center gap-1.5">
              <div className={`h-2 w-2 rounded-full ${cluster.color}`} />
              <span className="text-xs text-muted-foreground">{cluster.name}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Table */}
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border bg-muted/30 text-left text-xs font-medium text-muted-foreground">
            <th className="px-4 py-2.5">Deployment</th>
            <th className="px-4 py-2.5 text-center">Production</th>
            <th className="px-4 py-2.5 text-center">Staging</th>
            <th className="px-4 py-2.5 text-center">Dev</th>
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
              <td className="px-4 py-2.5">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-foreground">{dep.name}</span>
                  {dep.hasDiff && <AlertCircle className="h-3 w-3 text-amber-500" />}
                </div>
              </td>
              <td className="px-4 py-2.5 text-center">
                <span className="inline-flex items-center gap-1 font-mono text-xs text-green-500">
                  <Check className="h-3 w-3" />
                  {dep.prod}
                </span>
              </td>
              <td className="px-4 py-2.5 text-center">
                <span className={`font-mono text-xs ${dep.staging !== dep.prod ? 'text-amber-500' : 'text-muted-foreground'}`}>
                  {dep.staging}
                </span>
              </td>
              <td className="px-4 py-2.5 text-center">
                <span className={`font-mono text-xs ${dep.dev !== dep.prod ? 'text-blue-400' : 'text-muted-foreground'}`}>
                  {dep.dev}
                </span>
              </td>
            </motion.tr>
          ))}
        </tbody>
      </table>

      {/* Footer */}
      <div className="flex items-center justify-between border-t border-border bg-muted/30 px-4 py-2">
        <span className="text-xs text-muted-foreground">5 deployments across 3 clusters</span>
        <span className="text-xs font-medium text-amber-500">3 version differences</span>
      </div>
    </div>
  )
}
