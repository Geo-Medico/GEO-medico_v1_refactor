#!/usr/bin/env bash
# ═══════════════════════════════════════════════════════════════════
#  STEP 1 — Create geomedico-vm-mumbai in asia-south1-b
#  Run from: Windows PowerShell / Cloud Shell (gcloud authenticated)
#  Duration: ~3 minutes
# ═══════════════════════════════════════════════════════════════════
set -euo pipefail

PROJECT="geomedico-dev"
ZONE="asia-south1-b"
REGION="asia-south1"
VM_NAME="geomedico-vm-mumbai"
MACHINE="e2-custom-4-23808"
DISK_SIZE="50GB"
IMAGE_FAMILY="ubuntu-2204-lts"
IMAGE_PROJECT="ubuntu-os-cloud"
SA="501596250484-compute@developer.gserviceaccount.com"
TAGS="http-server,https-server"

echo "══════════════════════════════════════════════════════"
echo "  Step 1a — Reserve a static external IP in Mumbai"
echo "══════════════════════════════════════════════════════"
# Check if already reserved
if gcloud compute addresses describe geomedico-mumbai-ip \
     --region="$REGION" --project="$PROJECT" &>/dev/null; then
  echo "  ✅ Static IP already reserved"
else
  gcloud compute addresses create geomedico-mumbai-ip \
    --region="$REGION" \
    --project="$PROJECT"
  echo "  ✅ Static IP reserved"
fi

MUMBAI_IP=$(gcloud compute addresses describe geomedico-mumbai-ip \
  --region="$REGION" --project="$PROJECT" --format="value(address)")
echo "  Mumbai static IP: $MUMBAI_IP"

echo ""
echo "══════════════════════════════════════════════════════"
echo "  Step 1b — Create VM instance"
echo "══════════════════════════════════════════════════════"
if gcloud compute instances describe "$VM_NAME" \
     --zone="$ZONE" --project="$PROJECT" &>/dev/null; then
  echo "  ✅ VM already exists — skipping creation"
else
  gcloud compute instances create "$VM_NAME" \
    --project="$PROJECT" \
    --zone="$ZONE" \
    --machine-type="$MACHINE" \
    --boot-disk-size="$DISK_SIZE" \
    --boot-disk-type="pd-balanced" \
    --image-family="$IMAGE_FAMILY" \
    --image-project="$IMAGE_PROJECT" \
    --service-account="$SA" \
    --scopes="cloud-platform" \
    --tags="$TAGS" \
    --address="$MUMBAI_IP" \
    --metadata="enable-oslogin=TRUE" \
    --shielded-secure-boot \
    --shielded-vtpm
  echo "  ✅ VM created"
fi

echo ""
echo "══════════════════════════════════════════════════════"
echo "  Step 1c — Ensure firewall rules allow HTTP/HTTPS"
echo "══════════════════════════════════════════════════════"
for RULE in default-allow-http default-allow-https; do
  if gcloud compute firewall-rules describe "$RULE" \
       --project="$PROJECT" &>/dev/null; then
    echo "  ✅ Firewall rule $RULE already exists"
  else
    echo "  Creating $RULE..."
    PORT=$([ "$RULE" = "default-allow-http" ] && echo "tcp:80" || echo "tcp:443")
    gcloud compute firewall-rules create "$RULE" \
      --project="$PROJECT" \
      --direction=INGRESS \
      --action=ALLOW \
      --rules="$PORT" \
      --source-ranges="0.0.0.0/0" \
      --target-tags="$RULE == 'default-allow-http' && echo http-server || echo https-server"
  fi
done
echo "  ✅ Firewall rules OK"

echo ""
echo "══════════════════════════════════════════════════════"
echo "  Step 1d — Wait for SSH to become ready"
echo "══════════════════════════════════════════════════════"
echo -n "  Waiting for SSH"
for i in $(seq 1 20); do
  if gcloud compute ssh "$VM_NAME" --zone="$ZONE" --project="$PROJECT" \
       --command="echo OK" --quiet 2>/dev/null; then
    echo " ✅"; break
  fi
  echo -n "."; sleep 10
done

echo ""
echo "══════════════════════════════════════════════════════"
echo "  ✅ STEP 1 COMPLETE"
echo "══════════════════════════════════════════════════════"
echo "  VM Name : $VM_NAME"
echo "  Zone    : $ZONE"
echo "  IP      : $MUMBAI_IP"
echo ""
echo "  ➜ Next: run  02-dump-db.sh"
echo ""
echo "  Save this IP for DNS cutover:"
echo "  MUMBAI_IP=$MUMBAI_IP"
