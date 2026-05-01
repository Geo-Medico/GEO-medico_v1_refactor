#!/bin/bash
set -e

echo "=== Fix 1: tracking:watch should join socket to tracking room ==="
# In locationHandler.js, after socket.emit("ambulance:location"...) add socket.join
# Find the line and add room join + log
sed -i 's/socket\.emit("ambulance:location", {/socket.join(`tracking:${tripId}`);\n            io.to(`tracking:${tripId}`).emit("tracking:init_done", { tripId });\n            socket.emit("ambulance:location", {/' /opt/ambulance/dist/socket/locationHandler.js

echo "=== Fix 2: location:update should also emit to tracking room ==="
# After the patient patientId emit block, add tracking room emit
sed -i 's/\/\/ 5\. Broadcast to dispatchers/\/\/ 4b. Broadcast to tracking page watchers (anonymous patients)\n                if (data.tripId) {\n                    io.to(`tracking:${data.tripId}`).emit("ambulance:location", {\n                        ambulanceId,\n                        ...locationPayload,\n                        tripId: data.tripId,\n                    });\n                }\n            \/\/ 5. Broadcast to dispatchers/' /opt/ambulance/dist/socket/locationHandler.js

echo "=== Fix 3: trip:status_update should emit to tracking room ==="
# After the org emit line, add tracking room emit
sed -i 's/\/\/ Notify dispatchers/\/\/ Notify tracking page watchers (anonymous patients)\n            io.to(`tracking:${tripId}`).emit("trip:status", updatePayload);\n            \/\/ Notify dispatchers/' /opt/ambulance/dist/socket/tripHandler.js

echo "=== Verify changes ==="
grep -n "tracking:" /opt/ambulance/dist/socket/locationHandler.js | head -10
grep -n "tracking:" /opt/ambulance/dist/socket/tripHandler.js | head -5

echo "=== Restart backend ==="
cd /opt/ambulance && sudo docker compose -f docker-compose.ambulance.yml restart ambulance-backend 2>&1
echo "Done"
