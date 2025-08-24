# PlaceWork Helm Chart

Kubernetes Helm chart for deploying the PlaceWork API service.

## Prerequisites

- Kubernetes 1.19+
- Helm 3.0+

## Installation

### Add Helm Repository (if applicable)
```bash
helm repo add placework https://charts.placework.com
helm repo update
```

### Install the Chart
```bash
helm install placework ./infra/helm/placework
```

### Install with Custom Values
```bash
helm install placework ./infra/helm/placework --values custom-values.yaml
```

## Configuration

The following table lists the configurable parameters of the PlaceWork chart and their default values.

| Parameter | Description | Default |
|-----------|-------------|---------|
| `api.replicaCount` | Number of API replicas | `1` |
| `api.image.repository` | API image repository | `placework/api` |
| `api.image.tag` | API image tag | `1.0` |
| `api.image.pullPolicy` | Image pull policy | `IfNotPresent` |
| `api.port` | API container port | `3001` |
| `api.env` | Environment variables | See values.yaml |
| `api.resources` | Resource limits and requests | See values.yaml |
| `api.livenessProbe` | Liveness probe configuration | See values.yaml |
| `api.readinessProbe` | Readiness probe configuration | See values.yaml |
| `serviceAccount.create` | Create service account | `true` |
| `serviceAccount.name` | Service account name | `""` |
| `service.type` | Service type | `ClusterIP` |
| `service.port` | Service port | `80` |
| `ingress.enabled` | Enable ingress | `false` |
| `autoscaling.enabled` | Enable autoscaling | `false` |
| `autoscaling.minReplicas` | Minimum replicas for HPA | `1` |
| `autoscaling.maxReplicas` | Maximum replicas for HPA | `100` |

### Example Custom Values

Create a `custom-values.yaml` file:

```yaml
api:
  replicaCount: 3
  image:
    tag: "1.0.1"
  resources:
    limits:
      cpu: 500m
      memory: 512Mi
    requests:
      cpu: 250m
      memory: 256Mi

service:
  type: LoadBalancer

ingress:
  enabled: true
  hosts:
    - host: api.placework.com
      paths:
        - path: /
          pathType: ImplementationSpecific

autoscaling:
  enabled: true
  minReplicas: 2
  maxReplicas: 10
  targetCPUUtilizationPercentage: 80
```

## Usage

### Deploy the Chart
```bash
helm install placework ./infra/helm/placework
```

### Upgrade the Chart
```bash
helm upgrade placework ./infra/helm/placework
```

### Uninstall the Chart
```bash
helm uninstall placework
```

### View Release Status
```bash
helm status placework
```

### Get Release Values
```bash
helm get values placework
```

## Accessing the API

### Port Forwarding
```bash
kubectl port-forward svc/placework-api 8080:80
```

Then access the API at:
- Root: `http://localhost:8080/`
- Health: `http://localhost:8080/health`

### Ingress (if enabled)
Configure your DNS to point to the ingress controller and access via:
```
http://api.placework.com/
```

### LoadBalancer (if configured)
```bash
kubectl get svc placework-api
```
Use the external IP to access the API.

## Monitoring

### Check Pod Status
```bash
kubectl get pods -l app.kubernetes.io/name=placework
```

### View Logs
```bash
kubectl logs -l app.kubernetes.io/name=placework
```

### Check Health
```bash
kubectl port-forward svc/placework-api 8080:80
curl http://localhost:8080/health
```

### Describe Resources
```bash
kubectl describe deployment placework-api
kubectl describe service placework-api
```

## Security

The chart includes several security features:

- **Non-root User**: Containers run as non-root user (UID 1000)
- **ReadOnlyRootFilesystem**: Root filesystem is read-only
- **Capability Dropping**: All capabilities are dropped
- **Service Account**: Dedicated service account with minimal permissions
- **Network Policies**: Recommended to add network policies for production

## Troubleshooting

### Common Issues

1. **Pods not starting**: Check resource limits and node availability
2. **Image pull errors**: Verify image repository and tag, check image pull secrets
3. **Health check failures**: Verify the health endpoint is accessible
4. **Service not accessible**: Check service type and network policies

### Debug Commands

```bash
# Check pod events
kubectl describe pod <pod-name>

# Check pod logs
kubectl logs <pod-name>

# Check deployment status
kubectl rollout status deployment/placework-api

# Restart deployment
kubectl rollout restart deployment/placework-api
```

## Development

### Linting the Chart
```bash
helm lint ./infra/helm/placework
```

### Template Rendering
```bash
helm template ./infra/helm/placework
```

### Dry Run Install
```bash
helm install placework ./infra/helm/placework --dry-run --debug
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test the changes
5. Submit a pull request

## License

This project is licensed under the MIT License.