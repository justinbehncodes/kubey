'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { ChevronRight } from 'lucide-react'

interface NavChild {
  title: string
  href: string
}

interface NavItem {
  title: string
  href: string
  children?: NavChild[]
}

interface NavSection {
  title: string
  items: NavItem[]
}

const navigation: NavSection[] = [
  {
    title: 'Getting Started',
    items: [
      {
        title: 'Quickstart',
        href: '/docs/quickstart',
        children: [
          { title: 'Prerequisites', href: '/docs/quickstart#prerequisites' },
          { title: 'Run with Docker', href: '/docs/quickstart#run-with-docker' },
          { title: 'Access Dashboard', href: '/docs/quickstart#access-the-dashboard' },
        ],
      },
      {
        title: 'Installation',
        href: '/docs/installation',
        children: [
          { title: 'Docker', href: '/docs/installation#docker' },
          { title: 'Docker Compose', href: '/docs/installation#docker-compose' },
          { title: 'Kubernetes', href: '/docs/installation#kubernetes' },
          { title: 'Helm Chart', href: '/docs/installation#helm-chart' },
          { title: 'Multiple Clusters', href: '/docs/installation#multiple-clusters' },
        ],
      },
      {
        title: 'Configuration',
        href: '/docs/configuration',
        children: [
          { title: 'Environment Variables', href: '/docs/configuration#environment-variables' },
          { title: 'Authentication Modes', href: '/docs/configuration#authentication-modes' },
          { title: 'OAuth Configuration', href: '/docs/configuration#oauth-configuration' },
          { title: 'Licensing', href: '/docs/configuration#licensing' },
          { title: 'Admin Settings', href: '/docs/configuration#admin-settings' },
        ],
      },
    ],
  },
  {
    title: 'Security',
    items: [
      {
        title: 'OAuth Setup',
        href: '/docs/oauth',
        children: [
          { title: 'GitHub OAuth', href: '/docs/oauth#github-oauth' },
          { title: 'Google OAuth', href: '/docs/oauth#google-oauth' },
          { title: 'Domain Restrictions', href: '/docs/oauth#domain-restrictions' },
          { title: 'First-Time Setup', href: '/docs/oauth#first-time-setup' },
        ],
      },
      {
        title: 'Read-Only Access',
        href: '/docs/read-only-access',
        children: [
          { title: 'Quick Setup Script', href: '/docs/read-only-access#quick-setup-script' },
          { title: 'Manual Setup', href: '/docs/read-only-access#manual-setup' },
          { title: 'Generate Kubeconfig', href: '/docs/read-only-access#generate-kubeconfig' },
          { title: 'Cloud Providers', href: '/docs/read-only-access#cloud-provider-clusters' },
          { title: 'Best Practices', href: '/docs/read-only-access#best-practices' },
        ],
      },
      {
        title: 'Network Security',
        href: '/docs/network-security',
        children: [
          { title: 'Deployment Scenarios', href: '/docs/network-security#deployment-scenarios' },
          { title: 'Internal Network', href: '/docs/network-security#internal-network-deployment' },
          { title: 'Public Exposure', href: '/docs/network-security#expose-publicly' },
          { title: 'Security Checklist', href: '/docs/network-security#security-checklist' },
        ],
      },
    ],
  },
  {
    title: 'Reference',
    items: [
      {
        title: 'API Reference',
        href: '/docs/api',
        children: [
          { title: 'Authentication', href: '/docs/api#authentication' },
          { title: 'Endpoints', href: '/docs/api#endpoints' },
          { title: 'Error Responses', href: '/docs/api#error-responses' },
        ],
      },
    ],
  },
]

export function Sidebar() {
  const pathname = usePathname()

  return (
    <nav className="w-64 shrink-0">
      <div className="sticky top-20 space-y-8">
        {navigation.map((section) => (
          <div key={section.title}>
            <h4 className="mb-2 text-sm font-semibold">{section.title}</h4>
            <ul className="space-y-1">
              {section.items.map((item) => {
                const isActive = pathname === item.href || pathname.startsWith(item.href + '#')
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className={cn(
                        'flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors',
                        isActive
                          ? 'bg-primary/10 font-medium text-primary'
                          : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                      )}
                    >
                      <ChevronRight
                        className={cn(
                          'h-3 w-3 transition-transform',
                          isActive && 'rotate-90'
                        )}
                      />
                      {item.title}
                    </Link>
                    {item.children && isActive && (
                      <ul className="ml-6 mt-1 space-y-1 border-l border-border pl-3">
                        {item.children.map((child) => (
                          <li key={child.href}>
                            <Link
                              href={child.href}
                              className="block py-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
                            >
                              {child.title}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </div>
    </nav>
  )
}
