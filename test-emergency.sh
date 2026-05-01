#!/bin/bash
curl -sk -X POST https://localhost/ambulance/api/v1/emergency \
  -H 'Content-Type: application/json' \
  -d '{"patientName":"Test","patientPhone":"1234567890","emergencyType":"GENERAL","severity":"P2_HIGH","chiefComplaint":"Test","pickupLatitude":40.85,"pickupLongitude":-74.50,"pickupAddress":"123 Test St"}'
echo ""
echo "=== GET emergency list ==="
curl -sk "https://localhost/ambulance/api/v1/emergency?status=BROADCASTING,PENDING_ACCEPTANCE" | head -c 200
echo ""
