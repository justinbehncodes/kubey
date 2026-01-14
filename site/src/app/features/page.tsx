'use client'

import { motion } from 'framer-motion'
import Link from 'next/link'
import {
  GitCompare,
  Monitor,
  FileText,
  Users,
  Shield,
  Settings,
  ArrowRight,
  Check,
  Hexagon,
  Globe,
  Zap,
  Lightbulb,
} from 'lucide-react'
import { ComparisonTableDemo, MonitoringDemo, LogsDemo, AuthDemo, AdminDemo, SecurityDemo, InsightsDemo } from '@/components/features'

const features = [
  {
    id: 'comparison',
    icon: GitCompare,
    title: 'Cross-Cluster Deployment Comparison',
    subtitle: 'Compare across environments',
    description:
      'Compare deployments across production, staging, development, and any other clusters in your fleet. Instantly spot version differences, configuration drift, and outdated deployments.',
    benefits: [
      'Side-by-side comparison of any clusters',
      'Filter by namespace, deployment name, or version',
      'Highlight differences with visual indicators',
      'Real-time updates as deployments change',
      'Export comparisons for audits and compliance',
    ],
    gradient: 'from-blue-500 to-purple-500',
  },
  {
    id: 'insights',
    icon: Lightbulb,
    title: 'Cross-Cluster Insights',
    subtitle: 'Health overview at a glance',
    description:
      'Get a unified health overview across all your Kubernetes clusters. Instantly identify critical issues, questionable states, and healthy resources without switching between clusters.',
    benefits: [
      'Real-time health status across all clusters',
      'Critical and warning issue aggregation',
      'Expandable cluster-by-cluster breakdown',
      'Direct access to problematic pods and deployments',
      'Streaming updates via Server-Sent Events',
    ],
    gradient: 'from-amber-500 to-orange-500',
  },
  {
    id: 'monitoring',
    icon: Monitor,
    title: 'Real-Time Monitoring',
    subtitle: 'Live cluster visibility',
    description:
      'View the status of your pods, deployments, services, and nodes in real-time. No manual refresh needed. Get instant visibility into your Kubernetes infrastructure.',
    benefits: [
      'Live status updates for all resources',
      'Pod health, restarts, and resource usage',
      'Node capacity and utilization',
      'Deployment rollout status',
      'Service endpoints and selectors',
    ],
    gradient: 'from-green-500 to-teal-500',
  },
  {
    id: 'logs',
    icon: FileText,
    title: 'Pod Log Streaming',
    subtitle: 'Debug without kubectl',
    description:
      'Stream logs from any pod in real-time directly in your browser. Search and filter logs to quickly find what you need during debugging sessions.',
    benefits: [
      'Real-time log streaming',
      'Search and filter capabilities',
      'Multiple container support',
      'Previous container logs',
      'Download logs for offline analysis',
    ],
    gradient: 'from-orange-500 to-red-500',
  },
  {
    id: 'auth',
    icon: Users,
    title: 'Team Authentication',
    subtitle: 'Secure access for everyone',
    description:
      'OAuth integration with GitHub and Google. Invite team members, manage roles, and control who has access to which clusters. No more sharing kubeconfig files.',
    benefits: [
      'GitHub and Google OAuth',
      'Role-based access control (admin/user)',
      'Invite-only mode for controlled access',
      'Domain restrictions for enterprise',
      'Audit trail of user actions',
    ],
    gradient: 'from-violet-500 to-pink-500',
  },
  {
    id: 'admin',
    icon: Settings,
    title: 'Admin Panel',
    subtitle: 'Complete control',
    description:
      'Full admin interface to manage users, clusters, and application settings. Enable or disable users, share clusters across teams, and configure security settings.',
    benefits: [
      'User management and roles',
      'Cluster sharing between users',
      'Domain restrictions for sign-up',
      'Invite-only toggle',
      'Environment configuration',
    ],
    gradient: 'from-cyan-500 to-blue-500',
  },
  {
    id: 'security',
    icon: Shield,
    title: 'Self-Hosted Security',
    subtitle: 'Your data, your control',
    description:
      'Deploy Kubey in your own infrastructure. Your cluster data never leaves your network. No external dependencies, no data collection, no vendor lock-in.',
    benefits: [
      'Runs on your infrastructure',
      'No external API calls',
      'No data collection or telemetry',
      'Works in air-gapped environments',
      'Open source and auditable',
    ],
    gradient: 'from-emerald-500 to-green-500',
  },
]

export default function FeaturesPage() {
  return (
    <div className="min-h-screen">
      {/* Hero */}
      <section className="relative py-20 sm:py-28">
        <div className="absolute inset-0 -z-10 overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-b from-primary/5 via-background to-background" />
          <div className="absolute left-1/2 top-0 h-[600px] w-[600px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/10 blur-3xl" />
        </div>

        <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <h1 className="text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
              Everything you need for
              <br />
              <span className="gradient-text">multi-cluster visibility</span>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground">
              A complete toolkit for managing and monitoring Kubernetes clusters.
              Built for teams who need visibility without complexity.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Feature sections */}
      {features.map((feature, idx) => (
        <section
          key={feature.id}
          id={feature.id}
          className={`py-20 sm:py-28 ${idx % 2 === 1 ? 'bg-muted/30' : ''}`}
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div
              className={`grid gap-12 lg:grid-cols-2 lg:gap-16 ${
                idx % 2 === 1 ? 'lg:grid-flow-dense' : ''
              }`}
            >
              {/* Text side */}
              <motion.div
                initial={{ opacity: 0, x: idx % 2 === 0 ? -20 : 20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5 }}
                className={`flex flex-col justify-center ${
                  idx % 2 === 1 ? 'lg:col-start-2' : ''
                }`}
              >
                <div
                  className={`inline-flex w-fit rounded-lg bg-gradient-to-r p-3 ${feature.gradient}`}
                >
                  <feature.icon className="h-6 w-6 text-white" />
                </div>

                <div className="mt-4 text-sm font-medium text-primary">
                  {feature.subtitle}
                </div>

                <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
                  {feature.title}
                </h2>

                <p className="mt-4 text-lg text-muted-foreground">
                  {feature.description}
                </p>

                <ul className="mt-8 space-y-3">
                  {feature.benefits.map((benefit) => (
                    <li key={benefit} className="flex items-center gap-3">
                      <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10">
                        <Check className="h-4 w-4 text-primary" />
                      </div>
                      <span className="text-muted-foreground">{benefit}</span>
                    </li>
                  ))}
                </ul>
              </motion.div>

              {/* Visual side */}
              <motion.div
                initial={{ opacity: 0, x: idx % 2 === 0 ? 20 : -20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: 0.2 }}
                className={`relative overflow-hidden ${idx % 2 === 1 ? 'lg:col-start-1' : ''}`}
              >
                <div className="glow relative">
                  {feature.id === 'comparison' && <ComparisonTableDemo />}
                  {feature.id === 'insights' && <InsightsDemo />}
                  {feature.id === 'monitoring' && <MonitoringDemo />}
                  {feature.id === 'logs' && <LogsDemo />}
                  {feature.id === 'auth' && <AuthDemo />}
                  {feature.id === 'admin' && <AdminDemo />}
                  {feature.id === 'security' && <SecurityDemo />}
                </div>
              </motion.div>
            </div>
          </div>
        </section>
      ))}

      {/* Additional features grid */}
      <section className="py-20 sm:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="text-center"
          >
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              And much more...
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">
              Additional features that make Kubey the go-to solution for
              Kubernetes visibility.
            </p>
          </motion.div>

          <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: Globe,
                title: 'Web-Based Access',
                description:
                  'Share a URL with anyone who needs access. No installations required.',
              },
              {
                icon: Zap,
                title: 'Quick Setup',
                description:
                  'One Docker command to get started. Clusters auto-register from kubeconfig.',
              },
              {
                icon: Hexagon,
                title: 'Modern UI',
                description:
                  'Clean, responsive interface that works on desktop and mobile.',
              },
            ].map((item, idx) => (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: idx * 0.1 }}
                className="rounded-xl border border-border bg-card p-6 transition-all hover:border-primary/50 hover:shadow-lg"
              >
                <div className="inline-flex rounded-lg bg-primary/10 p-3">
                  <item.icon className="h-6 w-6 text-primary" />
                </div>
                <h3 className="mt-4 text-lg font-semibold">{item.title}</h3>
                <p className="mt-2 text-muted-foreground">{item.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="relative overflow-hidden py-20 sm:py-28">
        <div className="absolute inset-0 -z-10 bg-muted/30" />

        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          >
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Ready to get started?
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-lg text-muted-foreground">
              Deploy Kubey in 30 seconds and see all your clusters in one place.
            </p>

            <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <Link
                href="/docs/quickstart"
                className="gradient-bg group inline-flex items-center gap-2 rounded-lg px-8 py-4 text-base font-medium text-white shadow-lg transition-all hover:opacity-90"
              >
                Get Started
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
              <Link
                href="/docs"
                className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-8 py-4 text-base font-medium transition-all hover:border-primary/50 hover:bg-muted"
              >
                Read the Docs
              </Link>
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  )
}
