#!/usr/bin/env python3
import re

# ── Fix 1: TrackingMap.tsx ────────────────────────────────────────────────────
with open('/opt/ambulance/client/src/components/maps/TrackingMap.tsx', 'r') as f:
    src = f.read()

# Remove the duplicate isCompleted divs inside MapContainer (they don't work in Leaflet anyway)
src = re.sub(
    r'\s*\{isCompleted && \(\s*<div style=\{.*?\}>.*?</div>\s*\)\s*\}\s*\{isCompleted && \(\s*<div style=\{.*?\}>.*?</div>\s*\)\s*\}\s*\{isCompleted && \(\s*<div style=\{.*?\}>.*?</div>\s*\)\s*\}',
    '',
    src,
    flags=re.DOTALL
)

# Fix useEffect dependency array to include isCompleted
src = src.replace(
    '  }, [ambulanceLat, ambulanceLng, patientLat, patientLng, hasAmbulance]);',
    '  }, [ambulanceLat, ambulanceLng, patientLat, patientLng, hasAmbulance, isCompleted]);'
)

# Add the "Trip Complete" green banner OUTSIDE the MapContainer (after closing tag)
# Place it as an overlay div inside the wrapper div, after </MapContainer>
src = src.replace(
    '      {/* ETA + distance overlay badge */}',
    '''      {/* Trip Complete overlay badge */}
      {isCompleted && (
        <div
          style={{
            position: "absolute",
            top: 12,
            left: "50%",
            transform: "translateX(-50%)",
            zIndex: 1000,
            background: "rgba(22,163,74,0.92)",
            color: "white",
            borderRadius: 24,
            padding: "6px 20px",
            fontSize: 14,
            fontWeight: 700,
            whiteSpace: "nowrap",
            boxShadow: "0 2px 12px rgba(0,0,0,0.25)",
            pointerEvents: "none",
          }}
        >
          ✓ Trip Complete — Patient delivered
        </div>
      )}

      {/* ETA + distance overlay badge */}'''
)

with open('/opt/ambulance/client/src/components/maps/TrackingMap.tsx', 'w') as f:
    f.write(src)
print("TrackingMap.tsx fixed")

# ── Fix 2: TrackingPage.tsx ──────────────────────────────────────────────────
with open('/opt/ambulance/client/src/pages/patient/TrackingPage.tsx', 'r') as f:
    src = f.read()

# Find the TrackingMap usage and add isCompleted + suppress ambulance coords on complete
# The TrackingMap block looks like:
#   <TrackingMap
#     patientLat={...}
#     patientLng={...}
#     ambulanceLat={ambulanceLat}
#     ambulanceLng={ambulanceLng}
#     vehicleNumber={...}
#     driverName={...}
#     etaMinutes={etaMinutes}
#     height="260px"
#   />

old = '''          <TrackingMap
            patientLat={request.pickupLatitude}
            patientLng={request.pickupLongitude}
            ambulanceLat={ambulanceLat}
            ambulanceLng={ambulanceLng}
            vehicleNumber={ambulance?.vehicleNumber}
            driverName={driver?.name}
            etaMinutes={etaMinutes}
            height="260px"
          />'''

new = '''          <TrackingMap
            patientLat={request.pickupLatitude}
            patientLng={request.pickupLongitude}
            ambulanceLat={request?.status === "COMPLETED" ? undefined : ambulanceLat}
            ambulanceLng={request?.status === "COMPLETED" ? undefined : ambulanceLng}
            vehicleNumber={ambulance?.vehicleNumber}
            driverName={driver?.name}
            etaMinutes={request?.status === "COMPLETED" ? undefined : etaMinutes}
            isCompleted={request?.status === "COMPLETED"}
            height="260px"
          />'''

if old in src:
    src = src.replace(old, new)
    print("TrackingPage.tsx fixed (exact match)")
else:
    # Try a more flexible approach
    src = re.sub(
        r'(<TrackingMap\s+patientLat=\{[^}]+\}\s+patientLng=\{[^}]+\}\s+ambulanceLat=\{ambulanceLat\}\s+ambulanceLng=\{ambulanceLng\}\s+vehicleNumber=\{[^}]+\}\s+driverName=\{[^}]+\}\s+etaMinutes=\{etaMinutes\})',
        r'\1\n            isCompleted={request?.status === "COMPLETED"}',
        src
    )
    # Also suppress ambulance coords on completed
    src = src.replace(
        'ambulanceLat={ambulanceLat}',
        'ambulanceLat={request?.status === "COMPLETED" ? undefined : ambulanceLat}'
    ).replace(
        'ambulanceLng={ambulanceLng}',
        'ambulanceLng={request?.status === "COMPLETED" ? undefined : ambulanceLng}'
    )
    print("TrackingPage.tsx fixed (regex match)")

with open('/opt/ambulance/client/src/pages/patient/TrackingPage.tsx', 'w') as f:
    f.write(src)

print("Done")
