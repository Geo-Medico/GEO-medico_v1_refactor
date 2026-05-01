#!/bin/bash
echo "=== Router (App.tsx) ==="
cat /opt/ambulance/client/src/App.tsx

echo ""
echo "=== Test tracking API ==="
curl -s http://localhost:4000/api/v1/tracking/request/cmok9mndc0005flasf1723me1 | python3 -c "import sys,json; d=json.load(sys.stdin); print(json.dumps(d, indent=2))" 2>/dev/null || \
curl -s http://localhost:4000/api/v1/tracking/request/cmok9mndc0005flasf1723me1

echo ""
echo "=== emergencyRequest fields for that ID ==="
sudo docker exec healthcare-postgres-1 psql -U healthcare -d healthcaredb -c 'SELECT id, status, "patientName", "pickupLatitude", "pickupLongitude", "chiefComplaint" FROM emergency_requests WHERE id = '"'"'cmok9mndc0005flasf1723me1'"'"''
