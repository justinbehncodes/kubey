export interface User {
  id: string
  email: string
  name: string
  avatarUrl?: string
  provider: 'github' | 'google' | 'local'
  role: 'admin' | 'user'
  isEnabled: boolean
}

export interface AuthState {
  user: User | null
  isAuthenticated: boolean
  isLoading: boolean
  mode: AuthMode
}

export type AuthMode = 'single' | 'multi' | 'shared' | 'hybrid'

export interface AuthModeResponse {
  mode: AuthMode
  providers?: string[]
  enabledGitHub?: boolean
  enabledGoogle?: boolean
  needsSetup?: boolean
}

export interface AuthTokens {
  accessToken: string
  expiresAt: string
}
