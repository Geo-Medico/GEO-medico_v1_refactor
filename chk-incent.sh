#!/bin/bash
PG=$(sudo docker ps --format '{{.Names}}' | grep postgres | head -1)
sudo docker cp /tmp/sync_trigger.sql "$PG":/tmp/sync_trigger.sql
sudo docker exec "$PG" psql -U postgres -d healthcaredb -f /tmp/sync_trigger.sql
echo "=== Verifying trigger ==="
sudo docker exec "$PG" psql -U postgres -d healthcaredb -c "
SELECT tgname FROM pg_trigger t
JOIN pg_class c ON c.oid=t.tgrelid
JOIN pg_namespace n ON n.oid=c.relnamespace
WHERE n.nspname='asha' AND c.relname='patients' AND NOT t.tgisinternal;"
