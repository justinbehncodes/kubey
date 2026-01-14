'use client'

import { motion } from 'framer-motion'
import { Code2, TestTube2, Bell, LineChart, Shield, Globe } from 'lucide-react'

const personas = [
  {
    icon: Code2,
    title: 'Developers',
    description:
      'Check deployment status, tail logs, and debug issues without leaving your browser. No kubectl, no context switching.',
  },
  {
    icon: TestTube2,
    title: 'QA',
    description:
      'Verify which version is deployed to staging before testing. Compare configs between environments instantly.',
  },
  {
    icon: Bell,
    title: 'On-Call',
    description:
      'Quick access to cluster state during incidents. Share URLs with teammates for real-time collaboration.',
  },
  {
    icon: LineChart,
    title: 'Administrators',
    description:
      'Give your whole team visibility without managing kubeconfig files or cloud console access.',
  },
  {
    icon: Shield,
    title: 'Support',
    description:
      'Quickly look up deployment versions and pod health to help troubleshoot customer issues in real-time.',
  },
]

const highlights = [
  {
    icon: Globe,
    title: 'No Tooling Required',
    description: 'Team members access Kubey through a web browser. No kubectl installs, no CLI setup, no kubeconfig distribution.',
  },
  {
    icon: Shield,
    title: 'Deploy Behind Your Ingress',
    description: 'Run Kubey in your private Kubernetes cluster, behind your existing ingress. Keep everything internal to your network.',
  },
]

export function WhoItsFor() {
  return (
    <section className="relative py-20 sm:py-28">
      <div className="absolute inset-0 -z-10 bg-muted/30" />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center"
        >
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Built for <span className="gradient-text">everyone on your team</span>
          </h2>
          <p className="mx-auto mt-4 max-w-3xl text-lg text-muted-foreground">
            Deploy Kubey behind your private Kubernetes ingress or in your self-hosted environment.
            Anyone with an invite can access and verify their pods are functioning as expected—no
            tooling installation required.
          </p>
        </motion.div>

        {/* Highlight boxes */}
        <div className="mt-12 grid gap-6 sm:grid-cols-2">
          {highlights.map((highlight, idx) => (
            <motion.div
              key={highlight.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: idx * 0.1 }}
              className="rounded-xl border border-primary/20 bg-gradient-to-br from-primary/5 to-transparent p-6"
            >
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                  <highlight.icon className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold">{highlight.title}</h3>
                  <p className="mt-1 text-muted-foreground">{highlight.description}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Personas */}
        <div className="mt-16 grid gap-8 sm:grid-cols-2 lg:grid-cols-5">
          {personas.map((persona, idx) => (
            <motion.div
              key={persona.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: idx * 0.1 }}
              className="group text-center"
            >
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 transition-colors group-hover:bg-primary/20">
                <persona.icon className="h-8 w-8 text-primary" />
              </div>
              <h3 className="mt-6 text-lg font-semibold">{persona.title}</h3>
              <p className="mt-2 text-muted-foreground">{persona.description}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
