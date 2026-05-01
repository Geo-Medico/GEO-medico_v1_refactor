#!/bin/bash
docker exec healthcare-postgres-1 psql -U healthcare -d healthcaredb -c "SELECT column_name FROM information_schema.columns WHERE table_name = 'lab_orders' ORDER BY ordinal_position;"
echo "---providers specialization---"
docker exec healthcare-postgres-1 psql -U healthcare -d healthcaredb -c "SELECT id, name, specialization FROM providers WHERE type = 'lab' ORDER BY id;"
