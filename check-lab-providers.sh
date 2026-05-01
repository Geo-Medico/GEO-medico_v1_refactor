#!/bin/bash
docker exec healthcare-postgres-1 psql -U healthcare -d healthcaredb -c "SELECT id, name, email, type FROM providers WHERE type = 'lab' ORDER BY id;"
echo "---lab_orders with null provider---"
docker exec healthcare-postgres-1 psql -U healthcare -d healthcaredb -c "SELECT COUNT(*) as null_provider_orders FROM lab_orders WHERE lab_provider_id IS NULL;"
echo "---lab_orders by provider---"
docker exec healthcare-postgres-1 psql -U healthcare -d healthcaredb -c "SELECT lab_provider_id, COUNT(*) as cnt FROM lab_orders GROUP BY lab_provider_id ORDER BY lab_provider_id;"
