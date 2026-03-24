#!/usr/bin/env bash
set -euo pipefail

SQL_FILE=/tmp/nurse-migration.sql
DB_CONTAINER=healthcare-postgres-1
DB_NAME=healthcaredb
DB_USER=postgres

echo "=== Running nurse schema migration ==="
docker exec -i "$DB_CONTAINER" psql -U "$DB_USER" -d "$DB_NAME" < "$SQL_FILE"
echo "=== Migration finished. Verifying tables ==="

docker exec "$DB_CONTAINER" psql -U "$DB_USER" -d "$DB_NAME" -c "
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name LIKE 'nurse%'
ORDER BY table_name;
"

echo "=== Verifying views ==="
docker exec "$DB_CONTAINER" psql -U "$DB_USER" -d "$DB_NAME" -c "
SELECT table_name AS view_name
FROM information_schema.views
WHERE table_schema = 'public'
  AND table_name LIKE 'nurse%'
ORDER BY table_name;
"
