#!/usr/bin/env bash
set -euo pipefail

log() {
  printf "\n[%s] %s\n" "$(date -u +'%Y-%m-%dT%H:%M:%SZ')" "$1"
}

die() {
  printf "ERROR: %s\n" "$1" >&2
  exit 1
}

# ---- Configuration (override with env vars) -------------------------------
PROJECT_ID=${PROJECT_ID:-geomedico-dev}
FHIR_REGION=${FHIR_REGION:-us-east4}
FHIR_DATASET=${FHIR_DATASET:-geomedico-fhir}
FHIR_STORE=${FHIR_STORE:-primary-fhir}
FHIR_IAM_MEMBER=${FHIR_IAM_MEMBER:-user:admin@geomedico.com}
PUSH_SAMPLE_PATIENT=${PUSH_SAMPLE_PATIENT:-true}
PATIENT_ID=${PATIENT_ID:-patient-test-001}

# ---- Pre-flight checks ----------------------------------------------------
GCLOUD_BIN=$(command -v gcloud 2>/dev/null || command -v gcloud.cmd 2>/dev/null || true)
[[ -n "$GCLOUD_BIN" ]] || die "gcloud CLI is required"

gc() { "$GCLOUD_BIN" "$@"; }

REQUIRED_CORE=372
CURRENT_CORE=$(gc version --format='value(core.version)' 2>/dev/null | tr -d '\r')
if [[ -z "$CURRENT_CORE" || "$CURRENT_CORE" == "(unset)" ]]; then
  CURRENT_CORE=$(gc version 2>/dev/null | awk '/Google Cloud SDK/ {print $4}' | sed 's/[^0-9.].*//' | tr -d '\r')
fi
if [[ -z "$CURRENT_CORE" ]]; then
  log "Warning: unable to detect gcloud version; skipping version check"
else
  CURRENT_MAJOR=${CURRENT_CORE%%.*}
  if [[ ${CURRENT_MAJOR:-0} -lt ${REQUIRED_CORE:-372} ]]; then
    die "gcloud core version ${REQUIRED_CORE}+ required, found ${CURRENT_CORE}"
  fi
fi

ACTIVE_ACCOUNT=$(gc auth list --format='value(account)' --filter='status=ACTIVE' 2>/dev/null | head -n1 || true)
if [[ -z "$ACTIVE_ACCOUNT" ]]; then
  ACTIVE_ACCOUNT=$(gc auth list --format='value(account)' 2>/dev/null | head -n1 || true)
fi
[[ -n "$ACTIVE_ACCOUNT" ]] || die "Run 'gcloud auth login --account=YOUR_ACCOUNT' first"

log "Using project $PROJECT_ID"
gc config set project "$PROJECT_ID" >/dev/null

if ! gc services list --enabled --format='value(config.name)' | grep -q '^healthcare.googleapis.com$'; then
  log "Enabling Healthcare API"
  gc services enable healthcare.googleapis.com --project "$PROJECT_ID"
else
  log "Healthcare API already enabled"
fi

# ---- Dataset --------------------------------------------------------------
log "Ensuring dataset $FHIR_DATASET exists in $FHIR_REGION"
if gc healthcare datasets describe "$FHIR_DATASET" --location="$FHIR_REGION" >/dev/null 2>&1; then
  log "Dataset already present"
else
  gc healthcare datasets create "$FHIR_DATASET" --location="$FHIR_REGION"
fi

# ---- FHIR store -----------------------------------------------------------
log "Ensuring FHIR store $FHIR_STORE exists"
if gc healthcare fhir-stores describe "$FHIR_STORE" \
  --dataset="$FHIR_DATASET" --location="$FHIR_REGION" >/dev/null 2>&1; then
  log "FHIR store already present"
else
  gc healthcare fhir-stores create "$FHIR_STORE" \
    --dataset="$FHIR_DATASET" \
    --location="$FHIR_REGION" \
    --version=R4 \
    --enable-update-create
fi

# ---- IAM ------------------------------------------------------------------
log "Binding $FHIR_IAM_MEMBER to roles/healthcare.fhirResourceEditor"
gc healthcare fhir-stores add-iam-policy-binding "$FHIR_STORE" \
  --dataset="$FHIR_DATASET" \
  --location="$FHIR_REGION" \
  --member="$FHIR_IAM_MEMBER" \
  --role="roles/healthcare.fhirResourceEditor" >/dev/null

# ---- Optional sample write ------------------------------------------------
if [[ "$PUSH_SAMPLE_PATIENT" == "true" ]]; then
  log "Pushing sample Patient/$PATIENT_ID"
  ACCESS_TOKEN=$(gc auth application-default print-access-token 2>/dev/null || true)
  if [[ -z "$ACCESS_TOKEN" ]]; then
    log "Skipping sample write (run 'gcloud auth application-default login' first)"
  else
    DATASET_PATH="projects/$PROJECT_ID/locations/$FHIR_REGION/datasets/$FHIR_DATASET"
    STORE_PATH="$DATASET_PATH/fhirStores/$FHIR_STORE"
    read -r -d '' PATIENT_BODY <<'JSON'
{
  "resourceType": "Patient",
  "text": {
    "status": "generated",
    "div": "<div>FHIR bootstrap patient</div>"
  },
  "name": [
    { "given": ["FHIR"], "family": "Bootstrap" }
  ],
  "gender": "unknown",
  "birthDate": "1990-01-01"
}
JSON
    echo "$PATIENT_BODY" | \
      curl -sS -X PUT \
        -H "Authorization: Bearer $ACCESS_TOKEN" \
        -H "Content-Type: application/fhir+json" \
        --data-binary @- \
        "https://healthcare.googleapis.com/v1/$STORE_PATH/fhir/Patient/$PATIENT_ID" | jq '.'
  fi
fi

log "FHIR environment ready"
