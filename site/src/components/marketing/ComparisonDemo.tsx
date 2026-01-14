'use client'

import { motion } from 'framer-motion'
import { ArrowRight, Check, AlertCircle, X } from 'lucide-react'

const clusters = [
  { name: 'prod', fullName: 'production', color: 'bg-green-500' },
  { name: 'stg', fullName: 'staging', color: 'bg-yellow-500' },
  { name: 'dev', fullName: 'development', color: 'bg-blue-500' },
]

const deployments = [
  {
    name: 'api-gateway',
    shortName: 'api-gw',
    production: { version: 'v2.4.1', status: 'healthy' },
    staging: { version: 'v2.5.0', status: 'healthy' },
    development: { version: 'v2.5.0', status: 'healthy' },
  },
  {
    name: 'auth-service',
    shortName: 'auth-svc',
    production: { version: 'v1.8.2', status: 'healthy' },
    staging: { version: 'v1.8.2', status: 'healthy' },
    development: { version: 'v1.9.0-rc1', status: 'warning' },
  },
  {
    name: 'payment-processor',
    shortName: 'payments',
    production: { version: 'v3.2.0', status: 'healthy' },
    staging: { version: 'v3.1.5', status: 'outdated' },
    development: { version: 'v3.3.0-beta', status: 'healthy' },
  },
  {
    name: 'notification-service',
    shortName: 'notify',
    production: { version: 'v2.1.0', status: 'healthy' },
    staging: { version: 'v2.1.0', status: 'healthy' },
    development: { version: 'v2.1.0', status: 'healthy' },
  },
]

function StatusIcon({ status, className = '' }: { status: string; className?: string }) {
  switch (status) {
    case 'healthy':
      return <Check className={`text-green-500 ${className}`} />
    case 'warning':
      return <AlertCircle className={`text-yellow-500 ${className}`} />
    case 'outdated':
      return <X className={`text-red-500 ${className}`} />
    default:
      return <Check className={`text-green-500 ${className}`} />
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
            className="relative"
          >
            {/* Blur glow behind card */}
            <div className="absolute inset-0 rounded-xl bg-gradient-to-br from-primary/30 to-purple-500/30 blur-xl" />
            <div className="glow relative overflow-hidden rounded-xl border border-border/50 bg-card/80 shadow-2xl backdrop-blur-sm">
              {/* Header */}
              <div className="flex items-center justify-between border-b border-border bg-muted/50 px-3 py-2 sm:px-4 sm:py-3">
                <span className="text-xs font-medium sm:text-sm">Deployment Comparison</span>
                <div className="flex gap-1 sm:gap-2">
                  {clusters.map((cluster) => (
                    <div
                      key={cluster.name}
                      className="flex items-center gap-1 rounded-full bg-background px-1.5 py-0.5 text-[10px] sm:gap-1.5 sm:px-2 sm:py-1 sm:text-xs"
                    >
                      <div className={`h-1.5 w-1.5 rounded-full sm:h-2 sm:w-2 ${cluster.color}`} />
                      <span className="capitalize sm:hidden">{cluster.name}</span>
                      <span className="hidden capitalize sm:inline">{cluster.fullName}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Table */}
              <div className="overflow-hidden">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border bg-muted/30">
                      <th className="px-2 py-2 text-left text-[10px] font-medium text-muted-foreground sm:px-4 sm:py-3 sm:text-sm">
                        Deployment
                      </th>
                      <th className="px-2 py-2 text-left text-[10px] font-medium text-muted-foreground sm:px-4 sm:py-3 sm:text-sm">
                        <span className="sm:hidden">Prod</span>
                        <span className="hidden sm:inline">Production</span>
                      </th>
                      <th className="px-2 py-2 text-left text-[10px] font-medium text-muted-foreground sm:px-4 sm:py-3 sm:text-sm">
                        <span className="sm:hidden">Stg</span>
                        <span className="hidden sm:inline">Staging</span>
                      </th>
                      <th className="hidden px-2 py-2 text-left text-[10px] font-medium text-muted-foreground sm:table-cell sm:px-4 sm:py-3 sm:text-sm">
                        Dev
                      </th>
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
                        className="border-b border-border/50 last:border-0"
                      >
                        <td className="px-2 py-2 sm:px-4 sm:py-3">
                          <span className="font-mono text-[10px] font-medium sm:hidden">
                            {deployment.shortName}
                          </span>
                          <span className="hidden font-mono text-sm font-medium sm:inline">
                            {deployment.name}
                          </span>
                        </td>
                        <td className="px-2 py-2 sm:px-4 sm:py-3">
                          <div className="flex items-center gap-1 sm:gap-2">
                            <StatusIcon status={deployment.production.status} className="h-3 w-3 sm:h-4 sm:w-4" />
                            <span className="font-mono text-[10px] sm:text-sm">
                              {deployment.production.version}
                            </span>
                          </div>
                        </td>
                        <td className="px-2 py-2 sm:px-4 sm:py-3">
                          <div className="flex items-center gap-1 sm:gap-2">
                            <StatusIcon status={deployment.staging.status} className="h-3 w-3 sm:h-4 sm:w-4" />
                            <span
                              className={`font-mono text-[10px] sm:text-sm ${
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
                        <td className="hidden px-2 py-2 sm:table-cell sm:px-4 sm:py-3">
                          <div className="flex items-center gap-2">
                            <StatusIcon status={deployment.development.status} className="h-4 w-4" />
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
              <div className="flex items-center justify-between border-t border-border bg-muted/30 px-2 py-1.5 sm:px-4 sm:py-2">
                <span className="text-[10px] text-muted-foreground sm:text-xs">
                  4 deployments
                </span>
                <span className="text-[10px] text-yellow-500 sm:text-xs">
                  2 differences
                </span>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
