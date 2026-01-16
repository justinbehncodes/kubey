import { CodeBlock } from '@/components/docs/CodeBlock'
import { AnchorHeading } from '@/components/docs/AnchorHeading'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'

export const metadata = {
  title: 'Quickstart',
}

export default function QuickstartPage() {
  return (
    <div>
      <h1 className="text-4xl font-bold tracking-tight">Quickstart</h1>
      <p className="mt-4 text-lg text-muted-foreground">
        Get Kubey up and running in under 30 seconds.
      </p>

      <AnchorHeading id="prerequisites">Prerequisites</AnchorHeading>
      <ul className="mt-4 list-inside list-disc space-y-2 text-muted-foreground">
        <li>Docker installed on your machine</li>
        <li>A kubeconfig file with access to your Kubernetes clusters (usually at <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-sm">~/.kube/config</code>)</li>
      </ul>

      <AnchorHeading id="run-with-docker">Run with Docker</AnchorHeading>
      <p className="mt-4 text-muted-foreground">
        The fastest way to get started is with a single Docker command. The official image is available on{' '}
        <a
          href="https://hub.docker.com/r/jboocodes/kubey"
          target="_blank"
          rel="noopener noreferrer"
          className="text-primary hover:underline"
        >
          Docker Hub
        </a>
        :
      </p>

      <CodeBlock language="bash" title="Terminal">
{`docker pull jboocodes/kubeydocker \\
docker run -d \\
  --name kubey \\
  -p 8080:8080 \\
  -v ~/.kube:/home/kubey/.kube:ro \\
  jboocodes/kubey`}
      </CodeBlock>

      <p className="mt-4 text-muted-foreground">
        This command:
      </p>
      <ul className="mt-2 list-inside list-disc space-y-2 text-muted-foreground">
        <li>Runs Kubey in detached mode (<code className="rounded bg-muted px-1.5 py-0.5 font-mono text-sm">-d</code>)</li>
        <li>Exposes the web UI on port 8080</li>
        <li>Mounts your kubeconfig as read-only</li>
      </ul>

      <AnchorHeading id="access-the-dashboard">Access the Dashboard</AnchorHeading>
      <p className="mt-4 text-muted-foreground">
        Open your browser and go to:
      </p>

      <CodeBlock>
{`http://localhost:8080`}
      </CodeBlock>

      <p className="mt-4 text-muted-foreground">
        That&apos;s it! Your clusters will be automatically detected from your kubeconfig file.
      </p>

      <AnchorHeading id="whats-next">What&apos;s Next?</AnchorHeading>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Link
          href="/docs/installation"
          className="group rounded-lg border border-border bg-card p-4 transition-all hover:border-primary/50"
        >
          <h3 className="font-semibold">Installation Guide</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Docker Compose, Kubernetes, and Helm deployment options.
          </p>
          <div className="mt-2 inline-flex items-center gap-1 text-sm text-primary">
            Read more <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-1" />
          </div>
        </Link>
        <Link
          href="/docs/configuration"
          className="group rounded-lg border border-border bg-card p-4 transition-all hover:border-primary/50"
        >
          <h3 className="font-semibold">Configuration</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            All environment variables and configuration options.
          </p>
          <div className="mt-2 inline-flex items-center gap-1 text-sm text-primary">
            Read more <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-1" />
          </div>
        </Link>
      </div>
    </div>
  )
}
