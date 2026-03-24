#!/usr/bin/env bash
echo "=== user-service last 40 log lines ==="
docker logs healthcare-user-service-1 --tail 40
echo "=== DONE ==="
