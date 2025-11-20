# Issue 13: Multi-Cluster Workload Comparison - Backend Design

## User Story

As a user, I want to be able to quickly compare workloads between multiple clusters, so I can quickly identify the different (deployments|replicasets|statefulsets|daemonsets|jobs) between clusters.

**MVP Scope:** Deployments only (most common workload wrapper)

---

## Problem Statement

Kubernetes administrators managing multiple clusters (dev, stage, prod) need to:
- Identify version drift between environments (e.g., `backend-api:v1.2.3` in dev vs `v1.2.4` in stage)
- Detect missing deployments across clusters
- Understand configuration alignment without manual kubectl queries

### Key Challenges

1. **Identity Matching:** Deployments with the same logical purpose may have different metadata across clusters:
   - Different UIDs, resource versions, generation numbers
   - Different namespaces (`default` in dev, `stage` in stage, `production` in prod)
   - Different deployment histories/revision counts

2. **Noise Reduction:** Not all differences matter:
   - Replica counts may differ intentionally (KEDA autoscaling, environment sizing)
   - Env vars, volume mounts may be environment-specific
   - **Critical:** Container image versions indicate deployment drift

3. **Scale:** Querying multiple clusters is expensive; caching is essential

---

## Design Principles

- **KISS:** Simple name-based matching, transparent caching, single endpoint
- **Pragmatic:** Don't assume perfect label hygiene across all deployments
- **Performance:** Cache cluster state to avoid repeated K8s API calls
- **Extensibility:** Design allows future expansion to other workload types
- **Transparency:** Return cache metadata so users understand data freshness

---

## Architecture Design

### 1. Multi-Cluster Client Initialization

**Current State:** Backend connects to a single cluster via kubeconfig

**Proposed Change:** Load all contexts from kubeconfig at startup

```go
// pkg: internal/services/kubernetes
type ClusterManager struct {
    clients map[string]*kubernetes.Clientset  // key: context name
    configs map[string]*rest.Config
}

func InitClusterManager() (*ClusterManager, error) {
    // Load kubeconfig using existing logic
    config := clientcmd.NewDefaultClientConfigLoadingRules().Load()

    // Iterate all contexts and create clientsets
    for contextName := range config.Contexts {
        // Build clientset for each context
        // Store in map keyed by context name
    }
}
```

**Benefits:**
- Reuses existing kubeconfig (no new auth mechanisms)
- Supports any number of clusters
- Context names become cluster IDs

### 2. Cache Layer

**Design:** Simple in-memory cache with explicit invalidation

```go
// pkg: internal/services/comparison
type DeploymentCache struct {
    mu        sync.RWMutex
    snapshots map[string]*ClusterSnapshot  // key: cluster name
}

type ClusterSnapshot struct {
    ClusterID   string
    Deployments []CachedDeployment
    CachedAt    time.Time
}

type CachedDeployment struct {
    Name        string
    Namespace   string
    Labels      map[string]string
    Annotations map[string]string
    Containers  []ContainerInfo
}

type ContainerInfo struct {
    Name  string
    Image string  // Full image with registry and tag
}
```

**Cache Behavior:**
- No TTL (purely explicit refresh via comparison endpoint)
- Cache miss triggers K8s API fetch + cache store
- Thread-safe via RWMutex
- TODO: Consider Redis/persistent cache for multi-instance deployments

**Rationale:**
- In-memory is fastest for MVP
- Simple implementation (no external dependencies)
- User controls freshness by triggering new comparisons

### 3. Deployment Fetcher

**Responsibility:** Query K8s API and transform to cache format

```go
// pkg: internal/services/kubernetes
func (cm *ClusterManager) FetchDeployments(
    ctx context.Context,
    clusterID string,
    excludeNamespaces []string,
) ([]CachedDeployment, error) {
    client := cm.clients[clusterID]

    // List all deployments across all namespaces
    deployments, err := client.AppsV1().Deployments("").List(ctx, metav1.ListOptions{})

    // Filter out excluded namespaces
    // Transform to CachedDeployment format
    // Extract container images from pod spec
}
```

**Namespace Filtering:**
- Applied at fetch time (don't cache filtered data)
- Default exclusions: `kube-system`, `kube-public`, `kube-node-lease`
- User-configurable via query parameter

### 4. Matching Logic

**Strategy:** Primary match on deployment name

```go
// pkg: internal/services/comparison
func MatchDeployments(clusterSnapshots map[string][]CachedDeployment) []WorkloadComparison {
    // Group deployments by name across clusters
    workloadGroups := make(map[string]map[string]CachedDeployment)

    for clusterID, deployments := range clusterSnapshots {
        for _, deploy := range deployments {
            if workloadGroups[deploy.Name] == nil {
                workloadGroups[deploy.Name] = make(map[string]CachedDeployment)
            }
            workloadGroups[deploy.Name][clusterID] = deploy
        }
    }

    // For each workload group, create comparison
}
```

**Rationale:**
- Name is guaranteed to exist (unlike labels)
- Simple, predictable behavior
- Works with any Helm chart or deployment practice
- Labels/annotations included in response for context

### 5. Container Comparison Logic

**Approach:** Group containers by name within matched workloads

```go
type WorkloadComparison struct {
    WorkloadID  string                        // Deployment name
    Deployments map[string]DeploymentInstance // key: cluster name
    Containers  []ContainerComparison
}

type DeploymentInstance struct {
    Namespace   string
    Labels      map[string]string
    Annotations map[string]string
}

type ContainerComparison struct {
    Name           string
    Instances      []ContainerInstance
    HasDifferences bool
}

type ContainerInstance struct {
    ClusterID string
    Namespace string
    Image     string
}

func CompareContainers(deployments map[string]CachedDeployment) []ContainerComparison {
    // Build map of containers by name across clusters
    // Compare images for each container name
    // Flag differences
}
```

**Example:**
```
Deployment: backend-api
  Container: app
    - dev (default): myregistry/backend-api:v1.2.3
    - stage (stage): myregistry/backend-api:v1.2.4
    - prod: <missing>
    ⚠️ has_differences: true

  Container: istio-proxy
    - dev (default): istio/proxyv2:1.18.0
    - stage (stage): istio/proxyv2:1.18.0
    ✓ has_differences: false
```

### 6. API Endpoint

**Single Endpoint:** Fetch + Cache + Compare

```
GET /api/compare/deployments?clusters=dev,stage,prod&exclude_namespaces=kube-system,kube-public
```

**Query Parameters:**
- `clusters` (required): Comma-separated list of cluster/context names
- `exclude_namespaces` (optional): Comma-separated namespaces to filter out

**Response:**
```json
{
  "comparisons": [
    {
      "workload_id": "backend-api",
      "deployments": {
        "dev": {
          "namespace": "default",
          "labels": {
            "app.kubernetes.io/name": "backend-api",
            "app.kubernetes.io/version": "1.2.3"
          },
          "annotations": {
            "deployment.kubernetes.io/revision": "42"
          }
        },
        "stage": {
          "namespace": "stage",
          "labels": {
            "app": "backend-api"
          },
          "annotations": {}
        }
      },
      "containers": [
        {
          "name": "app",
          "instances": [
            {
              "cluster": "dev",
              "namespace": "default",
              "image": "myregistry/backend-api:v1.2.3"
            },
            {
              "cluster": "stage",
              "namespace": "stage",
              "image": "myregistry/backend-api:v1.2.4"
            }
          ],
          "has_differences": true
        },
        {
          "name": "istio-proxy",
          "instances": [
            {
              "cluster": "dev",
              "namespace": "default",
              "image": "istio/proxyv2:1.18.0"
            },
            {
              "cluster": "stage",
              "namespace": "stage",
              "image": "istio/proxyv2:1.18.0"
            }
          ],
          "has_differences": false
        }
      ]
    }
  ],
  "metadata": {
    "clusters_compared": ["dev", "stage", "prod"],
    "cached_at": {
      "dev": "2025-11-13T10:30:00Z",
      "stage": "2025-11-13T10:30:05Z",
      "prod": null
    }
  }
}
```

**Handler Flow:**
1. Parse and validate query parameters
2. For each requested cluster:
   - Check cache
   - If miss, fetch from K8s API and store
3. Match deployments by name
4. Compare containers within matched workloads
5. Return JSON response

---

## Implementation Tasks

### Phase 1: Multi-Cluster Foundation
- [ ] Create `internal/services/comparison` package structure
- [ ] Implement `ClusterManager` to load all kubeconfig contexts
- [ ] Update `kubernetes.InitClient()` to return `ClusterManager` instead of single client
- [ ] Add method to list available clusters/contexts
- [ ] Write unit tests for context loading

### Phase 2: Cache Layer
- [ ] Implement `DeploymentCache` with RWMutex
- [ ] Define `CachedDeployment` and related structs
- [ ] Implement thread-safe get/set operations
- [ ] Add cache instrumentation (hit/miss metrics for future monitoring)
- [ ] Write unit tests for concurrent cache access

### Phase 3: Data Fetching
- [ ] Implement `FetchDeployments()` method on `ClusterManager`
- [ ] Add namespace filtering logic
- [ ] Transform K8s Deployment objects to `CachedDeployment`
- [ ] Extract container image information from PodSpec
- [ ] Handle errors gracefully (cluster unreachable, auth failures)
- [ ] Write integration tests with mock K8s client

### Phase 4: Comparison Logic
- [ ] Implement `MatchDeployments()` function (name-based grouping)
- [ ] Implement `CompareContainers()` function
- [ ] Add logic to detect image differences
- [ ] Handle edge cases (container only in some clusters, multi-container pods)
- [ ] Write unit tests with various comparison scenarios

### Phase 5: HTTP Handler & Routing
- [ ] Create `internal/handlers/comparison/compare.go`
- [ ] Implement `CompareDeployments` handler
- [ ] Add query parameter parsing and validation
- [ ] Integrate cache + fetch + compare logic
- [ ] Add error handling and appropriate HTTP status codes
- [ ] Register route in `internal/routes/routes.go`
- [ ] Write handler integration tests

### Phase 6: Testing & Documentation
- [ ] End-to-end test with real kubeconfig (local dev clusters)
- [ ] Performance test with large deployments (100+ per cluster)
- [ ] Document API endpoint in OpenAPI/Swagger format
- [ ] Update main README with comparison feature usage
- [ ] Add code comments and godoc documentation

---

## Future Enhancements (Out of MVP Scope)

- [ ] Support other workload types (StatefulSets, DaemonSets, Jobs, ReplicaSets)
- [ ] Label-based matching as alternative strategy (configurable)
- [ ] Persistent cache (Redis) for horizontal scaling
- [ ] WebSocket streaming for real-time comparison updates
- [ ] Comparison history/diffing over time
- [ ] Export comparison results (JSON, CSV, PDF reports)
- [ ] Advanced filtering (by labels, annotations, image registry)
- [ ] Alerting on critical drift (Slack, email notifications)

---

## Non-Goals (MVP)

- **Not comparing:** Replica counts, environment variables, volume mounts, resource limits
- **Not supporting:** Custom matching rules or complex filtering
- **Not implementing:** Real-time polling or auto-refresh
- **Not requiring:** Perfect label hygiene or standardized Helm practices

---

## Success Criteria

- [ ] Backend can load multiple clusters from single kubeconfig
- [ ] Comparison endpoint returns accurate container image differences
- [ ] Cache reduces K8s API load on repeated queries
- [ ] Response time < 2 seconds for 3 clusters with 50 deployments each
- [ ] Clean, idiomatic Go code following project conventions
- [ ] Comprehensive test coverage (>80%)
- [ ] API design is RESTful and intuitive

---

## Questions for Peer Review

1. **Cache strategy:** Is in-memory cache sufficient for MVP, or should we start with Redis?
2. **Error handling:** How should we handle partial failures (1 of 3 clusters unreachable)?
3. **Context naming:** Should we expose raw kubeconfig context names, or allow aliasing?
4. **Performance:** Should we add rate limiting to prevent K8s API overload?
5. **Authentication:** Any special considerations for clusters with different auth mechanisms?

---

**Document Version:** 1.0
**Last Updated:** 2025-11-13
**Authors:** Justin (Product), Claude (Technical Design)
