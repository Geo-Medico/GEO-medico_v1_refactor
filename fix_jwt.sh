#!/bin/bash
# Update JWT_SECRET in .env to match user-service
sed -i 's/^JWT_SECRET=.*/JWT_SECRET=your-secret-key-change-in-production/' /opt/healthcare/.env
echo 'Updated .env:'; grep JWT_SECRET /opt/healthcare/.env
# Restart provider-service to pick up new env
cd /opt/healthcare && docker compose -f docker-compose.prod.yml up -d --no-deps provider-service 2>&1
echo 'Waiting 5s...'; sleep 5
echo 'New JWT_SECRET in provider-service:'; sudo docker exec healthcare-provider-service-1 printenv JWT_SECRET
