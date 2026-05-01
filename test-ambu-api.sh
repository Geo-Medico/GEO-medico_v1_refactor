#!/bin/bash
# Test ambulance emergency endpoint with proper JSON
curl -s -X POST http://localhost:4000/api/v1/emergency \
  -H 'Content-Type: application/json' \
  --data-raw '{"patientName":"Test Patient","patientPhone":"555-0001","emergencyType":"medical","severity":"high","pickupLatitude":40.7128,"pickupLongitude":-74.006,"pickupAddress":"123 Test St NJ"}'
echo ""
echo "--- Last backend log line ---"
sudo docker logs ambulance-backend-1 --tail 3 2>&1
