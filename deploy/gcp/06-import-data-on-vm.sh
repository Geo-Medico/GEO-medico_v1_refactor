#!/usr/bin/env bash
# =============================================================================
# 06-import-data-on-vm.sh  —  Run ON the GCP VM (called by 03-deploy.sh)
#
# Imports PostgreSQL dumps + MongoDB BSON exports into the running containers.
# The import is IDEMPOTENT: it checks whether data already exists before
# importing, so re-running 03-deploy.sh won't wipe the database.
#
# Expected archive layout (created by 05-export-local-data.ps1):
#   data-export.tar.gz
#   ├── postgres/
#   │   ├── all-databases.sql   (pg_dumpall output)
#   │   └── healthcare.sql      (pg_dump of healthcare db)
#   ├── mongodb/
#   │   └── healthcare/         (mongodump BSON files)
#   │       ├── users.bson
#   │       ├── users.metadata.json
#   │       ├── medical_records.bson
#   │       └── medical_records.metadata.json
#   └── export-meta.json
#
# Usage (called automatically by 03-deploy.sh):
#   bash 06-import-data-on-vm.sh APP_DIR COMPOSE_BASE COMPOSE_PROD ENV_FILE
# =============================================================================
set -euo pipefail

APP_DIR="${1:-/opt/healthcare}"
COMPOSE_BASE="${2:-$APP_DIR/docker-compose.yml}"
COMPOSE_PROD="${3:-$APP_DIR/deploy/gcp/docker-compose.prod.yml}"
ENV_FILE="${4:-$APP_DIR/.env.production}"

ARCHIVE="$APP_DIR/deploy/gcp/data-export.tar.gz"
EXTRACT_DIR="/tmp/geo-data-import-$$"

# ── Compose shortcut ──────────────────────────────────────────────────────────
compose_exec() {
  docker compose -f "$COMPOSE_BASE" -f "$COMPOSE_PROD" --env-file "$ENV_FILE" exec -T "$@"
}

log()  { echo "   $*"; }
ok()   { echo "   ✅ $*"; }
warn() { echo "   ⚠  $*"; }

# ── Extract archive ───────────────────────────────────────────────────────────
echo ""
echo "══════════════════════════════════════════════════════"
echo "  Data Import — Extracting archive"
echo "══════════════════════════════════════════════════════"

if [[ ! -f "$ARCHIVE" ]]; then
  echo "  ERROR: Archive not found: $ARCHIVE" >&2
  exit 1
fi

mkdir -p "$EXTRACT_DIR"
tar xzf "$ARCHIVE" -C "$EXTRACT_DIR"
ok "Extracted to $EXTRACT_DIR"

# Show metadata if present
if [[ -f "$EXTRACT_DIR/export-meta.json" ]]; then
  log "Export metadata:"
  cat "$EXTRACT_DIR/export-meta.json" | sed 's/^/     /'
fi

# ── Read env vars for database credentials ────────────────────────────────────
PG_USER=$(grep '^POSTGRES_USER=' "$ENV_FILE" | cut -d'=' -f2 | tr -d '[:space:]' || echo 'healthcare')
PG_DB=$(grep '^POSTGRES_DB='   "$ENV_FILE" | cut -d'=' -f2 | tr -d '[:space:]' || echo 'healthcare')
PG_PASS=$(grep '^POSTGRES_PASSWORD=' "$ENV_FILE" | cut -d'=' -f2 | tr -d '[:space:]' || echo 'healthcare123')
MONGO_DB=$(grep '^MONGODB_DB='  "$ENV_FILE" | cut -d'=' -f2 | tr -d '[:space:]' || echo 'healthcare')

# ── PostgreSQL Import ─────────────────────────────────────────────────────────
echo ""
echo "══════════════════════════════════════════════════════"
echo "  PostgreSQL Import"
echo "══════════════════════════════════════════════════════"

PG_SQL="$EXTRACT_DIR/postgres/healthcare.sql"
PG_SQL_ALL="$EXTRACT_DIR/postgres/all-databases.sql"

if [[ ! -f "$PG_SQL" && ! -f "$PG_SQL_ALL" ]]; then
  warn "No PostgreSQL dump found in archive — skipping"
else
  # Check if data already exists (any row in any table)
  PG_ROW_COUNT=$(compose_exec postgres \
    psql -U "$PG_USER" -d "$PG_DB" -t -c \
    "SELECT COALESCE(SUM(n_live_tup),0) FROM pg_stat_user_tables;" 2>/dev/null \
    | tr -d ' \n' || echo "0")

  if [[ "$PG_ROW_COUNT" -gt "0" ]]; then
    ok "PostgreSQL already has data ($PG_ROW_COUNT rows) — skipping import to avoid overwrite"
    log "To force re-import: delete the postgres_data volume and re-run"
  else
    log "PostgreSQL is empty — importing..."

    if [[ -f "$PG_SQL" ]]; then
      # Copy dump into container, then restore
      docker compose -f "$COMPOSE_BASE" -f "$COMPOSE_PROD" --env-file "$ENV_FILE" \
        cp "$PG_SQL" postgres:/tmp/healthcare.sql
      compose_exec postgres \
        psql -U "$PG_USER" -d "$PG_DB" -f /tmp/healthcare.sql \
        -v ON_ERROR_STOP=0 2>&1 | tail -5
      compose_exec postgres rm -f /tmp/healthcare.sql
      ok "PostgreSQL imported from healthcare.sql"
    elif [[ -f "$PG_SQL_ALL" ]]; then
      docker compose -f "$COMPOSE_BASE" -f "$COMPOSE_PROD" --env-file "$ENV_FILE" \
        cp "$PG_SQL_ALL" postgres:/tmp/all-databases.sql
      compose_exec postgres \
        psql -U "$PG_USER" -f /tmp/all-databases.sql \
        -v ON_ERROR_STOP=0 2>&1 | tail -5
      compose_exec postgres rm -f /tmp/all-databases.sql
      ok "PostgreSQL imported from all-databases.sql"
    fi
  fi
fi

# ── MongoDB Import ────────────────────────────────────────────────────────────
echo ""
echo "══════════════════════════════════════════════════════"
echo "  MongoDB Import"
echo "══════════════════════════════════════════════════════"

MONGO_DIR="$EXTRACT_DIR/mongodb/healthcare"

if [[ ! -d "$MONGO_DIR" ]]; then
  warn "No MongoDB dump found in archive — skipping"
else
  # Check if data already exists
  MONGO_USER_COUNT=$(compose_exec mongodb \
    mongosh --quiet --db "$MONGO_DB" \
    --eval "db.users.countDocuments({})" 2>/dev/null \
    | tail -1 | tr -d '[:space:]' || echo "0")

  if [[ "$MONGO_USER_COUNT" =~ ^[0-9]+$ ]] && [[ "$MONGO_USER_COUNT" -gt "0" ]]; then
    ok "MongoDB already has data ($MONGO_USER_COUNT users) — skipping import"
    log "To force re-import: delete the mongo_data volume and re-run"
  else
    log "MongoDB is empty — importing..."

    # Copy BSON dump directory into container
    MONGO_CONTAINER=$(docker compose -f "$COMPOSE_BASE" -f "$COMPOSE_PROD" --env-file "$ENV_FILE" \
      ps -q mongodb 2>/dev/null | head -1)

    if [[ -n "$MONGO_CONTAINER" ]]; then
      # Copy the BSON files into the container
      docker cp "$MONGO_DIR/." "${MONGO_CONTAINER}:/tmp/mongorestore-import/"

      # Run mongorestore inside the container
      docker exec -i "$MONGO_CONTAINER" \
        mongorestore --db "$MONGO_DB" /tmp/mongorestore-import/ \
        --drop --quiet 2>&1 | tail -5

      # Clean up
      docker exec "$MONGO_CONTAINER" rm -rf /tmp/mongorestore-import/ 2>/dev/null || true
      ok "MongoDB imported (db: $MONGO_DB)"
    else
      warn "Could not find running MongoDB container — skipping"
    fi
  fi
fi

# ── Cleanup ───────────────────────────────────────────────────────────────────
rm -rf "$EXTRACT_DIR"

echo ""
echo "══════════════════════════════════════════════════════"
echo "  ✅ Data import complete"
echo "══════════════════════════════════════════════════════"
