#!/bin/bash
EMAIL="reddy1@gmail.com"
PASSWORD="Abhi&2014"

sudo docker exec healthcare-user-service-1 node -e "
const bcrypt = require('bcryptjs');
const { Pool } = require('pg');
const pool = new Pool({
  host: 'postgres',
  port: 5432,
  database: 'healthcaredb',
  user: 'postgres',
  password: 'Abhi&2014'
});
bcrypt.hash('Abhi\&2014', 10).then(hash => {
  pool.query(
    \"UPDATE users SET password_hash=\$1, updated_at=NOW() WHERE email=\$2 RETURNING id, email, role\",
    [hash, 'reddy1@gmail.com']
  ).then(r => {
    if (r.rows.length) {
      console.log('SUCCESS users:', JSON.stringify(r.rows[0]));
    } else {
      console.log('NOT FOUND in users. Checking department_users...');
      return pool.query(
        \"UPDATE department_users SET password_hash=\$1, updated_at=NOW() WHERE email=\$2 RETURNING id, email, department_id\",
        [hash, 'reddy1@gmail.com']
      ).then(r2 => {
        if (r2.rows.length) {
          console.log('SUCCESS dept_users:', JSON.stringify(r2.rows[0]));
        } else {
          console.log('NOT FOUND in either table.');
          return pool.query(\"SELECT id, email, role FROM users WHERE email ILIKE '%reddy%'\").then(r3 => {
            console.log('Similar users:', JSON.stringify(r3.rows));
          });
        }
      });
    }
  }).catch(e => console.error('DB ERROR:', e.message))
  .finally(() => pool.end());
}).catch(e => console.error('BCRYPT ERROR:', e.message));
"
