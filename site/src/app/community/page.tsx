'use client'

import { motion } from 'framer-motion'
import { Github, MessageCircle, Coffee, BookOpen, Bug, Lightbulb, Twitter } from 'lucide-react'

const links = [
  {
    icon: MessageCircle,
    title: 'Discord',
    description: 'Join our community for support, discussions, and announcements.',
    href: 'https://discord.gg/726QDBQv8s',
    color: 'bg-indigo-500',
    cta: 'Join Discord',
  },
  {
    icon: Github,
    title: 'GitHub',
    description: 'Star the repo, report issues, and contribute to the project.',
    href: 'https://github.com/justinbehncodes/kubey',
    color: 'bg-gray-800 dark:bg-gray-700',
    cta: 'View on GitHub',
  },
  {
    icon: Twitter,
    title: 'X (Twitter)',
    description: 'Follow us for updates, tips, and Kubernetes insights.',
    href: 'https://x.com/kubeyapp',
    color: 'bg-black dark:bg-gray-800',
    cta: 'Follow on X',
  },
  {
    icon: Coffee,
    title: 'Buy Me a Coffee',
    description: 'Support the development of Kubey with a coffee.',
    href: 'https://buymeacoffee.com/kubey',
    color: 'bg-[#FFDD00]',
    cta: 'Buy a Coffee',
    textColor: 'text-black',
  },
]

const contributeLinks = [
  {
    icon: Bug,
    title: 'Report a Bug',
    description: 'Found something wrong? Let us know on GitHub.',
    href: 'https://github.com/justinbehncodes/kubey/issues/new?template=bug_report.md',
  },
  {
    icon: Lightbulb,
    title: 'Request a Feature',
    description: "Have an idea? We'd love to hear it.",
    href: 'https://github.com/justinbehncodes/kubey/issues/new?template=feature_request.md',
  },
  {
    icon: BookOpen,
    title: 'Contribute Code',
    description: 'Read our contributing guide to get started.',
    href: 'https://github.com/justinbehncodes/kubey/blob/main/CONTRIBUTING.md',
  },
]

export default function CommunityPage() {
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
            <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
              Join the <span className="gradient-text">Kubey community</span>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground">
              Connect with other Kubernetes operators, get help, share feedback,
              and stay updated on new features.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Community links */}
      <section className="pb-20 sm:pb-28">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {links.map((link, idx) => (
              <motion.a
                key={link.title}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: idx * 0.1 }}
                className="group rounded-2xl border border-border bg-card p-6 transition-all hover:border-primary/50 hover:shadow-lg"
              >
                <div
                  className={`inline-flex rounded-lg p-3 ${link.color} ${
                    link.textColor || 'text-white'
                  }`}
                >
                  <link.icon className="h-6 w-6" />
                </div>
                <h2 className="mt-4 text-xl font-bold">{link.title}</h2>
                <p className="mt-2 text-muted-foreground">{link.description}</p>
                <div className="mt-4 inline-flex items-center gap-2 font-medium text-primary">
                  {link.cta}
                  <span className="transition-transform group-hover:translate-x-1">→</span>
                </div>
              </motion.a>
            ))}
          </div>
        </div>
      </section>

      {/* Contribute */}
      <section className="border-t border-border bg-muted/30 py-20 sm:py-28">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="text-center"
          >
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Contribute to Kubey
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">
              Kubey is open source and we welcome contributions of all kinds.
            </p>
          </motion.div>

          <div className="mt-12 grid gap-6 sm:grid-cols-3">
            {contributeLinks.map((link, idx) => (
              <motion.a
                key={link.title}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: idx * 0.1 }}
                className="group rounded-xl border border-border bg-card p-6 text-center transition-all hover:border-primary/50 hover:shadow-lg"
              >
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                  <link.icon className="h-6 w-6 text-primary" />
                </div>
                <h3 className="mt-4 font-semibold">{link.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">
                  {link.description}
                </p>
              </motion.a>
            ))}
          </div>
        </div>
      </section>

      {/* Stay updated */}
      <section className="py-20 sm:py-28">
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          >
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Stay updated
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-lg text-muted-foreground">
              Join our Discord to get notified about new releases,
              features, and announcements.
            </p>

            <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <a
                href="https://discord.gg/726QDBQv8s"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-500 px-6 py-3 font-medium text-white transition-all hover:bg-indigo-600"
              >
                <MessageCircle className="h-5 w-5" />
                Join Discord
              </a>
              <a
                href="https://github.com/justinbehncodes/kubey"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-6 py-3 font-medium transition-all hover:border-primary/50 hover:bg-muted"
              >
                <Github className="h-5 w-5" />
                Star on GitHub
              </a>
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  )
}
