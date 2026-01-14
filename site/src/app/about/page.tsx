'use client'

import { motion } from 'framer-motion'
import Link from 'next/link'
import { Hexagon, ArrowRight } from 'lucide-react'

export default function AboutPage() {
  return (
    <div className="min-h-screen">
      {/* Hero */}
      <section className="relative overflow-hidden py-20 sm:py-28">
        <div className="absolute inset-0 -z-10">
          <div className="absolute inset-0 bg-gradient-to-b from-primary/5 via-background to-background" />
        </div>

        <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10">
              <Hexagon className="h-8 w-8 text-primary" />
            </div>
            <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
              About <span className="gradient-text">Kubey</span>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground">
              A multi-cluster Kubernetes dashboard built by DevOps engineers, for DevOps engineers.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Why Section */}
      <section className="pb-20 sm:pb-28">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Why We Built Kubey
            </h2>

            <div className="mt-8 space-y-6 text-lg text-muted-foreground">
              <p>
                Managing Kubernetes at scale is hard. As DevOps engineers, we found ourselves
                juggling dozens of clusters across multiple regions and environments—dev, staging,
                production, EU, US, APAC.
              </p>

              <p>
                Every time something went wrong, we were SSH-ing into machines, running kubectl
                commands across different contexts, and manually diffing deployment configurations
                between clusters. <em>&quot;Is the image tag the same in prod-eu as prod-us?&quot;</em> became a
                daily question.
              </p>

              <p>
                We built Kubey because we needed a single pane of glass. One place to see all
                our clusters, compare deployments side-by-side, and get the answers we needed
                without context-switching between terminals.
              </p>

              <p className="font-medium text-foreground">
                Kubey is the tool we wish we had years ago.
              </p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="border-t border-border bg-muted/30 py-20 sm:py-28">
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          >
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Ready to simplify your cluster management?
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-lg text-muted-foreground">
              Get started with Kubey in minutes. Free for up to 6 clusters.
            </p>

            <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <Link
                href="/docs/quickstart"
                className="gradient-bg inline-flex items-center gap-2 rounded-lg px-6 py-3 font-medium text-white transition-all hover:opacity-90"
              >
                Get Started
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/features"
                className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-6 py-3 font-medium transition-all hover:border-primary/50 hover:bg-muted"
              >
                View Features
              </Link>
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  )
}
