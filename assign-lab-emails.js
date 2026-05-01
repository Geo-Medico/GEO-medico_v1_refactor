const bcrypt = require('bcryptjs');
const { Pool } = require('pg');

const pool = new Pool({
  host: 'postgres',
  port: 5432,
  database: 'healthcaredb',
  user: 'healthcare',
  password: 'healthcare123',
});

async function run() {
  const client = await pool.connect();
  try {
    // Get lab providers with no email, ordered by id
    const { rows: labs } = await client.query(
      `SELECT id, name FROM providers WHERE type='lab' AND (email IS NULL OR email='') ORDER BY id`
    );
    console.log(`Found ${labs.length} lab providers without email`);

    const hash = await bcrypt.hash('Abhi&2014', 10);
    console.log('Password hash generated');

    for (let i = 0; i < labs.length; i++) {
      const seq = i + 1;
      const email = `test_${seq}@gmail.com`;
      const lab = labs[i];

      // Check if a user with this email already exists
      const existing = await client.query(`SELECT id FROM users WHERE email=$1`, [email]);
      let userId;

      if (existing.rows.length > 0) {
        userId = existing.rows[0].id;
        // Update password
        await client.query(`UPDATE users SET password_hash=$1 WHERE id=$2`, [hash, userId]);
        console.log(`  [${seq}] User ${email} already exists (id=${userId}), password updated`);
      } else {
        // Create new user with role=lab
        const nameParts = lab.name.split(' ');
        const firstName = nameParts[0] || 'Lab';
        const lastName = nameParts.slice(1).join(' ') || '';
        const res = await client.query(
          `INSERT INTO users (email, password_hash, role, first_name, last_name, approval_status, is_active, created_at, updated_at)
           VALUES ($1, $2, 'lab', $3, $4, 'approved', true, NOW(), NOW())
           RETURNING id`,
          [email, hash, firstName, lastName]
        );
        userId = res.rows[0].id;
        console.log(`  [${seq}] Created user ${email} (id=${userId}) for provider "${lab.name}"`);
      }

      // Update provider email
      await client.query(`UPDATE providers SET email=$1 WHERE id=$2`, [email, lab.id]);
      console.log(`  [${seq}] Provider id=${lab.id} "${lab.name}" email set to ${email}`);
    }

    console.log('\nAll done!');
  } catch (err) {
    console.error('Error:', err.message);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

run();
