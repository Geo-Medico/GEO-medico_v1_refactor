#!/bin/bash
# Verify password matches hash in DB
docker exec healthcare-user-service-1 node -e "
const b=require('bcryptjs');
const hash='$2a\$10\$o.9j.WDXEkDEXw.hGhffK.om6DEnxRwtBR6128GMRpBtmzGpXVJje';
b.compare('Admin@2025', hash).then(ok => console.log('Password match:', ok));
"
