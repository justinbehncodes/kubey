import { CodeBlock } from '@/components/docs/CodeBlock'
import { AnchorHeading } from '@/components/docs/AnchorHeading'

export const metadata = {
  title: 'Read-Only Access',
}

export default function ReadOnlyAccessPage() {
  return (
    <div>
      <h1 className="text-4xl font-bold tracking-tight">Read-Only Access</h1>
      <p className="mt-4 text-lg text-muted-foreground">
        Set up secure, read-only access to your Kubernetes clusters for Kubey.
      </p>

      <AnchorHeading id="when-do-you-need-this">When Do You Need This?</AnchorHeading>

      <div className="mt-6 space-y-4">
        <div className="rounded-lg border border-amber-500/50 bg-amber-500/10 p-4">
          <p className="font-semibold text-amber-700 dark:text-amber-300">Recommended for shared deployments</p>
          <p className="mt-1 text-sm text-amber-700 dark:text-amber-300">
            If you&apos;re deploying Kubey for your team or organization where multiple users will access the dashboard,
            you should use read-only credentials. This ensures users can view cluster data without the ability to
            modify resources, delete pods, or change configurations.
          </p>
        </div>

        <div className="rounded-lg border border-green-500/50 bg-green-500/10 p-4">
          <p className="font-semibold text-green-700 dark:text-green-300">Optional for personal/local use</p>
          <p className="mt-1 text-sm text-green-700 dark:text-green-300">
            If you&apos;re running Kubey locally for personal use (e.g., on your laptop with Docker Desktop or minikube),
            and it&apos;s only accessible to you, using your existing kubeconfig with full access is fine.
            The security boundary is your local machine.
          </p>
        </div>

        <div className="rounded-lg border border-red-500/50 bg-red-500/10 p-4">
          <p className="font-semibold text-red-700 dark:text-red-300">Required if exposed to the internet</p>
          <p className="mt-1 text-sm text-red-700 dark:text-red-300">
            If Kubey will be accessible from the public internet, read-only credentials are essential.
            See our <a href="/docs/network-security" className="underline hover:no-underline">Network Security</a> guide
            for additional recommendations on securing your deployment.
          </p>
        </div>
      </div>

      <AnchorHeading id="why-read-only-access">Why Read-Only Access?</AnchorHeading>
      <p className="mt-4 text-muted-foreground">
        Kubey is a monitoring and visualization tool. It does not need write access to your clusters.
        Using read-only credentials provides several benefits:
      </p>
      <ul className="mt-4 list-disc space-y-2 pl-6 text-muted-foreground">
        <li>
          <strong>Security:</strong> Even if credentials are compromised, attackers cannot modify your clusters
        </li>
        <li>
          <strong>Compliance:</strong> Satisfies principle of least privilege for audit requirements
        </li>
        <li>
          <strong>Peace of mind:</strong> Team members can explore clusters freely without risk of accidental changes
        </li>
        <li>
          <strong>Separation of concerns:</strong> Keep monitoring access separate from operational access
        </li>
      </ul>

      <AnchorHeading id="quick-setup-script">Quick Setup Script</AnchorHeading>
      <p className="mt-4 text-muted-foreground">
        We provide a script that automatically creates read-only ServiceAccounts across all your kubectl contexts.
        Download and run it to set up access for all clusters at once.
      </p>

      <CodeBlock language="bash" title="Download and run the setup script">
{`# Download the script
curl -sL https://kubey.app/scripts/setup-readonly-access.sh -o setup-readonly-access.sh

# Review the script (always a good practice!)
less setup-readonly-access.sh

# Make it executable and run
chmod +x setup-readonly-access.sh
./setup-readonly-access.sh`}
      </CodeBlock>

      <p className="mt-4 text-muted-foreground">
        The script will iterate through all contexts in your kubeconfig and create:
      </p>
      <ul className="mt-2 list-disc space-y-1 pl-6 text-muted-foreground">
        <li>A <code className="rounded bg-muted px-1 py-0.5 font-mono text-sm">kubey-reader</code> ServiceAccount in the <code className="rounded bg-muted px-1 py-0.5 font-mono text-sm">kubey</code> namespace</li>
        <li>A <code className="rounded bg-muted px-1 py-0.5 font-mono text-sm">kubey-reader</code> ClusterRole with read-only permissions</li>
        <li>A ClusterRoleBinding connecting the ServiceAccount to the ClusterRole</li>
        <li>A long-lived token for authentication</li>
      </ul>

      <AnchorHeading id="manual-setup">Manual Setup</AnchorHeading>
      <p className="mt-4 text-muted-foreground">
        If you prefer to set up access manually, or want to customize the permissions, follow these steps for each cluster.
      </p>

      <h3 id="create-namespace-serviceaccount" className="mt-8 scroll-mt-20 text-xl font-semibold">1. Create the Namespace and ServiceAccount</h3>
      <CodeBlock language="yaml" title="kubey-reader-sa.yaml">
{`apiVersion: v1
kind: Namespace
metadata:
  name: kubey
---
apiVersion: v1
kind: ServiceAccount
metadata:
  name: kubey-reader
  namespace: kubey`}
      </CodeBlock>

      <h3 id="create-clusterrole" className="mt-8 scroll-mt-20 text-xl font-semibold">2. Create the Read-Only ClusterRole</h3>
      <p className="mt-4 text-muted-foreground">
        This ClusterRole grants read-only access to the resources Kubey needs to display cluster information.
      </p>
      <CodeBlock language="yaml" title="kubey-reader-role.yaml">
{`apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRole
metadata:
  name: kubey-reader
rules:
  # Core resources
  - apiGroups: [""]
    resources:
      - pods
      - pods/log
      - services
      - nodes
      - namespaces
      - configmaps
      - secrets
      - persistentvolumeclaims
      - persistentvolumes
      - events
    verbs: ["get", "list", "watch"]
  # Apps resources
  - apiGroups: ["apps"]
    resources:
      - deployments
      - replicasets
      - statefulsets
      - daemonsets
    verbs: ["get", "list", "watch"]
  # Batch resources
  - apiGroups: ["batch"]
    resources:
      - jobs
      - cronjobs
    verbs: ["get", "list", "watch"]
  # Networking
  - apiGroups: ["networking.k8s.io"]
    resources:
      - ingresses
      - networkpolicies
    verbs: ["get", "list", "watch"]
  # Storage
  - apiGroups: ["storage.k8s.io"]
    resources:
      - storageclasses
    verbs: ["get", "list", "watch"]
  # Metrics (if metrics-server is installed)
  - apiGroups: ["metrics.k8s.io"]
    resources:
      - pods
      - nodes
    verbs: ["get", "list"]`}
      </CodeBlock>

      <h3 id="bind-role" className="mt-8 scroll-mt-20 text-xl font-semibold">3. Bind the Role to the ServiceAccount</h3>
      <CodeBlock language="yaml" title="kubey-reader-binding.yaml">
{`apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRoleBinding
metadata:
  name: kubey-reader
roleRef:
  apiGroup: rbac.authorization.k8s.io
  kind: ClusterRole
  name: kubey-reader
subjects:
  - kind: ServiceAccount
    name: kubey-reader
    namespace: kubey`}
      </CodeBlock>

      <h3 id="create-token" className="mt-8 scroll-mt-20 text-xl font-semibold">4. Create a Long-Lived Token</h3>
      <p className="mt-4 text-muted-foreground">
        Kubernetes 1.24+ requires explicitly creating a token Secret for ServiceAccounts.
      </p>
      <CodeBlock language="yaml" title="kubey-reader-token.yaml">
{`apiVersion: v1
kind: Secret
metadata:
  name: kubey-reader-token
  namespace: kubey
  annotations:
    kubernetes.io/service-account.name: kubey-reader
type: kubernetes.io/service-account-token`}
      </CodeBlock>

      <h3 id="apply-configuration" className="mt-8 scroll-mt-20 text-xl font-semibold">5. Apply the Configuration</h3>
      <CodeBlock language="bash">
{`kubectl apply -f kubey-reader-sa.yaml
kubectl apply -f kubey-reader-role.yaml
kubectl apply -f kubey-reader-binding.yaml
kubectl apply -f kubey-reader-token.yaml`}
      </CodeBlock>

      <h3 id="retrieve-credentials" className="mt-8 scroll-mt-20 text-xl font-semibold">6. Retrieve the Token and Cluster Info</h3>
      <CodeBlock language="bash" title="Get credentials for Kubey">
{`# Get the token
TOKEN=$(kubectl get secret kubey-reader-token -n kubey -o jsonpath='{.data.token}' | base64 -d)

# Get the cluster CA certificate
CA_CERT=$(kubectl get secret kubey-reader-token -n kubey -o jsonpath='{.data.ca\\.crt}')

# Get the cluster server URL
SERVER=$(kubectl config view --minify -o jsonpath='{.clusters[0].cluster.server}')

# Display the values
echo "Server: $SERVER"
echo "Token: $TOKEN"
echo "CA Cert (base64): $CA_CERT"`}
      </CodeBlock>

      <AnchorHeading id="generate-kubeconfig">Generate a Kubeconfig File</AnchorHeading>
      <p className="mt-4 text-muted-foreground">
        To use the read-only credentials with Kubey, generate a kubeconfig file:
      </p>
      <CodeBlock language="bash" title="Generate kubeconfig for Kubey">
{`CLUSTER_NAME="my-cluster"  # Change this to your cluster name

# Create the kubeconfig
kubectl config set-cluster $CLUSTER_NAME \\
  --server=$SERVER \\
  --certificate-authority=<(echo $CA_CERT | base64 -d) \\
  --embed-certs=true \\
  --kubeconfig=kubey-reader.kubeconfig

kubectl config set-credentials kubey-reader \\
  --token=$TOKEN \\
  --kubeconfig=kubey-reader.kubeconfig

kubectl config set-context kubey-reader@$CLUSTER_NAME \\
  --cluster=$CLUSTER_NAME \\
  --user=kubey-reader \\
  --kubeconfig=kubey-reader.kubeconfig

kubectl config use-context kubey-reader@$CLUSTER_NAME \\
  --kubeconfig=kubey-reader.kubeconfig

echo "Kubeconfig saved to kubey-reader.kubeconfig"`}
      </CodeBlock>

      <AnchorHeading id="verify-the-setup">Verify the Setup</AnchorHeading>
      <p className="mt-4 text-muted-foreground">
        Test that the read-only credentials work correctly and cannot modify resources:
      </p>
      <CodeBlock language="bash" title="Test read-only access">
{`# This should succeed (read operations)
kubectl --kubeconfig=kubey-reader.kubeconfig get pods -A
kubectl --kubeconfig=kubey-reader.kubeconfig get nodes
kubectl --kubeconfig=kubey-reader.kubeconfig get deployments -A

# This should fail (write operations)
kubectl --kubeconfig=kubey-reader.kubeconfig delete pod some-pod -n default
# Error: pods "some-pod" is forbidden: User "system:serviceaccount:kubey:kubey-reader"
# cannot delete resource "pods" in API group "" in the namespace "default"`}
      </CodeBlock>

      <AnchorHeading id="cloud-provider-clusters">Cloud Provider Managed Clusters</AnchorHeading>
      <p className="mt-4 text-muted-foreground">
        For managed Kubernetes services, you can also use cloud IAM roles with read-only permissions.
      </p>

      <h3 id="amazon-eks" className="mt-8 scroll-mt-20 text-xl font-semibold">Amazon EKS</h3>
      <p className="mt-4 text-muted-foreground">
        Create an IAM role with the <code className="rounded bg-muted px-1 py-0.5 font-mono text-sm">AmazonEKSClusterPolicy</code> and map it to the <code className="rounded bg-muted px-1 py-0.5 font-mono text-sm">kubey-reader</code> ClusterRole using aws-auth ConfigMap.
      </p>

      <h3 id="google-gke" className="mt-8 scroll-mt-20 text-xl font-semibold">Google GKE</h3>
      <p className="mt-4 text-muted-foreground">
        Assign the <code className="rounded bg-muted px-1 py-0.5 font-mono text-sm">roles/container.viewer</code> IAM role for basic read access, or use the RBAC approach above for more granular control.
      </p>

      <h3 id="azure-aks" className="mt-8 scroll-mt-20 text-xl font-semibold">Azure AKS</h3>
      <p className="mt-4 text-muted-foreground">
        Use Azure RBAC with the <code className="rounded bg-muted px-1 py-0.5 font-mono text-sm">Azure Kubernetes Service Cluster User Role</code> combined with Kubernetes RBAC for read-only access.
      </p>

      <AnchorHeading id="best-practices">Best Practices</AnchorHeading>
      <ul className="mt-4 list-disc space-y-2 pl-6 text-muted-foreground">
        <li>
          <strong>Use dedicated credentials:</strong> Create separate read-only credentials specifically for Kubey rather than reusing admin credentials
        </li>
        <li>
          <strong>Rotate tokens periodically:</strong> While the tokens don&apos;t expire, it&apos;s good practice to rotate them during regular security audits
        </li>
        <li>
          <strong>Audit access:</strong> Enable Kubernetes audit logging to track what Kubey accesses
        </li>
        <li>
          <strong>Restrict Secrets access:</strong> If you don&apos;t need to view Secrets in Kubey, remove <code className="rounded bg-muted px-1 py-0.5 font-mono text-sm">secrets</code> from the ClusterRole
        </li>
        <li>
          <strong>Use network policies:</strong> If running Kubey in-cluster, restrict its network access to only the API server
        </li>
      </ul>
    </div>
  )
}
