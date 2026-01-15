export interface ResourceStatus {
  phase: string       // Running, Pending, Failed, Succeeded, Unknown
  ready: boolean
  reason?: string
  message?: string
  lastUpdated: string // ISO string
}

export interface ResourceMetrics {
  cpuUsage: number      // In millicores
  memoryUsage: number   // In bytes
  cpuRequest: number    // In millicores
  memoryRequest: number // In bytes
  cpuLimit: number      // In millicores
  memoryLimit: number   // In bytes
}

export interface NodeCapacity {
  cpu: string
  memory: string
  pods: string
  ephemeralStorage?: string
  storage?: string
}

export interface NodeCondition {
  type: string
  status: string
  reason?: string
  message?: string
  lastTransitionTime: string // ISO string
}

export interface KubeEvent {
  type: 'Normal' | 'Warning' | string  // Event type
  reason: string                        // Short machine-readable reason (e.g., "Scheduled", "Pulled", "BackOff")
  message: string                       // Human-readable description
  count: number                         // Number of times this event occurred
  firstTimestamp: string                // ISO string - first occurrence
  lastTimestamp: string                 // ISO string - most recent occurrence
  source: string                        // Component reporting the event (e.g., "kubelet", "scheduler")
  objectKind: string                    // Kind of involved object (e.g., "Pod", "Node")
  objectName: string                    // Name of involved object
}

export interface KubeContainer {
  name: string
  image: string
  ready: boolean
  metrics?: ResourceMetrics
  status: ResourceStatus
}

export interface KubeVolume {
  name: string
  type: string
  size?: string
}

export interface KubePod {
  name: string
  namespace: string
  containers: KubeContainer[]
  volumes: KubeVolume[]
  role: string
  ip: string
  labels: Record<string, string>
  status: ResourceStatus
  metrics?: ResourceMetrics
  nodeName: string
  createdAt: string // ISO string
  restartCount: number
}

export interface KubeNode {
  name: string
  kubelet: string
  runtime: string
  role: string
  pods: KubePod[]
  status: ResourceStatus
  metrics?: ResourceMetrics
  capacity: NodeCapacity
  allocatable: NodeCapacity
  conditions: NodeCondition[]
  labels: Record<string, string>
  annotations?: Record<string, string>
  createdAt: string // ISO string
}

export interface KubeDeployment {
  name: string
  namespace: string
  replicas: number
  readyReplicas: number
  availableReplicas: number
  selector: string
  template: string
  strategy: string
  role: string
  status: ResourceStatus
  labels: Record<string, string>
  createdAt: string // ISO string
}

export interface ServicePort {
  name?: string
  port: number
  targetPort: string
  protocol: string
  nodePort?: number
}

export interface KubeService {
  name: string
  namespace: string
  type: string
  pods: KubePod[]
  clusterIP: string
  nodePort?: number
  loadBalancerIP?: string
  externalIPs?: string[]
  selector: string
  ports: ServicePort[]
  role: string
  status: ResourceStatus
  labels: Record<string, string>
  createdAt: string // ISO string
}

export interface KubeControlPlane {
  nodes: KubeNode[]
  status: ResourceStatus
}

export interface KubeNamespace {
  name: string
  deployments: KubeDeployment[]
  services: KubeService[]
  podCount: number
  status: ResourceStatus
  labels: Record<string, string>
  createdAt: string // ISO string
}

export interface ClusterSummary {
  totalNodes: number
  readyNodes: number
  totalPods: number
  runningPods: number
  pendingPods: number
  failedPods: number
  podCapacity: number       // total pod slots across all nodes
  podUtilization: number    // percentage of pods used
  totalNamespaces: number
  totalDeployments: number
  totalServices: number
  cpuUtilization: number    // percentage
  memoryUtilization: number // percentage
  metricsAvailable?: boolean // indicates if metrics-server is available
}

export interface KubeCluster {
  id: string
  name: string
  version: string
  region?: string
  provider?: 'aks' | 'eks' | 'gke' | 'k8s'
  environment?: string
  controlPlane: KubeControlPlane
  nodes: KubeNode[]
  namespaces: KubeNamespace[]
  status: ResourceStatus
  summary: ClusterSummary
  createdAt?: string // ISO string
}

// ============================================================================
// Multi-Cluster Comparison Types
// ============================================================================

export interface ContainerInfo {
  name: string
  image: string // Full image with registry and tag (e.g., "registry.app.com/frontend:v1.2.3")
}

export interface ContainerInstance {
  cluster: string
  namespace: string
  image: string
}

export interface ContainerComparison {
  name: string
  instances: ContainerInstance[]
  has_differences: boolean
}

export interface DeploymentInstance {
  namespace: string
  labels: Record<string, string>
  annotations: Record<string, string>
}

export interface DeploymentVariant {
  cluster: string
  original_name: string
  region: string
  environment: string
  datacenter: string
}

export interface WorkloadComparison {
  workload_id: string // Deployment name (or family name if grouped)
  normalized_name: string // Family name without region/env/dc
  deployments: Record<string, DeploymentInstance> // key: cluster name
  containers: ContainerComparison[]
  variants: DeploymentVariant[] // All deployment variants found
  match_strategy: 'exact' | 'family' | 'region-aware' // Matching strategy used
}

export interface ComparisonMetadata {
  clusters_compared: string[]
  cached_at: Record<string, string | null> // cluster -> ISO timestamp or null if failed
  errors?: Record<string, string> // cluster -> error message
}

export interface ComparisonResponse {
  comparisons: WorkloadComparison[]
  metadata: ComparisonMetadata
}

// Comparison filter options
export interface ComparisonFilterOptions {
  groupByFamily: boolean
  ignoreRegion: boolean
  ignoreNamespace: boolean
  ignoreEnvironment: boolean
  filterEnvironment: string
  filterRegion: string
  showOnlyDifferences: boolean
}
