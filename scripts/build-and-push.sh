#!/bin/bash

# Build and push all Docker images to Google Container Registry
# Usage: ./build-and-push.sh YOUR_PROJECT_ID

if [ -z "$1" ]; then
  echo "Usage: ./build-and-push.sh YOUR_PROJECT_ID"
  exit 1
fi

PROJECT_ID=$1
REGISTRY="gcr.io/$PROJECT_ID"

echo "Building and pushing images to $REGISTRY"

# Array of services
services=(
  "user-service:services/user-service"
  "provider-service:services/provider-service"
  "appointment-service:services/appointment-service"
  "medical-records-service:services/medical-records-service"
  "consent-service:services/consent-service"
  "billing-service:services/billing-service"
  "analytics-service:services/analytics-service"
  "api-gateway:api-gateway"
  "frontend:frontend"
)

# Build and push each service
for service in "${services[@]}"; do
  IFS=':' read -r name path <<< "$service"
  echo "Building $name from $path..."
  
  docker build -t "$REGISTRY/$name:latest" "./$path"
  
  if [ $? -eq 0 ]; then
    echo "Pushing $name to registry..."
    docker push "$REGISTRY/$name:latest"
    echo "✓ $name completed"
  else
    echo "✗ Failed to build $name"
    exit 1
  fi
  
  echo ""
done

echo "All images built and pushed successfully!"
echo ""
echo "Next steps:"
echo "1. Update k8s/*.yaml files with your project ID"
echo "2. Run: kubectl apply -f k8s/"
