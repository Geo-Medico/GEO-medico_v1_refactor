#!/usr/bin/env bash
# =============================================================================
# 03-deploy.sh  —  Run ON the GCP VM as the deploy user
# Clones / pulls repo, builds images, starts all services via Docker Compose.
# Re-run this script on every deployment to update the app.
# =============================================================================
set -euo pipefail

APP_DIR="/opt/healthcare"
REPO_URL="${REPO_URL:-https://github.com/amitwangdu/geo_med_v2.git}"
BRANCH="${BRANCH:-stage}"
ENV_FILE="$APP_DIR/.env.production"
COMPOSE_BASE="$APP_DIR/docker-compose.yml"
COMPOSE_PROD="$APP_DIR/deploy/gcp/docker-compose.prod.yml"
COMPOSE_ABDM="$APP_DIR/docker-compose.abdm.yml"
# ABDM override only applied if the file exists (created by setup or secrets manager)
_ABDM_FLAGS=""; [[ -f "$COMPOSE_ABDM" ]] && _ABDM_FLAGS="-f $COMPOSE_ABDM"

# ─── Preflight checks ────────────────────────────────────────────────────────
if [[ ! -f "$ENV_FILE" ]]; then
  echo "ERROR: $ENV_FILE not found."
  echo "  Copy deploy/gcp/.env.production.template → $ENV_FILE and fill in values."
  exit 1
fi

# ─── Security preflight: block deploy when default secrets are still set ─────
echo "══════════════════════════════════════════════════════"
echo "  Step 0 — Security secrets check"
echo "══════════════════════════════════════════════════════"
SECURITY_FAIL=0
check_secret() {
  local key="$1" bad_value="$2"
  local val
  val=$(grep "^${key}=" "$ENV_FILE" | head -1 | cut -d'=' -f2- | tr -d '[:space:]')
  if [[ -z "$val" || "$val" == "$bad_value" ]]; then
    echo "  ❌ $key is still the placeholder value — MUST be changed before deploying!"
    SECURITY_FAIL=1
  fi
}
check_secret "POSTGRES_PASSWORD"  "CHANGE_ME_STRONG_PASSWORD"
check_secret "MONGO_ROOT_PASSWORD" "CHANGE_ME_STRONG_MONGO_PASSWORD"
check_secret "JWT_SECRET"          "CHANGE_ME_64_CHAR_RANDOM_STRING"
check_secret "DOMAIN"              "your-domain.com"
if [[ $SECURITY_FAIL -eq 1 ]]; then
  echo ""
  echo "  ⛔  Deployment aborted. Update the above values in:"
  echo "      $ENV_FILE"
  echo "  Then re-run this script."
  exit 1
fi
echo "✅ Secrets validated — no default placeholders found"

# ─── Pull latest code ────────────────────────────────────────────────────────
echo "══════════════════════════════════════════════════════"
echo "  Step 1 — Clone / pull repository"
echo "══════════════════════════════════════════════════════"

# Inject GitHub token into clone URL if set in env file
_GH_TOKEN=$(grep "^GITHUB_TOKEN=" "$ENV_FILE" | head -1 | cut -d'=' -f2- | tr -d '[:space:]')
if [[ -n "$_GH_TOKEN" ]]; then
  REPO_URL="${REPO_URL/https:\/\//https:\/\/$_GH_TOKEN@}"
fi

# If code was uploaded directly (no git), skip clone entirely
if [[ -f "$APP_DIR/docker-compose.yml" && ! -d "$APP_DIR/.git" ]]; then
  echo "   Code already present (direct upload — no git). Skipping clone."
  echo "✅ Code ready"
elif [[ -d "$APP_DIR/.git" ]]; then
  echo "   Pulling latest $BRANCH..."
  cd "$APP_DIR"
  git fetch origin
  git checkout "$BRANCH"
  git reset --hard "origin/$BRANCH"
else
  echo "   Cloning $REPO_URL → $APP_DIR..."
  # If non-empty dir, clone to temp then move
  TMP_CLONE=$(mktemp -d)
  git clone --branch "$BRANCH" --depth 1 "$REPO_URL" "$TMP_CLONE"
  cp -a "$TMP_CLONE/." "$APP_DIR/"
  rm -rf "$TMP_CLONE"
  cd "$APP_DIR"
fi
echo "✅ Code up to date (branch: $BRANCH)"

# ─── Copy env file is already in place (done once manually) ──────────────────
echo ""
echo "══════════════════════════════════════════════════════"
echo "  Step 2 — Configure Nginx"
echo "══════════════════════════════════════════════════════"
NGINX_CONF_SRC="$APP_DIR/deploy/gcp/nginx.conf"
NGINX_PRE_SSL="$APP_DIR/deploy/gcp/nginx-pre-ssl.conf"
NGINX_SITE="/etc/nginx/sites-available/healthcare"

# Use HTTP-only config if SSL certs are not yet provisioned
CERT_EXISTS=false
[[ -f "/etc/letsencrypt/live/$(hostname -f)/fullchain.pem" || \
   -f "/etc/letsencrypt/live/geomedico.com/fullchain.pem" ]] && CERT_EXISTS=true

if [[ "$CERT_EXISTS" == "true" && -f "$NGINX_CONF_SRC" ]]; then
  ACTIVE_CONF="$NGINX_CONF_SRC"
  echo "   SSL certs found — using full HTTPS config"
elif [[ -f "$NGINX_PRE_SSL" ]]; then
  ACTIVE_CONF="$NGINX_PRE_SSL"
  echo "   No SSL certs yet — using HTTP-only pre-SSL config"
elif [[ -f "$NGINX_CONF_SRC" ]]; then
  ACTIVE_CONF="$NGINX_CONF_SRC"
fi

if [[ -n "$ACTIVE_CONF" ]]; then
  sudo cp "$ACTIVE_CONF" "$NGINX_SITE"
  sudo ln -sf "$NGINX_SITE" /etc/nginx/sites-enabled/healthcare
  # Remove default nginx site if present
  sudo rm -f /etc/nginx/sites-enabled/default
  if sudo nginx -t 2>&1; then
    sudo systemctl reload nginx
    echo "✅ Nginx configured ($(basename "$ACTIVE_CONF"))"
  else
    echo "   ⚠  nginx -t failed — check /etc/nginx for errors"
  fi
else
  echo "   ⚠  No nginx config found — skipping"
fi

# ─── Build & start services ──────────────────────────────────────────────────
echo ""
echo "══════════════════════════════════════════════════════"
echo "  Step 3 — Build Docker images"
echo "══════════════════════════════════════════════════════"
cd "$APP_DIR"
docker compose \
  -f "$COMPOSE_BASE" \
  -f "$COMPOSE_PROD" \
  $_ABDM_FLAGS \
  --env-file "$ENV_FILE" \
  build --no-cache
echo "✅ Images built"

echo ""
echo "══════════════════════════════════════════════════════"
echo "  Step 4 — Start services (detached)"
echo "══════════════════════════════════════════════════════"
docker compose \
  -f "$COMPOSE_BASE" \
  -f "$COMPOSE_PROD" \
  $_ABDM_FLAGS \
  --env-file "$ENV_FILE" \
  up -d
echo "✅ Services started"

# ─── Wait for databases to be ready ─────────────────────────────────────────
echo ""
echo "══════════════════════════════════════════════════════"
echo "  Step 4b — Wait for PostgreSQL & MongoDB to be ready"
echo "══════════════════════════════════════════════════════"
echo -n "   Waiting for PostgreSQL"
for i in $(seq 1 30); do
  if docker compose -f "$COMPOSE_BASE" -f "$COMPOSE_PROD" $_ABDM_FLAGS --env-file "$ENV_FILE" \
      exec -T postgres pg_isready -U "${POSTGRES_USER:-healthcare}" &>/dev/null; then
    echo " ✅"; break
  fi
  echo -n "."; sleep 2
done

echo -n "   Waiting for MongoDB"
for i in $(seq 1 30); do
  if docker compose -f "$COMPOSE_BASE" -f "$COMPOSE_PROD" $_ABDM_FLAGS --env-file "$ENV_FILE" \
      exec -T mongodb mongosh --quiet --eval "db.runCommand({ping:1})" &>/dev/null; then
    echo " ✅"; break
  fi
  echo -n "."; sleep 2
done

# ─── Optional: import migrated data if archive found ────────────────────────
DATA_ARCHIVE="$APP_DIR/deploy/gcp/data-export.tar.gz"
IMPORT_SCRIPT="$APP_DIR/deploy/gcp/06-import-data-on-vm.sh"
if [[ -f "$DATA_ARCHIVE" && -f "$IMPORT_SCRIPT" ]]; then
  echo ""
  echo "══════════════════════════════════════════════════════"
  echo "  Step 4c — Import local data into databases"
  echo "══════════════════════════════════════════════════════"
  bash "$IMPORT_SCRIPT" "$APP_DIR" "$COMPOSE_BASE" "$COMPOSE_PROD" "$ENV_FILE"
else
  if [[ ! -f "$DATA_ARCHIVE" ]]; then
    echo "   ℹ  No data-export.tar.gz found — skipping data import (fresh deployment)"
    echo "      To migrate local data: run 05-export-local-data.ps1, then SCP data-export.tar.gz to $APP_DIR/deploy/gcp/"
  fi
fi

# ─── Ensure Ollama is running ───────────────────────────────────────────────
echo ""
echo "══════════════════════════════════════════════════════"
echo "  Step 5 — Ensure Ollama is running"
echo "══════════════════════════════════════════════════════"
if command -v ollama &>/dev/null; then
  sudo systemctl start ollama 2>/dev/null || true
  sleep 2
  OLLAMA_MODEL=$(grep 'FRONTEND_VITE_OLLAMA_MODEL' "$ENV_FILE" | cut -d'=' -f2 | tr -d '[:space:]' || echo 'gemma:2b')
  if [[ -n "$OLLAMA_MODEL" ]]; then
    echo -n "   Checking model $OLLAMA_MODEL: "
    if ollama list 2>/dev/null | grep -q "$OLLAMA_MODEL"; then
      echo "already pulled ✅"
    else
      echo "pulling (may take a few minutes)..."
      ollama pull "$OLLAMA_MODEL" && echo "   ✅ Model ready" || echo "   ⚠  Pull failed — run: ollama pull $OLLAMA_MODEL"
    fi
  fi
else
  echo "   ⚠  Ollama not installed — run 02-setup-vm.sh first"
fi

# ─── Health check ────────────────────────────────────────────────────────────
echo ""
echo "══════════════════════════════════════════════════════"
echo "  Step 6 — Health check"
echo "══════════════════════════════════════════════════════"
sleep 10
echo -n "   API Gateway /health : "
curl -sf http://127.0.0.1:8080/health && echo " ✅" || echo " ❌"
echo -n "   Frontend      /     : "
curl -sf http://127.0.0.1:3000 -o /dev/null && echo " ✅" || echo " ❌"
echo -n "   Ollama         /api  : "
curl -sf http://127.0.0.1:11434/api/tags -o /dev/null && echo " ✅" || echo " ❌"

# ─── Security hardening ───────────────────────────────────────────────────────
echo ""
echo "══════════════════════════════════════════════════════"
echo "  Step 7 — Security hardening"
echo "══════════════════════════════════════════════════════"
HARDENING_SCRIPT="$APP_DIR/deploy/gcp/07-security-hardening.sh"
if [[ -f "$HARDENING_SCRIPT" ]]; then
  echo "   Running security hardening checks..."
  sudo bash "$HARDENING_SCRIPT" || echo "   ⚠  Some hardening checks need attention (see above)"
else
  echo "   ⚠  $HARDENING_SCRIPT not found — skipping hardening"
fi

echo ""
echo "══════════════════════════════════════════════════════"
echo "  Deployment complete!"
echo "══════════════════════════════════════════════════════"
EXTERNAL_IP=$(curl -sf "http://metadata.google.internal/computeMetadata/v1/instance/network-interfaces/0/access-configs/0/external-ip" -H "Metadata-Flavor: Google" 2>/dev/null || echo "unknown")
echo ""
echo "  External IP : $EXTERNAL_IP"
echo "  App URL     : http://$EXTERNAL_IP"
echo "  API Health  : http://$EXTERNAL_IP/health"
echo ""
echo "  Useful commands:"
echo "    View logs  :  docker compose -f /opt/healthcare/docker-compose.yml -f /opt/healthcare/deploy/gcp/docker-compose.prod.yml logs -f"
echo "    Status     :  docker compose -f /opt/healthcare/docker-compose.yml -f /opt/healthcare/deploy/gcp/docker-compose.prod.yml ps"
echo "    Stop all   :  docker compose -f /opt/healthcare/docker-compose.yml -f /opt/healthcare/deploy/gcp/docker-compose.prod.yml down"
