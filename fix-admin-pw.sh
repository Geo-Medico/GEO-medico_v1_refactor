#!/bin/bash
# Fix admin password - uses Node inside container to avoid shell $ escaping issues

EMAIL="2025bidip@gmail.com"
PASSWORD="Admin@2025"

echo "Fixing password for $EMAIL..."

# Write a self-contained Node script inside the container
sudo docker exec healthcare-user-service-1 node -e "
const bcrypt = require('bcryptjs');
const { Pool } = require('pg');
const pool = new Pool({
  host: process.env.DB_HOST || 'postgres',
  port: parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME || 'healthcaredb',
  user: process.env.DB_USER || 'healthcare',
  password: process.env.DB_PASSWORD || 'healthcare123',
});
bcrypt.hash('Admin@2025', 10).then(async hash => {
  const res = await pool.query(
    \"UPDATE users SET password_hash=\\\$1 WHERE email=\\\$2 RETURNING id,email,role\",
    [hash, '2025bidip@gmail.com']
  );
  console.log('Updated:', JSON.stringify(res.rows[0]));
  await pool.end();
}).catch(e => { console.error(e.message); process.exit(1); });
"

echo "Done."
