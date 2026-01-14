import type { KubeCluster, KubePod, KubeEvent, KubeDeployment } from '@/types/kube'

// Use empty string since Vite proxy will handle the API calls
const API_BASE_URL = import.meta.env.VITE_API_URL || ''

// Functional ApiError factory to replace class approach
export type ApiError = Error & { status?: number; statusText?: string }

export const createApiError = (
  message: string,
  status?: number,
  statusText?: string
): ApiError => {
  const err = new Error(message) as ApiError
  err.name = 'ApiError'
  err.status = status
  err.statusText = statusText
  return err
}

// Helper for instanceof checks - maintain compatibility with existing code
export const isApiError = (error: unknown): error is ApiError => {
  return error instanceof Error && error.name === 'ApiError'
}

async function fetchApi<T>(endpoint: string): Promise<T> {
  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`)

    if (!response.ok) {
      throw createApiError(
        `API request failed: ${response.statusText}`,
        response.status,
        response.statusText
      )
    }

    const data = await response.json()
    return data as T
  } catch (error) {
    if (isApiError(error)) {
      throw error
    }
    throw createApiError(
      `Network error: ${error instanceof Error ? error.message : 'Unknown error'}`
    )
  }
}

// Cluster Service - Individual function exports for cluster-related operations
export const getClusters = () => fetchApi<KubeCluster[]>('/api/clusters')

export const getCluster = (id: string) => fetchApi<KubeCluster>(`/api/clusters/${id}`)

export const getClusterNodes = (id: string) => fetchApi(`/api/clusters/${id}/nodes`)

export const getClusterPods = (id: string) => fetchApi(`/api/clusters/${id}/pods`)

export const getClusterServices = (id: string) => fetchApi(`/api/clusters/${id}/services`)

export const getClusterDeployments = (id: string) => fetchApi(`/api/clusters/${id}/deployments`)

export const getClusterNamespaces = (id: string) => fetchApi(`/api/clusters/${id}/namespaces`)

// Pod logs response type
export interface PodLogsResponse {
  logs: string
}

// Get logs for a specific pod
export interface GetPodLogsParams {
  container?: string
  tail?: number
}

export const getPodLogs = async (
  clusterId: string,
  namespace: string,
  podName: string,
  params?: GetPodLogsParams
): Promise<string> => {
  const searchParams = new URLSearchParams()
  if (params?.container) searchParams.set('container', params.container)
  if (params?.tail) searchParams.set('tail', params.tail.toString())

  const queryString = searchParams.toString()
  const url = `/api/clusters/${clusterId}/pods/${namespace}/${podName}/logs${queryString ? `?${queryString}` : ''}`

  const response = await fetchApi<PodLogsResponse>(url)
  return response.logs
}

// Get pods for a specific deployment
export const getDeploymentPods = (
  clusterId: string,
  namespace: string,
  deploymentName: string
): Promise<KubePod[]> =>
  fetchApi<KubePod[]>(`/api/clusters/${clusterId}/deployments/${namespace}/${deploymentName}/pods`)

// Get a single pod by namespace and name
export const getSinglePod = (
  clusterId: string,
  namespace: string,
  podName: string
): Promise<KubePod> =>
  fetchApi<KubePod>(`/api/clusters/${clusterId}/pods/${namespace}/${podName}`)

// Get a single deployment by namespace and name
export const getSingleDeployment = (
  clusterId: string,
  namespace: string,
  deploymentName: string
): Promise<KubeDeployment> =>
  fetchApi<KubeDeployment>(`/api/clusters/${clusterId}/deployments/${namespace}/${deploymentName}`)

// Events response type
export interface EventsResponse {
  events: KubeEvent[]
}

// Get events for a specific pod
export const getPodEvents = async (
  clusterId: string,
  namespace: string,
  podName: string
): Promise<KubeEvent[]> => {
  const response = await fetchApi<EventsResponse>(
    `/api/clusters/${clusterId}/pods/${namespace}/${podName}/events`
  )
  return response.events
}

// Get events for a specific node
export const getNodeEvents = async (
  clusterId: string,
  nodeName: string
): Promise<KubeEvent[]> => {
  const response = await fetchApi<EventsResponse>(
    `/api/clusters/${clusterId}/nodes/${nodeName}/events`
  )
  return response.events
}

// Get events for a specific deployment
export const getDeploymentEvents = async (
  clusterId: string,
  namespace: string,
  deploymentName: string
): Promise<KubeEvent[]> => {
  const response = await fetchApi<EventsResponse>(
    `/api/clusters/${clusterId}/deployments/${namespace}/${deploymentName}/events`
  )
  return response.events
}

// Get all events in a namespace
export const getNamespaceEvents = async (
  clusterId: string,
  namespace: string
): Promise<KubeEvent[]> => {
  const response = await fetchApi<EventsResponse>(
    `/api/clusters/${clusterId}/namespaces/${namespace}/events`
  )
  return response.events
}

// Cluster management types
export interface ClusterManagementInfo {
  name: string
  id: string
  isEnabled: boolean    // User's preference (marked active in DB)
  isDisplayed: boolean  // Actually shown on home page (within limit)
  isOnline: boolean
  provider?: string
}

export interface ClustersManagementResponse {
  clusters: ClusterManagementInfo[]
  limit: number
  displayedCount: number   // Total clusters actually shown
  enabledCount: number     // Total clusters user wants enabled
  overLimitCount: number   // Enabled but not shown due to limit
}

// Get all clusters for management (no license limit applied)
export const getClustersManagement = async (): Promise<ClustersManagementResponse> => {
  return fetchApi<ClustersManagementResponse>('/api/clusters/manage')
}

// Export ApiError constructor for convenience
export const ApiError = createApiError
