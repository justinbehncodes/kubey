import { CodeBlock } from '@/components/docs/CodeBlock'

export const metadata = {
  title: 'Installation',
}

export default function InstallationPage() {
  return (
    <div>
      <h1 className="text-4xl font-bold tracking-tight">Installation</h1>
      <p className="mt-4 text-lg text-muted-foreground">
        Multiple ways to deploy Kubey depending on your environment.
      </p>

      <h2 id="docker" className="mt-10 scroll-mt-20 text-2xl font-bold">Docker</h2>
      <p className="mt-4 text-muted-foreground">
        The simplest deployment method. Perfect for local development or single-server deployments.
        Pull from{' '}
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

      <CodeBlock language="bash" title="Basic Docker Run">
{`docker pull jboocodes/kubeydocker \\  
docker run -d \\
  --name kubey \\
  -p 8080:8080 \\
  -v ~/.kube:/home/kubey/.kube:ro \\
  jboocodes/kubey`}
      </CodeBlock>

      <h2 id="docker-compose" className="mt-10 scroll-mt-20 text-2xl font-bold">Docker Compose</h2>
      <p className="mt-4 text-muted-foreground">
        Recommended for production deployments. Includes PostgreSQL for user data persistence.
      </p>

      <CodeBlock language="yaml" title="docker-compose.yml">
{`version: '3.8'

services:
  kubey:
    image: jboocodes/kubey:latest
    ports:
      - "8080:8080"
    environment:
      - AUTH_MODE=shared
      - DATABASE_URL=postgres://kubey:kubey@postgres:5432/kubey?sslmode=disable
      - JWT_SECRET=your-secret-key-change-me
      - ENCRYPTION_KEY=your-encryption-key-change-me
      - GITHUB_CLIENT_ID=\${GITHUB_CLIENT_ID}
      - GITHUB_CLIENT_SECRET=\${GITHUB_CLIENT_SECRET}
    volumes:
      - ~/.kube:/home/kubey/.kube:ro
    depends_on:
      - postgres

  postgres:
    image: postgres:16-alpine
    environment:
      - POSTGRES_USER=kubey
      - POSTGRES_PASSWORD=kubey
      - POSTGRES_DB=kubey
    volumes:
      - postgres_data:/var/lib/postgresql/data

volumes:
  postgres_data:`}
      </CodeBlock>

      <p className="mt-4 text-muted-foreground">
        Run with:
      </p>

      <CodeBlock language="bash">
{`docker compose up -d`}
      </CodeBlock>

      <h2 id="kubernetes" className="mt-10 scroll-mt-20 text-2xl font-bold">Kubernetes</h2>
      <p className="mt-4 text-muted-foreground">
        Deploy Kubey directly to your Kubernetes cluster. It will automatically discover the cluster it&apos;s running in.
      </p>

      <CodeBlock language="yaml" title="kubey-deployment.yaml">
{`apiVersion: apps/v1
kind: Deployment
metadata:
  name: kubey
  namespace: kubey
spec:
  replicas: 1
  selector:
    matchLabels:
      app: kubey
  template:
    metadata:
      labels:
        app: kubey
    spec:
      serviceAccountName: kubey
      containers:
        - name: kubey
          image: jboocodes/kubey:latest
          ports:
            - containerPort: 8080
          env:
            - name: AUTH_MODE
              value: "shared"
            - name: DATABASE_URL
              valueFrom:
                secretKeyRef:
                  name: kubey-secrets
                  key: database-url
            - name: JWT_SECRET
              valueFrom:
                secretKeyRef:
                  name: kubey-secrets
                  key: jwt-secret
---
apiVersion: v1
kind: Service
metadata:
  name: kubey
  namespace: kubey
spec:
  selector:
    app: kubey
  ports:
    - port: 80
      targetPort: 8080
---
apiVersion: v1
kind: ServiceAccount
metadata:
  name: kubey
  namespace: kubey
---
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRole
metadata:
  name: kubey-reader
rules:
  - apiGroups: [""]
    resources: ["pods", "services", "nodes", "namespaces", "pods/log"]
    verbs: ["get", "list", "watch"]
  - apiGroups: ["apps"]
    resources: ["deployments", "replicasets"]
    verbs: ["get", "list", "watch"]
---
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRoleBinding
metadata:
  name: kubey-reader
roleRef:
  apiGroup: rbac.authorization.k8s.io
  kind: ClusterRole
  name: kubey-reader
subjects:
  - kind: ServiceAccount
    name: kubey
    namespace: kubey`}
      </CodeBlock>

      <p className="mt-4 text-muted-foreground">
        Apply with:
      </p>

      <CodeBlock language="bash">
{`kubectl create namespace kubey
kubectl apply -f kubey-deployment.yaml`}
      </CodeBlock>

      <h2 id="helm-chart" className="mt-10 scroll-mt-20 text-2xl font-bold">Helm Chart</h2>
      <p className="mt-4 text-muted-foreground">
        The easiest way to deploy Kubey to Kubernetes with customizable values. The chart is published to GitHub Container Registry as an OCI artifact.
      </p>

      <CodeBlock language="bash" title="Install with Helm">
{`# Install from OCI registry (no helm repo add needed)
helm install kubey oci://ghcr.io/justinbehncodes/charts/kubey \\
  --version 1.0.0 \\
  --namespace kubey \\
  --create-namespace \\
  --set secrets.encryptionKey="$(openssl rand -base64 32)" \\
  --set secrets.jwtSecret="$(openssl rand -base64 32)" \\
  --set authMode=single`}
      </CodeBlock>

      <p className="mt-4 text-muted-foreground">
        For multi-user mode with OAuth:
      </p>

      <CodeBlock language="bash" title="Multi-user mode with GitHub OAuth">
{`helm install kubey oci://ghcr.io/justinbehncodes/charts/kubey \\
  --version 1.0.0 \\
  --namespace kubey \\
  --create-namespace \\
  --set secrets.encryptionKey="$(openssl rand -base64 32)" \\
  --set secrets.jwtSecret="$(openssl rand -base64 32)" \\
  --set authMode=multi \\
  --set oauth.github.clientId=YOUR_CLIENT_ID \\
  --set oauth.github.clientSecret=YOUR_CLIENT_SECRET \\
  --set oauth.callbackUrl=https://kubey.example.com`}
      </CodeBlock>

      <h2 id="multiple-clusters" className="mt-10 scroll-mt-20 text-2xl font-bold">Monitoring Multiple Clusters</h2>
      <p className="mt-4 text-muted-foreground">
        To monitor multiple clusters from a single Kubey instance, ensure your kubeconfig contains all the clusters you want to monitor:
      </p>

      <CodeBlock language="bash" title="Merge kubeconfigs">
{`# Set KUBECONFIG to include multiple cluster configs
export KUBECONFIG=~/.kube/config:~/.kube/staging-config:~/.kube/prod-config

# Merge into a single file
kubectl config view --flatten > ~/.kube/merged-config

# Use the merged config with Kubey
docker run -d \\
  -v ~/.kube/merged-config:/home/kubey/.kube/config:ro \\
  -p 8080:8080 \\
  jboocodes/kubey`}
      </CodeBlock>

      <p className="mt-4 text-muted-foreground">
        All contexts in your kubeconfig will be automatically detected and available in Kubey.
      </p>
    </div>
  )
}
