#!/usr/bin/env bash
# =============================================================================
# 04-ssl.sh  —  Run ON the VM AFTER the app is running and DNS is pointed
# Provisions a free Let's Encrypt SSL certificate via Certbot.
# =============================================================================
set -euo pipefail

DOMAIN="${1:-}"
EMAIL="${2:-}"

if [[ -z "$DOMAIN" || -z "$EMAIL" ]]; then
  echo "Usage: bash 04-ssl.sh your-domain.com admin@your-domain.com"
  exit 1
fi

echo "▶  Obtaining SSL certificate for $DOMAIN..."
sudo certbot --nginx \
  -d "$DOMAIN" \
  --non-interactive \
  --agree-tos \
  --email "$EMAIL" \
  --redirect

echo "✅  SSL certificate installed. Site now serves HTTPS."
echo ""
echo "   Auto-renewal is already configured by certbot."
echo "   Test renewal: sudo certbot renew --dry-run"
