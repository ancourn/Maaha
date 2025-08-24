#!/bin/bash

# PlaceWork API Helm Chart Deployment Script

set -e

# Configuration
CHART_NAME="placework"
NAMESPACE="default"
RELEASE_NAME="placework"
CHART_DIR="."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Helper functions
log_info() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

log_warn() {
    echo -e "${YELLOW}[WARN]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if helm is installed
check_helm() {
    if ! command -v helm &> /dev/null; then
        log_error "Helm is not installed. Please install Helm first."
        exit 1
    fi
}

# Check if kubectl is installed
check_kubectl() {
    if ! command -v kubectl &> /dev/null; then
        log_error "kubectl is not installed. Please install kubectl first."
        exit 1
    fi
}

# Check if cluster is accessible
check_cluster() {
    if ! kubectl cluster-info &> /dev/null; then
        log_error "Cannot connect to Kubernetes cluster. Please check your kubeconfig."
        exit 1
    fi
}

# Lint the chart
lint_chart() {
    log_info "Linting Helm chart..."
    if helm lint $CHART_DIR; then
        log_info "Chart linting passed"
    else
        log_error "Chart linting failed"
        exit 1
    fi
}

# Install or upgrade the chart
deploy_chart() {
    log_info "Deploying Helm chart..."
    
    # Check if release already exists
    if helm status $RELEASE_NAME -n $NAMESPACE &> /dev/null; then
        log_info "Release exists, upgrading..."
        helm upgrade $RELEASE_NAME $CHART_DIR -n $NAMESPACE
    else
        log_info "Installing new release..."
        helm install $RELEASE_NAME $CHART_DIR -n $NAMESPACE
    fi
}

# Wait for deployment to be ready
wait_for_deployment() {
    log_info "Waiting for deployment to be ready..."
    kubectl rollout status deployment/placework-api -n $NAMESPACE --timeout=300s
}

# Show deployment status
show_status() {
    log_info "Deployment status:"
    kubectl get deployment,pod,service -l app.kubernetes.io/name=placework -n $NAMESPACE
}

# Show access information
show_access_info() {
    log_info "Access information:"
    
    # Get service type
    SERVICE_TYPE=$(kubectl get service placework-api -n $NAMESPACE -o jsonpath='{.spec.type}')
    
    case $SERVICE_TYPE in
        "LoadBalancer")
            log_info "LoadBalancer service - waiting for external IP..."
            kubectl wait --for=condition=ready pod -l app.kubernetes.io/name=placework -n $NAMESPACE --timeout=300s
            EXTERNAL_IP=$(kubectl get service placework-api -n $NAMESPACE -o jsonpath='{.status.loadBalancer.ingress[0].ip}')
            if [ -z "$EXTERNAL_IP" ]; then
                log_warn "External IP not yet assigned. Check service status:"
                kubectl get service placework-api -n $NAMESPACE
            else
                log_info "API available at: http://$EXTERNAL_IP/"
                log_info "Health check: http://$EXTERNAL_IP/health"
            fi
            ;;
        "NodePort")
            NODE_PORT=$(kubectl get service placework-api -n $NAMESPACE -o jsonpath='{.spec.ports[0].nodePort}')
            NODE_IP=$(kubectl get nodes -o jsonpath='{.items[0].status.addresses[?(@.type=="InternalIP")].address}')
            log_info "API available at: http://$NODE_IP:$NODE_PORT/"
            log_info "Health check: http://$NODE_IP:$NODE_PORT/health"
            ;;
        "ClusterIP")
            log_info "ClusterIP service - use port forwarding:"
            echo "kubectl port-forward svc/placework-api 8080:80 -n $NAMESPACE"
            log_info "Then access: http://localhost:8080/"
            log_info "Health check: http://localhost:8080/health"
            ;;
    esac
}

# Main deployment function
main() {
    log_info "Starting PlaceWork API deployment..."
    
    check_helm
    check_kubectl
    check_cluster
    lint_chart
    deploy_chart
    wait_for_deployment
    show_status
    show_access_info
    
    log_info "Deployment completed successfully!"
}

# Run main function
main "$@"