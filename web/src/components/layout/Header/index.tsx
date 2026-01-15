import { useEffect, useState } from 'react'
import { Hexagon, Home, GitCompare, Lightbulb } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import ThemeToggle from '../../ui/ThemeToggle'
import UserMenu from '../../ui/UserMenu'
import { cn } from '@/lib/utils'
import { getInsightsSummary } from '@/services/insights'

export default function Header() {
  const location = useLocation()
  const [issueCount, setIssueCount] = useState<number>(0)

  // Fetch insights count for badge
  useEffect(() => {
    const fetchInsights = async () => {
      try {
        const summary = await getInsightsSummary()
        setIssueCount(summary.totalIssues)
      } catch {
        // Silently fail - badge just won't show
      }
    }
    fetchInsights()
    // Refresh every 60 seconds
    const interval = setInterval(fetchInsights, 60000)
    return () => clearInterval(interval)
  }, [])

  const navItems = [
    { path: '/home', label: 'Home', icon: Home },
    { path: '/insights', label: 'Insights', icon: Lightbulb, badge: issueCount > 0 ? issueCount : undefined },
    { path: '/compare', label: 'Compare', icon: GitCompare }
  ]

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto flex h-16 max-w-7xl items-center justify-between px-2 sm:px-4">
        {/* Left side: Logo and Navigation */}
        <div className="flex items-center space-x-6">
          <div className="flex items-center space-x-2">
            <Hexagon className="h-8 w-8 text-foreground" />
            <h1 className="text-xl font-bold text-foreground">Kubey</h1>
          </div>

          {/* Navigation Links */}
          <nav className="hidden md:flex items-center space-x-1">
            {navItems.map((item) => {
              const isActive = location.pathname === item.path
              const Icon = item.icon

              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={cn(
                    'flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-accent text-accent-foreground'
                      : 'text-muted-foreground hover:bg-accent/50 hover:text-accent-foreground'
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                  {item.badge !== undefined && (
                    <span className="ml-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1.5 text-xs font-semibold text-white">
                      {item.badge > 99 ? '99+' : item.badge}
                    </span>
                  )}
                </Link>
              )
            })}
          </nav>
        </div>

        {/* Right side: Theme Toggle and User Menu */}
        <div className="flex items-center space-x-1 sm:space-x-2">
          <ThemeToggle />
          <UserMenu />
        </div>
      </div>
    </header>
  )
}