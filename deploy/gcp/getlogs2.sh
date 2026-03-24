#!/bin/bash
echo "=== Provider service logs (last 50 lines) ==="
docker logs healthcare-provider-service-1 --tail 50 2>&1

echo "=== Tables in healthcaredb ==="
docker exec healthcare-postgres-1 psql -U postgres -d healthcaredb \
  -c "SELECT tablename FROM pg_tables WHERE schemaname='public' AND tablename LIKE 'department_role%';"

echo "=== DONE ==="
