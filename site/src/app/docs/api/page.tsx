import { CodeBlock } from '@/components/docs/CodeBlock'
import { AnchorHeading } from '@/components/docs/AnchorHeading'

export const metadata = {
  title: 'API Reference',
}

export default function ApiPage() {
  return (
    <div>
      <h1 className="text-4xl font-bold tracking-tight">API Reference</h1>
      <p className="mt-4 text-lg text-muted-foreground">
        Kubey exposes a REST API for programmatic access to cluster data.
      </p>

      <AnchorHeading id="authentication">Authentication</AnchorHeading>
      <p className="mt-4 text-muted-foreground">
        In <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-sm">single</code> mode, no authentication is required.
        In <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-sm">shared</code> or <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-sm">hybrid</code> mode,
        requests must include cookies from an authenticated session.
      </p>

      <AnchorHeading id="endpoints">Endpoints</AnchorHeading>

      <h3 id="health-check" className="mt-8 scroll-mt-20 text-xl font-semibold">Health Check</h3>
      <div className="mt-4 rounded-lg border border-border bg-card p-4">
        <div className="flex items-center gap-2">
          <span className="rounded bg-green-500/10 px-2 py-1 font-mono text-sm font-medium text-green-500">GET</span>
          <code className="font-mono text-sm">/health</code>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">Returns server health status.</p>
      </div>

      <CodeBlock language="bash">
{`curl http://localhost:8080/health`}
      </CodeBlock>

      <CodeBlock language="json" title="Response">
{`{
  "status": "ok"
}`}
      </CodeBlock>

      <h3 id="list-clusters" className="mt-8 scroll-mt-20 text-xl font-semibold">List Clusters</h3>
      <div className="mt-4 rounded-lg border border-border bg-card p-4">
        <div className="flex items-center gap-2">
          <span className="rounded bg-green-500/10 px-2 py-1 font-mono text-sm font-medium text-green-500">GET</span>
          <code className="font-mono text-sm">/api/clusters</code>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">Returns all available clusters.</p>
      </div>

      <CodeBlock language="json" title="Response">
{`{
  "clusters": [
    {
      "id": "production",
      "name": "production",
      "context": "production-context",
      "status": "healthy"
    }
  ]
}`}
      </CodeBlock>

      <h3 id="get-cluster" className="mt-8 scroll-mt-20 text-xl font-semibold">Get Cluster</h3>
      <div className="mt-4 rounded-lg border border-border bg-card p-4">
        <div className="flex items-center gap-2">
          <span className="rounded bg-green-500/10 px-2 py-1 font-mono text-sm font-medium text-green-500">GET</span>
          <code className="font-mono text-sm">/api/clusters/:id</code>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">Returns details for a specific cluster.</p>
      </div>

      <h3 id="get-cluster-nodes" className="mt-8 scroll-mt-20 text-xl font-semibold">Get Cluster Nodes</h3>
      <div className="mt-4 rounded-lg border border-border bg-card p-4">
        <div className="flex items-center gap-2">
          <span className="rounded bg-green-500/10 px-2 py-1 font-mono text-sm font-medium text-green-500">GET</span>
          <code className="font-mono text-sm">/api/clusters/:id/nodes</code>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">Returns all nodes in the cluster.</p>
      </div>

      <CodeBlock language="json" title="Response">
{`{
  "nodes": [
    {
      "name": "node-1",
      "status": "Ready",
      "roles": ["control-plane", "master"],
      "kubeletVersion": "v1.28.0",
      "osImage": "Ubuntu 22.04.3 LTS",
      "architecture": "amd64"
    }
  ]
}`}
      </CodeBlock>

      <h3 id="get-cluster-pods" className="mt-8 scroll-mt-20 text-xl font-semibold">Get Cluster Pods</h3>
      <div className="mt-4 rounded-lg border border-border bg-card p-4">
        <div className="flex items-center gap-2">
          <span className="rounded bg-green-500/10 px-2 py-1 font-mono text-sm font-medium text-green-500">GET</span>
          <code className="font-mono text-sm">/api/clusters/:id/pods</code>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">Returns all pods in the cluster.</p>
        <div className="mt-2 text-sm">
          <strong>Query Parameters:</strong>
          <ul className="mt-1 list-inside list-disc text-muted-foreground">
            <li><code className="rounded bg-muted px-1 font-mono text-xs">namespace</code> — Filter by namespace</li>
          </ul>
        </div>
      </div>

      <h3 id="get-cluster-deployments" className="mt-8 scroll-mt-20 text-xl font-semibold">Get Cluster Deployments</h3>
      <div className="mt-4 rounded-lg border border-border bg-card p-4">
        <div className="flex items-center gap-2">
          <span className="rounded bg-green-500/10 px-2 py-1 font-mono text-sm font-medium text-green-500">GET</span>
          <code className="font-mono text-sm">/api/clusters/:id/deployments</code>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">Returns all deployments in the cluster.</p>
      </div>

      <h3 id="get-cluster-services" className="mt-8 scroll-mt-20 text-xl font-semibold">Get Cluster Services</h3>
      <div className="mt-4 rounded-lg border border-border bg-card p-4">
        <div className="flex items-center gap-2">
          <span className="rounded bg-green-500/10 px-2 py-1 font-mono text-sm font-medium text-green-500">GET</span>
          <code className="font-mono text-sm">/api/clusters/:id/services</code>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">Returns all services in the cluster.</p>
      </div>

      <h3 id="get-cluster-namespaces" className="mt-8 scroll-mt-20 text-xl font-semibold">Get Cluster Namespaces</h3>
      <div className="mt-4 rounded-lg border border-border bg-card p-4">
        <div className="flex items-center gap-2">
          <span className="rounded bg-green-500/10 px-2 py-1 font-mono text-sm font-medium text-green-500">GET</span>
          <code className="font-mono text-sm">/api/clusters/:id/namespaces</code>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">Returns all namespaces in the cluster.</p>
      </div>

      <h3 id="get-pod-logs" className="mt-8 scroll-mt-20 text-xl font-semibold">Get Pod Logs</h3>
      <div className="mt-4 rounded-lg border border-border bg-card p-4">
        <div className="flex items-center gap-2">
          <span className="rounded bg-green-500/10 px-2 py-1 font-mono text-sm font-medium text-green-500">GET</span>
          <code className="font-mono text-sm">/api/clusters/:id/pods/:namespace/:podName/logs</code>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">Returns logs for a specific pod.</p>
        <div className="mt-2 text-sm">
          <strong>Query Parameters:</strong>
          <ul className="mt-1 list-inside list-disc text-muted-foreground">
            <li><code className="rounded bg-muted px-1 font-mono text-xs">container</code> — Container name (optional)</li>
            <li><code className="rounded bg-muted px-1 font-mono text-xs">tailLines</code> — Number of lines from the end (default: 100)</li>
            <li><code className="rounded bg-muted px-1 font-mono text-xs">previous</code> — Get logs from previous container instance</li>
          </ul>
        </div>
      </div>

      <h3 id="compare-deployments" className="mt-8 scroll-mt-20 text-xl font-semibold">Compare Deployments</h3>
      <div className="mt-4 rounded-lg border border-border bg-card p-4">
        <div className="flex items-center gap-2">
          <span className="rounded bg-green-500/10 px-2 py-1 font-mono text-sm font-medium text-green-500">GET</span>
          <code className="font-mono text-sm">/api/compare/deployments</code>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">Compare deployments across clusters.</p>
        <div className="mt-2 text-sm">
          <strong>Query Parameters:</strong>
          <ul className="mt-1 list-inside list-disc text-muted-foreground">
            <li><code className="rounded bg-muted px-1 font-mono text-xs">clusters</code> — Comma-separated cluster IDs</li>
            <li><code className="rounded bg-muted px-1 font-mono text-xs">namespace</code> — Filter by namespace</li>
          </ul>
        </div>
      </div>

      <CodeBlock language="bash">
{`curl "http://localhost:8080/api/compare/deployments?clusters=production,staging"`}
      </CodeBlock>

      <AnchorHeading id="error-responses">Error Responses</AnchorHeading>
      <p className="mt-4 text-muted-foreground">
        All endpoints return standard HTTP status codes:
      </p>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr className="border-b border-border">
              <th className="py-3 pr-4 text-left font-semibold">Status</th>
              <th className="py-3 text-left font-semibold">Description</th>
            </tr>
          </thead>
          <tbody className="text-sm">
            <tr className="border-b border-border">
              <td className="py-3 pr-4 font-mono">200</td>
              <td className="py-3 text-muted-foreground">Success</td>
            </tr>
            <tr className="border-b border-border">
              <td className="py-3 pr-4 font-mono">401</td>
              <td className="py-3 text-muted-foreground">Unauthorized - authentication required</td>
            </tr>
            <tr className="border-b border-border">
              <td className="py-3 pr-4 font-mono">403</td>
              <td className="py-3 text-muted-foreground">Forbidden - insufficient permissions</td>
            </tr>
            <tr className="border-b border-border">
              <td className="py-3 pr-4 font-mono">404</td>
              <td className="py-3 text-muted-foreground">Resource not found</td>
            </tr>
            <tr className="border-b border-border">
              <td className="py-3 pr-4 font-mono">500</td>
              <td className="py-3 text-muted-foreground">Internal server error</td>
            </tr>
          </tbody>
        </table>
      </div>

      <CodeBlock language="json" title="Error Response">
{`{
  "error": "Cluster not found"
}`}
      </CodeBlock>
    </div>
  )
}
