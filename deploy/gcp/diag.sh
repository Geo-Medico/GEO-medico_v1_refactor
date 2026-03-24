#!/bin/bash
# Write diagnostics to file so we can SCP it back
OUT=/tmp/diag-out.txt
{
  echo "=== $(date) ==="
  echo "--- docker ps -a ---"
  docker ps -a
  echo ""
  echo "--- provider logs (last 60) ---"
  docker logs healthcare-provider-service-1 --tail 60 2>&1
  echo "=== END ==="
} > $OUT 2>&1
echo "Written to $OUT"
