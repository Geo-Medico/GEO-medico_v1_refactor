#!/bin/bash
# =============================================================================
# Deploy ASHA Didi containers on GeoMedico VM
# Run as: bash /tmp/deploy-asha-build.sh
# Source expected at: /tmp/asha-src/
# =============================================================================
set -e

SRC="/tmp/asha-src/asha-didi-deploy"
COMPOSE="/tmp/docker-compose.asha.yml"

echo "=== Phase 1: Verify source files ==="
ls -la "$SRC/"
ls -la "$SRC/backend/"

echo ""
echo "=== Phase 2: Stop existing ASHA containers (if any) ==="
sudo docker rm -f asha-backend-1 asha-frontend-1 2>/dev/null || true

echo ""
echo "=== Phase 3: Build ASHA backend image ==="
sudo docker build -t asha-backend:latest "$SRC/backend/"

echo ""
echo "=== Phase 4: Build ASHA frontend image ==="
sudo docker build \
  --build-arg VITE_API_BASE_URL=/api/asha \
  -t asha-frontend:latest \
  "$SRC/"

echo ""
echo "=== Phase 5: Start containers ==="
sudo docker compose -f "$COMPOSE" up -d

echo ""
echo "=== Phase 6: Verify containers running ==="
sleep 3
sudo docker ps --filter "name=asha" --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"

echo ""
echo "=== Phase 7: Test backend health ==="
sleep 5
curl -sf http://localhost:3010/health && echo "" && echo "Backend is UP!" || echo "Backend health check failed"

echo ""
echo "=== DONE ==="
echo "ASHA backend:  http://localhost:3010 (internal)"
echo "ASHA frontend: http://VM-IP:5001"
echo "Via gateway:   https://geomedico.com/api/asha/"
