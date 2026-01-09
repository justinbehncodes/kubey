import { useEffect } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'

export default function AuthCallback() {
  const { provider } = useParams<{ provider: string }>()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { refreshUser } = useAuth()

  useEffect(() => {
    handleCallback()
  }, [])

  async function handleCallback() {
    const error = searchParams.get('error')

    if (error) {
      // Redirect to login with error
      navigate(`/login?error=${error}`, { replace: true })
      return
    }

    // The OAuth callback should have already set cookies via the backend redirect
    // We just need to refresh the user state
    try {
      await refreshUser()
      navigate('/home', { replace: true })
    } catch {
      navigate('/login?error=callback_failed', { replace: true })
    }
  }

  return (
    <div className="flex h-screen items-center justify-center">
      <div className="text-center">
        <div className="mb-4 text-lg">Completing sign in with {provider}...</div>
        <div className="text-sm text-muted-foreground">Please wait</div>
      </div>
    </div>
  )
}
