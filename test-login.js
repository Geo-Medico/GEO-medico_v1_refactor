const { Pool } = require('pg');
const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

console.log('DB config:', process.env.DB_HOST, process.env.DB_NAME, process.env.DB_USER);

pool.query("SELECT email, role, is_active, approval_status FROM users WHERE email='driver1@test.com'")
  .then(r => {
    console.log('ROWS:', r.rows.length, r.rows);
    pool.end();
  })
  .catch(e => {
    console.error('DB ERROR:', e.message);
    pool.end();
  });

