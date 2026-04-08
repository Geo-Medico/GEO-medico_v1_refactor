#!/bin/bash
python3 -c "
with open('/opt/healthcare/.env.production','r') as f:
    c = f.read()
c = c.replace('SMTP_PASS=cjys qchd kfbk rvtn', 'SMTP_PASS=cjysqchdkfbkrvtn')
with open('/opt/healthcare/.env.production','w') as f:
    f.write(c)
print('done')
"
cd /opt/healthcare
docker compose up -d --force-recreate user-service
sleep 5
docker exec healthcare-user-service-1 node /tmp/smtp-test.js 2>/dev/null || echo "container-not-ready"
