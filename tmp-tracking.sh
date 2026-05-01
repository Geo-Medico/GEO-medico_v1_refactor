#!/bin/bash
echo "=== Tracking controller ==="
cat /opt/ambulance/src/controllers/tracking.controller.ts 2>/dev/null || cat /opt/ambulance/dist/controllers/tracking.controller.js 2>/dev/null

echo ""
echo "=== Tracking routes ==="
cat /opt/ambulance/src/routes/tracking.routes.ts 2>/dev/null || cat /opt/ambulance/dist/routes/tracking.routes.js 2>/dev/null
