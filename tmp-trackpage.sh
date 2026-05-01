#!/bin/bash
echo "=== Tracking page component ==="
find /opt/ambulance/client/src -name "*rack*" -o -name "*Track*" 2>/dev/null
echo ""
echo "=== Contents ==="
cat /opt/ambulance/client/src/pages/TrackingPage.tsx 2>/dev/null || \
cat /opt/ambulance/client/src/pages/tracking.tsx 2>/dev/null || \
find /opt/ambulance/client/src -iname "*track*" -exec cat {} \; 2>/dev/null
