#!/bin/bash
set -e

echo "=== Patch locationHandler.ts - add tracking room ==="

# 1. In tracking:watch: join the socket to the tracking room BEFORE emitting location
sudo sed -i 's|socket\.emit("ambulance:location", {|socket.join(`tracking:${tripId}`);\n      socket.emit("ambulance:location", {|' /opt/ambulance/src/socket/locationHandler.ts

# 2. In location:update: add tracking room emit after patient emit block
# Find the "// 5. Broadcast to dispatchers" line and prepend tracking broadcast
sudo sed -i 's|      \/\/ 5\. Broadcast to dispatchers|      \/\/ 4b. Broadcast to anonymous tracking watchers\n      if (data.tripId) {\n        io.to(`tracking:${data.tripId}`).emit("ambulance:location", {\n          ambulanceId, ...locationPayload, tripId: data.tripId,\n        });\n      }\n\n      \/\/ 5. Broadcast to dispatchers|' /opt/ambulance/src/socket/locationHandler.ts

echo "=== Patch tripHandler.ts - add tracking room emit ==="
sudo sed -i 's|      \/\/ Notify dispatchers|      \/\/ Notify tracking page watchers (anonymous)\n      io.to(`tracking:${tripId}`).emit("trip:status", updatePayload);\n\n      \/\/ Notify dispatchers|' /opt/ambulance/src/socket/tripHandler.ts

echo "=== Verify TS patches ==="
grep -n "tracking:" /opt/ambulance/src/socket/locationHandler.ts | head -8
grep -n "tracking:" /opt/ambulance/src/socket/tripHandler.ts | head -5

echo "Done patching TS sources"
