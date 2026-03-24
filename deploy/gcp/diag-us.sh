#!/usr/bin/env bash
cd /opt/healthcare
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production build --progress=plain --no-cache user-service 2>&1 | tail -80
