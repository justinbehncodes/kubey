import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { getAuthMode } from '@/services/auth/authService'
import { Button } from '@/components/ui/button'
import { Github } from 'lucide-react'

export default function LoginPage() {
  const { isAuthenticated, isLoading, mode, login } = useAuth()
  const [providers, setProviders] = useState<{ github: boolean; google: boolean }>({
    github: false,
    google: false,
  })
  const [error, setError] = useState<string | null>(null)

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
    })
  }, [])

  // If in single-user mode or already authenticated, redirect to home
  if (mode === 'single' || isAuthenticated) {
    return <Navigate to="/home" replace />
  }

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="text-muted-foreground">Loading...</div>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="w-full max-w-md space-y-8 rounded-lg border bg-card p-8 shadow-lg">
        <div className="text-center">
          <h1 className="text-3xl font-bold tracking-tight">Kubey</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Sign in to manage your Kubernetes clusters
          </p>
        </div>

        {error && (
          <div className="rounded-md bg-destructive/10 p-4 text-sm text-destructive">
            {error}
          </div>
        )}

        <div className="space-y-4">
          {providers.github && (
            <Button
              variant="outline"
              className="w-full"
              onClick={() => login('github')}
            >
              <Github className="mr-2 h-5 w-5" />
              Continue with GitHub
            </Button>
          )}

          {providers.google && (
            <Button
              variant="outline"
              className="w-full"
              onClick={() => login('google')}
            >
              <GoogleIcon className="mr-2 h-5 w-5" />
              Continue with Google
            </Button>
          )}

          {!providers.github && !providers.google && (
            <p className="text-center text-sm text-muted-foreground">
              No authentication providers configured.
              Please contact your administrator.
            </p>
          )}
        </div>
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
