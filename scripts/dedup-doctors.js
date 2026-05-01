/**
 * dedup-doctors.js
 *
 * Removes duplicate doctor providers where the same doctor name
 * appears more than once for the same hospital.
 * Keeps the row with the LOWEST id (first seeded) and soft-deletes the rest.
 * Also cleans up the doctors table to match.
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
  console.log('║   GeoMedico  Doctor Deduplication Tool          ║');
  console.log('╚══════════════════════════════════════════════════╝\n');

  const client = await pool.connect();
  try {
    // Show current state
    const before = await client.query(
      `SELECT COUNT(*) AS total FROM providers WHERE type='doctor' AND is_active=true`
    );
    console.log(`Before: ${before.rows[0].total} active doctor providers\n`);

    // Find duplicates — same (lower(name), hospital_id), keep lowest id
    const dupes = await client.query(`
      SELECT id, name, hospital_id, email
      FROM providers
      WHERE type = 'doctor' AND is_active = true AND hospital_id IS NOT NULL
        AND id NOT IN (
          SELECT MIN(id)
          FROM providers
          WHERE type = 'doctor' AND is_active = true AND hospital_id IS NOT NULL
          GROUP BY LOWER(TRIM(name)), hospital_id
        )
      ORDER BY name, hospital_id
    `);

    console.log(`Found ${dupes.rows.length} duplicate doctor-provider rows to deactivate:`);
    if (dupes.rows.length > 0) {
      // Show sample
      dupes.rows.slice(0, 10).forEach(r =>
        console.log(`  id=${r.id}  "${r.name}"  hospital_id=${r.hospital_id}  email=${r.email}`)
      );
      if (dupes.rows.length > 10) console.log(`  ... and ${dupes.rows.length - 10} more`);
    }

    await client.query('BEGIN');

    // Deactivate duplicate providers
    const dupeIds = dupes.rows.map(r => r.id);
    let providerDeduped = 0;
    let doctorDeduped = 0;

    if (dupeIds.length > 0) {
      const res = await client.query(
        `UPDATE providers SET is_active = false, updated_at = CURRENT_TIMESTAMP
         WHERE id = ANY($1::int[])`,
        [dupeIds]
      );
      providerDeduped = res.rowCount;

      // Also deactivate matching doctors table rows by email
      const dupeEmails = dupes.rows.map(r => r.email).filter(Boolean);
      if (dupeEmails.length > 0) {
        const dr = await client.query(
          `UPDATE doctors SET is_active = false, updated_at = CURRENT_TIMESTAMP
           WHERE email = ANY($1::text[])`,
          [dupeEmails]
        );
        doctorDeduped = dr.rowCount;
      }
    }

    await client.query('COMMIT');

    // Final state
    const after = await client.query(
      `SELECT COUNT(*) AS total FROM providers WHERE type='doctor' AND is_active=true`
    );
    const afterDoctors = await client.query(
      `SELECT COUNT(*) AS total FROM doctors WHERE is_active=true`
    );

    console.log('\n┌─────────────────────────────────────────────────┐');
    console.log(`│ Providers deactivated : ${String(providerDeduped).padStart(4)}                    │`);
    console.log(`│ Doctors tbl deactivated: ${String(doctorDeduped).padStart(3)}                    │`);
    console.log(`│ Active doctor providers: ${String(after.rows[0].total).padStart(3)}                    │`);
    console.log(`│ Active doctors table  : ${String(afterDoctors.rows[0].total).padStart(4)}                    │`);
    console.log('└─────────────────────────────────────────────────┘\n');

    // Verify: show unique (name, hospital) count
    const unique = await client.query(`
      SELECT COUNT(*) AS cnt FROM (
        SELECT LOWER(TRIM(name)), hospital_id
        FROM providers
        WHERE type='doctor' AND is_active=true AND hospital_id IS NOT NULL
        GROUP BY LOWER(TRIM(name)), hospital_id
      ) t
    `);
    console.log(`✅ ${unique.rows[0].cnt} unique (doctor, hospital) combinations remain.\n`);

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
