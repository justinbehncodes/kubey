'use client'

import { motion } from 'framer-motion'
import {
  GitCompare,
  Monitor,
  Users,
  Shield,
  FileText,
  Zap,
  Box,
  Globe,
  Key,
} from 'lucide-react'

const features = [
  {
    icon: GitCompare,
    title: 'Cross-Cluster Comparison',
    description:
      'Compare deployments across production, staging, and dev. Instantly spot version differences and configuration drift.',
    span: 2,
  },
  {
    icon: Box,
    title: 'Kubernetes Native',
    description:
      'Built specifically for Kubernetes. Understands pods, deployments, services, and namespaces out of the box.',
    badge: 'Native',
  },
  {
    icon: Zap,
    title: 'Helm Support',
    description:
      'Deploy with Helm charts. Quick setup with sensible defaults and full customization options.',
    badge: 'Helm',
  },
  {
    icon: Monitor,
    title: 'Real-Time Monitoring',
    description:
      'View pods, deployments, services, and nodes with live status updates. No refresh needed.',
  },
  {
    icon: FileText,
    title: 'Pod Log Streaming',
    description:
      'Stream logs from any pod in real-time. Search, filter, and troubleshoot without switching contexts.',
  },
  {
    icon: Key,
    title: 'OAuth Authentication',
    description:
      'GitHub and Google OAuth integration. Enterprise SSO available. Secure access for your entire team.',
    badge: 'Pro',
  },
  {
    icon: Users,
    title: 'Team Access',
    description:
      'Invite team members, manage roles, and control who can access which clusters.',
  },
  {
    icon: Shield,
    title: 'Self-Hosted Security',
    description:
      'Your data never leaves your infrastructure. Deploy behind your private ingress or on-prem.',
  },
  {
    icon: Globe,
    title: 'Web-Based Access',
    description:
      'Share a URL with anyone who needs access. No kubectl installs, no kubeconfig sharing required.',
  },
]

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
}

const item = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0 },
}

export function FeatureGrid() {
  return (
    <section className="relative py-20 sm:py-28">
      {/* Background */}
      <div className="absolute inset-0 -z-10 bg-muted/30" />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center"
        >
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Everything you need to manage
            <br />
            <span className="gradient-text">multiple Kubernetes clusters</span>
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">
            Kubernetes native. Built for teams who need visibility without complexity.
            Self-hosted, open source, and designed for real-world workflows.
          </p>
        </motion.div>

        {/* Tech Stack Badges */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="mt-8 flex flex-wrap items-center justify-center gap-3"
        >
          {['Go', 'React', 'TypeScript', 'Kubernetes API', 'Helm'].map((tech) => (
            <span
              key={tech}
              className="rounded-full border border-border bg-card px-3 py-1 text-sm text-muted-foreground"
            >
              {tech}
            </span>
          ))}
        </motion.div>

        {/* Feature Grid */}
        <motion.div
          variants={container}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true }}
          className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
        >
          {features.map((feature) => (
            <motion.div
              key={feature.title}
              variants={item}
              className={`group relative rounded-xl border border-border bg-card p-6 transition-all hover:border-primary/50 hover:shadow-lg ${
                feature.span === 2 ? 'sm:col-span-2 lg:col-span-1' : ''
              }`}
            >
              {feature.badge && (
                <span className="absolute right-4 top-4 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                  {feature.badge}
                </span>
              )}
              <div className="inline-flex rounded-lg bg-primary/10 p-3 text-primary">
                <feature.icon className="h-6 w-6" />
              </div>
              <h3 className="mt-4 text-lg font-semibold">{feature.title}</h3>
              <p className="mt-2 text-muted-foreground">{feature.description}</p>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  )
}
