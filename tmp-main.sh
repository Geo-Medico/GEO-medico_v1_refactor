#!/bin/bash
echo "=== main.tsx ==="
cat /opt/ambulance/client/src/main.tsx

echo ""
echo "=== types.ts (EmergencyRequest interface) ==="
grep -A 50 "EmergencyRequest" /opt/ambulance/client/src/types/index.ts 2>/dev/null | head -60
grep -A 50 "EmergencyRequest" /opt/ambulance/client/src/types.ts 2>/dev/null | head -60
