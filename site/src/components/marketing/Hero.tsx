'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import Link from 'next/link'
import { ArrowRight, Github, Play } from 'lucide-react'

const installMethods = [
  {
    name: 'Docker',
    command: 'docker run -p 8080:8080 -v ~/.kube:/root/.kube kubey/kubey',
  },
  {
    name: 'Helm',
    command: 'helm install kubey kubey/kubey --namespace kubey --create-namespace',
  },
  {
    name: 'Docker Compose',
    command: 'docker compose up -d -f docker-compose.yml',
  },
]

const techStack = ['Go', 'React', 'TypeScript', 'Kubernetes API']

export function Hero() {
  const [activeMethod, setActiveMethod] = useState(0)

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveMethod((prev) => (prev + 1) % installMethods.length)
    }, 4000)
    return () => clearInterval(interval)
  }, [])

  return (
    <section className="relative overflow-hidden">
      {/* Background gradient */}
      <div className="absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-gradient-to-b from-primary/5 via-background to-background" />
        <div className="absolute left-1/2 top-0 -z-10 h-[600px] w-[600px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/10 blur-3xl" />
        <div className="absolute bottom-0 right-0 -z-10 h-[400px] w-[400px] translate-x-1/2 translate-y-1/2 rounded-full bg-purple-500/10 blur-3xl" />
      </div>

      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8 lg:py-32">
        <div className="text-center">
          {/* Badge */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <a
              href="https://github.com/justinbehncodes/kubey"
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex items-center gap-2 rounded-full border border-border bg-muted/50 px-4 py-1.5 text-sm transition-colors hover:border-primary/50 hover:bg-muted"
            >
              <span className="flex h-2 w-2">
                <span className="absolute inline-flex h-2 w-2 animate-ping rounded-full bg-primary opacity-75"></span>
                <span className="relative inline-flex h-2 w-2 rounded-full bg-primary"></span>
              </span>
              <span className="text-muted-foreground">Kubernetes Native • Open Source</span>
              <ArrowRight className="h-3 w-3 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
            </a>
          </motion.div>

          {/* Headline */}
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="mt-8 text-4xl font-bold tracking-tight sm:text-5xl md:text-6xl lg:text-7xl"
          >
            See all your Kubernetes
            <br />
            <span className="gradient-text">clusters in one place</span>
          </motion.h1>

          {/* Subheadline */}
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground sm:text-xl"
          >
            No kubectl required. Compare deployments across clusters, stream logs,
            share access with your team. Up and running in 30 seconds.
          </motion.p>

          {/* Tech Stack */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.25 }}
            className="mt-6 flex flex-wrap items-center justify-center gap-2"
          >
            <span className="text-sm text-muted-foreground">Built with:</span>
            {techStack.map((tech) => (
              <span
                key={tech}
                className="rounded-full border border-border bg-card px-2.5 py-0.5 text-xs font-medium text-muted-foreground"
              >
                {tech}
              </span>
            ))}
          </motion.div>

          {/* CTA Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row"
          >
            <Link
              href="/docs/quickstart"
              className="gradient-bg group inline-flex items-center gap-2 rounded-lg px-6 py-3 text-base font-medium text-white shadow-lg transition-all hover:opacity-90 hover:shadow-xl hover:shadow-primary/20"
            >
              Get Started
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
            <a
              href="https://github.com/justinbehncodes/kubey"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-6 py-3 text-base font-medium transition-all hover:border-primary/50 hover:bg-muted"
            >
              <Github className="h-5 w-5" />
              Star on GitHub
            </a>
          </motion.div>

          {/* Rotating Quick Install Command */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.4 }}
            className="mt-12"
          >
            {/* Method tabs */}
            <div className="mb-3 flex items-center justify-center gap-2">
              <span className="text-sm text-muted-foreground">Quick start with:</span>
              <div className="flex gap-1">
                {installMethods.map((method, idx) => (
                  <button
                    key={method.name}
                    onClick={() => setActiveMethod(idx)}
                    className={`rounded-full px-3 py-1 text-xs font-medium transition-all ${
                      activeMethod === idx
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted text-muted-foreground hover:bg-muted/80'
                    }`}
                  >
                    {method.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="mx-auto max-w-2xl overflow-hidden rounded-lg border border-border bg-card/50 backdrop-blur">
              <div className="flex items-center justify-between border-b border-border bg-muted/50 px-4 py-2">
                <div className="flex gap-1.5">
                  <div className="h-3 w-3 rounded-full bg-red-500/80"></div>
                  <div className="h-3 w-3 rounded-full bg-yellow-500/80"></div>
                  <div className="h-3 w-3 rounded-full bg-green-500/80"></div>
                </div>
                <span className="font-mono text-xs text-muted-foreground">Terminal</span>
              </div>
              <div className="relative h-14 overflow-hidden">
                <AnimatePresence mode="wait">
                  <motion.pre
                    key={activeMethod}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.2 }}
                    className="absolute inset-0 flex items-center overflow-x-auto p-4 text-left"
                  >
                    <code className="font-mono text-sm text-foreground">
                      <span className="text-muted-foreground">$</span>{' '}
                      <span className="text-primary">{installMethods[activeMethod].command.split(' ')[0]}</span>{' '}
                      {installMethods[activeMethod].command.split(' ').slice(1).join(' ')}
                    </code>
                  </motion.pre>
                </AnimatePresence>
              </div>
            </div>
          </motion.div>

          {/* Hero Image/GIF Placeholder */}
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.5 }}
            className="relative mt-16"
          >
            <div className="glow relative mx-auto aspect-video max-w-5xl overflow-hidden rounded-xl border border-border bg-card/50 shadow-2xl backdrop-blur">
              {/* Gradient overlay */}
              <div className="absolute inset-0 bg-gradient-to-t from-background/80 via-transparent to-transparent" />

              {/* Placeholder for GIF - replace with actual GIF */}
              <div className="flex h-full items-center justify-center bg-gradient-to-br from-muted to-muted/50 p-8">
                <div className="text-center">
                  <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
                    <Play className="h-8 w-8 text-primary" />
                  </div>
                  <p className="text-lg font-medium text-muted-foreground">
                    Dashboard Demo
                  </p>
                  <p className="mt-2 max-w-md text-sm text-muted-foreground/70">
                    Add GIF showing: Cluster selection → Compare view → Deployment diff
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground/50">
                    /public/images/dashboard-demo.gif
                  </p>
                </div>
              </div>
            </div>

            {/* Floating elements for visual interest */}
            <div className="absolute -left-4 top-1/4 hidden h-24 w-24 rounded-lg border border-border bg-card/80 p-4 shadow-lg backdrop-blur lg:block">
              <div className="text-xs font-medium text-muted-foreground">Clusters</div>
              <div className="mt-1 text-2xl font-bold">6</div>
              <div className="mt-1 text-xs text-green-500">All healthy</div>
            </div>

            <div className="absolute -right-4 top-1/3 hidden h-24 w-32 rounded-lg border border-border bg-card/80 p-4 shadow-lg backdrop-blur lg:block">
              <div className="text-xs font-medium text-muted-foreground">Deployments</div>
              <div className="mt-1 text-2xl font-bold">147</div>
              <div className="mt-1 text-xs text-primary">Across all clusters</div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
