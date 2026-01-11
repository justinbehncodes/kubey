'use client'

import { motion } from 'framer-motion'
import { ArrowRight, Check, AlertCircle, X } from 'lucide-react'

const clusters = [
  { name: 'production', color: 'bg-green-500' },
  { name: 'staging', color: 'bg-yellow-500' },
  { name: 'development', color: 'bg-blue-500' },
]

const deployments = [
  {
    name: 'api-gateway',
    production: { version: 'v2.4.1', status: 'healthy' },
    staging: { version: 'v2.5.0', status: 'healthy' },
    development: { version: 'v2.5.0', status: 'healthy' },
  },
  {
    name: 'auth-service',
    production: { version: 'v1.8.2', status: 'healthy' },
    staging: { version: 'v1.8.2', status: 'healthy' },
    development: { version: 'v1.9.0-rc1', status: 'warning' },
  },
  {
    name: 'payment-processor',
    production: { version: 'v3.2.0', status: 'healthy' },
    staging: { version: 'v3.1.5', status: 'outdated' },
    development: { version: 'v3.3.0-beta', status: 'healthy' },
  },
  {
    name: 'notification-service',
    production: { version: 'v2.1.0', status: 'healthy' },
    staging: { version: 'v2.1.0', status: 'healthy' },
    development: { version: 'v2.1.0', status: 'healthy' },
  },
]

function StatusIcon({ status }: { status: string }) {
  switch (status) {
    case 'healthy':
      return <Check className="h-4 w-4 text-green-500" />
    case 'warning':
      return <AlertCircle className="h-4 w-4 text-yellow-500" />
    case 'outdated':
      return <X className="h-4 w-4 text-red-500" />
    default:
      return <Check className="h-4 w-4 text-green-500" />
  }
}

export function ComparisonDemo() {
  return (
    <section className="relative py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-2 lg:gap-16">
          {/* Left side - Text */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="flex flex-col justify-center"
          >
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Compare deployments
              <br />
              <span className="gradient-text">across all clusters</span>
            </h2>
            <p className="mt-4 text-lg text-muted-foreground">
              &quot;Why is production running v2.3.1 but staging is on v2.4.0?&quot;
            </p>
            <p className="mt-4 text-muted-foreground">
              Stop guessing. See exactly which versions are running where.
              Instantly spot configuration drift, outdated deployments, and
              version mismatches across your entire fleet.
            </p>

            <ul className="mt-8 space-y-4">
              {[
                'Filter by namespace, deployment name, or version',
                'Highlight differences between clusters',
                'One-click export for audits and compliance',
                'Real-time updates as deployments change',
              ].map((item) => (
                <li key={item} className="flex items-center gap-3">
                  <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10">
                    <Check className="h-4 w-4 text-primary" />
                  </div>
                  <span className="text-muted-foreground">{item}</span>
                </li>
              ))}
            </ul>

            <div className="mt-8">
              <a
                href="/features"
                className="group inline-flex items-center gap-2 font-medium text-primary"
              >
                Learn more about comparison
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </a>
            </div>
          </motion.div>

          {/* Right side - Demo */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="relative overflow-hidden"
          >
            <div className="glow overflow-hidden rounded-xl border border-border bg-card shadow-2xl">
              {/* Header */}
              <div className="flex items-center justify-between border-b border-border bg-muted/50 px-4 py-3">
                <span className="font-medium">Deployment Comparison</span>
                <div className="flex gap-2">
                  {clusters.map((cluster) => (
                    <div
                      key={cluster.name}
                      className="flex items-center gap-1.5 rounded-full bg-background px-2 py-1 text-xs"
                    >
                      <div className={`h-2 w-2 rounded-full ${cluster.color}`} />
                      <span className="capitalize">{cluster.name}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Table */}
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border bg-muted/30">
                      <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">
                        Deployment
                      </th>
                      {clusters.map((cluster) => (
                        <th
                          key={cluster.name}
                          className="px-4 py-3 text-left text-sm font-medium text-muted-foreground"
                        >
                          <span className="capitalize">{cluster.name}</span>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {deployments.map((deployment, idx) => (
                      <motion.tr
                        key={deployment.name}
                        initial={{ opacity: 0, y: 10 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.3, delay: 0.3 + idx * 0.1 }}
                        className="border-b border-border/50 last:border-0 hover:bg-muted/30"
                      >
                        <td className="px-4 py-3">
                          <span className="font-mono text-sm font-medium">
                            {deployment.name}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <StatusIcon status={deployment.production.status} />
                            <span className="font-mono text-sm">
                              {deployment.production.version}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <StatusIcon status={deployment.staging.status} />
                            <span
                              className={`font-mono text-sm ${
                                deployment.staging.version !==
                                deployment.production.version
                                  ? 'text-yellow-500'
                                  : ''
                              }`}
                            >
                              {deployment.staging.version}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <StatusIcon status={deployment.development.status} />
                            <span
                              className={`font-mono text-sm ${
                                deployment.development.version !==
                                deployment.production.version
                                  ? 'text-blue-500'
                                  : ''
                              }`}
                            >
                              {deployment.development.version}
                            </span>
                          </div>
                        </td>
                      </motion.tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Footer */}
              <div className="flex items-center justify-between border-t border-border bg-muted/30 px-4 py-2">
                <span className="text-xs text-muted-foreground">
                  4 deployments across 3 clusters
                </span>
                <span className="text-xs text-yellow-500">
                  2 version differences detected
                </span>
              </div>
            </div>

            {/* Decorative elements */}
            <div className="absolute -bottom-4 -right-4 -z-10 h-full w-full rounded-xl bg-gradient-to-br from-primary/20 to-purple-500/20 blur-2xl" />
          </motion.div>
        </div>
      </div>
    </section>
  )
}
