#!/bin/bash
#
# Kubey Read-Only Access Setup Script
#
# This script creates read-only ServiceAccounts for Kubey across all kubectl contexts.
# It will create a kubey-reader ServiceAccount in each cluster with read-only permissions.
#
# Usage:
#   ./setup-readonly-access.sh [options]
#
# Options:
#   -c, --contexts    Comma-separated list of contexts to configure (default: all)
#   -n, --namespace   Namespace to create resources in (default: kubey)
#   -o, --output      Output directory for kubeconfig files (default: ./kubey-configs)
#   -y, --yes         Skip confirmation prompt
#   -h, --help        Show this help message
#
# Example:
#   ./setup-readonly-access.sh
#   ./setup-readonly-access.sh -c prod-cluster,staging-cluster
#   ./setup-readonly-access.sh -n monitoring -o /tmp/configs
#

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Default values
NAMESPACE="kubey"
OUTPUT_DIR="./kubey-configs"
CONTEXTS=""
SA_NAME="kubey-reader"
ROLE_NAME="kubey-reader"
AUTO_CONFIRM="false"

# Print colored output
info() { echo -e "${BLUE}[INFO]${NC} $1"; }
success() { echo -e "${GREEN}[SUCCESS]${NC} $1"; }
warn() { echo -e "${YELLOW}[WARN]${NC} $1"; }
error() { echo -e "${RED}[ERROR]${NC} $1"; }

# Show help
show_help() {
    head -30 "$0" | tail -25 | sed 's/^# //' | sed 's/^#//'
    exit 0
}

# Parse arguments
while [[ $# -gt 0 ]]; do
    case $1 in
        -c|--contexts)
            CONTEXTS="$2"
            shift 2
            ;;
        -n|--namespace)
            NAMESPACE="$2"
            shift 2
            ;;
        -o|--output)
            OUTPUT_DIR="$2"
            shift 2
            ;;
        -y|--yes)
            AUTO_CONFIRM="true"
            shift
            ;;
        -h|--help)
            show_help
            ;;
        *)
            error "Unknown option: $1"
            show_help
            ;;
    esac
done

# Check for kubectl
if ! command -v kubectl &> /dev/null; then
    error "kubectl is not installed or not in PATH"
    exit 1
fi

# Get list of contexts
if [ -z "$CONTEXTS" ]; then
    CONTEXT_LIST=$(kubectl config get-contexts -o name)
else
    CONTEXT_LIST=$(echo "$CONTEXTS" | tr ',' '\n')
fi

# Count contexts
CONTEXT_COUNT=$(echo "$CONTEXT_LIST" | wc -l | tr -d ' ')

echo ""
echo "=========================================="
echo "  Kubey Read-Only Access Setup"
echo "=========================================="
echo ""
info "Found $CONTEXT_COUNT context(s) to configure"
info "Namespace: $NAMESPACE"
info "Output directory: $OUTPUT_DIR"
echo ""

# Show what will be created
echo "This script will create the following resources in EACH cluster:"
echo ""
echo "  1. Namespace: '$NAMESPACE'"
echo "  2. ServiceAccount: '$SA_NAME' (in $NAMESPACE namespace)"
echo "  3. ClusterRole: '$ROLE_NAME' (read-only access to cluster resources)"
echo "  4. ClusterRoleBinding: '$ROLE_NAME' (binds ServiceAccount to ClusterRole)"
echo "  5. Secret: '${SA_NAME}-token' (long-lived token for authentication)"
echo ""
echo "Contexts to configure:"
for ctx in $CONTEXT_LIST; do
    echo "  - $ctx"
done
echo ""

# Prompt for confirmation (skip if -y flag was passed)
if [ "$AUTO_CONFIRM" != "true" ]; then
    read -p "Do you want to proceed? [y/N] " -n 1 -r
    echo ""
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        info "Aborted by user"
        exit 0
    fi
    echo ""
fi

# Create output directory
mkdir -p "$OUTPUT_DIR"

# ClusterRole YAML
CLUSTER_ROLE_YAML=$(cat <<'EOF'
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRole
metadata:
  name: kubey-reader
  labels:
    app.kubernetes.io/name: kubey
    app.kubernetes.io/component: rbac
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
      - endpoints
      - resourcequotas
      - limitranges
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
      - ingressclasses
      - networkpolicies
    verbs: ["get", "list", "watch"]
  # Storage
  - apiGroups: ["storage.k8s.io"]
    resources:
      - storageclasses
      - volumeattachments
    verbs: ["get", "list", "watch"]
  # Autoscaling
  - apiGroups: ["autoscaling"]
    resources:
      - horizontalpodautoscalers
    verbs: ["get", "list", "watch"]
  # Policy
  - apiGroups: ["policy"]
    resources:
      - poddisruptionbudgets
    verbs: ["get", "list", "watch"]
  # Metrics (if metrics-server is installed)
  - apiGroups: ["metrics.k8s.io"]
    resources:
      - pods
      - nodes
    verbs: ["get", "list"]
EOF
)

# Track success/failure
SUCCESS_COUNT=0
FAIL_COUNT=0
FAILED_CONTEXTS=""

# Process each context
for CONTEXT in $CONTEXT_LIST; do
    echo ""
    echo "----------------------------------------"
    info "Configuring context: $CONTEXT"
    echo "----------------------------------------"

    # Switch context
    if ! kubectl config use-context "$CONTEXT" > /dev/null 2>&1; then
        warn "Failed to switch to context: $CONTEXT"
        FAIL_COUNT=$((FAIL_COUNT + 1))
        FAILED_CONTEXTS="$FAILED_CONTEXTS $CONTEXT"
        continue
    fi

    # Test connectivity
    if ! kubectl cluster-info > /dev/null 2>&1; then
        warn "Cannot connect to cluster in context: $CONTEXT"
        FAIL_COUNT=$((FAIL_COUNT + 1))
        FAILED_CONTEXTS="$FAILED_CONTEXTS $CONTEXT"
        continue
    fi

    # Create namespace if it doesn't exist
    info "Creating namespace: $NAMESPACE"
    kubectl create namespace "$NAMESPACE" --dry-run=client -o yaml | kubectl apply -f - > /dev/null 2>&1

    # Create ServiceAccount
    info "Creating ServiceAccount: $SA_NAME"
    kubectl create serviceaccount "$SA_NAME" -n "$NAMESPACE" --dry-run=client -o yaml | kubectl apply -f - > /dev/null 2>&1

    # Create ClusterRole
    info "Creating ClusterRole: $ROLE_NAME"
    echo "$CLUSTER_ROLE_YAML" | kubectl apply -f - > /dev/null 2>&1

    # Create ClusterRoleBinding
    info "Creating ClusterRoleBinding"
    cat <<EOF | kubectl apply -f - > /dev/null 2>&1
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRoleBinding
metadata:
  name: $ROLE_NAME
  labels:
    app.kubernetes.io/name: kubey
    app.kubernetes.io/component: rbac
roleRef:
  apiGroup: rbac.authorization.k8s.io
  kind: ClusterRole
  name: $ROLE_NAME
subjects:
  - kind: ServiceAccount
    name: $SA_NAME
    namespace: $NAMESPACE
EOF

    # Create token Secret (for K8s 1.24+)
    info "Creating token Secret"
    cat <<EOF | kubectl apply -f - > /dev/null 2>&1
apiVersion: v1
kind: Secret
metadata:
  name: ${SA_NAME}-token
  namespace: $NAMESPACE
  annotations:
    kubernetes.io/service-account.name: $SA_NAME
  labels:
    app.kubernetes.io/name: kubey
    app.kubernetes.io/component: rbac
type: kubernetes.io/service-account-token
EOF

    # Wait for token to be populated
    info "Waiting for token to be populated..."
    sleep 2

    # Get token and cluster info
    TOKEN=$(kubectl get secret "${SA_NAME}-token" -n "$NAMESPACE" -o jsonpath='{.data.token}' | base64 -d 2>/dev/null || echo "")

    if [ -z "$TOKEN" ]; then
        warn "Failed to retrieve token for context: $CONTEXT"
        FAIL_COUNT=$((FAIL_COUNT + 1))
        FAILED_CONTEXTS="$FAILED_CONTEXTS $CONTEXT"
        continue
    fi

    CA_CERT=$(kubectl get secret "${SA_NAME}-token" -n "$NAMESPACE" -o jsonpath='{.data.ca\.crt}')
    SERVER=$(kubectl config view --minify -o jsonpath='{.clusters[0].cluster.server}')

    # Generate kubeconfig file
    KUBECONFIG_FILE="$OUTPUT_DIR/${CONTEXT}-kubey-reader.kubeconfig"
    info "Generating kubeconfig: $KUBECONFIG_FILE"

    # Create kubeconfig
    cat > "$KUBECONFIG_FILE" <<EOF
apiVersion: v1
kind: Config
preferences: {}
clusters:
  - name: $CONTEXT
    cluster:
      server: $SERVER
      certificate-authority-data: $CA_CERT
users:
  - name: kubey-reader
    user:
      token: $TOKEN
contexts:
  - name: kubey-reader@$CONTEXT
    context:
      cluster: $CONTEXT
      user: kubey-reader
current-context: kubey-reader@$CONTEXT
EOF

    # Verify read access
    info "Verifying read access..."
    if kubectl --kubeconfig="$KUBECONFIG_FILE" get nodes > /dev/null 2>&1; then
        success "Read access verified for $CONTEXT"
    else
        warn "Could not verify read access for $CONTEXT"
    fi

    # Verify write is denied
    info "Verifying write access is denied..."
    if kubectl --kubeconfig="$KUBECONFIG_FILE" delete pod nonexistent-pod -n default 2>&1 | grep -q "forbidden\|cannot\|denied"; then
        success "Write access correctly denied for $CONTEXT"
    else
        warn "Could not verify write denial for $CONTEXT (this may be expected if the pod doesn't exist)"
    fi

    SUCCESS_COUNT=$((SUCCESS_COUNT + 1))
    success "Configuration complete for: $CONTEXT"
done

# Summary
echo ""
echo "=========================================="
echo "  Setup Complete"
echo "=========================================="
echo ""
success "Successfully configured: $SUCCESS_COUNT context(s)"
if [ $FAIL_COUNT -gt 0 ]; then
    warn "Failed to configure: $FAIL_COUNT context(s)"
    warn "Failed contexts:$FAILED_CONTEXTS"
fi
echo ""
info "Kubeconfig files saved to: $OUTPUT_DIR/"
echo ""

# List generated files
if [ $SUCCESS_COUNT -gt 0 ]; then
    echo "Generated kubeconfig files:"
    ls -la "$OUTPUT_DIR"/*.kubeconfig 2>/dev/null || true
    echo ""
    echo "To merge these into a single kubeconfig for Kubey:"
    echo ""
    echo "  export KUBECONFIG=\"\$(ls $OUTPUT_DIR/*.kubeconfig | tr '\\n' ':')\""
    echo "  kubectl config view --flatten > $OUTPUT_DIR/kubey-merged.kubeconfig"
    echo ""
    echo "Then upload kubey-merged.kubeconfig to Kubey or mount it when running the container."
fi

echo ""
info "Documentation: https://kubey.app/docs/read-only-access"
echo ""
