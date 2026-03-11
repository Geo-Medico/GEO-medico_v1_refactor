#!/usr/bin/env bash
# =============================================================================
# 01-create-vm.sh  —  Run this on your LOCAL machine (Windows: Git Bash / WSL)
# Creates a GCP Compute Engine VM ready for Docker Compose deployment.
# =============================================================================
set -euo pipefail

# ── CONFIG — edit these ──────────────────────────────────────────────────────
PROJECT_ID="${GCP_PROJECT_ID:-geomedico-dev}"
VM_NAME="${VM_NAME:-Geomedico-vm}"
ZONE="${ZONE:-us-east4-a}"          # change to your preferred zone
MACHINE_TYPE="${MACHINE_TYPE:-e2-standard-8}"   # 8   32 GiB
DISK_SIZE="${DISK_SIZE:-50GB}"
IMAGE_FAMILY="ubuntu-2204-lts"
IMAGE_PROJECT="ubuntu-os-cloud"
# ─────────────────────────────────────────────────────────────────────────────

if [[ "$PROJECT_ID" == "YOUR_PROJECT_ID" ]]; then
  echo "ERROR: Set GCP_PROJECT_ID or edit PROJECT_ID in this script first." >&2
  exit 1
fi

echo "▶  Setting active project: $PROJECT_ID"
gcloud config set project "$PROJECT_ID"

echo "▶  Enabling required APIs..."
gcloud services enable compute.googleapis.com \
                       sqladmin.googleapis.com \
                       secretmanager.googleapis.com \
                       --project="$PROJECT_ID"

echo "▶  Creating VM: $VM_NAME in $ZONE..."
gcloud compute instances create "$VM_NAME" \
  --project="$PROJECT_ID" \
  --zone="$ZONE" \
  --machine-type="$MACHINE_TYPE" \
  --image-family="$IMAGE_FAMILY" \
  --image-project="$IMAGE_PROJECT" \
  --boot-disk-size="$DISK_SIZE" \
  --boot-disk-type="pd-ssd" \
  --tags="healthcare-server,http-server,https-server" \
  --metadata="enable-oslogin=TRUE" \
  --scopes="cloud-platform"

echo "▶  Creating firewall rules (HTTP/HTTPS/SSH)..."
# Allow HTTP
gcloud compute firewall-rules create allow-http \
  --project="$PROJECT_ID" \
  --allow tcp:80 \
  --target-tags="http-server" \
  --description="Allow HTTP" 2>/dev/null || echo "   (firewall rule already exists)"

# Allow HTTPS
gcloud compute firewall-rules create allow-https \
  --project="$PROJECT_ID" \
  --allow tcp:443 \
  --target-tags="https-server" \
  --description="Allow HTTPS" 2>/dev/null || echo "   (firewall rule already exists)"

# Allow API Gateway directly (for testing without domain)
gcloud compute firewall-rules create allow-api-gateway \
  --project="$PROJECT_ID" \
  --allow tcp:8080 \
  --target-tags="healthcare-server" \
  --description="Allow API Gateway port 8080" 2>/dev/null || echo "   (firewall rule already exists)"

echo ""
echo "✅  VM created successfully!"
echo ""
EXTERNAL_IP=$(gcloud compute instances describe "$VM_NAME" \
  --zone="$ZONE" \
  --project="$PROJECT_ID" \
  --format="get(networkInterfaces[0].accessConfigs[0].natIP)")

echo "   VM Name    : $VM_NAME"
echo "   External IP: $EXTERNAL_IP"
echo "   Zone       : $ZONE"
echo ""
echo "── NEXT STEP ────────────────────────────────────────────────────────────"
echo "SSH into the VM:"
echo ""
echo "  gcloud compute ssh $VM_NAME --zone=$ZONE --project=$PROJECT_ID"
echo ""
echo "Then run (as root or with sudo):  sudo bash 02-setup-vm.sh"
echo "─────────────────────────────────────────────────────────────────────────"
