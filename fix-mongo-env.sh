#!/bin/bash
# Fix MONGODB_URI to use actual volume password, then symlink .env
ENV=/opt/healthcare/.env.production

# Replace the MongoDB password in the URI
python3 -c "
import re
with open('$ENV', 'r') as f:
    c = f.read()
c = re.sub(r'MONGODB_URI=mongodb://mongoadmin:[^@]+@', 'MONGODB_URI=mongodb://mongoadmin:changeme_mongo_dev@', c)
with open('$ENV', 'w') as f:
    f.write(c)
print('MONGODB_URI fixed')
"

# Symlink .env -> .env.production so docker compose always reads SMTP vars
ln -sf $ENV /opt/healthcare/.env
echo ".env symlink created"

# Verify
grep MONGODB_URI $ENV
grep SMTP_HOST $ENV
