#!/bin/bash
ENV=/opt/healthcare/.env.production
python3 -c "
import re
with open('$ENV', 'r') as f:
    c = f.read()
c = re.sub(r'SMTP_HOST=.*', 'SMTP_HOST=smtp-relay.brevo.com', c)
c = re.sub(r'SMTP_PORT=.*', 'SMTP_PORT=587', c)
c = re.sub(r'SMTP_USER=.*', 'SMTP_USER=a74d4a001@smtp-brevo.com', c)
c = re.sub(r'SMTP_PASS=.*', 'SMTP_PASS=xsmtpsib-ad568df45f33f7f16e9251c3fdf9883ce29baa5d82cc4b8bfbcd4f10b7d11524-lzz7OuTbZkBhkK6W', c)
c = re.sub(r'SMTP_FROM=.*', 'SMTP_FROM=GeoMedico <admin@geomedico.com>', c)
with open('$ENV', 'w') as f:
    f.write(c)
print('ENV updated')
"
cd /opt/healthcare
docker compose up -d --force-recreate user-service
sleep 6
docker cp /tmp/smtp-test.js healthcare-user-service-1:/tmp/smtp-test.js 2>/dev/null
docker exec healthcare-user-service-1 node /tmp/smtp-test.js
