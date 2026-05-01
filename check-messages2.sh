#!/bin/bash
echo "=== Nginx routing for /messages ==="
sudo cat /etc/nginx/sites-enabled/healthcare | grep -A 5 'message'

echo ""
echo "=== API Gateway logs - messages ==="
sudo docker logs healthcare-api-gateway-1 2>&1 | grep -i 'message\|unread\|500' | tail -15

echo ""
echo "=== Test via HTTPS ==="
curl -sk https://localhost/api/messages/unread-counts -w "\nHTTP: %{http_code}\n" | head -20
