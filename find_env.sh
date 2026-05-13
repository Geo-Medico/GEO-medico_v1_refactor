#!/bin/bash
ENV_FILE=$(sudo find /opt /home /root -name '.env' 2>/dev/null | xargs grep -l JWT_SECRET 2>/dev/null | head -1)
echo "Found .env at: $ENV_FILE"
cat $ENV_FILE
