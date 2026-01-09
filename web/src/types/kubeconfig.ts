export interface Kubeconfig {
  id: string
  name: string
  contexts: string[]
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface KubeconfigUploadRequest {
  name: string
  content: string
}

export interface KubeconfigValidationResult {
  valid: boolean
  contexts?: string[]
  errors?: string[]
}
