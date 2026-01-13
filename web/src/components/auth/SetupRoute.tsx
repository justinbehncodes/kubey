import { Navigate } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import SetupPage from './SetupPage'

/**
 * Route wrapper that only shows SetupPage if setup is needed.
 * Redirects to /login if setup is already complete.
 * This prevents the setup page from flashing before redirect.
 */
export default function SetupRoute() {
  const { needsSetup, isLoading } = useAuth()

  // Show loading while checking setup status
  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="text-muted-foreground">Loading...</div>
      </div>
    )
  }

  // If setup is already complete, redirect to login
  if (!needsSetup) {
    return <Navigate to="/login" replace />
  }

  // Setup is needed, show the setup page
  return <SetupPage />
}
