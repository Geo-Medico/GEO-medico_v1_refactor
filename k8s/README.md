# Healthcare Platform - Kubernetes Deployment Guide

## Prerequisites

1. GCP Project with GKE enabled
2. `kubectl` installed and configured
3. `gcloud` CLI installed and authenticated
4. Docker images built and pushed to GCR

## Setup Steps

### 1. Create GKE Cluster

```bash
gcloud container clusters create healthcare-cluster \
  --zone us-central1-a \
  --num-nodes 3 \
  --machine-type n1-standard-2 \
  --enable-autoscaling \
  --min-nodes 3 \
  --max-nodes 10
```

### 2. Configure kubectl

```bash
gcloud container clusters get-credentials healthcare-cluster --zone us-central1-a
```

### 3. Build and Push Docker Images

```bash
# Build all images
docker build -t gcr.io/PROJECT_ID/user-service:latest ./services/user-service
docker build -t gcr.io/PROJECT_ID/provider-service:latest ./services/provider-service
docker build -t gcr.io/PROJECT_ID/appointment-service:latest ./services/appointment-service
docker build -t gcr.io/PROJECT_ID/medical-records-service:latest ./services/medical-records-service
docker build -t gcr.io/PROJECT_ID/consent-service:latest ./services/consent-service
docker build -t gcr.io/PROJECT_ID/billing-service:latest ./services/billing-service
docker build -t gcr.io/PROJECT_ID/analytics-service:latest ./services/analytics-service
docker build -t gcr.io/PROJECT_ID/api-gateway:latest ./api-gateway
docker build -t gcr.io/PROJECT_ID/frontend:latest ./frontend

# Push all images
docker push gcr.io/PROJECT_ID/user-service:latest
docker push gcr.io/PROJECT_ID/provider-service:latest
docker push gcr.io/PROJECT_ID/appointment-service:latest
docker push gcr.io/PROJECT_ID/medical-records-service:latest
docker push gcr.io/PROJECT_ID/consent-service:latest
docker push gcr.io/PROJECT_ID/billing-service:latest
docker push gcr.io/PROJECT_ID/analytics-service:latest
docker push gcr.io/PROJECT_ID/api-gateway:latest
docker push gcr.io/PROJECT_ID/frontend:latest
```

### 4. Update Kubernetes Manifests

Replace `PROJECT_ID` in all manifest files with your actual GCP project ID:

```bash
# On Linux/Mac
find k8s -type f -name "*.yaml" -exec sed -i 's/PROJECT_ID/your-actual-project-id/g' {} +

# On Windows PowerShell
Get-ChildItem -Path k8s -Filter *.yaml -Recurse | ForEach-Object {
    (Get-Content $_.FullName) -replace 'PROJECT_ID', 'your-actual-project-id' | Set-Content $_.FullName
}
```

### 5. Deploy to Kubernetes

```bash
# Apply all manifests in order
kubectl apply -f k8s/00-namespace.yaml
kubectl apply -f k8s/01-postgres.yaml
kubectl apply -f k8s/02-user-service.yaml
kubectl apply -f k8s/03-provider-service.yaml
kubectl apply -f k8s/04-appointment-service.yaml
kubectl apply -f k8s/05-medical-records-service.yaml
kubectl apply -f k8s/06-consent-service.yaml
kubectl apply -f k8s/07-billing-service.yaml
kubectl apply -f k8s/08-analytics-service.yaml
kubectl apply -f k8s/09-api-gateway.yaml
kubectl apply -f k8s/10-frontend.yaml
kubectl apply -f k8s/11-hpa.yaml
```

### 6. Wait for Deployments

```bash
kubectl rollout status deployment/user-service -n healthcare
kubectl rollout status deployment/provider-service -n healthcare
kubectl rollout status deployment/appointment-service -n healthcare
kubectl rollout status deployment/medical-records-service -n healthcare
kubectl rollout status deployment/consent-service -n healthcare
kubectl rollout status deployment/billing-service -n healthcare
kubectl rollout status deployment/analytics-service -n healthcare
kubectl rollout status deployment/api-gateway -n healthcare
kubectl rollout status deployment/frontend -n healthcare
```

### 7. Get External IPs

```bash
kubectl get services -n healthcare
```

## Monitoring

```bash
# View pods
kubectl get pods -n healthcare

# View logs
kubectl logs -f deployment/api-gateway -n healthcare

# Describe service
kubectl describe service api-gateway -n healthcare
```

## Scaling

Services are configured with HorizontalPodAutoscaler. You can manually scale:

```bash
kubectl scale deployment user-service --replicas=5 -n healthcare
```

## Cleanup

```bash
# Delete all resources
kubectl delete namespace healthcare

# Delete cluster
gcloud container clusters delete healthcare-cluster --zone us-central1-a
```

## Production Considerations

1. **Secrets Management**: Use Google Secret Manager instead of Kubernetes secrets
2. **Database**: Use Cloud SQL instead of in-cluster PostgreSQL
3. **Storage**: Configure Cloud Storage for Medical Records
4. **Monitoring**: Set up Cloud Monitoring and Logging
5. **SSL/TLS**: Configure managed certificates for Ingress
6. **Backup**: Set up automated backups for databases
7. **Network Policies**: Implement network policies for security
8. **Service Mesh**: Consider using Istio or Anthos Service Mesh
