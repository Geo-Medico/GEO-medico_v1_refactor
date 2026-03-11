#!/usr/bin/env bash
set -euo pipefail

log() {
  printf "\n[%s] %s\n" "$(date -u +'%Y-%m-%dT%H:%M:%SZ')" "$1"
}

die() {
  printf "ERROR: %s\n" "$1" >&2
  exit 1
}

PROJECT_ID=${PROJECT_ID:-geomedico-dev}
FHIR_REGION=${FHIR_REGION:-us-east4}
FHIR_DATASET=${FHIR_DATASET:-healthcare-platform}
FHIR_STORE=${FHIR_STORE:-prod-fhir}
PUBSUB_TOPIC=${PUBSUB_TOPIC:-fhir-events}
WRITER_SERVICES=${WRITER_SERVICES:-"appointment-service billing-service consent-service medical-records-service provider-service user-service"}
VIEWER_SERVICES=${VIEWER_SERVICES:-"analytics-service api-gateway voice-transcriber"}
FHIR_WRITER_ROLE=${FHIR_WRITER_ROLE:-roles/healthcare.fhirResourceEditor}
FHIR_VIEWER_ROLE=${FHIR_VIEWER_ROLE:-roles/healthcare.fhirStoreViewer}

GCLOUD_BIN=$(command -v gcloud 2>/dev/null || command -v gcloud.cmd 2>/dev/null || true)
[[ -n "$GCLOUD_BIN" ]] || die "gcloud CLI is required"

gc() { "$GCLOUD_BIN" "$@"; }

strip_cr() {
  printf '%s' "$1" | tr -d '\r'
}

ACTIVE_ACCOUNT=$(gc auth list --format='value(account)' --filter='status=ACTIVE' 2>/dev/null | head -n1 || true)
[[ -n "$ACTIVE_ACCOUNT" ]] || die "Run 'gcloud auth login --account=YOUR_ACCOUNT' first"

log "Using project $PROJECT_ID"
gc config set project "$PROJECT_ID" >/dev/null

ensure_dataset() {
  if ! gc healthcare datasets describe "$1" --location="$2" >/dev/null 2>&1; then
    die "Dataset $1 not found in $2 (run fhirsetu.sh first)"
  fi
}

ensure_store() {
  if ! gc healthcare fhir-stores describe "$3" --dataset="$1" --location="$2" >/dev/null 2>&1; then
    die "FHIR store $3 not found under dataset $1 (run fhirsetu.sh first)"
  fi
}

ensure_dataset "$FHIR_DATASET" "$FHIR_REGION"
ensure_store "$FHIR_DATASET" "$FHIR_REGION" "$FHIR_STORE"

sanitise_name() {
  local raw lowered cleaned
  raw="$1"
  lowered=$(printf '%s' "$raw" | tr '[:upper:]' '[:lower:]')
  cleaned=$(printf '%s' "$lowered" | tr -c 'a-z0-9' '-')
  cleaned=${cleaned##-}
  cleaned=${cleaned%%-}
  printf 'svc-%s' "$cleaned"
}

ensure_service_account() {
  local sa_id sa_email display
  sa_id=$(strip_cr "$1")
  sa_email="$sa_id@$PROJECT_ID.iam.gserviceaccount.com"
  sa_email=$(strip_cr "$sa_email")
  display=$(strip_cr "$2")
  if gc iam service-accounts describe "$sa_email" >/dev/null 2>&1; then
    log "Service account $sa_email already exists" >&2
  else
    log "Creating service account $sa_email" >&2
    gc iam service-accounts create "$sa_id" --display-name "$display"
    local attempt
    attempt=0
    until gc iam service-accounts describe "$sa_email" >/dev/null 2>&1; do
      attempt=$((attempt + 1))
      if [[ $attempt -ge 10 ]]; then
        die "Service account $sa_email not ready after waiting"
      fi
      sleep 2
    done
  fi
  printf '%s' "$sa_email"
}

bind_fhir_role() {
  local sa_email role
  sa_email=$(strip_cr "$1")
  role=$(strip_cr "$2")
  log "Binding $sa_email to $role"
  gc healthcare fhir-stores add-iam-policy-binding "$FHIR_STORE" \
    --dataset="$FHIR_DATASET" \
    --location="$FHIR_REGION" \
    --member="serviceAccount:$sa_email" \
    --role="$role" >/dev/null
}

provision_group() {
  local services role sa_name sa_email
  services="$1"
  role="$2"
  for svc in $services; do
    svc=$(strip_cr "$svc")
    [[ -z "$svc" ]] && continue
    sa_name=$(sanitise_name "$svc")
    sa_email=$(ensure_service_account "$sa_name" "$svc FHIR access")
    bind_fhir_role "$sa_email" "$role"
  done
}

provision_group "$WRITER_SERVICES" "$FHIR_WRITER_ROLE"
provision_group "$VIEWER_SERVICES" "$FHIR_VIEWER_ROLE"

if [[ -n "$PUBSUB_TOPIC" ]]; then
  FULL_TOPIC="projects/$PROJECT_ID/topics/$PUBSUB_TOPIC"
  if gc pubsub topics describe "$FULL_TOPIC" >/dev/null 2>&1; then
    log "Pub/Sub topic $FULL_TOPIC already exists"
  else
    log "Creating Pub/Sub topic $FULL_TOPIC"
    gc pubsub topics create "$FULL_TOPIC"
  fi
  log "Attaching $FULL_TOPIC to FHIR store notifications"
  gc healthcare fhir-stores update "$FHIR_STORE" \
    --dataset="$FHIR_DATASET" \
    --location="$FHIR_REGION" \
    --pubsub-topic="$FULL_TOPIC" >/dev/null
fi

log "FHIR IAM and Pub/Sub setup complete"
