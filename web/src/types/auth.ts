export interface User {
  id: string
  email: string
  name: string
  avatarUrl?: string
  provider: 'github' | 'google' | 'local'
}

export interface AuthState {
  user: User | null
  isAuthenticated: boolean
  isLoading: boolean
  mode: AuthMode
}

export type AuthMode = 'single' | 'multi'

export interface AuthModeResponse {
  mode: AuthMode
  providers?: string[]
  enabledGitHub?: boolean
  enabledGoogle?: boolean
}

export interface AuthTokens {
  accessToken: string
  expiresAt: string
}
