/**
 * sync-doctors-table.js
 *
 * Copies every active doctor from providers → doctors table,
 * linking to the same hospital_id and department_id.
 * Safe to re-run — uses SELECT-then-INSERT/UPDATE (no ON CONFLICT on email).
 */
'use strict';

const { Pool } = require('pg');

const pool = new Pool({
  host:     process.env.DB_HOST     || 'localhost',
  port:     parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME     || 'healthcaredb',
  user:     process.env.DB_USER     || 'postgres',
  password: process.env.DB_PASSWORD || 'Abhi&2014',
});

async function main() {
  console.log('\n╔══════════════════════════════════════════════════╗');
  console.log('║   GeoMedico  providers → doctors  sync tool     ║');
  console.log('╚══════════════════════════════════════════════════╝\n');

  const client = await pool.connect();
  let inserted = 0, updated = 0, skipped = 0;

  try {
    // Fetch all active doctor providers
    const { rows: doctors } = await client.query(
      `SELECT p.id AS provider_id,
              p.name, p.email, p.phone, p.address, p.city, p.state, p.zip_code,
              p.latitude, p.longitude, p.specialization, p.license_number,
              p.experience_years, p.consultation_fee, p.subscription_tier,
              p.bio, p.rating, p.is_verified, p.is_active,
              p.operating_hours, p.hospital_id, p.department_id
       FROM providers p
       WHERE p.type = 'doctor' AND p.is_active = true
       ORDER BY p.id`
    );
    console.log(`Found ${doctors.length} active doctor providers to sync.\n`);

    await client.query('BEGIN');

    for (const doc of doctors) {
      if (!doc.email) { skipped++; continue; }

      // Check if a doctors row already exists for this email
      const existing = await client.query(
        'SELECT id FROM doctors WHERE email = $1 LIMIT 1', [doc.email]
      );

      if (existing.rows.length > 0) {
        // Update
        await client.query(
          `UPDATE doctors SET
             name             = $1,
             hospital_id      = $2,
             department_id    = $3,
             specialization   = $4,
             license_number   = $5,
             experience_years = $6,
             consultation_fee = $7,
             subscription_tier= $8,
             bio              = $9,
             phone            = $10,
             address          = $11,
             city             = $12,
             state            = $13,
             zip_code         = $14,
             latitude         = $15,
             longitude        = $16,
             rating           = $17,
             is_verified      = $18,
             is_active        = $19,
             updated_at       = CURRENT_TIMESTAMP
           WHERE id = $20`,
          [
            doc.name, doc.hospital_id, doc.department_id,
            doc.specialization, doc.license_number, doc.experience_years,
            doc.consultation_fee, doc.subscription_tier, doc.bio,
            doc.phone, doc.address, doc.city, doc.state, doc.zip_code,
            doc.latitude, doc.longitude, doc.rating, doc.is_verified,
            doc.is_active, existing.rows[0].id,
          ]
        );
        updated++;
      } else {
        // Insert
        await client.query(
          `INSERT INTO doctors
             (name, email, hospital_id, department_id, specialization,
              license_number, experience_years, consultation_fee,
              subscription_tier, bio, phone, address, city, state,
              zip_code, latitude, longitude, rating, is_verified, is_active)
           VALUES
             ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20)`,
          [
            doc.name, doc.email, doc.hospital_id, doc.department_id,
            doc.specialization, doc.license_number, doc.experience_years,
            doc.consultation_fee, doc.subscription_tier, doc.bio,
            doc.phone, doc.address, doc.city, doc.state, doc.zip_code,
            doc.latitude, doc.longitude, doc.rating, doc.is_verified, doc.is_active,
          ]
        );
        inserted++;
      }
    }

    await client.query('COMMIT');

    console.log('┌─────────────────────────────────────────────────┐');
    console.log(`│ Doctors inserted : ${String(inserted).padStart(4)}                       │`);
    console.log(`│ Doctors updated  : ${String(updated).padStart(4)}                       │`);
    console.log(`│ Skipped (no email): ${String(skipped).padStart(3)}                       │`);
    console.log('└─────────────────────────────────────────────────┘');

    // Final count
    const { rows: cnt } = await client.query('SELECT COUNT(*) FROM doctors');
    console.log(`\n✅ doctors table now has ${cnt[0].count} rows.\n`);

  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Failed — rolled back.', err.message);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch(err => { console.error(err); process.exit(1); });
