const { Pool } = require('./services/user-service/node_modules/pg');
const bcrypt = require('./services/user-service/node_modules/bcryptjs');
const fs = require('fs');

const log = (msg) => {
  const line = typeof msg === 'object' ? JSON.stringify(msg) : msg;
  fs.appendFileSync('C:/Users/19089/Desktop/Personal/geo_trial/dept-pw-out.txt', line + '\n');
  console.log(line);
};

const pool = new Pool({
  host: 'localhost', port: 5432,
  database: 'healthcaredb',
  user: 'postgres',
  password: 'Abhi&2014',
});

(async () => {
  fs.writeFileSync('C:/Users/19089/Desktop/Personal/geo_trial/dept-pw-out.txt', '');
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
      log('No user found with that email. Listing all:');
      const all = await pool.query('SELECT id, email, department_id, name FROM department_users');
      all.rows.forEach(r => log(JSON.stringify(r)));
    }
  } catch (err) {
    log('ERROR: ' + err.message);
  }
  await pool.end();
})();
