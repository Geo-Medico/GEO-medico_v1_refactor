#!/bin/bash
APP=/opt/healthcare
cp /tmp/nurses.js $APP/services/user-service/src/routes/nurses.js
echo "File copied."
cd $APP
nohup bash -c "
  docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production build --no-cache user-service \
  && docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production up -d --force-recreate user-service \
  && echo 'ALL_DONE'
" > /tmp/nurses-fix.log 2>&1 &
echo "BUILD STARTED -- PID=$! -- tail /tmp/nurses-fix.log to watch"
