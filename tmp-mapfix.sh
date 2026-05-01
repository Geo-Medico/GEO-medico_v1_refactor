#!/bin/bash
set -e

echo "=== Patch TrackingMap.tsx ==="
# 1. Add isCompleted to the Props interface
sudo sed -i 's|  etaMinutes?: number;\n  height?: string;|  etaMinutes?: number;\n  isCompleted?: boolean;\n  height?: string;|' /opt/ambulance/client/src/components/maps/TrackingMap.tsx

# That won't work well with newlines — use Python instead
sudo python3 << 'PYEOF'
with open('/opt/ambulance/client/src/components/maps/TrackingMap.tsx', 'r') as f:
    src = f.read()

# 1. Add isCompleted to Props interface
src = src.replace(
    '  etaMinutes?: number;\n  height?: string;\n}',
    '  etaMinutes?: number;\n  isCompleted?: boolean;\n  height?: string;\n}'
)

# 2. Add isCompleted to function signature
src = src.replace(
    '  etaMinutes,\n  height = "300px",\n}: Props)',
    '  etaMinutes,\n  isCompleted = false,\n  height = "300px",\n}: Props)'
)

# 3. In useEffect: skip route fetch when completed
src = src.replace(
    '  // Fetch driving route whenever ambulance location changes\n  useEffect(() => {\n    if (!hasAmbulance) {',
    '  // Fetch driving route whenever ambulance location changes\n  useEffect(() => {\n    if (isCompleted || !hasAmbulance) {'
)
# Also clear route on completed
src = src.replace(
    '  useEffect(() => {\n    if (isCompleted || !hasAmbulance) {\n      setRoute([]);\n      setRouteInfo(null);\n      return;\n    }',
    '  useEffect(() => {\n    if (isCompleted || !hasAmbulance) {\n      setRoute([]);\n      setRouteInfo(null);\n      return;\n    }'
)

# 4. Hide ETA badge when completed
src = src.replace(
    '      {/* ETA + distance overlay badge */}\n      {hasAmbulance && (displayEta || routeInfo) && (',
    '      {/* ETA + distance overlay badge */}\n      {!isCompleted && hasAmbulance && (displayEta || routeInfo) && ('
)

# 5. Hide route polyline when completed
src = src.replace(
    '        {/* Driving route polyline */}\n        {route.length > 1 && (',
    '        {/* Driving route polyline */}\n        {!isCompleted && route.length > 1 && ('
)

# 6. Show completed badge on map when done
src = src.replace(
    '        <FitBounds points={points} />',
    '        <FitBounds points={points} />\n        {isCompleted && (\n          <div style={{ position: "absolute", top: 12, left: "50%", transform: "translateX(-50%)", zIndex: 1000, background: "rgba(22,163,74,0.92)", color: "white", borderRadius: 24, padding: "6px 20px", fontSize: 14, fontWeight: 700, whiteSpace: "nowrap", boxShadow: "0 2px 12px rgba(0,0,0,0.25)" }}>✓ Trip Complete</div>\n        )}'
)

with open('/opt/ambulance/client/src/components/maps/TrackingMap.tsx', 'w') as f:
    f.write(src)
print("TrackingMap.tsx patched OK")
PYEOF

echo "=== Patch TrackingPage.tsx ==="
sudo python3 << 'PYEOF'
with open('/opt/ambulance/client/src/pages/patient/TrackingPage.tsx', 'r') as f:
    src = f.read()

# Pass isCompleted to TrackingMap
src = src.replace(
    '          etaMinutes={etaMinutes}\n          height="260px"',
    '          etaMinutes={etaMinutes}\n          isCompleted={request?.status === "COMPLETED"}\n          height="260px"'
)

with open('/opt/ambulance/client/src/pages/patient/TrackingPage.tsx', 'w') as f:
    f.write(src)
print("TrackingPage.tsx patched OK")
PYEOF

echo "=== Verify ==="
grep -n "isCompleted" /opt/ambulance/client/src/components/maps/TrackingMap.tsx | head -8
grep -n "isCompleted" /opt/ambulance/client/src/pages/patient/TrackingPage.tsx

echo "=== Rebuild frontend ==="
cd /opt/ambulance && sudo docker compose -f docker-compose.ambulance.yml up -d --build ambulance-frontend 2>&1 | tail -8
echo "Done"
