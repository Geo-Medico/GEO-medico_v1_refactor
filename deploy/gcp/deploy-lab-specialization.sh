#!/usr/bin/env bash
# deploy-lab-specialization.sh
# Deploys LabPortal.jsx specialization fix to the GCP VM.
# Run from repo root on your local machine (requires gcloud CLI authenticated).
#
# Usage:
#   bash deploy/gcp/deploy-lab-specialization.sh
#
# Override defaults:
#   PROJECT=my-project ZONE=us-central1-a VM_NAME=my-vm bash deploy/gcp/deploy-lab-specialization.sh

set -euo pipefail

PROJECT="${PROJECT:-geomedico-dev}"
ZONE="${ZONE:-us-east4-c}"
VM_NAME="${VM_NAME:-geomedico-vm}"
REMOTE_DIR="${REMOTE_DIR:-/opt/healthcare}"

log() { printf '[%s] %s\n' "$(date -u +'%Y-%m-%dT%H:%M:%SZ')" "$*"; }

REPO_ROOT="$(git rev-parse --show-toplevel)"
cd "$REPO_ROOT"

# ── 1. Upload changed file ────────────────────────────────────────────────
log "Uploading LabPortal.jsx to VM /tmp ..."
gcloud compute scp \
  --project "$PROJECT" \
  --zone    "$ZONE" \
  frontend/src/pages/LabPortal.jsx \
  "${VM_NAME}:/tmp/LabPortal.jsx"

# ── 2. Upload and run the remote deployment script ────────────────────────
REMOTE_SCRIPT="/tmp/deploy-lab-specialization-remote.sh"

cat >/tmp/deploy-lab-specialization-remote.sh <<EOF
#!/usr/bin/env bash
set -euo pipefail

DEPLOY_DIR="${REMOTE_DIR}"
log() { printf '[%s] %s\n' "\$(date -u +'%Y-%m-%dT%H:%M:%SZ')" "\$*"; }

cd "\${DEPLOY_DIR}"

log "Copying LabPortal.jsx into place ..."
cp /tmp/LabPortal.jsx frontend/src/pages/LabPortal.jsx

log "Rebuilding frontend container ..."
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production \
  build --no-cache frontend

log "Restarting frontend container ..."
docker stop healthcare-frontend-1  || true
docker rm   healthcare-frontend-1  || true
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production \
  up -d frontend

sleep 5
docker ps --filter name=healthcare-frontend-1 --format "{{.Names}}|{{.Status}}"
log "Done — LabPortal specialization fix deployed."
EOF

log "Uploading remote script ..."
gcloud compute scp \
  --project "$PROJECT" \
  --zone    "$ZONE" \
  /tmp/deploy-lab-specialization-remote.sh \
  "${VM_NAME}:${REMOTE_SCRIPT}"

log "Executing remote script on VM ..."
gcloud compute ssh "$VM_NAME" \
  --project "$PROJECT" \
  --zone    "$ZONE" \
  --command "sudo bash ${REMOTE_SCRIPT}"

log "Deployment complete."
