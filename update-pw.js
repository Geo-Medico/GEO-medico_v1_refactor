// Run this from: services/provider-service/
// node ../../update-pw.js
require('dotenv').config();
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
const fs = require('fs');

const OUT = 'C:/Users/19089/Desktop/Personal/geo_trial/dept-pw-out.txt';
const log = (msg) => {
  fs.appendFileSync(OUT, msg + '\n');
};

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME || 'healthcaredb',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD,
});

fs.writeFileSync(OUT, '');

(async () => {
  try {
    const hash = await bcrypt.hash('Abhi&2014', 10);
    const res = await pool.query(
      `UPDATE department_users SET password_hash = $1, updated_at = NOW()
       WHERE email = 'cardiocare@gmail.com'
       RETURNING id, email, department_id, name`,
      [hash]
    );
    if (res.rows.length) {
      log('Updated: ' + JSON.stringify(res.rows[0]));
    } else {
      log('No user found. All users:');
      const all = await pool.query('SELECT id, email, department_id, name FROM department_users');
      all.rows.forEach(r => log(JSON.stringify(r)));
    }
  } catch (err) {
    log('ERROR: ' + err.message);
  } finally {
    await pool.end();
  }
})();
