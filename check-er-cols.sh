#!/bin/bash
echo "=== Old emergency_requests columns ==="
sudo docker exec ambulance-postgres-1 psql -U ambulance -d ambulance_db -c "SELECT column_name, data_type FROM information_schema.columns WHERE table_name='emergency_requests' ORDER BY ordinal_position;"

echo ""
echo "=== New emergency_requests columns ==="
sudo docker exec healthcare-postgres-1 psql -U healthcare -d healthcaredb -c "SELECT column_name, data_type FROM information_schema.columns WHERE table_name='emergency_requests' ORDER BY ordinal_position;"
