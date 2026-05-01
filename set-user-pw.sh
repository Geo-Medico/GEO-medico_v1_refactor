#!/bin/bash
# One-shot password update for a user in the users table
EMAIL="reddy1@gmail.com"
PASSWORD="Abhi&2014"

docker exec healthcare-user-service-1 node -e "
const bcrypt = require('bcryptjs');
const { Pool } = require('pg');
bcrypt.hash('${PASSWORD}', 10).then(hash => {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  pool.query(
    'UPDATE users SET password_hash=\$1, updated_at=NOW() WHERE email=\$2 RETURNING id, email, role',
    [hash, '${EMAIL}']
  ).then(r => {
    if (r.rows.length) {
      console.log('SUCCESS:', JSON.stringify(r.rows[0]));
    } else {
      console.log('NOT FOUND in users table. Trying department_users...');
      return pool.query(
        'UPDATE department_users SET password_hash=\$1, updated_at=NOW() WHERE email=\$2 RETURNING id, email, department_id',
        [hash, '${EMAIL}']
      ).then(r2 => {
        if (r2.rows.length) {
          console.log('SUCCESS (dept user):', JSON.stringify(r2.rows[0]));
        } else {
          console.log('NOT FOUND in department_users either.');
        }
      });
    }
  }).catch(e => console.error('DB ERROR:', e.message))
  .finally(() => pool.end());
}).catch(e => console.error('BCRYPT ERROR:', e.message));
"
