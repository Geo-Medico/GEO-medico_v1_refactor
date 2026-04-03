#!/bin/bash
set -e
docker compose -f /opt/healthcare/docker-compose.yml up -d --no-deps --force-recreate user-service
docker compose -f /opt/healthcare/docker-compose.yml up -d --no-deps --force-recreate frontend
