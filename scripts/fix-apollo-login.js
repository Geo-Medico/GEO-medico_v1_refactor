#!/usr/bin/env node
// Fix Apollo email typo and reset all hospital passwords to Abhi&2014
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 5432),
  database: process.env.DB_NAME || 'healthcaredb',
  user: process.env.DB_USER || 'healthcare',
  password: process.env.DB_PASSWORD || 'healthcare123',
});

async function main() {
  const client = await pool.connect();
  try {
    // 1. Fix email typo: appollo -> apollo in users
    const r1 = await client.query(
      `UPDATE users SET email='apollo@gmail.com' WHERE email='appollo@gmail.com'`
    );
    console.log(`Fixed email in users: ${r1.rowCount} row(s)`);

    // 2. Fix email typo: appollo -> apollo in providers
    const r2 = await client.query(
      `UPDATE providers SET email='apollo@gmail.com' WHERE email='appollo@gmail.com'`
    );
    console.log(`Fixed email in providers: ${r2.rowCount} row(s)`);

    // 3. Reset ALL hospital user passwords to Abhi&2014
    console.log('Hashing Abhi&2014...');
    const hash = await bcrypt.hash('Abhi&2014', 10);
    const r3 = await client.query(
      `UPDATE users SET password_hash=$1 WHERE role='hospital'`,
      [hash]
    );
    console.log(`Reset password for ${r3.rowCount} hospital user(s) to Abhi&2014`);

    // Verify
    const r4 = await client.query(
      `SELECT id, email, role, is_active, approval_status FROM users WHERE role='hospital' AND email ILIKE '%apollo%'`
    );
    console.log('\nApollo account after fix:');
    console.table(r4.rows);

  } finally {
    client.release();
    await pool.end();
  }
}

main().catch(console.error);
