#!/bin/bash
echo "=== Creating login account for reddy1@gmail.com ==="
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
  // Check again if user exists
  const existing = await pool.query(\"SELECT id, email, role FROM users WHERE email = 'reddy1@gmail.com'\");
  if (existing.rows.length > 0) {
    // Update password
    const hash = await bcrypt.hash('Abhi&2014', 10);
    const res = await pool.query(
      \"UPDATE users SET password_hash = \\\$1, updated_at = NOW() WHERE email = 'reddy1@gmail.com' RETURNING id, email, role\",
      [hash]
    );
    console.log('PASSWORD UPDATED:', JSON.stringify(res.rows[0]));
  } else {
    // Create new user account
    const hash = await bcrypt.hash('Abhi&2014', 10);
    const res = await pool.query(
      \`INSERT INTO users (email, password_hash, role, first_name, last_name, is_active, email_verified, approval_status, created_at, updated_at)
       VALUES ('reddy1@gmail.com', \\\$1, 'lab', 'Jaganatha', 'Lab', true, true, 'approved', NOW(), NOW())
       RETURNING id, email, role\`,
      [hash]
    );
    console.log('USER CREATED:', JSON.stringify(res.rows[0]));
  }
  await pool.end();
}
run().catch(e => { console.error('ERROR:', e.message); pool.end(); });
"
