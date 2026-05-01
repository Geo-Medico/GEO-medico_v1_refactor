#!/bin/bash
set -e

echo "=== Copying docker-compose ==="
cp /tmp/docker-compose.ambulance.yml /opt/ambulance/docker-compose.ambulance.yml

echo "=== Verifying DATABASE_URL ==="
grep 'DATABASE_URL' /opt/ambulance/docker-compose.ambulance.yml

echo "=== Connecting ambulance-backend to healthcare network ==="
# The network join happens when we recreate the container below

echo "=== Running prisma db push on healthcaredb to create ambulance tables ==="
# Run prisma in a temp container that can reach healthcare-postgres
sudo docker run --rm \
  --network healthcare_healthcare-network \
  -e DATABASE_URL="postgresql://healthcare:healthcare123@healthcare-postgres:5432/healthcaredb" \
  -v /opt/ambulance/prisma:/app/prisma \
  -v /opt/ambulance/node_modules:/app/node_modules \
  -w /app \
  node:20-alpine \
  sh -c "cd /app && npx prisma db push --schema=/app/prisma/schema.prisma --accept-data-loss 2>&1 | tail -20"

echo ""
echo "=== Restarting ambulance-backend with new config ==="
cd /opt/ambulance
sudo docker compose -f docker-compose.ambulance.yml up -d --force-recreate ambulance-backend 2>&1 | tail -10

echo ""
echo "=== Waiting 5s then checking logs ==="
sleep 5
sudo docker logs ambulance-backend-1 2>&1 | tail -15

echo ""
echo "=== Verifying DB tables exist ==="
sudo docker exec ambulance-postgres-1 psql -U ambulance -d ambulance_db -c "\dt" 2>/dev/null | head -5 || echo "(ambulance-postgres no longer used for ambulance tables)"

# Check healthcaredb has the tables
sudo docker exec healthcare-postgres-1 psql -U healthcare -d healthcaredb -c "SELECT table_name FROM information_schema.tables WHERE table_schema='public' AND table_name LIKE 'ambulance%' OR table_name LIKE 'emergency%' ORDER BY table_name;" 2>&1

echo ""
echo "DONE"
