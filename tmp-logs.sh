#!/bin/bash
echo "=== Backend logs (last 30 lines) ==="
sudo docker logs ambulance-backend-1 --tail=30 2>&1

echo ""
echo "=== Check patientId for the request ==="
sudo docker exec healthcare-postgres-1 psql -U healthcare -d healthcaredb -c 'SELECT id, "patientId", status, "patientName" FROM emergency_requests WHERE id = '"'"'cmok9mndc0005flasf1723me1'"'"''
