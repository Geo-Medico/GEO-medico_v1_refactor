#!/bin/bash
cd /opt/ambulance
echo "=== chat.routes.ts content ==="
cat src/routes/chat.routes.ts | head -30
echo ""
echo "=== chat.controller.ts head ==="
head -20 src/controllers/chat.controller.ts
echo ""
echo "=== chatHandler.ts head ==="
head -20 src/socket/chatHandler.ts
echo ""
echo "=== Running tsc (full output) ==="
sudo docker run --rm \
  -v /opt/ambulance:/workspace \
  -w /workspace \
  -e DATABASE_URL="postgresql://placeholder:placeholder@localhost:5432/placeholder" \
  node:20-alpine \
  sh -c "npm ci --silent 2>/dev/null; npx prisma generate 2>/dev/null; npx tsc --listEmittedFiles 2>&1 | grep -E 'chat|error|Error|TSFILE' | head -40"
