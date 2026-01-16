import { CodeBlock } from '@/components/docs/CodeBlock'
import { AnchorHeading } from '@/components/docs/AnchorHeading'

export const metadata = {
  title: 'Configuration',
}

export default function ConfigurationPage() {
  return (
    <div>
      <h1 className="text-4xl font-bold tracking-tight">Configuration</h1>
      <p className="mt-4 text-lg text-muted-foreground">
        Configure Kubey using environment variables.
      </p>

      <AnchorHeading id="environment-variables">Environment Variables</AnchorHeading>

      <div className="mt-6 overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr className="border-b border-border">
              <th className="py-3 pr-4 text-left font-semibold">Variable</th>
              <th className="py-3 pr-4 text-left font-semibold">Default</th>
              <th className="py-3 text-left font-semibold">Description</th>
            </tr>
          </thead>
          <tbody className="text-sm">
            <tr className="border-b border-border">
              <td className="py-3 pr-4 font-mono text-primary">PORT</td>
              <td className="py-3 pr-4 text-muted-foreground">8080</td>
              <td className="py-3 text-muted-foreground">Port for the web server</td>
            </tr>
            <tr className="border-b border-border">
              <td className="py-3 pr-4 font-mono text-primary">HOST</td>
              <td className="py-3 pr-4 text-muted-foreground">0.0.0.0</td>
              <td className="py-3 text-muted-foreground">Host to bind to</td>
            </tr>
            <tr className="border-b border-border">
              <td className="py-3 pr-4 font-mono text-primary">AUTH_MODE</td>
              <td className="py-3 pr-4 text-muted-foreground">single</td>
              <td className="py-3 text-muted-foreground">Authentication mode (single, shared, hybrid)</td>
            </tr>
            <tr className="border-b border-border">
              <td className="py-3 pr-4 font-mono text-primary">DATABASE_URL</td>
              <td className="py-3 pr-4 text-muted-foreground">—</td>
              <td className="py-3 text-muted-foreground">PostgreSQL connection string (required for shared mode)</td>
            </tr>
            <tr className="border-b border-border">
              <td className="py-3 pr-4 font-mono text-primary">JWT_SECRET</td>
              <td className="py-3 pr-4 text-muted-foreground">—</td>
              <td className="py-3 text-muted-foreground">Secret for JWT token signing</td>
            </tr>
            <tr className="border-b border-border">
              <td className="py-3 pr-4 font-mono text-primary">ENCRYPTION_KEY</td>
              <td className="py-3 pr-4 text-muted-foreground">—</td>
              <td className="py-3 text-muted-foreground">Key for encrypting stored kubeconfigs</td>
            </tr>
            <tr className="border-b border-border">
              <td className="py-3 pr-4 font-mono text-primary">KUBECONFIG</td>
              <td className="py-3 pr-4 text-muted-foreground">~/.kube/config</td>
              <td className="py-3 text-muted-foreground">Path to kubeconfig file</td>
            </tr>
            <tr className="border-b border-border">
              <td className="py-3 pr-4 font-mono text-primary">LOG_LEVEL</td>
              <td className="py-3 pr-4 text-muted-foreground">info</td>
              <td className="py-3 text-muted-foreground">Logging level (debug, info, warn, error)</td>
            </tr>
            <tr className="border-b border-border">
              <td className="py-3 pr-4 font-mono text-primary">LICENSE_KEY</td>
              <td className="py-3 pr-4 text-muted-foreground">—</td>
              <td className="py-3 text-muted-foreground">License key for Pro/Hosted features (JWT)</td>
            </tr>
          </tbody>
        </table>
      </div>

      <AnchorHeading id="authentication-modes">Authentication Modes</AnchorHeading>

      <h3 id="single-mode" className="mt-6 scroll-mt-20 text-xl font-semibold">Single Mode</h3>
      <p className="mt-2 text-muted-foreground">
        No authentication required. Anyone with network access can use Kubey. Best for local development or internal networks.
      </p>

      <CodeBlock language="bash">
{`AUTH_MODE=single`}
      </CodeBlock>

      <h3 id="shared-mode" className="mt-6 scroll-mt-20 text-xl font-semibold">Shared Mode</h3>
      <p className="mt-2 text-muted-foreground">
        Full multi-user support with OAuth. Requires PostgreSQL. Users authenticate and see clusters shared with them.
      </p>

      <CodeBlock language="bash">
{`AUTH_MODE=shared
DATABASE_URL=postgres://user:pass@host:5432/kubey
JWT_SECRET=your-secret-key
GITHUB_CLIENT_ID=xxx
GITHUB_CLIENT_SECRET=xxx`}
      </CodeBlock>

      <h3 id="hybrid-mode" className="mt-6 scroll-mt-20 text-xl font-semibold">Hybrid Mode</h3>
      <p className="mt-2 text-muted-foreground">
        Like shared mode, but users can also see clusters from the mounted kubeconfig.
      </p>

      <CodeBlock language="bash">
{`AUTH_MODE=hybrid`}
      </CodeBlock>

      <AnchorHeading id="oauth-configuration">OAuth Configuration</AnchorHeading>

      <h3 id="oauth-github" className="mt-6 scroll-mt-20 text-xl font-semibold">GitHub</h3>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr className="border-b border-border">
              <th className="py-3 pr-4 text-left font-semibold">Variable</th>
              <th className="py-3 text-left font-semibold">Description</th>
            </tr>
          </thead>
          <tbody className="text-sm">
            <tr className="border-b border-border">
              <td className="py-3 pr-4 font-mono text-primary">GITHUB_CLIENT_ID</td>
              <td className="py-3 text-muted-foreground">GitHub OAuth App Client ID</td>
            </tr>
            <tr className="border-b border-border">
              <td className="py-3 pr-4 font-mono text-primary">GITHUB_CLIENT_SECRET</td>
              <td className="py-3 text-muted-foreground">GitHub OAuth App Client Secret</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h3 id="oauth-google" className="mt-6 scroll-mt-20 text-xl font-semibold">Google</h3>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr className="border-b border-border">
              <th className="py-3 pr-4 text-left font-semibold">Variable</th>
              <th className="py-3 text-left font-semibold">Description</th>
            </tr>
          </thead>
          <tbody className="text-sm">
            <tr className="border-b border-border">
              <td className="py-3 pr-4 font-mono text-primary">GOOGLE_CLIENT_ID</td>
              <td className="py-3 text-muted-foreground">Google OAuth Client ID</td>
            </tr>
            <tr className="border-b border-border">
              <td className="py-3 pr-4 font-mono text-primary">GOOGLE_CLIENT_SECRET</td>
              <td className="py-3 text-muted-foreground">Google OAuth Client Secret</td>
            </tr>
          </tbody>
        </table>
      </div>

      <AnchorHeading id="licensing">Licensing</AnchorHeading>
      <p className="mt-4 text-muted-foreground">
        A license key is required to unlock Pro and Hosted features. After purchasing a subscription
        at <a href="/pricing" className="text-primary hover:underline">kubey.app/pricing</a>, you&apos;ll
        receive a license key via email.
      </p>

      <h3 id="setting-license-key" className="mt-6 scroll-mt-20 text-xl font-semibold">Setting Your License Key</h3>
      <p className="mt-2 text-muted-foreground">
        Pass the license key as an environment variable when running Kubey:
      </p>

      <CodeBlock language="bash" title="Docker">
{`docker run -e LICENSE_KEY="eyJ..." kubey/kubey`}
      </CodeBlock>

      <CodeBlock language="bash" title="Docker Compose">
{`services:
  kubey:
    image: kubey/kubey
    environment:
      - LICENSE_KEY=eyJ...`}
      </CodeBlock>

      <CodeBlock language="bash" title="Kubernetes">
{`apiVersion: v1
kind: Secret
metadata:
  name: kubey-license
type: Opaque
stringData:
  LICENSE_KEY: "eyJ..."
---
apiVersion: apps/v1
kind: Deployment
spec:
  template:
    spec:
      containers:
      - name: kubey
        envFrom:
        - secretRef:
            name: kubey-license`}
      </CodeBlock>

      <h3 id="license-tiers" className="mt-6 scroll-mt-20 text-xl font-semibold">License Tiers</h3>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr className="border-b border-border">
              <th className="py-3 pr-4 text-left font-semibold">Tier</th>
              <th className="py-3 pr-4 text-left font-semibold">Clusters</th>
              <th className="py-3 text-left font-semibold">Features</th>
            </tr>
          </thead>
          <tbody className="text-sm">
            <tr className="border-b border-border">
              <td className="py-3 pr-4 font-medium">Free</td>
              <td className="py-3 pr-4 text-muted-foreground">Up to 6</td>
              <td className="py-3 text-muted-foreground">Basic monitoring</td>
            </tr>
            <tr className="border-b border-border">
              <td className="py-3 pr-4 font-medium">Pro</td>
              <td className="py-3 pr-4 text-muted-foreground">Unlimited</td>
              <td className="py-3 text-muted-foreground">OAuth, Admin Panel</td>
            </tr>
            <tr className="border-b border-border">
              <td className="py-3 pr-4 font-medium">Hosted</td>
              <td className="py-3 pr-4 text-muted-foreground">Unlimited</td>
              <td className="py-3 text-muted-foreground">OAuth, Admin Panel</td>
            </tr>
            <tr className="border-b border-border">
              <td className="py-3 pr-4 font-medium">Enterprise</td>
              <td className="py-3 pr-4 text-muted-foreground">Unlimited</td>
              <td className="py-3 text-muted-foreground">OAuth, Admin Panel, SSO, Audit Logs</td>
            </tr>
          </tbody>
        </table>
      </div>

      <p className="mt-4 text-muted-foreground">
        License keys are valid for one year from purchase and automatically renew with your subscription.
        Your current license status can be viewed in the Admin Panel under Settings.
      </p>

      <AnchorHeading id="admin-settings">Admin Settings</AnchorHeading>
      <p className="mt-4 text-muted-foreground">
        These settings can be configured through the Admin Panel UI:
      </p>

      <ul className="mt-4 list-inside list-disc space-y-2 text-muted-foreground">
        <li><strong>Allowed Domains</strong> — Restrict sign-ups to specific email domains (e.g., @yourcompany.com)</li>
        <li><strong>Invite Only</strong> — Disable self-registration, only invited users can sign up</li>
        <li><strong>Cluster Sharing</strong> — Share clusters between users</li>
      </ul>

      <AnchorHeading id="example-configuration">Example Configuration</AnchorHeading>

      <CodeBlock language="bash" title=".env">
{`# Server
PORT=8080
HOST=0.0.0.0
LOG_LEVEL=info

# Authentication
AUTH_MODE=shared
JWT_SECRET=change-me-to-a-secure-random-string
ENCRYPTION_KEY=change-me-to-another-secure-string

# Database
DATABASE_URL=postgres://kubey:kubey@localhost:5432/kubey?sslmode=disable

# OAuth - GitHub
GITHUB_CLIENT_ID=your_github_client_id
GITHUB_CLIENT_SECRET=your_github_client_secret

# OAuth - Google (optional)
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret

# Kubernetes (optional, defaults to ~/.kube/config)
KUBECONFIG=/path/to/your/kubeconfig`}
      </CodeBlock>
    </div>
  )
}
