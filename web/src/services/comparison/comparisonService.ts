import type { ComparisonResponse } from '@/types/kube'
import { createApiError, isApiError } from '../cluster/clusterService'

const API_BASE_URL = import.meta.env.VITE_API_URL || ''

async function fetchApi<T>(endpoint: string, options?: RequestInit): Promise<T> {
  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, options)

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

export interface CompareDeploymentsOptions {
  clusterIds: string[]
  excludeNamespaces?: string[]
  // Advanced filtering options
  groupByFamily?: boolean
  ignoreRegion?: boolean
  ignoreNamespace?: boolean
  ignoreEnvironment?: boolean
  filterEnvironment?: string
  filterRegion?: string
}

/**
 * Compare deployments across multiple Kubernetes clusters with advanced filtering
 * @param options.clusterIds - Array of cluster IDs to compare (minimum 2)
 * @param options.excludeNamespaces - Optional array of namespaces to exclude from comparison
 * @param options.groupByFamily - Group deployment variants (e.g., "app-us" with "app-eu")
 * @param options.ignoreRegion - Ignore region differences in deployment names
 * @param options.ignoreNamespace - Match deployments across different namespaces
 * @param options.ignoreEnvironment - Ignore environment differences when matching
 * @param options.filterEnvironment - Only include deployments in this environment
 * @param options.filterRegion - Only include deployments in this region
 * @returns Comparison response with deployment differences highlighted
 */
export const compareDeployments = async ({
  clusterIds,
  excludeNamespaces,
  groupByFamily = false,
  ignoreRegion = false,
  ignoreNamespace = false,
  ignoreEnvironment = false,
  filterEnvironment,
  filterRegion
}: CompareDeploymentsOptions): Promise<ComparisonResponse> => {
  if (clusterIds.length < 2) {
    throw createApiError('At least 2 clusters are required for comparison', 400)
  }

  // Build query parameters
  const params = new URLSearchParams()
  params.append('clusters', clusterIds.join(','))

  if (excludeNamespaces && excludeNamespaces.length > 0) {
    params.append('exclude_namespaces', excludeNamespaces.join(','))
  }

  if (groupByFamily) {
    params.append('group_by_family', 'true')
  }

  if (ignoreRegion) {
    params.append('ignore_region', 'true')
  }

  if (ignoreNamespace) {
    params.append('ignore_namespace', 'true')
  }

  if (ignoreEnvironment) {
    params.append('ignore_environment', 'true')
  }

  if (filterEnvironment) {
    params.append('filter_environment', filterEnvironment)
  }

  if (filterRegion) {
    params.append('filter_region', filterRegion)
  }

  const endpoint = `/api/compare/deployments?${params.toString()}`
  return fetchApi<ComparisonResponse>(endpoint)
}

export interface CacheStatsResponse {
  cache_size: number
  cache_hits: number
  cache_misses: number
  cache_hit_rate: string // e.g., "50.00%"
}

/**
 * Get cache performance statistics
 * @returns Cache hit/miss stats and current size
 */
export const getCacheStats = (): Promise<CacheStatsResponse> => {
  return fetchApi<CacheStatsResponse>('/api/compare/cache/stats')
}

export interface ClearCacheOptions {
  clusterId?: string
}

export interface ClearCacheResponse {
  message: string
}

/**
 * Clear the comparison cache
 * @param options.clusterId - Optional specific cluster to clear, or undefined to clear all
 * @returns Confirmation message
 */
export const clearCache = async ({
  clusterId
}: ClearCacheOptions = {}): Promise<ClearCacheResponse> => {
  const endpoint = clusterId
    ? `/api/compare/cache?cluster=${clusterId}`
    : '/api/compare/cache'

  return fetchApi<ClearCacheResponse>(endpoint, { method: 'DELETE' })
}
