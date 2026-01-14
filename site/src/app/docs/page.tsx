import Link from 'next/link'
import { ArrowRight, Rocket, Settings, Key, Code2 } from 'lucide-react'

const sections = [
  {
    icon: Rocket,
    title: 'Quickstart',
    description: 'Get Kubey running in under a minute with a single Docker command.',
    href: '/docs/quickstart',
  },
  {
    icon: Settings,
    title: 'Installation',
    description: 'Detailed installation guides for Docker, Docker Compose, Kubernetes, and Helm.',
    href: '/docs/installation',
  },
  {
    icon: Key,
    title: 'Configuration',
    description: 'Environment variables, auth modes, and advanced configuration options.',
    href: '/docs/configuration',
  },
  {
    icon: Code2,
    title: 'API Reference',
    description: 'Complete API documentation for integrating with Kubey.',
    href: '/docs/api',
  },
]

export default function DocsPage() {
  return (
    <div>
      <h1 className="text-4xl font-bold tracking-tight">Documentation</h1>
      <p className="mt-4 text-lg text-muted-foreground">
        Learn how to install, configure, and use Kubey to manage your Kubernetes clusters.
      </p>

      <div className="mt-10 grid gap-6 sm:grid-cols-2">
        {sections.map((section) => (
          <Link
            key={section.href}
            href={section.href}
            className="group rounded-xl border border-border bg-card p-6 transition-all hover:border-primary/50 hover:shadow-lg"
          >
            <div className="inline-flex rounded-lg bg-primary/10 p-3">
              <section.icon className="h-6 w-6 text-primary" />
            </div>
            <h2 className="mt-4 text-xl font-semibold">{section.title}</h2>
            <p className="mt-2 text-muted-foreground">{section.description}</p>
            <div className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-primary">
              Read more
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
