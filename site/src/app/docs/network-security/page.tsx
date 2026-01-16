import Link from 'next/link'
import { CodeBlock } from '@/components/docs/CodeBlock'
import { AnchorHeading } from '@/components/docs/AnchorHeading'

export const metadata = {
  title: 'Network Security',
}

export default function NetworkSecurityPage() {
  return (
    <div>
      <h1 className="text-4xl font-bold tracking-tight">Network Security</h1>
      <p className="mt-4 text-lg text-muted-foreground">
        Best practices for securing your Kubey deployment based on your network environment.
      </p>

      <AnchorHeading id="deployment-scenarios">Deployment Scenarios</AnchorHeading>
      <p className="mt-4 text-muted-foreground">
        How you secure Kubey depends on where and how you deploy it. Choose the scenario that matches your setup.
      </p>

      <div className="mt-8 space-y-6">
        <div className="rounded-lg border p-6">
          <h3 className="text-xl font-semibold text-green-600 dark:text-green-400">Local Development</h3>
          <p className="mt-2 text-sm text-muted-foreground">
            Running on your laptop with Docker Desktop, minikube, or kind.
          </p>
          <div className="mt-4 space-y-2 text-sm">
            <p><strong>Risk level:</strong> Low</p>
            <p><strong>Network exposure:</strong> localhost only</p>
            <p><strong>Recommendations:</strong></p>
            <ul className="ml-4 list-disc space-y-1 text-muted-foreground">
              <li>Your existing kubeconfig is fine to use</li>
              <li>No additional authentication needed</li>
              <li>No network restrictions required</li>
            </ul>
          </div>
        </div>

        <div className="rounded-lg border p-6">
          <h3 className="text-xl font-semibold text-amber-600 dark:text-amber-400">Internal Network / VPN</h3>
          <p className="mt-2 text-sm text-muted-foreground">
            Deployed on a private network accessible only to your team via VPN or corporate network.
          </p>
          <div className="mt-4 space-y-2 text-sm">
            <p><strong>Risk level:</strong> Medium</p>
            <p><strong>Network exposure:</strong> Internal users</p>
            <p><strong>Recommendations:</strong></p>
            <ul className="ml-4 list-disc space-y-1 text-muted-foreground">
              <li>Use <Link href="/docs/read-only-access" className="text-primary hover:underline">read-only credentials</Link> for cluster access</li>
              <li>Enable OAuth authentication (GitHub/Google)</li>
              <li>Restrict signups to your company email domain</li>
              <li>Consider IP allowlisting if your network supports it</li>
            </ul>
          </div>
        </div>

        <div className="rounded-lg border border-red-500/50 p-6">
          <h3 className="text-xl font-semibold text-red-600 dark:text-red-400">Public Internet</h3>
          <p className="mt-2 text-sm text-muted-foreground">
            Accessible from the public internet without VPN.
          </p>
          <div className="mt-4 space-y-2 text-sm">
            <p><strong>Risk level:</strong> High</p>
            <p><strong>Network exposure:</strong> Anyone on the internet</p>
            <p><strong>Recommendations:</strong></p>
            <ul className="ml-4 list-disc space-y-1 text-muted-foreground">
              <li><strong>Required:</strong> Use <Link href="/docs/read-only-access" className="text-primary hover:underline">read-only credentials</Link></li>
              <li><strong>Required:</strong> Enable OAuth authentication</li>
              <li><strong>Required:</strong> Use HTTPS with valid certificates</li>
              <li>Enable invite-only mode or domain restrictions</li>
              <li>Consider adding a reverse proxy (nginx, Cloudflare) for DDoS protection</li>
              <li>Set up rate limiting</li>
              <li>Monitor access logs for suspicious activity</li>
            </ul>
          </div>
        </div>
      </div>

      <AnchorHeading id="internal-network-deployment">Recommended: Internal Network Deployment</AnchorHeading>
      <p className="mt-4 text-muted-foreground">
        For most organizations, we recommend deploying Kubey on an internal network that requires VPN access.
        This provides a strong security boundary while keeping configuration simple.
      </p>

      <div className="mt-6 rounded-lg border border-blue-500/50 bg-blue-500/10 p-4">
        <p className="text-sm text-blue-700 dark:text-blue-300">
          <strong>Why internal networks?</strong> By requiring VPN or corporate network access, you add an additional
          authentication layer before users can even reach Kubey. This defense-in-depth approach means
          that even if there were a vulnerability in Kubey, attackers would first need to breach your network.
        </p>
      </div>

      <h3 id="kubernetes-network-policies" className="mt-8 scroll-mt-20 text-xl font-semibold">Kubernetes Network Policies</h3>
      <p className="mt-4 text-muted-foreground">
        If running Kubey inside your Kubernetes cluster, use NetworkPolicies to restrict its network access.
      </p>

      <CodeBlock language="yaml" title="kubey-network-policy.yaml">
{`apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: kubey-network-policy
  namespace: kubey
spec:
  podSelector:
    matchLabels:
      app: kubey
  policyTypes:
    - Ingress
    - Egress
  ingress:
    # Allow traffic from your ingress controller
    - from:
        - namespaceSelector:
            matchLabels:
              name: ingress-nginx
      ports:
        - protocol: TCP
          port: 8080
  egress:
    # Allow DNS resolution
    - to:
        - namespaceSelector: {}
      ports:
        - protocol: UDP
          port: 53
    # Allow access to Kubernetes API
    - to:
        - ipBlock:
            cidr: 0.0.0.0/0
      ports:
        - protocol: TCP
          port: 443
        - protocol: TCP
          port: 6443`}
      </CodeBlock>

      <AnchorHeading id="expose-publicly">If You Must Expose Publicly</AnchorHeading>
      <p className="mt-4 text-muted-foreground">
        If your use case requires public internet access, take these additional precautions:
      </p>

      <h3 id="use-reverse-proxy" className="mt-8 scroll-mt-20 text-xl font-semibold">1. Use a Reverse Proxy</h3>
      <p className="mt-4 text-muted-foreground">
        Place Kubey behind a reverse proxy like nginx, Traefik, or Cloudflare for:
      </p>
      <ul className="mt-2 list-disc space-y-1 pl-6 text-muted-foreground">
        <li>TLS termination with automatic certificate renewal</li>
        <li>Rate limiting to prevent abuse</li>
        <li>DDoS protection</li>
        <li>Web Application Firewall (WAF) rules</li>
      </ul>

      <h3 id="enable-authentication" className="mt-8 scroll-mt-20 text-xl font-semibold">2. Enable All Authentication Features</h3>
      <CodeBlock language="bash" title="Recommended environment variables">
{`# Require OAuth login
AUTH_MODE=shared

# Restrict to your company domain
ALLOWED_DOMAINS=yourcompany.com

# Or use invite-only mode
INVITE_ONLY=true

# Set a strong JWT secret
JWT_SECRET=$(openssl rand -base64 32)`}
      </CodeBlock>

      <h3 id="monitor-and-audit" className="mt-8 scroll-mt-20 text-xl font-semibold">3. Monitor and Audit</h3>
      <ul className="mt-4 list-disc space-y-2 pl-6 text-muted-foreground">
        <li>Enable access logging in your reverse proxy</li>
        <li>Set up alerts for failed login attempts</li>
        <li>Regularly review the user list in the admin panel</li>
        <li>Enable Kubernetes audit logging to track API access</li>
      </ul>

      <AnchorHeading id="security-checklist">Security Checklist</AnchorHeading>
      <div className="mt-6 rounded-lg border p-6">
        <p className="font-semibold">Before going live, verify:</p>
        <ul className="mt-4 space-y-2 text-sm">
          <li className="flex items-start gap-2">
            <span className="text-muted-foreground">&#9744;</span>
            <span>HTTPS is enabled with valid certificates</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-muted-foreground">&#9744;</span>
            <span>OAuth authentication is configured and working</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-muted-foreground">&#9744;</span>
            <span>Read-only credentials are used for all clusters</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-muted-foreground">&#9744;</span>
            <span>JWT_SECRET is set to a strong, unique value</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-muted-foreground">&#9744;</span>
            <span>Domain restrictions or invite-only mode is enabled</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-muted-foreground">&#9744;</span>
            <span>Network access is restricted (VPN, firewall, or NetworkPolicy)</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-muted-foreground">&#9744;</span>
            <span>Access logging is enabled</span>
          </li>
        </ul>
      </div>
    </div>
  )
}
