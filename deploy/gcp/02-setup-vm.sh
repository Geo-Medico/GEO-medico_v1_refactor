#!/usr/bin/env bash
# =============================================================================
# 02-setup-vm.sh  —  Run ON the GCP VM (as root / sudo)
# Installs Docker, Docker Compose, Nginx, Certbot, and a deploy user.
# =============================================================================
set -euo pipefail

DEPLOY_USER="${DEPLOY_USER:-deploy}"
REPO_URL="${REPO_URL:-https://github.com/amitwangdu/geo_med_v2.git}"
BRANCH="${BRANCH:-stage}"
APP_DIR="/opt/healthcare"

echo "══════════════════════════════════════════════════════════"
echo "  Step 1 — System update & core packages"
echo "══════════════════════════════════════════════════════════"
apt-get update -y
apt-get upgrade -y
apt-get install -y --no-install-recommends \
  ca-certificates curl gnupg lsb-release \
  git ufw nginx certbot python3-certbot-nginx \
  fail2ban \
  htop unzip jq

echo "══════════════════════════════════════════════════════════"
echo "  Step 2 — Install Docker"
echo "══════════════════════════════════════════════════════════"
if ! command -v docker &>/dev/null; then
  install -m 0755 -d /etc/apt/keyrings
  curl -fsSL https://download.docker.com/linux/ubuntu/gpg \
    | gpg --dearmor -o /etc/apt/keyrings/docker.gpg
  chmod a+r /etc/apt/keyrings/docker.gpg
  echo \
    "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] \
    https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "$VERSION_CODENAME") stable" \
    > /etc/apt/sources.list.d/docker.list
  apt-get update -y
  apt-get install -y docker-ce docker-ce-cli containerd.io \
                     docker-buildx-plugin docker-compose-plugin
  systemctl enable docker
  systemctl start docker
  echo "✅ Docker installed"
else
  echo "   Docker already installed — skipping"
fi

echo "══════════════════════════════════════════════════════════"
echo "  Step 3 — Create deploy user: $DEPLOY_USER"
echo "══════════════════════════════════════════════════════════"
if ! id "$DEPLOY_USER" &>/dev/null; then
  adduser --disabled-password --gecos "" "$DEPLOY_USER"
fi
usermod -aG docker "$DEPLOY_USER"
echo "✅ User $DEPLOY_USER ready"

echo "══════════════════════════════════════════════════════════"
echo "  Step 4 — App directory at $APP_DIR"
echo "══════════════════════════════════════════════════════════"
mkdir -p "$APP_DIR"
chown "$DEPLOY_USER:$DEPLOY_USER" "$APP_DIR"
echo "✅ App dir ready"

echo "══════════════════════════════════════════════════════════"
echo "  Step 5 — Firewall (ufw)"
echo "══════════════════════════════════════════════════════════"
ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
# Port 8080 (API gateway) is NOT exposed: all external traffic goes through Nginx.
# The gateway binds to 127.0.0.1:8080 inside Docker; only Nginx can reach it.
ufw --force enable
echo "✅ Firewall configured (80, 443, SSH only)"

echo "══════════════════════════════════════════════════════════"
echo "  Step 6 — Nginx placeholder (replaced in Step 3)"
echo "══════════════════════════════════════════════════════════"
systemctl enable nginx
systemctl start nginx || true

# Write rate-limit zones into nginx conf.d (must be in http{} scope)
cat > /etc/nginx/conf.d/geomedico-security.conf <<'NGINXSEC'
# Rate-limit zones for Geomedico Healthcare Platform
# Loaded automatically by nginx from conf.d/
server_tokens off;

# Zone definitions (shared memory: 10m ~ 160k IPs)
limit_req_zone $binary_remote_addr zone=frontend:10m rate=60r/m;
limit_req_zone $binary_remote_addr zone=api:10m     rate=120r/m;
limit_req_zone $binary_remote_addr zone=auth:10m    rate=10r/m;
limit_req_zone $binary_remote_addr zone=ollama:10m  rate=20r/m;

# Return JSON 429 error body
limit_req_log_level warn;
NGINXSEC
nginx -t && systemctl reload nginx || true
echo "✅ Nginx running + rate-limit zones configured"

echo "══════════════════════════════════════════════════════════"
echo "  Step 6b — Fail2ban (SSH + Nginx brute-force protection)"
echo "══════════════════════════════════════════════════════════"
cat > /etc/fail2ban/jail.local <<'F2B'
[DEFAULT]
bantime  = 3600
findtime = 600
maxretry = 5
backend  = auto
destemail = root@localhost
action   = %(action_)s

[sshd]
enabled  = true
port     = ssh
logpath  = %(sshd_log)s
maxretry = 3

[nginx-http-auth]
enabled  = true
logpath  = /var/log/nginx/error.log

[nginx-limit-req]
enabled  = true
logpath  = /var/log/nginx/error.log
F2B
systemctl enable fail2ban
systemctl restart fail2ban
echo "✅ Fail2ban configured (SSH + Nginx)"

echo "══════════════════════════════════════════════════════════"
echo "  Step 6c — SSH hardening"
echo "══════════════════════════════════════════════════════════"
# Create a drop-in config (safer than editing sshd_config directly)
cat > /etc/ssh/sshd_config.d/99-geomedico-hardening.conf <<'SSHCFG'
# Geomedico security hardening
PasswordAuthentication no
PermitRootLogin no
X11Forwarding no
AllowTcpForwarding no
MaxAuthTries 3
LoginGraceTime 30
SSHCFG
systemctl restart sshd
echo "✅ SSH hardened: password auth disabled, root login disabled"

echo "══════════════════════════════════════════════════════════"
echo "  Step 7 — Install Ollama"
echo "══════════════════════════════════════════════════════════"
if ! command -v ollama &>/dev/null; then
  curl -fsSL https://ollama.com/install.sh | sh
  # Create systemd override to listen on all interfaces
  mkdir -p /etc/systemd/system/ollama.service.d
  cat > /etc/systemd/system/ollama.service.d/override.conf <<'EOF'
[Service]
Environment="OLLAMA_HOST=127.0.0.1:11434"
EOF
  systemctl daemon-reload
  systemctl enable ollama
  systemctl start ollama
  echo "✅ Ollama installed and running"
else
  echo "   Ollama already installed — skipping"
  systemctl start ollama || true
fi

# Pull the default model (takes a few minutes on first run)
OLLAMA_MODEL="${OLLAMA_MODEL:-gemma:2b}"
echo "   Pulling Ollama model: $OLLAMA_MODEL (this may take several minutes)..."
sleep 3  # give ollama service time to start
ollama pull "$OLLAMA_MODEL" && echo "✅ Model $OLLAMA_MODEL ready" || echo "⚠  Model pull failed — re-run: ollama pull $OLLAMA_MODEL"

echo ""
echo "✅  VM setup complete!"
echo ""
echo "── NEXT STEPS ───────────────────────────────────────────"
echo "Switch to the deploy user:"
echo "  sudo su - $DEPLOY_USER"
echo ""
echo "Then run:  cd $APP_DIR && bash /path/to/03-deploy.sh"
echo "  (copy 03-deploy.sh and .env.production to $APP_DIR first)"
echo "─────────────────────────────────────────────────────────"
