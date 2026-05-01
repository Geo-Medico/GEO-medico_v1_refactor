#!/bin/bash
echo "=== Gateway routing for subscriptions ==="
sudo docker exec healthcare-api-gateway-1 grep -i 'subscri' /app/src/index.js 2>/dev/null | head -10

echo ""
echo "=== Billing service logs ==="
sudo docker logs healthcare-billing-service-1 2>&1 | grep -i 'subscri\|404\|error\|route' | tail -15

echo ""
echo "=== Billing service routes ==="
sudo docker exec healthcare-billing-service-1 grep -rn 'subscri' /app/src/ 2>/dev/null | grep -v '.map' | head -20

echo ""
echo "=== Test endpoint ==="
curl -sk https://localhost/api/subscriptions -w "\nHTTP: %{http_code}\n" | head -5
