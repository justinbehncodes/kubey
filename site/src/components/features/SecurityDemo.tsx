'use client'

import { motion } from 'framer-motion'
import { Shield, Server, Lock, Eye, Globe, CheckCircle2, XCircle } from 'lucide-react'

export function SecurityDemo() {
  const securityFeatures = [
    { icon: Server, label: 'Self-hosted infrastructure', status: 'enabled' },
    { icon: Lock, label: 'Data encryption at rest', status: 'enabled' },
    { icon: Eye, label: 'External telemetry', status: 'disabled' },
    { icon: Globe, label: 'Third-party API calls', status: 'disabled' },
  ]

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      {/* Header */}
      <div className="border-b border-border bg-muted/50 px-4 py-3">
        <div className="flex items-center gap-2">
          <Shield className="h-5 w-5 text-green-500" />
          <span className="text-sm font-semibold text-foreground">Security Status</span>
          <span className="ml-auto rounded-full bg-green-500/10 px-2.5 py-0.5 text-xs font-medium text-green-500">
            All Clear
          </span>
        </div>
      </div>

      {/* Architecture Diagram */}
      <div className="border-b border-border bg-muted/20 p-4">
        <div className="flex items-center justify-center gap-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center"
          >
            <div className="flex h-14 w-14 items-center justify-center rounded-lg border border-border bg-card">
              <span className="text-lg">You</span>
            </div>
            <span className="mt-1 text-xs text-muted-foreground">Browser</span>
          </motion.div>

          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ delay: 0.2 }}
            className="flex items-center"
          >
            <div className="h-0.5 w-8 bg-green-500" />
            <Lock className="mx-1 h-4 w-4 text-green-500" />
            <div className="h-0.5 w-8 bg-green-500" />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.3 }}
            className="flex flex-col items-center"
          >
            <div className="flex h-14 w-14 items-center justify-center rounded-lg border-2 border-green-500 bg-green-500/10">
              <Server className="h-6 w-6 text-green-500" />
            </div>
            <span className="mt-1 text-xs text-muted-foreground">Your Server</span>
          </motion.div>

          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ delay: 0.4 }}
            className="flex items-center"
          >
            <div className="h-0.5 w-8 bg-green-500" />
            <Lock className="mx-1 h-4 w-4 text-green-500" />
            <div className="h-0.5 w-8 bg-green-500" />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.5 }}
            className="flex flex-col items-center"
          >
            <div className="flex h-14 w-14 items-center justify-center rounded-lg border border-border bg-card">
              <span className="text-lg">K8s</span>
            </div>
            <span className="mt-1 text-xs text-muted-foreground">Clusters</span>
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="mt-4 flex items-center justify-center gap-2 text-xs text-muted-foreground"
        >
          <Lock className="h-3 w-3 text-green-500" />
          All traffic stays within your network
        </motion.div>
      </div>

      {/* Features List */}
      <div className="divide-y divide-border">
        {securityFeatures.map((feature, idx) => (
          <motion.div
            key={feature.label}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 * idx }}
            className="flex items-center justify-between px-4 py-3"
          >
            <div className="flex items-center gap-3">
              <feature.icon className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm text-foreground">{feature.label}</span>
            </div>
            {feature.status === 'enabled' ? (
              <div className="flex items-center gap-1.5 text-green-500">
                <CheckCircle2 className="h-4 w-4" />
                <span className="text-xs font-medium">Enabled</span>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 text-muted-foreground">
                <XCircle className="h-4 w-4" />
                <span className="text-xs font-medium">Disabled</span>
              </div>
            )}
          </motion.div>
        ))}
      </div>

      {/* Footer */}
      <div className="border-t border-border bg-muted/30 px-4 py-3 text-center">
        <span className="text-xs text-muted-foreground">
          Open source and auditable on{' '}
          <span className="font-medium text-foreground">GitHub</span>
        </span>
      </div>
    </div>
  )
}
