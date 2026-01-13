import { useEffect, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { getAuthMode, loginWithPassword } from '@/services/auth/authService'
import { Button } from '@/components/ui/button'
import { Github, Mail, Eye, EyeOff, Sun, Moon } from 'lucide-react'
import { useTheme } from 'next-themes'

export default function LoginPage() {
  const navigate = useNavigate()
  const { isAuthenticated, isLoading, mode, login, refreshUser, needsSetup } = useAuth()
  const { theme, setTheme } = useTheme()
  const [providers, setProviders] = useState<{ github: boolean; google: boolean }>({
    github: false,
    google: false,
  })
  const [providersLoaded, setProvidersLoaded] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showLocalLogin, setShowLocalLogin] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    // Check for error in URL params
    const params = new URLSearchParams(window.location.search)
    const errorParam = params.get('error')
    if (errorParam) {
      setError(getErrorMessage(errorParam))
    }

    // Get available providers
    getAuthMode().then(response => {
      setProviders({
        github: response.enabledGitHub ?? false,
        google: response.enabledGoogle ?? false,
      })
      setProvidersLoaded(true)
    })
  }, [])

  // If setup is needed and NO OAuth providers are available, redirect to setup page
  // When OAuth is available, users can sign in directly and first user becomes admin
  const hasOAuthConfigured = providers.github || providers.google
  if (needsSetup && providersLoaded && !hasOAuthConfigured) {
    return <Navigate to="/setup" replace />
  }

  // If in single-user mode or already authenticated, redirect to home
  if (mode === 'single' || isAuthenticated) {
    return <Navigate to="/home" replace />
  }

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="text-muted-foreground">Loading...</div>
      </div>
    )
  }

  const handleLocalLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setIsSubmitting(true)

    try {
      await loginWithPassword(email, password)
      await refreshUser()
      navigate('/home')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed')
    } finally {
      setIsSubmitting(false)
    }
  }

  const hasOAuthProviders = providers.github || providers.google

  const toggleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark')
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-background">
      {/* Theme toggle */}
      <button
        onClick={toggleTheme}
        className="absolute right-4 top-4 rounded-md p-2 text-muted-foreground hover:bg-muted hover:text-foreground"
        title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
      >
        {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
      </button>

      <div className="w-full max-w-md space-y-8 rounded-lg border border-border bg-card p-8 shadow-lg">
        <div className="text-center">
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Kubey</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Sign in to manage your Kubernetes clusters
          </p>
        </div>

        {error && (
          <div className="rounded-md bg-destructive/10 p-4 text-sm text-destructive">
            {error}
          </div>
        )}

        {!showLocalLogin ? (
          <div className="space-y-4">
            {providers.github && (
              <Button
                variant="outline"
                className="w-full border-border text-foreground hover:bg-muted"
                onClick={() => login('github')}
              >
                <Github className="mr-2 h-5 w-5" />
                Continue with GitHub
              </Button>
            )}

            {providers.google && (
              <Button
                variant="outline"
                className="w-full border-border text-foreground hover:bg-muted"
                onClick={() => login('google')}
              >
                <GoogleIcon className="mr-2 h-5 w-5" />
                Continue with Google
              </Button>
            )}

            {hasOAuthProviders && (
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-card px-2 text-muted-foreground">Or</span>
                </div>
              </div>
            )}

            <Button
              variant="outline"
              className="w-full border-border text-foreground hover:bg-muted"
              onClick={() => setShowLocalLogin(true)}
            >
              <Mail className="mr-2 h-5 w-5" />
              Sign in with Email
            </Button>
          </div>
        ) : (
          <form onSubmit={handleLocalLogin} className="space-y-4">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-foreground">
                Email
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-foreground">
                Password
              </label>
              <div className="relative mt-1">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  required
                  minLength={6}
                  className="w-full rounded-md border border-border bg-background px-3 py-2 pr-10 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? 'Signing in...' : 'Sign in'}
            </Button>

            <Button
              type="button"
              variant="ghost"
              className="w-full text-foreground"
              onClick={() => {
                setShowLocalLogin(false)
                setError(null)
              }}
            >
              Back to other options
            </Button>
          </form>
        )}

        <p className="text-center text-xs text-muted-foreground">
          Need an account?{' '}
          <a
            href="mailto:admin@example.com?subject=Kubey%20Account%20Request"
            className="text-primary underline hover:no-underline"
          >
            Contact your administrator
          </a>
        </p>
      </div>
    </div>
  )
}

function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
    </svg>
  )
}

function getErrorMessage(error: string): string {
  switch (error) {
    case 'access_denied':
      return 'Access was denied. Please try again.'
    case 'invalid_request':
      return 'Invalid request. Please try again.'
    default:
      return 'An error occurred during authentication. Please try again.'
  }
}
