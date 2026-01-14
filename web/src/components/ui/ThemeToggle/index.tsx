import { Moon, Sun } from 'lucide-react'
import { useTheme } from '../../theme-provider'
import { useEffect, useState } from 'react'
import { useKeydownShortcut } from '@/hooks/useKeydownShortcut'

export default function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)
  const [systemIsDark, setSystemIsDark] = useState(false)

  useEffect(() => {
    setMounted(true)
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
    setSystemIsDark(mediaQuery.matches)

    const handleChange = (e: MediaQueryListEvent) => {
      setSystemIsDark(e.matches)
    }

    mediaQuery.addEventListener('change', handleChange)
    return () => mediaQuery.removeEventListener('change', handleChange)
  }, [])

  const toggleTheme = () => {
    if (theme === 'light') {
      setTheme('dark')
    } else if (theme === 'dark') {
      setTheme('light')
    } else {
      // If system, switch to light first
      setTheme('light')
    }
  }

  useKeydownShortcut(
    { key: 't', ctrl: false, alt: false, shift: false, meta: false },
    toggleTheme,
    'Toggle Theme',
    'Switch between light and dark mode'
  )

  const getIcon = () => {
    // Show sun/moon based on actual theme (including system preference)
    if (theme === 'light') {
      return <Sun className="h-4 w-4 text-foreground" />
    } else if (theme === 'dark') {
      return <Moon className="h-4 w-4 text-foreground" />
    } else {
      // For system theme, show icon based on actual system preference
      return systemIsDark ? (
        <Moon className="h-4 w-4 text-foreground" />
      ) : (
        <Sun className="h-4 w-4 text-foreground" />
      )
    }
  }

  const getThemeLabel = () => {
    if (theme === 'light') return 'Light'
    if (theme === 'dark') return 'Dark'
    return `System (${systemIsDark ? 'Dark' : 'Light'})`
  }

  // Prevent hydration mismatch
  if (!mounted) {
    return (
      <button
        className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 h-8 w-8"
      >
        <div className="h-8 w-8 rounded-md border border-border flex items-center justify-center">
          <Sun className="h-4 w-4 text-foreground" />
        </div>
      </button>
    )
  }

  return (
    <button
      onClick={toggleTheme}
      className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 h-8 w-8"
      title={`Current theme: ${getThemeLabel()}. Click to toggle.`}
    >
      <div className="h-8 w-8 rounded-md border border-border flex items-center justify-center hover:bg-muted cursor-pointer transition-colors">
        {getIcon()}
      </div>
      <span className="sr-only">Toggle theme</span>
    </button>
  )
}
