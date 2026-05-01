#!/bin/bash
echo "=== All tables ==="
sudo docker exec healthcare-postgres-1 psql -U healthcare -d healthcaredb -c '\dt' 2>&1

echo ""
echo "=== ambulance_trips columns ==="
sudo docker exec healthcare-postgres-1 psql -U healthcare -d healthcaredb -c '\d ambulance_trips' 2>&1
