import type { AuthModeResponse, User } from '@/types/auth'

const API_BASE = '/api'
const AUTH_BASE = '/auth'

export async function getAuthMode(): Promise<AuthModeResponse> {
  const response = await fetch(`${API_BASE}/mode`)
  if (!response.ok) {
    throw new Error('Failed to get auth mode')
  }
  return response.json()
}

export async function getCurrentUser(): Promise<User> {
  const response = await fetch(`${API_BASE}/me`, {
    credentials: 'include',
  })
  if (!response.ok) {
    throw new Error('Not authenticated')
  }
  return response.json()
}

export async function refreshToken(): Promise<{ accessToken: string; expiresAt: string }> {
  const response = await fetch(`${AUTH_BASE}/refresh`, {
    method: 'POST',
    credentials: 'include',
  })
  if (!response.ok) {
    throw new Error('Failed to refresh token')
  }
  return response.json()
}

export async function logout(): Promise<void> {
  await fetch(`${AUTH_BASE}/logout`, {
    method: 'POST',
    credentials: 'include',
  })
}

export interface LoginResponse {
  user: User
  accessToken: string
  expiresAt: string
}

export async function loginWithPassword(email: string, password: string): Promise<LoginResponse> {
  const response = await fetch(`${AUTH_BASE}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ email, password }),
  })
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Login failed' }))
    throw new Error(error.error || 'Login failed')
  }
  return response.json()
}

export function getGitHubLoginUrl(): string {
  return `${AUTH_BASE}/login/github`
}

export function getGoogleLoginUrl(): string {
  return `${AUTH_BASE}/login/google`
}

export interface SetupRequest {
  email: string
  name: string
  password: string
}

export async function setupFirstAdmin(data: SetupRequest): Promise<LoginResponse> {
  const response = await fetch(`${AUTH_BASE}/setup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(data),
  })
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Setup failed' }))
    throw new Error(error.error || 'Setup failed')
  }
  return response.json()
}
