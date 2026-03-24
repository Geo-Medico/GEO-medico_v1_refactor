#!/bin/bash
OUT=/tmp/provider-diag.txt
{
  echo "=== docker ps (all) ==="
  docker ps -a | grep -E "provider|CONTAINER"
  echo ""
  echo "=== provider service logs (last 80 lines) ==="
  docker logs healthcare-provider-service-1 --tail 80 2>&1
  echo ""
  echo "=== DB tables check ==="
  docker exec healthcare-postgres-1 psql -U "${POSTGRES_USER:-postgres}" -d "${POSTGRES_DB:-healthcare}" \
    -c "\dt department_role*" 2>&1 || \
  docker exec healthcare-postgres-1 psql -U postgres -d healthcare \
    -c "\dt department_role*" 2>&1
  echo "=== done ==="
} | sudo tee $OUT
echo "Diagnostic written to $OUT"
