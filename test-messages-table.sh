#!/bin/bash
sudo docker exec healthcare-user-service-1 node -e "
const {pool} = require('./src/config/database');
pool.query('SELECT COUNT(*) FROM appointment_messages')
  .then(r => { console.log('OK rows:', r.rows[0].count); process.exit(0); })
  .catch(e => { console.error('ERR:', e.message); process.exit(1); });
"
