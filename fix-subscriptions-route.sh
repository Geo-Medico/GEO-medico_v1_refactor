#!/bin/bash
# Find the exact line to insert after, and add the subscriptions proxy
GATEWAY_FILE="/app/src/index.js"

# Check current state
echo "=== Current billing/subscriptions routing ==="
sudo docker exec healthcare-api-gateway-1 grep -n 'billing\|subscri' "$GATEWAY_FILE"

# Inject the subscriptions route after the billing route
sudo docker exec healthcare-api-gateway-1 \
  sed -i "s|app.use('/api/billing', createProxy(services.billing));|app.use('/api/billing', createProxy(services.billing));\napp.use('/api/subscriptions', createProxy(services.billing));|" \
  "$GATEWAY_FILE"

echo ""
echo "=== After fix ==="
sudo docker exec healthcare-api-gateway-1 grep -n 'billing\|subscri' "$GATEWAY_FILE"

# Restart gateway to pick up changes
echo ""
echo "=== Restarting gateway ==="
cd /opt/healthcare && sudo docker compose restart api-gateway
sleep 3
sudo docker logs healthcare-api-gateway-1 2>&1 | tail -5

echo ""
echo "=== Test ==="
curl -sk https://localhost/api/subscriptions -o /dev/null -w "HTTP: %{http_code}\n"
