#!/usr/bin/env bash
# ============================================================
# STEP 3 — Export databases + app from OLD VM (us-east4-c)
# Upload: gcloud compute scp abdm_migration/03-export-old-vm.sh geomedico-vm:/tmp/ --zone=us-east4-c --project=geomedico-dev
# Run:    gcloud compute ssh geomedico-vm --zone=us-east4-c --project=geomedico-dev --command="sudo bash /tmp/03-export-old-vm.sh"
# ============================================================
set -euo pipefail

EXPORT_DIR="/opt/healthcare/migration-export"
APP_DIR="/opt/healthcare"

echo "============================================"
echo " STEP 3 — Exporting data from old VM"
echo "============================================"
echo " Export dir : $EXPORT_DIR"
echo " Started    : $(date)"

mkdir -p "$EXPORT_DIR"

# ── 1. PostgreSQL dump ────────────────────────────────────────────────────────
echo ""
echo "=== 1. PostgreSQL dump ==="
# Source .env to get credentials (fall back to defaults if not set)
set +u
source "$APP_DIR/.env.production" 2>/dev/null || true
PG_USER="${POSTGRES_USER:-postgres}"
PG_DB="${POSTGRES_DB:-healthcaredb}"
set -u

docker exec healthcare-postgres-1 \
    pg_dump -U "$PG_USER" -d "$PG_DB" \
    --format=custom --compress=9 \
    > "$EXPORT_DIR/healthcaredb.dump"
echo "  PostgreSQL dump: $(du -sh $EXPORT_DIR/healthcaredb.dump | cut -f1)"

# ── 2. MongoDB dump ───────────────────────────────────────────────────────────
echo ""
echo "=== 2. MongoDB dump ==="
# Get credentials from running container (avoids needing them in .env)
MONGO_USER=$(docker exec healthcare-mongodb-1 env 2>/dev/null | grep MONGO_INITDB_ROOT_USERNAME | cut -d= -f2 || echo "mongoadmin")
MONGO_PASS=$(docker exec healthcare-mongodb-1 env 2>/dev/null | grep MONGO_INITDB_ROOT_PASSWORD | cut -d= -f2 || true)

if [ -z "$MONGO_PASS" ]; then
    # Try from .env
    set +u
    MONGO_PASS="${MONGO_ROOT_PASSWORD:-}"
    set -u
fi

if [ -z "$MONGO_PASS" ]; then
    echo "  WARNING: Cannot determine MongoDB password — skipping MongoDB dump"
    echo "  You can manually run: docker exec healthcare-mongodb-1 mongodump --username=mongoadmin --password=PASS --authenticationDatabase=admin --archive --gzip > /opt/healthcare/migration-export/mongodb.archive"
else
    docker exec healthcare-mongodb-1 \
        mongodump \
        --username="$MONGO_USER" \
        --password="$MONGO_PASS" \
        --authenticationDatabase=admin \
        --archive \
        --gzip \
        > "$EXPORT_DIR/mongodb.archive"
    echo "  MongoDB dump: $(du -sh $EXPORT_DIR/mongodb.archive | cut -f1)"
fi

# ── 3. Nginx configuration ────────────────────────────────────────────────────
echo ""
echo "=== 3. Nginx config ==="
mkdir -p "$EXPORT_DIR/nginx"
cp /etc/nginx/sites-enabled/* "$EXPORT_DIR/nginx/" 2>/dev/null || true
ls "$EXPORT_DIR/nginx/"
echo "  Nginx configs saved"

# ── 4. SSL certificates ───────────────────────────────────────────────────────
echo ""
echo "=== 4. SSL certificates ==="
if [ -d /etc/letsencrypt ]; then
    tar czf "$EXPORT_DIR/letsencrypt.tar.gz" -C / etc/letsencrypt
    echo "  SSL certs: $(du -sh $EXPORT_DIR/letsencrypt.tar.gz | cut -f1)"
else
    echo "  No letsencrypt dir found"
fi

# ── 5. Secrets and override files ─────────────────────────────────────────────
echo ""
echo "=== 5. Secrets ==="
cp "$APP_DIR/.env.production"        "$EXPORT_DIR/.env.production"        2>/dev/null && echo "  .env.production copied"     || echo "  .env.production not found"
cp "$APP_DIR/docker-compose.abdm.yml" "$EXPORT_DIR/docker-compose.abdm.yml" 2>/dev/null && echo "  docker-compose.abdm.yml copied" || echo "  docker-compose.abdm.yml not found"

# ── 6. App source archive (no node_modules / git / build artifacts) ───────────
echo ""
echo "=== 6. App source archive ==="
tar czf "$EXPORT_DIR/app-src.tar.gz" \
    --exclude='node_modules' \
    --exclude='.git' \
    --exclude='migration-export' \
    --exclude='*.log' \
    --exclude='dist' \
    --exclude='.next' \
    -C "$APP_DIR" .
echo "  App source: $(du -sh $EXPORT_DIR/app-src.tar.gz | cut -f1)"

# ── Summary ───────────────────────────────────────────────────────────────────
echo ""
echo "============================================"
echo " STEP 3 COMPLETE"
echo "============================================"
echo " Files in $EXPORT_DIR :"
ls -lh "$EXPORT_DIR/"
echo ""
echo " Total size: $(du -sh $EXPORT_DIR | cut -f1)"
echo ""
echo "NEXT — Run Step 4 (relay transfer) on your LOCAL Windows machine:"
echo "  cd C:\Myproject\geo_medmain"
echo "  .\abdm_migration\04-relay-transfer.ps1"
