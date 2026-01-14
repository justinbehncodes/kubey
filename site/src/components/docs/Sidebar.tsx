'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { ChevronRight } from 'lucide-react'

const navigation = [
  {
    title: 'Getting Started',
    items: [
      { title: 'Quickstart', href: '/docs/quickstart' },
      { title: 'Installation', href: '/docs/installation' },
      { title: 'Configuration', href: '/docs/configuration' },
    ],
  },
  {
    title: 'Security',
    items: [
      { title: 'OAuth Setup', href: '/docs/oauth' },
      { title: 'Read-Only Access', href: '/docs/read-only-access' },
      { title: 'Network Security', href: '/docs/network-security' },
    ],
  },
  {
    title: 'Reference',
    items: [
      { title: 'API Reference', href: '/docs/api' },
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
                const isActive = pathname === item.href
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
