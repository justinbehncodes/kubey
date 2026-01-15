import type { KubeEvent } from './kube'

export interface InsightsSummary {
  clusters: ClusterInsights[]
  totalIssues: number
  criticalCount: number
  questionableCount: number
  healthyClusters: number
  lastChecked: string
}

export interface ClusterInsights {
  clusterId: string
  clusterName: string
  isOnline: boolean
  provider?: string
  unhealthyPods: UnhealthyPod[]
  unhealthyDeploys: UnhealthyDeploy[]
  recentWarnings: KubeEvent[]
  criticalCount: number
  questionableCount: number
  totalIssues: number
}

export interface UnhealthyPod {
  name: string
  namespace: string
  clusterId: string
  clusterName: string
  phase: string
  reason: string
  message: string
  restartCount: number
  age: string
  severity: 'critical' | 'questionable'
}

export interface UnhealthyDeploy {
  name: string
  namespace: string
  clusterId: string
  clusterName: string
  readyReplicas: number
  desiredReplicas: number
  reason: string
  message: string
  age: string
  severity: 'critical' | 'questionable'
}
