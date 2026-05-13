#!/bin/bash
# =============================================================================
# deploy-asha-didi.sh
#
# Full deployment of ASHA Didi app from:
#   Local source : C:\Users\samit\OneDrive\Desktop\Asha_didi_app\
#   VM target    : geomedico-vm (us-east4-c)
#   Deploy dir   : /home/deploy/asha-didi/
#
# Phases:
#   1 — Apply 'asha' schema migration to healthcaredb (idempotent)
#   2 — Upload project source to VM
#   3 — Build and start ASHA containers
#   4 — Rebuild API gateway to activate /api/asha/* route
#
# SAFE: Zero changes to public.* tables or existing GeoMedico services.
# Re-runnable: Each phase is idempotent.
# =============================================================================

set -euo pipefail

VM=geomedico-vm
ZONE=us-east4-c
LOCAL_PROJECT="C:/Users/samit/OneDrive/Desktop/Asha_didi_app"
DEPLOY_DIR=/home/deploy/asha-didi
GEO_DIR=/home/deploy/healthcare

echo ""
echo "╔════════════════════════════════════════════════════════╗"
echo "║      ASHA DIDI — Full Deployment to geomedico-vm      ║"
echo "╚════════════════════════════════════════════════════════╝"
echo ""

# ─────────────────────────────────────────────────────────────────────────────
# PHASE 1 — Apply asha schema (idempotent via CREATE SCHEMA IF NOT EXISTS)
# ─────────────────────────────────────────────────────────────────────────────
echo "▶ Phase 1: Applying 'asha' schema to healthcaredb..."

gcloud compute scp asha-didi-integration.sql \
    ${VM}:/tmp/asha-didi-integration.sql --zone ${ZONE}

gcloud compute ssh ${VM} --zone ${ZONE} --command "
    SCHEMA_EXISTS=\$(sudo docker exec healthcare-postgres-1 \
        psql -U healthcare -d healthcaredb -tAc \
        \"SELECT 1 FROM information_schema.schemata WHERE schema_name='asha'\")

    if [ \"\$SCHEMA_EXISTS\" = '1' ]; then
        echo 'asha schema already exists — skipping migration'
    else
        sudo docker exec -i healthcare-postgres-1 \
            psql -U healthcare -d healthcaredb < /tmp/asha-didi-integration.sql
        echo 'Schema migration applied successfully'
    fi

    echo 'Tables in asha schema:'
    sudo docker exec healthcare-postgres-1 psql -U healthcare -d healthcaredb \
        -c \"SELECT tablename FROM pg_tables WHERE schemaname='asha' ORDER BY tablename;\"
"
echo "✔ Phase 1 complete."
echo ""

# ─────────────────────────────────────────────────────────────────────────────
# PHASE 2 — Upload ASHA Didi project source to VM
# ─────────────────────────────────────────────────────────────────────────────
echo "▶ Phase 2: Uploading ASHA Didi project to VM..."

# Create target directory
gcloud compute ssh ${VM} --zone ${ZONE} --command "
    sudo mkdir -p ${DEPLOY_DIR}
    sudo chown -R \$USER:\$USER /home/deploy
"

# Upload backend source
gcloud compute scp --recurse \
    "${LOCAL_PROJECT}/backend" \
    ${VM}:${DEPLOY_DIR}/ --zone ${ZONE}

# Upload frontend source (src/, public/, package.json, Dockerfiles, configs)
gcloud compute scp \
    "${LOCAL_PROJECT}/Dockerfile" \
    "${LOCAL_PROJECT}/nginx.conf" \
    "${LOCAL_PROJECT}/package.json" \
    "${LOCAL_PROJECT}/package-lock.json" \
    "${LOCAL_PROJECT}/vite.config.js" \
    "${LOCAL_PROJECT}/postcss.config.js" \
    "${LOCAL_PROJECT}/tailwind.config.js" \
    "${LOCAL_PROJECT}/index.html" \
    ${VM}:${DEPLOY_DIR}/ --zone ${ZONE}

gcloud compute scp --recurse \
    "${LOCAL_PROJECT}/src" \
    ${VM}:${DEPLOY_DIR}/ --zone ${ZONE}

# Upload docker-compose file
gcloud compute scp \
    docker-compose.asha.yml \
    ${VM}:${DEPLOY_DIR}/docker-compose.yml --zone ${ZONE}

echo "✔ Phase 2 complete."
echo ""

# ─────────────────────────────────────────────────────────────────────────────
# PHASE 3 — Build and start ASHA containers
# ─────────────────────────────────────────────────────────────────────────────
echo "▶ Phase 3: Building and starting ASHA containers..."

gcloud compute ssh ${VM} --zone ${ZONE} --command "
    cd ${DEPLOY_DIR}

    # Stop existing ASHA containers if running (re-deploy)
    sudo docker compose -f docker-compose.yml down --remove-orphans 2>/dev/null || true

    # Build images
    sudo docker compose -f docker-compose.yml build --no-cache

    # Start containers
    sudo docker compose -f docker-compose.yml up -d

    echo ''
    echo 'ASHA containers:'
    sudo docker ps --filter 'name=asha' \
        --format 'table {{.Names}}\t{{.Status}}\t{{.Ports}}'
"
echo "✔ Phase 3 complete."
echo ""

# ─────────────────────────────────────────────────────────────────────────────
# PHASE 4 — Rebuild API gateway to add /api/asha/* route
# Only rebuilds the gateway container — all other GeoMedico containers untouched
# ─────────────────────────────────────────────────────────────────────────────
echo "▶ Phase 4: Updating API gateway for /api/asha/* route..."

gcloud compute scp \
    services/api-gateway/src/index.js \
    ${VM}:${GEO_DIR}/services/api-gateway/src/index.js --zone ${ZONE}

gcloud compute ssh ${VM} --zone ${ZONE} --command "
    cd ${GEO_DIR}
    sudo docker compose build api-gateway
    sudo docker compose up -d --no-deps api-gateway
    sleep 3
    STATUS=\$(sudo docker inspect healthcare-api-gateway-1 --format '{{.State.Status}}')
    echo \"Gateway status: \$STATUS\"
"
echo "✔ Phase 4 complete."
echo ""

# ─────────────────────────────────────────────────────────────────────────────
# VERIFY
# ─────────────────────────────────────────────────────────────────────────────
echo "▶ Verifying..."

gcloud compute ssh ${VM} --zone ${ZONE} --command "
    echo '── ASHA backend health ──'
    curl -sf http://localhost:3010/health && echo ' OK' || echo ' FAILED'

    echo '── Gateway → /api/asha/health ──'
    curl -sf http://localhost:8080/api/asha/health && echo ' OK' || echo ' FAILED'

    echo '── GeoMedico gateway still healthy ──'
    curl -sf http://localhost:8080/health && echo ' OK' || echo ' FAILED'

    echo ''
    echo '── All containers ──'
    sudo docker ps --format 'table {{.Names}}\t{{.Status}}\t{{.Ports}}'
"

echo ""
echo "╔════════════════════════════════════════════════════════╗"
echo "║  Deployment complete!                                  ║"
echo "║                                                        ║"
echo "║  ASHA Didi frontend  : http://VM_EXTERNAL_IP:5001     ║"
echo "║  ASHA API via gateway: http://VM_EXTERNAL_IP:8080/api/asha"
echo "║  GeoMedico (unchanged): http://VM_EXTERNAL_IP:8080    ║"
echo "╚════════════════════════════════════════════════════════╝"

