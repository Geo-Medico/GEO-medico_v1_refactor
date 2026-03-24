#!/bin/bash
APP=/opt/healthcare
cp /tmp/HospitalDepartment.jsx $APP/frontend/src/pages/HospitalDepartment.jsx
echo "File copied."
cd $APP
nohup bash -c "
  docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production build --no-cache frontend \
  && docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production up -d --force-recreate frontend \
  && echo 'ALL_DONE'
" > /tmp/dept-page-fix.log 2>&1 &
echo "BUILD STARTED -- PID=$! -- tail /tmp/dept-page-fix.log to watch"
