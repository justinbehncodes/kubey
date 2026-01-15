const API_BASE = '/api/license'

export interface LicenseInfo {
  tier: string
  maxClusters: number
  currentClusters: number
  features: string[]
  expiresAt?: string
  isValid: boolean
  message?: string
}

export async function getLicenseInfo(): Promise<LicenseInfo> {
  const response = await fetch(API_BASE, {
    credentials: 'include',
  })
  if (!response.ok) {
    throw new Error('Failed to get license info')
  }
  return response.json()
}

export interface FeatureStatus {
  tier: string
  features: Record<string, boolean>
}

export async function getFeatureStatus(): Promise<FeatureStatus> {
  const response = await fetch(`${API_BASE}/features`, {
    credentials: 'include',
  })
  if (!response.ok) {
    throw new Error('Failed to get feature status')
  }
  return response.json()
}

export async function checkFeature(feature: string): Promise<{ available: boolean; tier: string }> {
  const response = await fetch(`${API_BASE}/features/${feature}`, {
    credentials: 'include',
  })
  if (!response.ok) {
    throw new Error('Failed to check feature')
  }
  return response.json()
}

export async function updateLicenseKey(licenseKey: string): Promise<LicenseInfo> {
  const response = await fetch(API_BASE, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
    body: JSON.stringify({ license_key: licenseKey }),
  })
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Failed to update license' }))
    throw new Error(error.error || 'Failed to update license')
  }
  return response.json()
}
