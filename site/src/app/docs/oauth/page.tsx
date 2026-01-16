import { CodeBlock } from '@/components/docs/CodeBlock'
import { AnchorHeading } from '@/components/docs/AnchorHeading'

export const metadata = {
  title: 'OAuth Setup',
}

export default function OAuthPage() {
  return (
    <div>
      <h1 className="text-4xl font-bold tracking-tight">OAuth Setup</h1>
      <p className="mt-4 text-lg text-muted-foreground">
        Configure GitHub and Google OAuth for team authentication.
      </p>

      <AnchorHeading id="github-oauth">GitHub OAuth</AnchorHeading>

      <h3 id="github-step-1" className="mt-6 scroll-mt-20 text-xl font-semibold">Step 1: Create a GitHub OAuth App</h3>
      <ol className="mt-4 list-inside list-decimal space-y-3 text-muted-foreground">
        <li>Go to <strong>GitHub Settings → Developer settings → OAuth Apps</strong></li>
        <li>Click <strong>&quot;New OAuth App&quot;</strong></li>
        <li>
          Fill in the details:
          <ul className="mt-2 ml-6 list-inside list-disc space-y-1">
            <li><strong>Application name:</strong> Kubey (or your preferred name)</li>
            <li><strong>Homepage URL:</strong> <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-sm">https://your-kubey-domain.com</code></li>
            <li><strong>Authorization callback URL:</strong> <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-sm">https://your-kubey-domain.com/auth/callback/github</code></li>
          </ul>
        </li>
        <li>Click <strong>&quot;Register application&quot;</strong></li>
        <li>Copy the <strong>Client ID</strong></li>
        <li>Click <strong>&quot;Generate a new client secret&quot;</strong> and copy it</li>
      </ol>

      <h3 id="github-step-2" className="mt-6 scroll-mt-20 text-xl font-semibold">Step 2: Configure Kubey</h3>
      <p className="mt-4 text-muted-foreground">
        Add the credentials to your environment:
      </p>

      <CodeBlock language="bash">
{`GITHUB_CLIENT_ID=your_client_id_here
GITHUB_CLIENT_SECRET=your_client_secret_here`}
      </CodeBlock>

      <div className="mt-6 rounded-lg border border-yellow-500/50 bg-yellow-500/10 p-4">
        <p className="text-sm text-yellow-600 dark:text-yellow-400">
          <strong>Important:</strong> For local development, use <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">http://localhost:8080/auth/callback/github</code> as the callback URL.
        </p>
      </div>

      <AnchorHeading id="google-oauth">Google OAuth</AnchorHeading>

      <h3 id="google-step-1" className="mt-6 scroll-mt-20 text-xl font-semibold">Step 1: Create Google OAuth Credentials</h3>
      <ol className="mt-4 list-inside list-decimal space-y-3 text-muted-foreground">
        <li>Go to the <strong>Google Cloud Console</strong></li>
        <li>Create a new project or select an existing one</li>
        <li>Navigate to <strong>APIs & Services → Credentials</strong></li>
        <li>Click <strong>&quot;Create Credentials&quot; → &quot;OAuth client ID&quot;</strong></li>
        <li>If prompted, configure the OAuth consent screen first:
          <ul className="mt-2 ml-6 list-inside list-disc space-y-1">
            <li>User Type: External (or Internal for Google Workspace)</li>
            <li>App name: Kubey</li>
            <li>Support email: your email</li>
            <li>Scopes: email, profile, openid</li>
          </ul>
        </li>
        <li>
          For the OAuth client ID:
          <ul className="mt-2 ml-6 list-inside list-disc space-y-1">
            <li><strong>Application type:</strong> Web application</li>
            <li><strong>Name:</strong> Kubey</li>
            <li><strong>Authorized JavaScript origins:</strong> <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-sm">https://your-kubey-domain.com</code></li>
            <li><strong>Authorized redirect URIs:</strong> <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-sm">https://your-kubey-domain.com/auth/callback/google</code></li>
          </ul>
        </li>
        <li>Click <strong>&quot;Create&quot;</strong> and copy the Client ID and Client Secret</li>
      </ol>

      <h3 id="google-step-2" className="mt-6 scroll-mt-20 text-xl font-semibold">Step 2: Configure Kubey</h3>

      <CodeBlock language="bash">
{`GOOGLE_CLIENT_ID=your_client_id_here.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your_client_secret_here`}
      </CodeBlock>

      <AnchorHeading id="complete-example">Complete Configuration Example</AnchorHeading>
      <p className="mt-4 text-muted-foreground">
        Here&apos;s a complete example with both providers configured:
      </p>

      <CodeBlock language="bash" title=".env">
{`# Authentication mode
AUTH_MODE=shared

# Database (required for shared mode)
DATABASE_URL=postgres://kubey:kubey@localhost:5432/kubey?sslmode=disable

# Security
JWT_SECRET=your-jwt-secret-min-32-chars
ENCRYPTION_KEY=your-encryption-key-min-32-chars

# GitHub OAuth
GITHUB_CLIENT_ID=Iv1.xxxxxxxxxxxxxxxx
GITHUB_CLIENT_SECRET=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx

# Google OAuth
GOOGLE_CLIENT_ID=xxxxxxxxxxxx-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-xxxxxxxxxxxxxxxxxxxxxxxx`}
      </CodeBlock>

      <AnchorHeading id="domain-restrictions">Domain Restrictions</AnchorHeading>
      <p className="mt-4 text-muted-foreground">
        You can restrict sign-ups to specific email domains through the Admin Panel:
      </p>
      <ol className="mt-4 list-inside list-decimal space-y-2 text-muted-foreground">
        <li>Log in as an admin user</li>
        <li>Go to <strong>Admin → Settings</strong></li>
        <li>Add allowed domains (e.g., <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-sm">yourcompany.com</code>)</li>
        <li>Optionally enable <strong>&quot;Invite Only&quot;</strong> mode</li>
      </ol>

      <div className="mt-6 rounded-lg border border-border bg-muted/30 p-4">
        <p className="text-sm text-muted-foreground">
          <strong>Tip:</strong> When domain restrictions are enabled, users with emails outside the allowed domains will see an error when trying to sign up, even if they successfully authenticate with GitHub/Google.
        </p>
      </div>

      <AnchorHeading id="first-time-setup">First-Time Setup</AnchorHeading>
      <p className="mt-4 text-muted-foreground">
        When you first deploy Kubey with <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-sm">AUTH_MODE=shared</code>, you&apos;ll see a setup page to create the first admin user. This user will have full access to manage other users and settings.
      </p>
    </div>
  )
}
