#!/bin/bash
# Simple Docker + Nginx + Certbot installer for Mumbai VM
# Runs as root

set -e
echo "=== START DOCKER INSTALL ==="

# Stop auto-updaters
systemctl stop unattended-upgrades 2>/dev/null || true
systemctl disable unattended-upgrades 2>/dev/null || true

# Clear any lingering locks
rm -f /var/lib/apt/lists/lock /var/cache/apt/archives/lock /var/lib/dpkg/lock* 2>/dev/null || true
dpkg --configure -a 2>/dev/null || true

export DEBIAN_FRONTEND=noninteractive

echo "=== apt-get update ==="
apt-get update -y

echo "=== install prereqs ==="
apt-get install -y ca-certificates curl gnupg lsb-release

echo "=== add docker gpg key ==="
install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /tmp/docker.gpg
gpg --dearmor < /tmp/docker.gpg > /etc/apt/keyrings/docker.gpg
chmod a+r /etc/apt/keyrings/docker.gpg

echo "=== add docker apt repo ==="
ARCH=$(dpkg --print-architecture)
CODENAME=$(lsb_release -cs)
echo "deb [arch=${ARCH} signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu ${CODENAME} stable" \
  > /etc/apt/sources.list.d/docker.list

echo "=== apt-get update with docker repo ==="
apt-get update -y

echo "=== install docker packages ==="
apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin

systemctl enable docker
systemctl start docker

echo "=== install nginx ==="
apt-get install -y nginx
systemctl enable nginx

echo "=== install certbot ==="
apt-get install -y certbot python3-certbot-nginx

echo "=== install tools ==="
apt-get install -y curl wget git jq rsync unzip postgresql-client

echo "=== create directories ==="
mkdir -p /opt/healthcare /opt/migration-import/nginx
chmod 755 /opt/healthcare /opt/migration-import

echo ""
echo "=== INSTALL COMPLETE ==="
docker --version
docker compose version
nginx -v 2>&1
certbot --version
echo "Dirs: $(ls /opt/)"
