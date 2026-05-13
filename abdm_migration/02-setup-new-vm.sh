#!/usr/bin/env bash
# ============================================================
# STEP 2 — Install Docker, Nginx, Certbot on NEW VM
# Upload: gcloud compute scp abdm_migration/02-setup-new-vm.sh geomedico-vm-mumbai:/tmp/ --zone=asia-south1-b --project=ent-geomedico-dev
# Run:    gcloud compute ssh geomedico-vm-mumbai --zone=asia-south1-b --project=ent-geomedico-dev --command="sudo bash /tmp/02-setup-new-vm.sh"
# ============================================================
set -euo pipefail

echo "============================================"
echo " STEP 2 — Setting up new VM environment"
echo "============================================"
echo " Started: $(date)"

export DEBIAN_FRONTEND=noninteractive

# ── Wait for cloud-init / unattended-upgrades to finish ──────────────────────
echo "--- Waiting for cloud-init to complete ---"
cloud-init status --wait 2>/dev/null || true

echo "--- Stopping unattended-upgrades ---"
systemctl stop unattended-upgrades 2>/dev/null || true
systemctl disable unattended-upgrades 2>/dev/null || true

# Wait for any lingering apt/dpkg processes to exit
echo "--- Waiting for apt/dpkg locks to clear ---"
for i in $(seq 1 30); do
    if ! fuser /var/lib/dpkg/lock-frontend /var/lib/apt/lists/lock /var/cache/apt/archives/lock /var/lib/dpkg/lock >/dev/null 2>&1; then
        echo "All apt locks are free."
        break
    fi
    echo "  Lock still held (attempt $i/30)... waiting 5s"
    sleep 5
done

# Force-clear any remaining stale locks
rm -f /var/lib/apt/lists/lock /var/cache/apt/archives/lock /var/lib/dpkg/lock* 2>/dev/null || true
dpkg --configure -a 2>/dev/null || true

apt-get update -qq
apt-get upgrade -y -qq -o Dpkg::Options::="--force-confold"

# ── Docker ────────────────────────────────────────────────────────────────────
if ! command -v docker &>/dev/null; then
    echo "--- Installing Docker (official apt method) ---"
    apt-get install -y -qq ca-certificates curl gnupg lsb-release
    install -m 0755 -d /etc/apt/keyrings
    curl -fsSL https://download.docker.com/linux/ubuntu/gpg \
        | gpg --dearmor -o /etc/apt/keyrings/docker.gpg
    chmod a+r /etc/apt/keyrings/docker.gpg
    echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] \
https://download.docker.com/linux/ubuntu $(lsb_release -cs) stable" \
        > /etc/apt/sources.list.d/docker.list
    apt-get update -qq
    apt-get install -y -qq docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
    systemctl enable docker
    systemctl start docker
    echo "Docker installed: $(docker --version)"
else
    echo "Docker already installed: $(docker --version)"
fi

# ── Docker Compose plugin is now included in docker-compose-plugin package ────
if docker compose version &>/dev/null 2>&1; then
    echo "Docker Compose: $(docker compose version)"
else
    echo "WARNING: docker compose plugin not found after install"
fi

# ── Nginx ─────────────────────────────────────────────────────────────────────
if ! command -v nginx &>/dev/null; then
    echo "--- Installing Nginx ---"
    apt-get install -y -qq nginx
    systemctl enable nginx
    echo "Nginx installed"
else
    echo "Nginx already installed"
fi

# ── Certbot ───────────────────────────────────────────────────────────────────
if ! command -v certbot &>/dev/null; then
    echo "--- Installing Certbot ---"
    apt-get install -y -qq certbot python3-certbot-nginx
    echo "Certbot installed"
else
    echo "Certbot already installed"
fi

# ── Tools ─────────────────────────────────────────────────────────────────────
apt-get install -y -qq curl wget git jq rsync unzip postgresql-client

# ── App directory ─────────────────────────────────────────────────────────────
mkdir -p /opt/healthcare
mkdir -p /opt/migration-import/nginx
chmod 755 /opt/healthcare /opt/migration-import

echo ""
echo "============================================"
echo " STEP 2 COMPLETE"
echo "============================================"
echo "  Docker  : $(docker --version)"
echo "  Compose : $(docker compose version)"
echo "  Nginx   : $(nginx -v 2>&1)"
echo "  Certbot : $(certbot --version 2>&1)"
echo ""
echo "NEXT — Run Step 3 (export old VM data):"
echo "  gcloud compute scp abdm_migration/03-export-old-vm.sh geomedico-vm:/tmp/ --zone=us-east4-c --project=geomedico-dev"
echo "  gcloud compute ssh geomedico-vm --zone=us-east4-c --project=geomedico-dev --command='sudo bash /tmp/03-export-old-vm.sh'"
