#!/bin/bash
echo "=== Recent trips ==="
sudo docker exec healthcare-postgres-1 psql -U healthcare -d healthcaredb -c 'SELECT id, status, "requestId", "driverId" FROM ambulance_trips ORDER BY "dispatchedAt" DESC LIMIT 6'

echo ""
echo "=== Request cmok9mndc0005flasf1723me1 ==="
sudo docker exec healthcare-postgres-1 psql -U healthcare -d healthcaredb -c "SELECT id, status, \"patientName\", \"patientPhone\" FROM emergency_requests WHERE id = 'cmok9mndc0005flasf1723me1'"

echo ""
echo "=== emergency_requests columns ==="
sudo docker exec healthcare-postgres-1 psql -U healthcare -d healthcaredb -c '\d emergency_requests' 2>&1 | head -30
