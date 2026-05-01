#!/bin/bash
set -e
cd /opt/healthcare
docker compose build api-gateway
docker compose up -d api-gateway
sleep 3
docker ps --filter name=api-gateway
