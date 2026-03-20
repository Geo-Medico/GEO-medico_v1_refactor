#!/usr/bin/env bash
set -euo pipefail

PROJECT="${PROJECT:-geomedico-dev}"
ZONE="${ZONE:-us-east4-c}"
VM_NAME="${VM_NAME:-geomedico-vm}"
BRANCH="${BRANCH:-stage}"
REMOTE_DIR="${REMOTE_DIR:-/opt/healthcare}"
REMOTE_SCRIPT="/tmp/geo-deploy-prod.sh"
SKIP_PUSH="${SKIP_PUSH:-0}"

log() {
  printf '[%s] %s\n' "$(date -u +'%Y-%m-%dT%H:%M:%SZ')" "$*"
}

require_cmd() {
  if ! command -v "$1" >/dev/null 2>&1; then
    echo "Error: missing required command '$1'" >&2
    exit 1
  fi
}

require_cmd git
require_cmd gcloud

REPO_ROOT="$(git rev-parse --show-toplevel)"
cd "$REPO_ROOT"

CURRENT_BRANCH="$(git rev-parse --abbrev-ref HEAD)"
if [[ "$CURRENT_BRANCH" != "$BRANCH" ]]; then
  log "Warning: current branch '$CURRENT_BRANCH' differs from target '$BRANCH'"
fi

if [[ "$SKIP_PUSH" != "1" ]]; then
  log "Pushing branch '$BRANCH' to origin"
  git push origin "$BRANCH"
else
  log "Skipping git push because SKIP_PUSH=1"
fi

cleanup() {
  [[ -f "$TMP_SCRIPT" ]] && rm -f "$TMP_SCRIPT"
}
trap cleanup EXIT

TMP_SCRIPT="$(mktemp)"

cat >"$TMP_SCRIPT" <<'EOF'
#!/usr/bin/env bash
set -euo pipefail

DEPLOY_DIR="__REMOTE_DIR__"
BRANCH_NAME="__BRANCH_NAME__"
declare -a COMPOSE_ARGS
COMPOSE_ARGS=(-f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production)

log() {
  printf '[%s] %s\n' "$(date -u +'%Y-%m-%dT%H:%M:%SZ')" "$*"
}

log "Starting server-side deploy in ${DEPLOY_DIR} (branch ${BRANCH_NAME})"

if [[ ! -d "${DEPLOY_DIR}" ]]; then
  echo "Remote directory ${DEPLOY_DIR} not found" >&2
  exit 1
fi

cd "${DEPLOY_DIR}"

git config --global --add safe.directory "${DEPLOY_DIR}" >/dev/null 2>&1 || true

git fetch origin
log "Checked out branch ${BRANCH_NAME}"
git checkout "${BRANCH_NAME}"
git pull --ff-only origin "${BRANCH_NAME}"

if [[ ! -f ".env.production" ]]; then
  echo "Missing .env.production inside ${DEPLOY_DIR}" >&2
  exit 1
fi

log "Rebuilding containers with prod overrides"
docker compose "${COMPOSE_ARGS[@]}" build

log "Applying containers"
docker compose "${COMPOSE_ARGS[@]}" up -d

log "Current container states"
docker compose ps
EOF

escape_sed() {
  printf '%s' "$1" | sed -e 's/[\/&]/\\&/g'
}

escaped_dir="$(escape_sed "$REMOTE_DIR")"
escaped_branch="$(escape_sed "$BRANCH")"
sed -i "s/__REMOTE_DIR__/$escaped_dir/g" "$TMP_SCRIPT"
sed -i "s/__BRANCH_NAME__/$escaped_branch/g" "$TMP_SCRIPT"

log "Uploading remote deployment script"
gcloud compute scp --project "$PROJECT" --zone "$ZONE" "$TMP_SCRIPT" "${VM_NAME}:${REMOTE_SCRIPT}"

log "Executing remote deployment"
gcloud compute ssh "$VM_NAME" --project "$PROJECT" --zone "$ZONE" --command "sudo bash $REMOTE_SCRIPT"

log "Deployment completed"
