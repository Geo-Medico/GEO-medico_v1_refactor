#!/usr/bin/env bash
echo "=== Tables in healthcaredb ==="
docker exec healthcare-postgres-1 psql -U postgres -d healthcaredb -c "SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename;"
