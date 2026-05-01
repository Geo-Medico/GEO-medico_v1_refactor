#!/bin/bash
set -e
cd /opt/ambulance
echo "=== Running tsc to check compilation ==="
npx tsc 2>&1 | head -50 || true
echo "=== Checking dist/routes/ for chat ==="
ls dist/routes/ 2>/dev/null || echo "No dist/routes"
echo "=== Checking dist/server.js for chat ==="
grep -c "chat" dist/server.js 2>/dev/null || echo "No chat in dist/server.js"
