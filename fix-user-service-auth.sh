#!/bin/bash
# Copy the updated auth.js into the running container
docker cp /opt/healthcare/services/user-service/src/routes/auth.js healthcare-user-service-1:/app/src/routes/auth.js

# Verify the fix is inside the container
echo "=== Verifying isIn list inside container ==="
docker exec healthcare-user-service-1 grep 'isIn\|lab_admin' /app/src/routes/auth.js

# Restart the container to pick up the change
docker restart healthcare-user-service-1
echo "=== Restarted user-service ==="
