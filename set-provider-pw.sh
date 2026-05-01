#!/bin/bash
EMAIL="reddy1@gmail.com"
NEW_PASSWORD="Abhi&2014"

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

async function run() {
  // Check providers table (doctors/providers have email + password_hash)
  const check = await pool.query(
    \"SELECT id, email, name, password_hash FROM providers WHERE email = \\\$1\",
    ['reddy1@gmail.com']
  );
  console.log('Found in providers:', check.rows.length, check.rows.map(r => ({id:r.id,email:r.email,name:r.name})));

  if (check.rows.length > 0) {
    const hash = await bcrypt.hash('Abhi&2014', 10);
    const res = await pool.query(
      \"UPDATE providers SET password_hash = \\\$1, updated_at = NOW() WHERE email = \\\$2 RETURNING id, email, name\",
      [hash, 'reddy1@gmail.com']
    );
    console.log('UPDATED providers:', JSON.stringify(res.rows[0]));
  } else {
    // Try users table as fallback
    const u = await pool.query(\"SELECT id, email, role FROM users WHERE email = 'reddy1@gmail.com'\");
    console.log('Found in users:', u.rows.length, u.rows);
    
    if (u.rows.length > 0) {
      const hash = await bcrypt.hash('Abhi&2014', 10);
      const res = await pool.query(
        \"UPDATE users SET password_hash = \\\$1, updated_at = NOW() WHERE email = \\\$2 RETURNING id, email, role\",
        [hash, 'reddy1@gmail.com']
      );
      console.log('UPDATED users:', JSON.stringify(res.rows[0]));
    } else {
      console.log('NOT FOUND in providers or users.');
    }
  }
  await pool.end();
}
run().catch(e => { console.error('ERROR:', e.message); pool.end(); });
"
