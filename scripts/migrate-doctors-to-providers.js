/**
 * migrate-doctors-to-providers.js
 *
 * Reads every user with role='doctor' or role='hospital' from the users table
 * and creates a matching provider record if one does not already exist (matched
 * by email).  Safe to re-run — duplicate emails are skipped.
 *
 * Usage (inside the postgres container or any node env with DB access):
 *   node scripts/migrate-doctors-to-providers.js
 *
 * Or run via docker exec on the VM:
 *   docker exec -it healthcare-postgres-1 \
 *     psql -U postgres -d healthcaredb -f /tmp/migrate.sql
 *
 * This script uses the SQL approach so it works without Node on the container.
 */

const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'healthcaredb',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'Abhi&2014',
});

async function migrate() {
  const client = await pool.connect();
  try {
    // Fetch all doctor/hospital users
    const { rows: users } = await client.query(
      `SELECT id, email, first_name, last_name, role, phone, address
       FROM users
       WHERE role IN ('doctor', 'hospital') AND is_active = true`
    );

    console.log(`Found ${users.length} doctor/hospital user(s) to migrate.`);

    let created = 0;
    let skipped = 0;

    for (const user of users) {
      // Check if a provider with this email already exists
      const { rows: existing } = await client.query(
        `SELECT id FROM providers WHERE email = $1`,
        [user.email]
      );

      if (existing.length > 0) {
        console.log(`  SKIP  ${user.email} — provider already exists (id=${existing[0].id})`);
        skipped++;
        continue;
      }

      const providerType = user.role === 'hospital' ? 'hospital' : 'doctor';
      const fullName = [user.first_name, user.last_name].filter(Boolean).join(' ') || user.email;

      await client.query(
        `INSERT INTO providers
           (name, type, email, phone, address, is_active, is_verified)
         VALUES ($1, $2, $3, $4, $5, true, false)`,
        [fullName, providerType, user.email, user.phone || null, user.address || null]
      );

      console.log(`  CREATE ${user.email} → provider type=${providerType}, name="${fullName}"`);
      created++;
    }

    console.log(`\nDone. Created: ${created}, Skipped: ${skipped}`);
  } finally {
    client.release();
    await pool.end();
  }
}

migrate().catch((err) => {
  console.error('Migration failed:', err.message);
  process.exit(1);
});
