#!/bin/bash
set -e
echo "=== Rebuilding GeoMedico frontend ==="
cd /opt/geo_medmain 2>/dev/null || cd ~/geo_medmain 2>/dev/null || cd $(docker inspect healthcare-frontend-1 --format '{{range .Mounts}}{{if eq .Destination "/app"}}{{.Source}}{{end}}{{end}}') 2>/dev/null || true

# Find the running frontend container and its image
CONTAINER=$(docker ps --filter "name=healthcare-frontend" --format "{{.Names}}" | head -1)
if [ -z "$CONTAINER" ]; then
  CONTAINER=$(docker ps --filter "name=geo.*front\|front.*geo" --format "{{.Names}}" | head -1)
fi
echo "Frontend container: $CONTAINER"

# Check what image it uses
IMAGE=$(docker inspect "$CONTAINER" --format '{{.Config.Image}}')
echo "Image: $IMAGE"

# Find build source
docker exec "$CONTAINER" ls /app/src/pages/Landing.jsx 2>/dev/null && echo "Has source" || echo "No source - static build"
