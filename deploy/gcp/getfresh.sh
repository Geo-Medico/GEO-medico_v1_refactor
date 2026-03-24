#!/bin/bash
docker logs healthcare-provider-service-1 --since 30m 2>&1 > /tmp/fresh-logs.txt
echo "=== container id ===" >> /tmp/fresh-logs.txt
docker ps | grep provider >> /tmp/fresh-logs.txt
echo "=== table check ===" >> /tmp/fresh-logs.txt
docker exec healthcare-postgres-1 psql -U postgres -d healthcare -c "\dt department_role*" 2>&1 >> /tmp/fresh-logs.txt
echo "done" >> /tmp/fresh-logs.txt
cat /tmp/fresh-logs.txt
