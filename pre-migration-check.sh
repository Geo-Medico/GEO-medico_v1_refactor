#!/bin/bash
# Pre-migration check: show current columns on key tables
echo "=== Current patients columns ==="
docker exec healthcare-postgres-1 psql -U healthcare -d healthcaredb \
  -c "SELECT column_name, data_type FROM information_schema.columns WHERE table_name='patients' ORDER BY ordinal_position;" 2>&1

echo ""
echo "=== Current providers columns ==="
docker exec healthcare-postgres-1 psql -U healthcare -d healthcaredb \
  -c "SELECT column_name, data_type FROM information_schema.columns WHERE table_name='providers' ORDER BY ordinal_position;" 2>&1

echo ""
echo "=== Tables list ==="
docker exec healthcare-postgres-1 psql -U healthcare -d healthcaredb \
  -c "SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename;" 2>&1
