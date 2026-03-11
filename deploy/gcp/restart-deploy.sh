#!/usr/bin/env bash
set -e

echo "=== STEP 1: Kill any running deploy process ==="
pkill -f "03-deploy.sh" 2>/dev/null || true

echo "=== STEP 2: Stop and remove all containers ==="
docker ps -aq | xargs -r docker rm -f
echo "Containers removed"

echo "=== STEP 3: Check git status ==="
cd /opt/healthcare
git log --oneline -3
echo ""

echo "=== STEP 4: Pull latest code ==="
git fetch origin stage
git reset --hard origin/stage
echo "Code updated"

echo "=== STEP 5: Show latest commit ==="
git log --oneline -1

echo "=== STEP 6: Check docker-compose.prod.yml is present ==="
ls -la /opt/healthcare/deploy/gcp/docker-compose.prod.yml 2>/dev/null || echo "MISSING prod compose"
ls -la /opt/healthcare/docker-compose.yml

echo "=== STEP 7: Verify shared/ directory is accessible from services/ ==="
ls /opt/healthcare/services/shared/

echo "=== STEP 8: Start fresh deploy in background ==="
> /tmp/deploy.log
nohup bash /opt/healthcare/deploy/gcp/03-deploy.sh > /tmp/deploy.log 2>&1 &
echo "Deploy started (PID $!). Tail with: tail -f /tmp/deploy.log"
