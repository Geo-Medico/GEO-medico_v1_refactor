#!/bin/bash
set -e
echo "=== Uploading Landing.jsx ==="
mkdir -p /tmp/geo-fe-patch/src/pages

echo "=== Checking current frontend build ==="
ls /home/*/geo_medmain/frontend 2>/dev/null || ls /root/geo_medmain/frontend 2>/dev/null || echo "Source not found on VM"

echo "=== Container mounts ==="
docker inspect healthcare-frontend-1 --format '{{json .Mounts}}' | python3 -c "import sys,json; [print(m) for m in json.load(sys.stdin)]" 2>/dev/null || true

echo "=== Image build labels ==="
docker inspect healthcare-frontend --format '{{json .Config.Labels}}' 2>/dev/null || true
