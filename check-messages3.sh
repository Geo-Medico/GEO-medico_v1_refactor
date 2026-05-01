#!/bin/bash
echo "=== User service logs - messages/unread ==="
sudo docker logs healthcare-user-service-1 2>&1 | grep -i 'unread\|message\|error\|500' | tail -20

echo ""
echo "=== Does user service have /messages/unread-counts route? ==="
sudo docker exec healthcare-user-service-1 grep -rn 'unread\|messages' /app/src/ 2>/dev/null | grep -v '.map' | head -20
