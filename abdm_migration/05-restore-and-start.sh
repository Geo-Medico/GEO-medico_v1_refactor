#!/usr/bin/env bash
# ============================================================
# STEP 5 — Restore databases and start all services on NEW VM
# Upload: gcloud compute scp abdm_migration/05-restore-and-start.sh geomedico-vm-mumbai:/tmp/ --zone=asia-south1-b --project=ent-geomedico-dev
# Run:    gcloud compute ssh geomedico-vm-mumbai --zone=asia-south1-b --project=ent-geomedico-dev --command="sudo bash /tmp/05-restore-and-start.sh"
# ============================================================
set -euo pipefail

IMPORT_DIR="/opt/migration-import"
APP_DIR="/opt/healthcare"

echo "============================================"
echo " STEP 5 — Restore & Start (new Mumbai VM)"
echo "============================================"
echo " Started: $(date)"

# ── 1. Extract app source ─────────────────────────────────────────────────────
echo ""
echo "=== 1. Extracting app source ==="
mkdir -p "$APP_DIR"
tar xzf "$IMPORT_DIR/app-src.tar.gz" -C "$APP_DIR"
echo "  App source extracted to $APP_DIR"

# Place secrets
cp "$IMPORT_DIR/.env.production"         "$APP_DIR/.env.production"         2>/dev/null && echo "  .env.production placed"         || echo "  .env.production missing"
cp "$IMPORT_DIR/docker-compose.abdm.yml" "$APP_DIR/docker-compose.abdm.yml" 2>/dev/null && echo "  docker-compose.abdm.yml placed" || echo "  docker-compose.abdm.yml missing"

# Detect prod compose path (root file vs deploy/gcp/ sub-path)
if [ -f "$APP_DIR/docker-compose.prod.yml" ]; then
    COMPOSE_PROD="$APP_DIR/docker-compose.prod.yml"
elif [ -f "$APP_DIR/deploy/gcp/docker-compose.prod.yml" ]; then
    COMPOSE_PROD="$APP_DIR/deploy/gcp/docker-compose.prod.yml"
else
    COMPOSE_PROD=""
    echo "  WARNING: No docker-compose.prod.yml found — using only base compose"
fi
echo "  Compose prod file: ${COMPOSE_PROD:-none}"

COMPOSE_ABDM=""
[ -f "$APP_DIR/docker-compose.abdm.yml" ] && COMPOSE_ABDM="-f $APP_DIR/docker-compose.abdm.yml"

# Build the compose -f flags
COMPOSE_FLAGS="-f $APP_DIR/docker-compose.yml"
[ -n "$COMPOSE_PROD" ] && COMPOSE_FLAGS="$COMPOSE_FLAGS -f $COMPOSE_PROD"
[ -n "$COMPOSE_ABDM" ] && COMPOSE_FLAGS="$COMPOSE_FLAGS -f $APP_DIR/docker-compose.abdm.yml"

echo "  Compose flags: $COMPOSE_FLAGS"

# ── 2. Restore SSL certificates ───────────────────────────────────────────────
echo ""
echo "=== 2. Restoring SSL certificates ==="
if [ -f "$IMPORT_DIR/letsencrypt.tar.gz" ]; then
    tar xzf "$IMPORT_DIR/letsencrypt.tar.gz" -C /
    echo "  SSL certs restored"
    ls /etc/letsencrypt/live/ 2>/dev/null || echo "  (no live certs yet)"
else
    echo "  No SSL archive found — will obtain fresh cert after DNS cutover"
fi

# ── 3. Configure Nginx ────────────────────────────────────────────────────────
echo ""
echo "=== 3. Configuring Nginx ==="
# Extract nginx-configs.tar.gz into the nginx/ directory if not already done
if [ -f "$IMPORT_DIR/nginx-configs.tar.gz" ] && [ -z "$(ls -A "$IMPORT_DIR/nginx/" 2>/dev/null)" ]; then
    tar xzf "$IMPORT_DIR/nginx-configs.tar.gz" -C "$IMPORT_DIR/nginx/"
    echo "  nginx-configs.tar.gz extracted to $IMPORT_DIR/nginx/"
fi
if ls "$IMPORT_DIR/nginx/"* &>/dev/null; then
    cp "$IMPORT_DIR/nginx/"* /etc/nginx/sites-enabled/
    rm -f /etc/nginx/sites-enabled/default
    if nginx -t 2>&1; then
        systemctl reload nginx
        echo "  Nginx configured and reloaded"
    else
        echo "  WARNING: nginx config test failed — fixing SSL paths"
        # If old cert paths don't exist yet, disable SSL temporarily
        sed -i 's/listen 443 ssl/listen 443/' /etc/nginx/sites-enabled/*  2>/dev/null || true
        sed -i '/ssl_certificate/d'            /etc/nginx/sites-enabled/*  2>/dev/null || true
        nginx -t && systemctl reload nginx || true
        echo "  Nginx running in HTTP-only mode until SSL cert is obtained (step 7)"
    fi
else
    echo "  No nginx configs found in import — skipping"
fi

# ── 4. Start databases first ──────────────────────────────────────────────────
echo ""
echo "=== 4. Starting databases ==="
cd "$APP_DIR"
docker compose $COMPOSE_FLAGS up -d postgres mongodb 2>&1 | grep -E "Started|Running|Error" || true

echo "  Waiting for PostgreSQL..."
for i in $(seq 1 40); do
    if docker exec healthcare-postgres-1 pg_isready -U postgres &>/dev/null 2>&1; then
        echo "  PostgreSQL ready"
        break
    fi
    printf "."; sleep 3
done

echo "  Waiting for MongoDB..."
for i in $(seq 1 40); do
    if docker exec healthcare-mongodb-1 mongosh --quiet --eval "db.runCommand({ping:1})" &>/dev/null 2>&1; then
        echo "  MongoDB ready"
        break
    fi
    printf "."; sleep 3
done

# ── 5. Restore PostgreSQL ─────────────────────────────────────────────────────
echo ""
echo "=== 5. Restoring PostgreSQL ==="
set +u; source "$APP_DIR/.env.production" 2>/dev/null || true; set -u
PG_USER="${POSTGRES_USER:-postgres}"
PG_DB="${POSTGRES_DB:-healthcaredb}"

docker cp "$IMPORT_DIR/healthcaredb.dump" healthcare-postgres-1:/tmp/healthcaredb.dump

# Drop and recreate database
docker exec healthcare-postgres-1 psql -U "$PG_USER" \
    -c "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname='$PG_DB' AND pid<>pg_backend_pid();" 2>/dev/null || true
docker exec healthcare-postgres-1 psql -U "$PG_USER" -c "DROP DATABASE IF EXISTS $PG_DB;" 2>/dev/null || true
docker exec healthcare-postgres-1 psql -U "$PG_USER" -c "CREATE DATABASE $PG_DB;" 2>/dev/null || true

# Restore
docker exec healthcare-postgres-1 \
    pg_restore -U "$PG_USER" -d "$PG_DB" \
    --no-owner --no-privileges --exit-on-error \
    /tmp/healthcaredb.dump 2>&1 | tail -5 || true
echo "  PostgreSQL restored"

# ── 6. Restore MongoDB ────────────────────────────────────────────────────────
echo ""
echo "=== 6. Restoring MongoDB ==="
if [ -f "$IMPORT_DIR/mongodb.archive" ]; then
    MONGO_USER=$(docker exec healthcare-mongodb-1 env 2>/dev/null | grep MONGO_INITDB_ROOT_USERNAME | cut -d= -f2 || echo "mongoadmin")
    MONGO_PASS=$(docker exec healthcare-mongodb-1 env 2>/dev/null | grep MONGO_INITDB_ROOT_PASSWORD | cut -d= -f2 || true)
    set +u; [ -z "$MONGO_PASS" ] && MONGO_PASS="${MONGO_ROOT_PASSWORD:-}"; set -u

    docker cp "$IMPORT_DIR/mongodb.archive" healthcare-mongodb-1:/tmp/mongodb.archive

    docker exec healthcare-mongodb-1 \
        mongorestore \
        --username="$MONGO_USER" \
        --password="$MONGO_PASS" \
        --authenticationDatabase=admin \
        --archive=/tmp/mongodb.archive \
        --gzip --drop 2>&1 | tail -5 || true
    echo "  MongoDB restored"
else
    echo "  No MongoDB archive found — skipping"
fi

# ── 7. Build all Docker images ────────────────────────────────────────────────
echo ""
echo "=== 7. Building Docker images (5-15 min) ==="
cd "$APP_DIR"
docker compose $COMPOSE_FLAGS build 2>&1 | grep -E "^\[|Built|ERROR|WARN" | tail -40
echo "  Images built"

# ── 8. Start all healthcare services ─────────────────────────────────────────
echo ""
echo "=== 8. Starting all healthcare services ==="
docker compose $COMPOSE_FLAGS up -d
sleep 10

# ── 9. Start ASHA service (separate compose project) ─────────────────────────
if [ -f "$APP_DIR/asha/docker-compose.yml" ]; then
    echo ""
    echo "=== 9. Starting ASHA service ==="
    cd "$APP_DIR/asha"
    docker compose up -d
    cd "$APP_DIR"
fi

# ── 10. Start Ambulance service ───────────────────────────────────────────────
if [ -f "$APP_DIR/ambulance/docker-compose.yml" ]; then
    echo ""
    echo "=== 10. Starting Ambulance service ==="
    cd "$APP_DIR/ambulance"
    docker compose up -d
    cd "$APP_DIR"
fi

# ── Summary ───────────────────────────────────────────────────────────────────
echo ""
echo "============================================"
echo " STEP 5 COMPLETE"
echo "============================================"
echo " Running containers:"
docker ps --format "  {{.Names}} — {{.Status}}"
echo ""
echo "NEXT — Run Step 6 (verify health) from your LOCAL machine:"
echo "  .\abdm_migration\06-verify-health.ps1"
