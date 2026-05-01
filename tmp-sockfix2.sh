#!/bin/bash
set -e

echo "=== Fix socket files (need sudo) ==="

# Fix 1: tracking:watch should join socket to tracking room
sudo sed -i 's/socket\.emit("ambulance:location", {/socket.join(`tracking:${tripId}`);\n            socket.emit("ambulance:location", {/' /opt/ambulance/dist/socket/locationHandler.js

# Fix 2: location:update should also emit to tracking room 
# Add before "// 5. Broadcast to dispatchers"
sudo sed -i 's|\/\/ 5\. Broadcast to dispatchers|\/\/ 4b. Broadcast to tracking page watchers\n                if (data.tripId) {\n                    io.to(`tracking:${data.tripId}`).emit("ambulance:location", { ambulanceId, ...locationPayload, tripId: data.tripId });\n                }\n            \/\/ 5. Broadcast to dispatchers|' /opt/ambulance/dist/socket/locationHandler.js

# Fix 3: trip:status_update should emit to tracking room
# Add before "// Notify dispatchers"
sudo sed -i 's|\/\/ Notify dispatchers|\/\/ Notify tracking page watchers\n            io.to(`tracking:${tripId}`).emit("trip:status", updatePayload);\n            \/\/ Notify dispatchers|' /opt/ambulance/dist/socket/tripHandler.js

echo "=== Verify ==="
grep -n "tracking:" /opt/ambulance/dist/socket/locationHandler.js | head -10
grep -n "tracking:" /opt/ambulance/dist/socket/tripHandler.js | head -5

echo "=== Restart backend ==="
cd /opt/ambulance && sudo docker compose -f docker-compose.ambulance.yml restart ambulance-backend
echo "Done"
