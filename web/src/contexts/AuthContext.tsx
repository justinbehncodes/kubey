import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { AuthMode, AuthState } from '@/types/auth'
import * as authService from '@/services/auth/authService'

interface AuthContextValue extends AuthState {
  login: (provider: 'github' | 'google') => void
  logout: () => Promise<void>
  refreshUser: () => Promise<void>
  needsSetup: boolean
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

interface AuthProviderProps {
  children: ReactNode
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [state, setState] = useState<AuthState>({
    user: null,
    isAuthenticated: false,
    isLoading: true,
    mode: 'single',
  })
  const [needsSetup, setNeedsSetup] = useState(false)

  useEffect(() => {
    initAuth()
  }, [])

  async function initAuth() {
    try {
      // First, get the auth mode
      const modeResponse = await authService.getAuthMode()
      const mode: AuthMode = modeResponse.mode

      // Check if initial setup is needed
      if (modeResponse.needsSetup) {
        setNeedsSetup(true)
        setState({
          user: null,
          isAuthenticated: false,
          isLoading: false,
          mode,
        })
        return
      }

      if (mode === 'single') {
        // Single-user mode: auto-authenticate as local user
        try {
          const user = await authService.getCurrentUser()
          setState({
            user,
            isAuthenticated: true,
            isLoading: false,
            mode: 'single',
          })
        } catch {
          // Even in single-user mode, we might not have a user yet
          setState({
            user: { id: 'local', name: 'Local User', email: '', provider: 'local', role: 'admin', isEnabled: true },
            isAuthenticated: true,
            isLoading: false,
            mode: 'single',
          })
        }
      } else {
        // Multi-user mode: try to get current user (cookies are HttpOnly so we can't check them)
        try {
          const user = await authService.getCurrentUser()
          setState({
            user,
            isAuthenticated: true,
            isLoading: false,
            mode,
          })
          return
        } catch {
          // No valid session - fall through to unauthenticated state
        }

        // No session
        setState({
          user: null,
          isAuthenticated: false,
          isLoading: false,
          mode,
        })
      }
    } catch (error) {
      console.error('Failed to initialize auth:', error)
      setState({
        user: null,
        isAuthenticated: false,
        isLoading: false,
        mode: 'single',
      })
    }
  }

  function login(provider: 'github' | 'google') {
    const url = provider === 'github'
      ? authService.getGitHubLoginUrl()
      : authService.getGoogleLoginUrl()
    window.location.href = url
  }

  async function logout() {
    try {
      await authService.logout()
    } catch (error) {
      console.error('Logout failed:', error)
    }
    setState(prev => ({
      ...prev,
      user: null,
      isAuthenticated: false,
    }))
    // In multi-user mode, redirect to login
    if (state.mode === 'multi') {
      window.location.href = '/login'
    }
  }

  async function refreshUser() {
    try {
      const user = await authService.getCurrentUser()
      setState(prev => ({
        ...prev,
        user,
        isAuthenticated: true,
      }))
    } catch {
      setState(prev => ({
        ...prev,
        user: null,
        isAuthenticated: false,
      }))
    }
  }

  return (
    <AuthContext.Provider value={{ ...state, login, logout, refreshUser, needsSetup }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
