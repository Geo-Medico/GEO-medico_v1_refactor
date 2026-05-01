#!/bin/bash
# Update 2025bidip@gmail.com to superadmin role with proper name
sudo docker exec healthcare-user-service-1 node -e "
const { Pool } = require('pg');
const pool = new Pool({
  host: process.env.DB_HOST || 'postgres',
  port: parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME || 'healthcaredb',
  user: process.env.DB_USER || 'healthcare',
  password: process.env.DB_PASSWORD || 'healthcare123',
});
pool.query(
  \"UPDATE users SET role='superadmin', first_name='Bidip', last_name='Admin' WHERE email='2025bidip@gmail.com' RETURNING id,email,role,first_name,last_name\",
  []
).then(res => {
  console.log('Updated:', JSON.stringify(res.rows[0]));
  pool.end();
}).catch(e => { console.error(e.message); process.exit(1); });
"
