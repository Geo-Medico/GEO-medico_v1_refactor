#!/bin/bash
echo "=== Containers with 'mess' or 'message' ==="
sudo docker ps --format '{{.Names}}' | grep -i mess || echo "none found"

echo ""
echo "=== All containers ==="
sudo docker ps --format '{{.Names}}'

echo ""
echo "=== Test unread-counts endpoint ==="
curl -sk http://localhost/api/messages/unread-counts -w "\nHTTP: %{http_code}\n" | head -20
