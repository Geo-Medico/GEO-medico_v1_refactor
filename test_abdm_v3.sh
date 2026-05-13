#!/bin/bash
UUID=$(cat /proc/sys/kernel/random/uuid)
TS=$(date -u +%Y-%m-%dT%H:%M:%S.000Z)

echo "=== Testing v3 token endpoint ==="
echo "REQUEST-ID: $UUID"
echo "TIMESTAMP: $TS"
echo ""

curl -s -w "\nHTTP_STATUS:%{http_code}" \
  -X POST "https://dev.abdm.gov.in/api/v3/sessions" \
  -H "Content-Type: application/json" \
  -H "REQUEST-ID: $UUID" \
  -H "TIMESTAMP: $TS" \
  -d '{"clientId":"SBXID_033504","clientSecret":"ff8648fe-6b7f-4390-be90-3ca4ddbe9bb4","grantType":"client_credentials"}'

echo ""
echo ""
echo "=== Testing abhasbx direct ==="
curl -s -w "\nHTTP_STATUS:%{http_code}" \
  -X POST "https://abhasbx.abdm.gov.in/api/v3/sessions" \
  -H "Content-Type: application/json" \
  -H "REQUEST-ID: $UUID" \
  -H "TIMESTAMP: $TS" \
  -d '{"clientId":"SBXID_033504","clientSecret":"ff8648fe-6b7f-4390-be90-3ca4ddbe9bb4","grantType":"client_credentials"}'
