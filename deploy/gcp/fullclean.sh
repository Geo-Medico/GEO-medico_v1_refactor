#!/usr/bin/env bash
# fullclean.sh — kill duplicate deploys, free all ports, fresh start
set -e

echo "=== Kill all running deploy processes ==="
pkill -9 -f "03-deploy.sh" 2>/dev/null || true
pkill -9 -f "docker compose" 2>/dev/null || true
sleep 2

echo "=== Force-stop and remove ALL containers ==="
docker ps -aq | xargs -r docker rm -f 2>&1 || true
docker ps -aq | xargs -r docker stop  2>&1 || true
docker ps -aq | xargs -r docker rm -f 2>&1 || true
echo "Containers cleared: $(docker ps -aq | wc -l) remaining"

echo "=== Verify port 8080 is free ==="
ss -tlnp | grep 8080 || echo "Port 8080 is FREE"

echo "=== Pull latest code ==="
git config --global --add safe.directory /opt/healthcare
sudo -u deploy bash -c "cd /opt/healthcare && git fetch origin stage && git reset --hard origin/stage"
echo "Code at: $(sudo -u deploy git -C /opt/healthcare log --oneline -1)"

echo "=== Verify shared/ directory accessible ==="
ls /opt/healthcare/services/shared/

echo "=== Show env file ==="
ls -la /opt/healthcare/.env.production

echo "=== Show prod compose ==="
ls -la /opt/healthcare/deploy/gcp/docker-compose.prod.yml

echo "=== Clear old log ==="
rm -f /tmp/deploy.log
touch /tmp/deploy.log
chmod 666 /tmp/deploy.log

echo "=== Start ONE clean deploy ==="
sudo -u deploy bash -c "nohup bash /opt/healthcare/deploy/gcp/03-deploy.sh > /tmp/deploy.log 2>&1 &"
sleep 2
echo "Deploy started. PID: $(pgrep -f 03-deploy.sh)"

echo "=== Waiting 30s then checking status ==="
sleep 30
echo "--- Deploy log so far ---"
cat /tmp/deploy.log | grep -E "Step|Error|✅|Started|Starting|Created|failed" | tail -30
echo "--- Container status ---"
docker ps --format "table {{.Names}}\t{{.Status}}" 2>&1
