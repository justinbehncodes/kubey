const API_BASE = '/api/admin'

export interface AdminUser {
  id: string
  email: string
  name: string
  avatarUrl?: string
  provider: string
  role: 'admin' | 'user'
  isEnabled: boolean
  createdAt: string
  lastLogin?: string
}

export interface AdminCluster {
  id: string
  name: string
  userId: string
  contexts: string[]
  isActive: boolean
  isShared: boolean
  addedBy?: string
  createdAt: string
}

export interface AdminStats {
  totalUsers: number
  adminUsers: number
}

export async function getAdminStats(): Promise<AdminStats> {
  const response = await fetch(`${API_BASE}/stats`, {
    credentials: 'include',
  })
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Failed to get stats' }))
    throw new Error(error.error || 'Failed to get stats')
  }
  const data = await response.json()
  return data.stats
}

export async function listUsers(): Promise<AdminUser[]> {
  const response = await fetch(`${API_BASE}/users`, {
    credentials: 'include',
  })
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Failed to list users' }))
    throw new Error(error.error || 'Failed to list users')
  }
  const data = await response.json()
  return data.users
}

export interface CreateUserRequest {
  email: string
  name: string
  password: string
  role: 'admin' | 'user'
}

export async function createUser(request: CreateUserRequest): Promise<AdminUser> {
  const response = await fetch(`${API_BASE}/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(request),
  })
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Failed to create user' }))
    throw new Error(error.error || 'Failed to create user')
  }
  const data = await response.json()
  return data.user
}

export async function updateUser(
  userId: string,
  updates: { role?: 'admin' | 'user'; isEnabled?: boolean }
): Promise<AdminUser> {
  const response = await fetch(`${API_BASE}/users/${userId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(updates),
  })
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Failed to update user' }))
    throw new Error(error.error || 'Failed to update user')
  }
  const data = await response.json()
  return data.user
}

export async function deleteUser(userId: string): Promise<void> {
  const response = await fetch(`${API_BASE}/users/${userId}`, {
    method: 'DELETE',
    credentials: 'include',
  })
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Failed to delete user' }))
    throw new Error(error.error || 'Failed to delete user')
  }
}

export async function listClusters(): Promise<AdminCluster[]> {
  const response = await fetch(`${API_BASE}/clusters`, {
    credentials: 'include',
  })
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Failed to list clusters' }))
    throw new Error(error.error || 'Failed to list clusters')
  }
  const data = await response.json()
  return data.clusters
}

export async function updateCluster(
  clusterId: string,
  updates: { isShared?: boolean; isActive?: boolean }
): Promise<AdminCluster> {
  const response = await fetch(`${API_BASE}/clusters/${clusterId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(updates),
  })
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Failed to update cluster' }))
    throw new Error(error.error || 'Failed to update cluster')
  }
  const data = await response.json()
  return data.cluster
}

export async function deleteCluster(clusterId: string): Promise<void> {
  const response = await fetch(`${API_BASE}/clusters/${clusterId}`, {
    method: 'DELETE',
    credentials: 'include',
  })
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Failed to delete cluster' }))
    throw new Error(error.error || 'Failed to delete cluster')
  }
}

// Settings types and API

export interface AdminSettings {
  allowedDomains: string[]
  inviteOnly: boolean
}

export async function getSettings(): Promise<AdminSettings> {
  const response = await fetch(`${API_BASE}/settings`, {
    credentials: 'include',
  })
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Failed to get settings' }))
    throw new Error(error.error || 'Failed to get settings')
  }
  const data = await response.json()
  return data.settings
}

export async function updateSettings(
  updates: { allowedDomains?: string[]; inviteOnly?: boolean }
): Promise<AdminSettings> {
  const response = await fetch(`${API_BASE}/settings`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(updates),
  })
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Failed to update settings' }))
    throw new Error(error.error || 'Failed to update settings')
  }
  const data = await response.json()
  return data.settings
}
