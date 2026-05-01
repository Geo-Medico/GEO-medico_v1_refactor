#!/bin/bash
cd /opt/ambulance
sudo docker run --rm \
  -v /opt/ambulance:/workspace \
  -w /workspace \
  node:20-alpine \
  sh -c "npm ci --silent 2>/dev/null; npx prisma generate 2>/dev/null; npx tsc --listEmittedFiles 2>&1" | grep -E "chat|error TS"
