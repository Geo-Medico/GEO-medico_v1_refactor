#!/bin/bash
echo "=== Provider service logs (last 40 lines) ==="
docker logs healthcare-provider-service-1 --tail 40 2>&1
echo "=== DB tables check ==="
docker exec healthcare-postgres-1 psql -U postgres -d healthcaredb -c "SELECT tablename FROM pg_tables WHERE schemaname='public' AND tablename LIKE 'department%';"
echo "=== DONE ==="
