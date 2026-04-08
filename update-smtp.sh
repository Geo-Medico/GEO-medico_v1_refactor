#!/bin/bash
# Usage: sudo bash /tmp/update-smtp.sh <new_smtp_user> <new_smtp_pass>
ENV=/opt/healthcare/.env.production
python3 -c "
import sys
user, pw = sys.argv[1], sys.argv[2]
with open('$ENV', 'r') as f:
    c = f.read()
import re
c = re.sub(r'SMTP_HOST=.*', 'SMTP_HOST=smtp-relay.brevo.com', c)
c = re.sub(r'SMTP_PORT=.*', 'SMTP_PORT=587', c)
c = re.sub(r'SMTP_USER=.*', 'SMTP_USER=' + user, c)
c = re.sub(r'SMTP_PASS=.*', 'SMTP_PASS=' + pw, c)
c = re.sub(r'SMTP_FROM=.*', 'SMTP_FROM=GeoMedico <admin@geomedico.com>', c)
with open('$ENV', 'w') as f:
    f.write(c)
print('ENV updated')
" "$1" "$2"
cd /opt/healthcare
docker compose up -d --force-recreate user-service
sleep 6
docker cp /tmp/smtp-test.js healthcare-user-service-1:/tmp/smtp-test.js 2>/dev/null
docker exec healthcare-user-service-1 node /tmp/smtp-test.js
