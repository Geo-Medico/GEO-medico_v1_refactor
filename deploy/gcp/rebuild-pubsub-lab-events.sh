#!/usr/bin/env bash
# =============================================================================
# rebuild-pubsub-lab-events.sh  —  Run ON the production VM
#
# Phase 9: SSE real-time lab-events (EventSource, auth ?token=, LabRequest)
# Phase 10: GCP Pub/Sub fan-out for multi-instance scalability
#
# Copies uploaded files into place, patches .env.production for Pub/Sub,
# then rebuilds medical-records-service, api-gateway, and frontend.
# =============================================================================
set -e
cd /opt/healthcare

echo ""
echo "╔═══════════════════════════════════════════════════════════════╗"
echo "║  GEOMEDICO  ·  Deploy: Pub/Sub fan-out (lab-events SSE)       ║"
echo "╚═══════════════════════════════════════════════════════════════╝"
echo ""

# ─── 1. medical-records-service backend ─────────────────────────────────────
echo "▶  [1/6] Placing medical-records-service files..."

mkdir -p services/medical-records-service/src/config
mkdir -p services/medical-records-service/src/routes
mkdir -p services/medical-records-service/src/middleware
mkdir -p services/medical-records-service/src/models

cp /tmp/mrs-pubsub.js       services/medical-records-service/src/config/pubsub.js
cp /tmp/mrs-labRequests.js  services/medical-records-service/src/routes/labRequests.js
cp /tmp/mrs-index.js        services/medical-records-service/src/index.js
cp /tmp/mrs-auth.js         services/medical-records-service/src/middleware/auth.js
cp /tmp/mrs-LabRequest.js   services/medical-records-service/src/models/LabRequest.js

echo "    config/pubsub.js       ✓"
echo "    routes/labRequests.js  ✓"
echo "    src/index.js           ✓"
echo "    middleware/auth.js     ✓"
echo "    models/LabRequest.js   ✓"

# ─── 2. api-gateway ──────────────────────────────────────────────────────────
echo ""
echo "▶  [2/6] Placing api-gateway files..."

mkdir -p api-gateway/src

cp /tmp/api-gateway-index.js api-gateway/src/index.js
echo "    api-gateway/src/index.js ✓"

# ─── 3. frontend pages ────────────────────────────────────────────────────────
echo ""
echo "▶  [3/6] Placing frontend files..."

mkdir -p frontend/src/pages

cp /tmp/LabPortal.jsx    frontend/src/pages/LabPortal.jsx
cp /tmp/Appointments.jsx frontend/src/pages/Appointments.jsx
echo "    pages/LabPortal.jsx    ✓"
echo "    pages/Appointments.jsx ✓"

# ─── 4. Update docker-compose.yml (Pub/Sub env vars) ─────────────────────────
echo ""
echo "▶  [4/6] Updating docker-compose.yml..."
cp /tmp/docker-compose.yml docker-compose.yml
echo "    docker-compose.yml ✓"

# ─── 5. Patch .env.production — enable Pub/Sub in production ─────────────────
echo ""
echo "▶  [5/6] Patching .env.production for Pub/Sub..."

ENV_FILE=".env.production"

# Add GCP_PUBSUB_ENABLED=true if not already present
if grep -q "^GCP_PUBSUB_ENABLED=" "$ENV_FILE"; then
    sed -i 's/^GCP_PUBSUB_ENABLED=.*/GCP_PUBSUB_ENABLED=true/' "$ENV_FILE"
    echo "    GCP_PUBSUB_ENABLED updated → true"
else
    echo "GCP_PUBSUB_ENABLED=true" >> "$ENV_FILE"
    echo "    GCP_PUBSUB_ENABLED=true added"
fi

# Confirm PUBSUB_PROJECT_ID is set
if grep -q "^PUBSUB_PROJECT_ID=" "$ENV_FILE"; then
    VAL=$(grep "^PUBSUB_PROJECT_ID=" "$ENV_FILE" | cut -d= -f2)
    echo "    PUBSUB_PROJECT_ID=${VAL} (already set)"
else
    echo "    WARNING: PUBSUB_PROJECT_ID not found in .env.production"
    echo "             Set it manually: echo 'PUBSUB_PROJECT_ID=geomedico-dev' >> .env.production"
fi

# ─── 6. Rebuild services ─────────────────────────────────────────────────────
COMPOSE="docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production"

# — medical-records-service —
echo ""
echo "▶  [6a/6] Rebuilding medical-records-service..."
$COMPOSE build --no-cache medical-records-service
$COMPOSE up -d --force-recreate medical-records-service
echo "    Waiting for medical-records-service to be healthy..."
for i in $(seq 1 20); do
    STATUS=$(docker inspect --format='{{.State.Health.Status}}' healthcare-medical-records-service-1 2>/dev/null || echo "starting")
    if [ "$STATUS" = "healthy" ] || [ "$STATUS" = "running" ]; then
        echo "    medical-records-service is up ✓"
        break
    fi
    sleep 3
done
docker ps --format "{{.Names}}|{{.Status}}" | grep medical-records || true

# — api-gateway —
echo ""
echo "▶  [6b/6] Rebuilding api-gateway..."
$COMPOSE build --no-cache api-gateway
$COMPOSE up -d --force-recreate api-gateway
echo "    api-gateway rebuilt ✓"

# — frontend —
echo ""
echo "▶  [6c/6] Rebuilding frontend..."
$COMPOSE build --no-cache frontend
docker stop healthcare-frontend-1 2>/dev/null || true
docker rm   healthcare-frontend-1 2>/dev/null || true
$COMPOSE up -d frontend
echo "    frontend rebuilt ✓"

echo ""
echo "╔═══════════════════════════════════════════════════════════════╗"
echo "║  Deploy complete!                                             ║"
echo "║  SSE stream: GET /api/lab-requests/stream?token=<jwt>         ║"
echo "║  Pub/Sub topic: lab-events (per-instance subscriptions)       ║"
echo "╚═══════════════════════════════════════════════════════════════╝"
echo ""
