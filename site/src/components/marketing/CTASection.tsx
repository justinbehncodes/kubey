'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import Link from 'next/link'
import { ArrowRight, Github, MessageCircle } from 'lucide-react'

const installMethods = [
  {
    name: 'Docker',
    command: 'docker run -p 8080:8080 -v ~/.kube:/home/kubey/.kube jboocodes/kubey',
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

export function CTASection() {
  const [activeMethod, setActiveMethod] = useState(0)
  const [isPaused, setIsPaused] = useState(false)

  useEffect(() => {
    if (isPaused) return

    const interval = setInterval(() => {
      setActiveMethod((prev) => (prev + 1) % installMethods.length)
    }, 6000)
    return () => clearInterval(interval)
  }, [isPaused])

  const handleMethodClick = (idx: number) => {
    setActiveMethod(idx)
    setIsPaused(true)
    // Resume auto-rotation after 15 seconds of inactivity
    setTimeout(() => setIsPaused(false), 15000)
  }

  return (
    <section className="relative py-20 sm:py-28">
      {/* Background */}
      <div className="absolute inset-0 -z-10 overflow-hidden">
        <div className="gradient-bg absolute inset-0 opacity-10" />
        <div className="absolute left-1/2 top-1/2 h-[500px] w-[500px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/20 blur-3xl" />
      </div>

      <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
        >
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
            Ready to see your clusters
            <br />
            <span className="gradient-text">in a new way?</span>
          </h2>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground">
            Get started in 30 seconds. Free, open source, and self-hosted.
            Your data stays in your infrastructure.
          </p>
        </motion.div>

        {/* Rotating Install Command */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="mt-10"
        >
          {/* Method tabs */}
          <div className="mb-3 flex items-center justify-center gap-2">
            <span className="text-sm text-muted-foreground">Quick start with:</span>
            <div className="flex gap-1">
              {installMethods.map((method, idx) => (
                <button
                  key={method.name}
                  onClick={() => handleMethodClick(idx)}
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

          <div className="mx-auto max-w-2xl overflow-hidden rounded-lg border border-border bg-card/80 backdrop-blur">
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
          <p className="mt-3 text-sm text-muted-foreground">
            Then open{' '}
            <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">
              http://localhost:8080
            </code>
          </p>
        </motion.div>

        {/* CTA buttons */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row"
        >
          <Link
            href="/docs/quickstart"
            className="gradient-bg group inline-flex items-center gap-2 rounded-lg px-8 py-4 text-base font-medium text-white shadow-lg transition-all hover:opacity-90 hover:shadow-xl hover:shadow-primary/20"
          >
            Get Started
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
          <a
            href="https://github.com/justinbehncodes/kubey"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-8 py-4 text-base font-medium transition-all hover:border-primary/50 hover:bg-muted"
          >
            <Github className="h-5 w-5" />
            Star on GitHub
          </a>
          <a
            href="https://discord.gg/726QDBQv8s"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-8 py-4 text-base font-medium transition-all hover:border-primary/50 hover:bg-muted"
          >
            <MessageCircle className="h-5 w-5" />
            Join Discord
          </a>
        </motion.div>

        {/* Trust indicators */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="mt-12 flex flex-wrap items-center justify-center gap-6 text-sm text-muted-foreground"
        >
          <div className="flex items-center gap-2">
            <div className="h-2 w-2 rounded-full bg-green-500" />
            <span>Open Source (Apache 2.0)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="h-2 w-2 rounded-full bg-green-500" />
            <span>Self-Hosted</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="h-2 w-2 rounded-full bg-green-500" />
            <span>No Data Collection</span>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
