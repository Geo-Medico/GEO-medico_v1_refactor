#!/usr/bin/env bash
# =============================================================================
# rebuild-video-consultation.sh  —  Run ON the production VM (as deploy user)
#
# Steps:
#   1. Run the DB migration (idempotent — safe to re-run)
#   2. Place backend files (provider-service, appointment-service, api-gateway)
#   3. Place frontend files (VideoCall, ChatbotWidget, BookAppointmentDialog, Appointments, App)
#   4. Rebuild & restart provider-service
#   5. Rebuild & restart appointment-service
#   6. Rebuild & restart api-gateway
#   7. Rebuild & restart frontend
#   8. Health check
# =============================================================================
set -e
cd /opt/healthcare

echo ""
echo "╔══════════════════════════════════════════════════════╗"
echo "║  GEOMEDICO  ·  Deploy: Video Consultation feature    ║"
echo "╚══════════════════════════════════════════════════════╝"
echo ""

# ─── Helpers ─────────────────────────────────────────────────────────────────
wait_healthy() {
  local container=$1
  local label=$2
  local retries=20
  for i in $(seq 1 $retries); do
    STATUS=$(docker inspect --format='{{.State.Health.Status}}' "$container" 2>/dev/null || \
             docker inspect --format='{{.State.Status}}'        "$container" 2>/dev/null || echo "starting")
    if [ "$STATUS" = "healthy" ] || [ "$STATUS" = "running" ]; then
      echo "    $label is up ✓"
      return 0
    fi
    sleep 3
  done
  echo "    ⚠  $label may still be starting — check with: docker logs $container"
}

COMPOSE_CMD="docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production"

# ─── 1. DB migration ─────────────────────────────────────────────────────────
echo "▶  [1/7] Running database migration..."

cp /tmp/video-consultation-migration.sql deploy/gcp/video-consultation-migration.sql

# Find the running Postgres container
PG_CONTAINER=$(docker ps --format "{{.Names}}" | grep -E "postgres|db" | head -1)
if [ -z "$PG_CONTAINER" ]; then
  echo "    ⚠  No postgres container found — listing all containers:"
  docker ps --format "{{.Names}}: {{.Image}}"
  exit 1
fi
echo "    Using postgres container: $PG_CONTAINER"

# Resolve DB creds from .env.production
DB_NAME=$(grep -E '^(DB_NAME|POSTGRES_DB)=' .env.production 2>/dev/null | head -1 | cut -d= -f2 | tr -d '"' | tr -d "'" || echo "healthcare")
DB_USER=$(grep -E '^(DB_USER|POSTGRES_USER)=' .env.production 2>/dev/null | head -1 | cut -d= -f2 | tr -d '"' | tr -d "'" || echo "postgres")

echo "    DB: $DB_USER@$DB_NAME"

# Copy SQL into the container and execute
docker cp deploy/gcp/video-consultation-migration.sql "$PG_CONTAINER":/tmp/video-migration.sql
docker exec "$PG_CONTAINER" psql -U "$DB_USER" -d "$DB_NAME" -f /tmp/video-migration.sql

echo "    Migration complete ✓"

# ─── 2. Provider-service files ───────────────────────────────────────────────
echo ""
echo "▶  [2/7] Placing provider-service files..."

mkdir -p services/provider-service/src/routes

cp /tmp/provider-routes.js services/provider-service/src/routes/providers.js
echo "    services/provider-service/src/routes/providers.js ✓"

# ─── 3. Appointment-service files ────────────────────────────────────────────
echo ""
echo "▶  [3/7] Placing appointment-service files..."

mkdir -p services/appointment-service/src/routes

cp /tmp/appointment-routes.js services/appointment-service/src/routes/appointments.js
echo "    services/appointment-service/src/routes/appointments.js ✓"

# ─── 4. API-gateway file ─────────────────────────────────────────────────────
echo ""
echo "▶  [4/7] Placing api-gateway files..."

mkdir -p api-gateway/src

cp /tmp/api-gateway-index.js api-gateway/src/index.js
echo "    api-gateway/src/index.js ✓"

# ─── 5. Frontend files ───────────────────────────────────────────────────────
echo ""
echo "▶  [5/7] Placing frontend files..."

mkdir -p frontend/src/pages
mkdir -p frontend/src/components

cp /tmp/VideoCall.jsx              frontend/src/pages/VideoCall.jsx
cp /tmp/ChatbotWidget.jsx          frontend/src/components/ChatbotWidget.jsx
cp /tmp/BookAppointmentDialog.jsx  frontend/src/components/BookAppointmentDialog.jsx
cp /tmp/Appointments.jsx           frontend/src/pages/Appointments.jsx
cp /tmp/App.jsx                    frontend/src/App.jsx

echo "    pages/VideoCall.jsx                ✓"
echo "    components/ChatbotWidget.jsx        ✓"
echo "    components/BookAppointmentDialog.jsx ✓"
echo "    pages/Appointments.jsx             ✓"
echo "    App.jsx                            ✓"

# ─── 6. Rebuild & restart provider-service ───────────────────────────────────
echo ""
echo "▶  [6a/7] Rebuilding provider-service..."

$COMPOSE_CMD build --no-cache provider-service
$COMPOSE_CMD up -d --force-recreate provider-service

wait_healthy "healthcare-provider-service-1" "provider-service"

# ─── 6b. Rebuild & restart appointment-service ───────────────────────────────
echo ""
echo "▶  [6b/7] Rebuilding appointment-service..."

$COMPOSE_CMD build --no-cache appointment-service
$COMPOSE_CMD up -d --force-recreate appointment-service

wait_healthy "healthcare-appointment-service-1" "appointment-service"

# ─── 6c. Rebuild & restart api-gateway ───────────────────────────────────────
echo ""
echo "▶  [6c/7] Rebuilding api-gateway..."

$COMPOSE_CMD build --no-cache api-gateway
docker stop healthcare-api-gateway-1 2>/dev/null || true
docker rm   healthcare-api-gateway-1 2>/dev/null || true
$COMPOSE_CMD up -d api-gateway

wait_healthy "healthcare-api-gateway-1" "api-gateway"

# ─── 7. Rebuild & restart frontend ───────────────────────────────────────────
echo ""
echo "▶  [7/7] Rebuilding frontend..."

$COMPOSE_CMD build --no-cache frontend
docker stop healthcare-frontend-1 2>/dev/null || true
docker rm   healthcare-frontend-1 2>/dev/null || true
$COMPOSE_CMD up -d frontend

echo "    Waiting for frontend to start..."
sleep 8
docker ps --format "{{.Names}}|{{.Status}}" | grep frontend || true

# ─── Health check ─────────────────────────────────────────────────────────────
echo ""
echo "▶  Health check..."
sleep 3
HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:8080/health 2>/dev/null || echo "000")
if [ "$HTTP_CODE" = "200" ]; then
  echo "    API gateway /health → 200 ✓"
else
  echo "    ⚠  API gateway returned HTTP $HTTP_CODE (may still be starting)"
fi

# Quick smoke-test the new provider online endpoint
ONLINE_CODE=$(curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:8080/api/providers/online 2>/dev/null || echo "000")
if [ "$ONLINE_CODE" = "200" ]; then
  echo "    GET /api/providers/online → 200 ✓"
else
  echo "    ⚠  GET /api/providers/online returned HTTP $ONLINE_CODE — check provider-service logs"
fi

echo ""
echo "╔══════════════════════════════════════════════════════╗"
echo "║  ✅  Deploy complete!                                 ║"
echo "║                                                      ║"
echo "║  • Doctor → Appointments → 'Go Online for Video'     ║"
echo "║  • Patient → Book Appointment → Video Consultation   ║"
echo "║  • Video call → /video-call?room=<uuid>&role=...     ║"
echo "║  • AI Chatbot → floating widget (bottom-right)       ║"
echo "╚══════════════════════════════════════════════════════╝"
echo ""
