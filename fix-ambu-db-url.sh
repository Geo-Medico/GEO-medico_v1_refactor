#!/bin/bash
# Update ambulance docker-compose to use healthcare postgres instead of its own postgres
FILE="/opt/ambulance/docker-compose.ambulance.yml"

# 1. Change DATABASE_URL to healthcare-postgres
sed -i 's|DATABASE_URL: postgresql://\${AMBULANCE_DB_USER:-ambulance}:\${AMBULANCE_DB_PASSWORD:-ambulance123}@ambulance-postgres:5432/\${AMBULANCE_DB_NAME:-ambulance_db}|DATABASE_URL: postgresql://healthcare:healthcare123@healthcare-postgres:5432/healthcaredb|g' "$FILE"

echo "=== DATABASE_URL after change ==="
grep 'DATABASE_URL' "$FILE"

# 2. Add healthcare_healthcare-network to ambulance-backend service networks section
# First check current state
echo ""
echo "=== Networks section ==="
grep -A5 'ambulance-network' "$FILE" | head -20
