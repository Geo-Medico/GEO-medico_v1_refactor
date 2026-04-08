#!/bin/bash
echo "=== Direct password verify test ==="
docker exec healthcare-user-service-1 node -e "
const bcrypt = require('bcryptjs');
const { Pool } = require('pg');
const pool = new Pool({ connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@postgres:5432/healthcare' });

pool.query(\"SELECT id, email, password_hash, is_active, approval_status FROM users WHERE email='2025bidip@gmail.com'\")
  .then(async r => {
    if (!r.rows[0]) { console.log('USER NOT FOUND IN POSTGRES'); process.exit(1); }
    const u = r.rows[0];
    console.log('User found:', u.email, '| active:', u.is_active, '| status:', u.approval_status);
    console.log('Hash:', u.password_hash ? u.password_hash.slice(0,20)+'...' : 'NULL');
    const match = await bcrypt.compare('Admin@2025', u.password_hash);
    console.log('Password match:', match);
    process.exit(0);
  })
  .catch(e => console.error('DB ERROR:', e.message));
"

sleep 3

echo ""
echo "=== Check DATABASE_URL env ==="
docker exec healthcare-user-service-1 env | grep -E 'DATABASE|POSTGRES|PG'
