#!/bin/bash
set -e
CONF=/etc/nginx/sites-enabled/geomedico-ssl

# Restore from backup
BACKUP=$(ls ${CONF}.bak-* 2>/dev/null | sort | tail -1)
echo "Restoring from $BACKUP"
sudo cp "$BACKUP" "$CONF"

# Verify we have the original
echo "Current ambulance locations:"
grep -n 'location.*ambulance' "$CONF"