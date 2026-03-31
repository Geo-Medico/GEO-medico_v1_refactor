#!/usr/bin/env bash
set -e
cd /opt/healthcare

echo "=== Patching user-service: auth.js, routes/users.js, models/User.js, config/database.js ==="
mkdir -p services/user-service/src/routes services/user-service/src/models services/user-service/src/config
cp /tmp/auth.js      services/user-service/src/routes/auth.js
cp /tmp/users.js     services/user-service/src/routes/users.js
cp /tmp/User.js      services/user-service/src/models/User.js
cp /tmp/database.js  services/user-service/src/config/database.js

echo "=== Patching provider-service ==="
mkdir -p services/provider-service/src/routes services/provider-service/src/models
cp /tmp/providers.js  services/provider-service/src/routes/providers.js
cp /tmp/Provider.js   services/provider-service/src/models/Provider.js

echo "=== Adding vite.svg to frontend public ==="
mkdir -p frontend/public
cp /tmp/vite.svg frontend/public/vite.svg

echo "=== Patching frontend: AdminUsers.jsx, AuthContext.jsx, Register.jsx, Providers.jsx ==="
cp /tmp/AdminUsers.jsx   frontend/src/pages/AdminUsers.jsx
cp /tmp/AuthContext.jsx  frontend/src/context/AuthContext.jsx
cp /tmp/Register.jsx     frontend/src/pages/Register.jsx
cp /tmp/Providers.jsx    frontend/src/pages/Providers.jsx

echo "=== Rebuilding user-service ==="
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml \
  --env-file .env.production build --no-cache user-service
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml \
  --env-file .env.production up -d --force-recreate user-service

echo "=== Rebuilding provider-service ==="
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml \
  --env-file .env.production build --no-cache provider-service
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml \
  --env-file .env.production up -d --force-recreate provider-service

echo "=== Rebuilding frontend ==="
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml \
  --env-file .env.production build --no-cache frontend
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml \
  --env-file .env.production up -d --force-recreate frontend

sleep 6
docker ps --format "{{.Names}}|{{.Status}}" | grep -E "user-service|provider-service|frontend"
echo "=== deploy-register-fix DONE ==="
