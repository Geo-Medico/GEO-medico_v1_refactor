#!/usr/bin/env bash
# =============================================================================
# 07-security-hardening.sh  —  Run ON the GCP VM after 03-deploy.sh
#
# Performs post-deploy security hardening:
#   1. Create a least-privilege MongoDB app user (replaces root access)
#   2. Verify MongoDB authentication is enforced
#   3. Verify PostgreSQL only accepts password auth
#   4. Harden Docker daemon configuration
#   5. Lock down .env.production file permissions
#   6. Verify Nginx security headers are served
#   7. Verify firewall rules (no unnecessary ports open)
#   8. Verify fail2ban is running
#   9. OS-level kernel hardening (sysctl)
#  10. Set up log rotation for app containers
#  11. Full security audit summary
#
# Usage:
#   sudo bash /opt/healthcare/deploy/gcp/07-security-hardening.sh
#
# Re-run at any time — all steps are idempotent.
# =============================================================================
set -euo pipefail

APP_DIR="/opt/healthcare"
ENV_FILE="$APP_DIR/.env.production"
COMPOSE_BASE="$APP_DIR/docker-compose.yml"
COMPOSE_PROD="$APP_DIR/deploy/gcp/docker-compose.prod.yml"

# Colour helpers
RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'; NC='\033[0m'
PASS=0; FAIL=0; WARN=0

ok()   { echo -e "  ${GREEN}✅ $*${NC}";  ((PASS++)); }
fail() { echo -e "  ${RED}❌ $*${NC}";   ((FAIL++)); }
warn() { echo -e "  ${YELLOW}⚠  $*${NC}"; ((WARN++)); }
hdr()  { echo ""; echo "══════════════════════════════════════════════════════"; echo "  $*"; echo "══════════════════════════════════════════════════════"; }

# ── Preflight ─────────────────────────────────────────────────────────────────
hdr "Preflight — check running as root & services up"

if [[ $EUID -ne 0 ]]; then
  echo -e "${RED}ERROR: must run as root. Use: sudo bash $0${NC}"
  exit 1
fi

if [[ ! -f "$ENV_FILE" ]]; then
  echo -e "${RED}ERROR: $ENV_FILE not found. Run 03-deploy.sh first.${NC}"
  exit 1
fi

# Load env vars for use in this script
set -a; source "$ENV_FILE"; set +a

# Compose shortcut (run as deploy user so docker works)
DEPLOY_USER="${DEPLOY_USER:-deploy}"
compose() {
  sudo -u "$DEPLOY_USER" docker compose \
    -f "$COMPOSE_BASE" -f "$COMPOSE_PROD" --env-file "$ENV_FILE" "$@"
}

ok "Running as root, env file present"

# ─────────────────────────────────────────────────────────────────────────────
hdr "Step 1 — MongoDB: create least-privilege app user"
# ─────────────────────────────────────────────────────────────────────────────

MONGO_ROOT_USER="${MONGO_ROOT_USER:-mongoadmin}"
MONGO_ROOT_PASSWORD="${MONGO_ROOT_PASSWORD:-changeme_mongo_dev}"
MONGO_DB="${MONGODB_DB:-healthcare}"
MONGO_APP_USER="${MONGO_APP_USER:-healthcare_app}"
MONGO_APP_PASSWORD="${MONGO_APP_PASSWORD:-${MONGO_ROOT_PASSWORD}_app}"

echo "  Creating MongoDB app user '$MONGO_APP_USER' in db '$MONGO_DB'..."

compose exec -T mongodb mongosh \
  --username "$MONGO_ROOT_USER" \
  --password "$MONGO_ROOT_PASSWORD" \
  --authenticationDatabase admin \
  --quiet \
  --eval "
    const db = db.getSiblingDB('$MONGO_DB');
    const existing = db.getUsers().users.filter(u => u.user === '$MONGO_APP_USER');
    if (existing.length === 0) {
      db.createUser({
        user: '$MONGO_APP_USER',
        pwd: '$MONGO_APP_PASSWORD',
        roles: [{ role: 'readWrite', db: '$MONGO_DB' }]
      });
      print('APP_USER_CREATED');
    } else {
      db.updateUser('$MONGO_APP_USER', {
        pwd: '$MONGO_APP_PASSWORD',
        roles: [{ role: 'readWrite', db: '$MONGO_DB' }]
      });
      print('APP_USER_UPDATED');
    }
  " 2>&1 && ok "MongoDB app user '$MONGO_APP_USER' ready (readWrite on $MONGO_DB only)" \
            || warn "MongoDB app user creation failed — check MONGO_ROOT credentials"

# Write the app-level URI to a separate env override so services use it
APP_MONGO_URI="mongodb://${MONGO_APP_USER}:${MONGO_APP_PASSWORD}@mongodb:27017/${MONGO_DB}?authSource=${MONGO_DB}"
if grep -q "^MONGODB_APP_URI=" "$ENV_FILE"; then
  sed -i "s|^MONGODB_APP_URI=.*|MONGODB_APP_URI=${APP_MONGO_URI}|" "$ENV_FILE"
else
  echo "" >> "$ENV_FILE"
  echo "# Least-privilege app user (written by 07-security-hardening.sh)" >> "$ENV_FILE"
  echo "MONGODB_APP_URI=${APP_MONGO_URI}" >> "$ENV_FILE"
fi
ok "MONGODB_APP_URI written to $ENV_FILE"

# ─────────────────────────────────────────────────────────────────────────────
hdr "Step 2 — MongoDB: verify authentication is enforced"
# ─────────────────────────────────────────────────────────────────────────────

# Try to connect WITHOUT credentials — should fail
if compose exec -T mongodb mongosh --quiet --eval "db.adminCommand({ping:1})" &>/dev/null 2>&1; then
  fail "MongoDB accepts unauthenticated connections! Check MONGO_INITDB_ROOT_USERNAME is set."
else
  ok "MongoDB rejects unauthenticated connections ✓"
fi

# Try to connect WITH wrong password — should also fail
if compose exec -T mongodb mongosh \
    --username wronguser --password wrongpass \
    --authenticationDatabase admin --quiet \
    --eval "db.adminCommand({ping:1})" &>/dev/null 2>&1; then
  fail "MongoDB accepted wrong credentials — something is misconfigured."
else
  ok "MongoDB rejects bad credentials ✓"
fi

# ─────────────────────────────────────────────────────────────────────────────
hdr "Step 3 — PostgreSQL: verify password auth required"
# ─────────────────────────────────────────────────────────────────────────────

PG_USER="${POSTGRES_USER:-healthcare}"

# Try to connect without password (PGPASSWORD unset) — must be rejected
if PGPASSWORD="" compose exec -T postgres \
    psql -U "$PG_USER" -d postgres -c '\q' &>/dev/null 2>&1; then
  fail "PostgreSQL accepted connection without password! Check pg_hba.conf."
else
  ok "PostgreSQL requires password authentication ✓"
fi

# Ensure pg_hba.conf uses 'scram-sha-256' (not 'trust')
PG_HBA=$(compose exec -T postgres \
  psql -U "$PG_USER" -d postgres \
  -c "SHOW hba_file;" -t 2>/dev/null | tr -d ' ')

TRUST_LINES=$(compose exec -T postgres \
  grep -c 'trust' "$PG_HBA" 2>/dev/null || echo 0)

if [[ "$TRUST_LINES" -gt "0" ]]; then
  warn "pg_hba.conf has $TRUST_LINES 'trust' entries — consider changing to scram-sha-256"
else
  ok "No 'trust' entries in pg_hba.conf ✓"
fi

# ─────────────────────────────────────────────────────────────────────────────
hdr "Step 4 — Docker daemon hardening"
# ─────────────────────────────────────────────────────────────────────────────

DOCKER_DAEMON_CFG="/etc/docker/daemon.json"

# Build the desired daemon config
cat > "$DOCKER_DAEMON_CFG" <<'DOCKERD'
{
  "log-driver": "json-file",
  "log-opts": {
    "max-size": "50m",
    "max-file": "5"
  },
  "no-new-privileges": true,
  "userland-proxy": false,
  "live-restore": true,
  "icc": false
}
DOCKERD
systemctl restart docker
sleep 3
ok "Docker daemon: log rotation (50 MB × 5), no-new-privileges, icc=false"

# Verify no privileged containers are running
PRIV_CONTAINERS=$(docker ps --quiet | xargs -r docker inspect \
  --format '{{.Name}} privileged={{.HostConfig.Privileged}}' 2>/dev/null \
  | grep 'privileged=true' || true)
if [[ -n "$PRIV_CONTAINERS" ]]; then
  fail "Privileged containers found:\n$PRIV_CONTAINERS"
else
  ok "No privileged containers running ✓"
fi

# Verify containers don't expose unexpected ports to 0.0.0.0
EXPOSED=$(docker ps --format '{{.Names}} {{.Ports}}' | grep '0.0.0.0' \
  | grep -v '127.0.0.1' | grep -v ':80->' | grep -v ':443->' || true)
if [[ -n "$EXPOSED" ]]; then
  warn "Containers with 0.0.0.0 bindings (check these are intentional):\n$EXPOSED"
else
  ok "Container ports bound to 127.0.0.1 or host ports 80/443 only ✓"
fi

# ─────────────────────────────────────────────────────────────────────────────
hdr "Step 5 — File & directory permissions"
# ─────────────────────────────────────────────────────────────────────────────

chmod 600 "$ENV_FILE"
chown root:root "$ENV_FILE"
ok ".env.production: 600 root:root"

chmod 750 "$APP_DIR"
ok "$APP_DIR: 750"

# Ensure no world-readable files under app dir contain secrets
WORLD_READABLE=$(find "$APP_DIR" -name "*.env*" -perm /o=r 2>/dev/null || true)
if [[ -n "$WORLD_READABLE" ]]; then
  warn "World-readable env files found:\n$WORLD_READABLE"
  chmod o-r $WORLD_READABLE
  ok "Fixed world-readable permissions on env files"
else
  ok "No world-readable env files ✓"
fi

# ─────────────────────────────────────────────────────────────────────────────
hdr "Step 6 — Nginx security headers verification"
# ─────────────────────────────────────────────────────────────────────────────

nginx -t 2>/dev/null && ok "Nginx config test passed ✓" || fail "Nginx config test FAILED"

# Check for each required header in the nginx config
check_nginx_header() {
  local header="$1"
  if grep -qr "$header" /etc/nginx/sites-enabled/ /etc/nginx/conf.d/ 2>/dev/null; then
    ok "Nginx header present: $header"
  else
    fail "Nginx header MISSING: $header"
  fi
}
check_nginx_header "X-Frame-Options"
check_nginx_header "X-Content-Type-Options"
check_nginx_header "Strict-Transport-Security"
check_nginx_header "Content-Security-Policy"
check_nginx_header "Referrer-Policy"
check_nginx_header "server_tokens off"

# Verify rate-limit zones are loaded
if grep -q "limit_req_zone" /etc/nginx/conf.d/geomedico-security.conf 2>/dev/null; then
  ok "Nginx rate-limit zones configured ✓"
else
  fail "Nginx rate-limit zones missing — re-run 02-setup-vm.sh"
fi

# ─────────────────────────────────────────────────────────────────────────────
hdr "Step 7 — Firewall (ufw)"
# ─────────────────────────────────────────────────────────────────────────────

if ufw status | grep -q "Status: active"; then
  ok "ufw is active ✓"
else
  fail "ufw is NOT active — enabling now..."
  ufw --force enable
fi

# Check only expected ports are open
EXPECTED_PORTS=("22/tcp" "80/tcp" "443/tcp")
OPEN_PORTS=$(ufw status | grep ALLOW | awk '{print $1}')

for port in $OPEN_PORTS; do
  if [[ ! " ${EXPECTED_PORTS[*]} " =~ " ${port} " ]]; then
    warn "Unexpected open port in ufw: $port"
  fi
done

# Ensure port 8080 is NOT exposed (should only be 127.0.0.1)
if ufw status | grep -q "8080"; then
  fail "Port 8080 is open in ufw — removing it (nginx proxies internally)"
  ufw delete allow 8080/tcp 2>/dev/null || true
else
  ok "Port 8080 is NOT exposed externally ✓"
fi

# Ensure MongoDB (27017) is not exposed
if ufw status | grep -q "27017"; then
  fail "Port 27017 (MongoDB) is open in ufw — removing it!"
  ufw delete allow 27017/tcp 2>/dev/null || true
else
  ok "MongoDB port 27017 is NOT exposed externally ✓"
fi

# Ensure PostgreSQL (5432) is not exposed
if ufw status | grep -q "5432"; then
  fail "Port 5432 (PostgreSQL) is open in ufw — removing it!"
  ufw delete allow 5432/tcp 2>/dev/null || true
else
  ok "PostgreSQL port 5432 is NOT exposed externally ✓"
fi

ufw --force enable
ok "Firewall rules verified (SSH, 80, 443 only)"

# ─────────────────────────────────────────────────────────────────────────────
hdr "Step 8 — Fail2ban status"
# ─────────────────────────────────────────────────────────────────────────────

if systemctl is-active --quiet fail2ban; then
  ok "Fail2ban is running ✓"
  fail2ban-client status sshd 2>/dev/null | grep -E "Currently banned|Total banned" \
    | sed 's/^/  /' || true
  fail2ban-client status nginx-limit-req 2>/dev/null | grep -E "Currently banned|Total banned" \
    | sed 's/^/  /' || true
else
  fail "Fail2ban is NOT running — starting..."
  systemctl enable fail2ban
  systemctl restart fail2ban
fi

# Verify jail config covers all targets
for jail in sshd nginx-http-auth nginx-limit-req; do
  if fail2ban-client status "$jail" &>/dev/null 2>&1; then
    ok "Fail2ban jail active: $jail"
  else
    warn "Fail2ban jail not active: $jail"
  fi
done

# ─────────────────────────────────────────────────────────────────────────────
hdr "Step 9 — Kernel / OS hardening (sysctl)"
# ─────────────────────────────────────────────────────────────────────────────

SYSCTL_FILE="/etc/sysctl.d/99-geomedico-hardening.conf"
cat > "$SYSCTL_FILE" <<'SYSCTL'
# ── Geomedico Healthcare Platform — kernel hardening ──────────────────────────

# Disable IP forwarding (VM is not a router)
net.ipv4.ip_forward = 0
net.ipv6.conf.all.forwarding = 0

# Ignore ICMP redirects (prevent MITM)
net.ipv4.conf.all.accept_redirects = 0
net.ipv4.conf.default.accept_redirects = 0
net.ipv6.conf.all.accept_redirects = 0

# Ignore source-routed packets
net.ipv4.conf.all.accept_source_route = 0
net.ipv4.conf.default.accept_source_route = 0

# Enable SYN flood protection (SYN cookies)
net.ipv4.tcp_syncookies = 1
net.ipv4.tcp_max_syn_backlog = 2048
net.ipv4.tcp_synack_retries = 2

# Protect against TIME-WAIT assassination
net.ipv4.tcp_rfc1337 = 1

# Ignore broadcast pings (Smurf attacks)
net.ipv4.icmp_echo_ignore_broadcasts = 1

# Log suspicious packets (martians)
net.ipv4.conf.all.log_martians = 1
net.ipv4.conf.default.log_martians = 1

# Restrict kernel pointer leaks
kernel.kptr_restrict = 2

# Restrict dmesg access to root
kernel.dmesg_restrict = 1

# Restrict ptrace to parent processes only
kernel.yama.ptrace_scope = 1

# Disable core dumps for setuid programs
fs.suid_dumpable = 0

# Increase inotify limits for Docker
fs.inotify.max_user_watches = 524288
fs.inotify.max_user_instances = 512
SYSCTL

sysctl -p "$SYSCTL_FILE" 2>&1 | grep -v "^net\|^kernel\|^fs" | head -5 || true
ok "Kernel hardening applied (SYN cookies, ICMP redirect protection, ptrace restriction)"

# ─────────────────────────────────────────────────────────────────────────────
hdr "Step 10 — Log rotation for Docker containers"
# ─────────────────────────────────────────────────────────────────────────────

cat > /etc/logrotate.d/docker-containers <<'LOGROTATE'
/var/lib/docker/containers/*/*.log {
  daily
  rotate 7
  compress
  delaycompress
  missingok
  notifempty
  copytruncate
  maxsize 100M
}
LOGROTATE
ok "Log rotation: /var/lib/docker/containers/**/*.log — daily, 7 days, compressed, max 100 MB"

# Also limit systemd journal size
journalctl --vacuum-size=500M --vacuum-time=30d 2>/dev/null || true
if grep -q "SystemMaxUse=" /etc/systemd/journald.conf 2>/dev/null; then
  sed -i 's/^SystemMaxUse=.*/SystemMaxUse=500M/' /etc/systemd/journald.conf
else
  echo "SystemMaxUse=500M" >> /etc/systemd/journald.conf
fi
systemctl restart systemd-journald 2>/dev/null || true
ok "Systemd journal capped at 500 MB"

# ─────────────────────────────────────────────────────────────────────────────
hdr "Step 11 — OS package update check"
# ─────────────────────────────────────────────────────────────────────────────

apt-get update -qq 2>/dev/null
SECURITY_UPDATES=$(apt-get --simulate upgrade 2>/dev/null \
  | grep -i "security" | wc -l || echo 0)
if [[ "$SECURITY_UPDATES" -gt "0" ]]; then
  warn "$SECURITY_UPDATES security updates available — consider running: apt-get upgrade -y"
else
  ok "No pending security package updates ✓"
fi

# ─────────────────────────────────────────────────────────────────────────────
hdr "Step 12 — Secrets hygiene: verify no default placeholders in .env.production"
# ─────────────────────────────────────────────────────────────────────────────

PLACEHOLDERS=("CHANGE_ME" "your-domain.com" "YOUR_ORG" "your-gcp-project-id")
SECRET_FAIL=0
for ph in "${PLACEHOLDERS[@]}"; do
  if grep -q "$ph" "$ENV_FILE" 2>/dev/null; then
    fail "Placeholder still set in .env.production: $ph"
    SECRET_FAIL=1
  fi
done
if [[ $SECRET_FAIL -eq 0 ]]; then
  ok "No default placeholder values found in .env.production ✓"
fi

# ─────────────────────────────────────────────────────────────────────────────
hdr "SECURITY AUDIT SUMMARY"
# ─────────────────────────────────────────────────────────────────────────────
echo ""
echo -e "  Passed : ${GREEN}${PASS}${NC}"
echo -e "  Warnings: ${YELLOW}${WARN}${NC}"
echo -e "  Failed : ${RED}${FAIL}${NC}"
echo ""

if [[ $FAIL -gt 0 ]]; then
  echo -e "  ${RED}⛔  $FAIL security check(s) FAILED — review the items above.${NC}"
  echo ""
  exit 1
elif [[ $WARN -gt 0 ]]; then
  echo -e "  ${YELLOW}✅  All critical checks passed. $WARN warning(s) to review.${NC}"
else
  echo -e "  ${GREEN}✅  All security checks passed. Platform is hardened.${NC}"
fi
echo ""
