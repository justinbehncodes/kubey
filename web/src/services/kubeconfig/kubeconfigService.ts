import type { Kubeconfig, KubeconfigUploadRequest, KubeconfigValidationResult } from '@/types/kubeconfig'

const API_BASE = '/api/kubeconfigs'

export async function listKubeconfigs(): Promise<Kubeconfig[]> {
  const response = await fetch(API_BASE, {
    credentials: 'include',
  })
  if (!response.ok) {
    throw new Error('Failed to list kubeconfigs')
  }
  return response.json()
}

export async function uploadKubeconfig(data: KubeconfigUploadRequest & { shared?: boolean }): Promise<Kubeconfig> {
  const response = await fetch(API_BASE, {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  })
  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.error || 'Failed to upload kubeconfig')
  }
  return response.json()
}

export async function uploadKubeconfigFile(file: File, shared: boolean = false): Promise<Kubeconfig> {
  const formData = new FormData()
  formData.append('file', file)
  if (shared) {
    formData.append('shared', 'true')
  }

  const response = await fetch(API_BASE, {
    method: 'POST',
    credentials: 'include',
    body: formData,
  })
  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.error || 'Failed to upload kubeconfig')
  }
  return response.json()
}

export async function validateKubeconfig(content: string): Promise<KubeconfigValidationResult> {
  const response = await fetch(`${API_BASE}/validate`, {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ content }),
  })
  if (!response.ok) {
    throw new Error('Failed to validate kubeconfig')
  }
  return response.json()
}

export async function deleteKubeconfig(id: string): Promise<void> {
  const response = await fetch(`${API_BASE}/${id}`, {
    method: 'DELETE',
    credentials: 'include',
  })
  if (!response.ok) {
    throw new Error('Failed to delete kubeconfig')
  }
}

export async function activateKubeconfig(id: string): Promise<void> {
  const response = await fetch(`${API_BASE}/${id}/activate`, {
    method: 'PUT',
    credentials: 'include',
  })
  if (!response.ok) {
    throw new Error('Failed to activate kubeconfig')
  }
}

export async function deactivateKubeconfig(id: string): Promise<void> {
  const response = await fetch(`${API_BASE}/${id}/deactivate`, {
    method: 'PUT',
    credentials: 'include',
  })
  if (!response.ok) {
    throw new Error('Failed to deactivate kubeconfig')
  }
}
