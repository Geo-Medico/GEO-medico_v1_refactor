/**
 * seed-hospitals-excel.js
 *
 * Loads doctor_hospital_bbsr_cuttack_latest.xlsx into healthcaredb.
 *
 * For every unique hospital:
 *   - Upserts a users row  (role='hospital', is_verified=true)
 *   - Upserts a providers row (type = profile_type, is_active=true, is_verified=true)
 *   - Upserts all departments used by that hospital
 *   - Creates hospital_departments links
 *
 * For every unique doctor (keyed by department_email per hospital):
 *   - Upserts a users row  (role='doctor', is_verified=true)
 *   - Upserts a providers row (type='doctor', hospital_id, department_id)
 *
 * Password for ALL accounts: Abhi@gmail.com  (bcrypt-hashed, salt=10)
 * All accounts:  is_verified = true  (auto-approved)
 *
 * Usage:
 *   node scripts/seed-hospitals-excel.js
 *
 * Override DB via env vars: DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD
 */

'use strict';

const path  = require('path');
const xlsx  = require('xlsx');
const bcrypt = require('bcryptjs');
const { Pool } = require('pg');

// ── DB connection ─────────────────────────────────────────────────────────────
const pool = new Pool({
  host:     process.env.DB_HOST     || 'localhost',
  port:     parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME     || 'healthcaredb',
  user:     process.env.DB_USER     || 'postgres',
  password: process.env.DB_PASSWORD || 'Abhi&2014',
});

// ── Excel path ────────────────────────────────────────────────────────────────
const EXCEL_PATH = process.env.EXCEL_PATH ||
  path.join('C:', 'Users', 'samit', 'Downloads', 'doctor_hospital_bbsr_cuttack_latest.xlsx');

const PASSWORD_PLAIN = 'Abhi@gmail.com';

// ── Helpers ───────────────────────────────────────────────────────────────────

/** Parse "₹300" or "300" → 300.00 */
function parseFee(val) {
  if (!val) return null;
  const n = parseFloat(String(val).replace(/[^0-9.]/g, ''));
  return isNaN(n) ? null : n;
}

/** Parse "12years experience overall" → 12 */
function parseExp(val) {
  if (!val) return null;
  const m = String(val).match(/(\d+)/);
  return m ? parseInt(m[1]) : null;
}

/** Parse "0.78" → 0.78 capped to 5.00 for a 5-star scale */
function parseRating(val) {
  if (val === null || val === undefined || val === '') return null;
  const n = parseFloat(val);
  if (isNaN(n)) return null;
  // ratings in the sheet are like 0.78 (out of 1) — keep as-is up to 5
  return Math.min(Math.max(n, 0), 5);
}

/** Split "Dr. Sabina Musa Kazi" → { first: "Dr. Sabina", last: "Musa Kazi" } */
function splitName(fullName) {
  if (!fullName) return { first: 'Unknown', last: '' };
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 1) return { first: parts[0], last: '' };
  return { first: parts[0], last: parts.slice(1).join(' ') };
}

/** Split hospital name into first/last for the users row */
function hospitalNameParts(name) {
  if (!name) return { first: 'Hospital', last: '' };
  const words = name.trim().split(/\s+/);
  if (words.length === 1) return { first: words[0], last: '' };
  return { first: words[0], last: words.slice(1).join(' ') };
}

// ── Main ──────────────────────────────────────────────────────────────────────
async function main() {
  console.log('\n╔════════════════════════════════════════════╗');
  console.log('║   GeoMedico  Hospital / Doctor Seed Tool   ║');
  console.log('╚════════════════════════════════════════════╝\n');

  // 1. Load Excel
  console.log('📄 Loading Excel:', EXCEL_PATH);
  const wb   = xlsx.readFile(EXCEL_PATH);
  const ws   = wb.Sheets[wb.SheetNames[0]];
  const rows = xlsx.utils.sheet_to_json(ws);
  console.log(`   ${rows.length} data rows found.\n`);

  // 2. Pre-hash the shared password once
  console.log('🔑 Hashing shared password…');
  const passwordHash = await bcrypt.hash(PASSWORD_PLAIN, 10);

  // 3. Group rows by hospital email
  const hospitalMap = new Map(); // email → { row, departments: Set, doctors: Map<deptEmail, row> }
  for (const row of rows) {
    const hEmail = (row.email || '').trim().toLowerCase();
    if (!hEmail) continue;

    if (!hospitalMap.has(hEmail)) {
      hospitalMap.set(hEmail, {
        row,
        departments: new Set(),
        doctors: new Map(),
      });
    }
    const entry = hospitalMap.get(hEmail);

    const dept = (row.department || '').trim();
    if (dept) entry.departments.add(dept);

    const dEmail = (row.department_email || '').trim().toLowerCase();
    if (dEmail && !entry.doctors.has(dEmail)) {
      entry.doctors.set(dEmail, row);
    }
  }

  console.log(`🏥 Unique hospitals : ${hospitalMap.size}`);
  const totalDoctors = [...hospitalMap.values()].reduce((s, e) => s + e.doctors.size, 0);
  console.log(`👨‍⚕️  Unique doctors   : ${totalDoctors}\n`);

  const client = await pool.connect();
  let hospCreated = 0, hospSkipped = 0;
  let deptUpserted = 0;
  let docCreated = 0, docSkipped = 0;

  try {
    await client.query('BEGIN');

    // ── Step A: Upsert departments ────────────────────────────────────────────
    console.log('📋 Upserting departments…');
    const allDeptNames = new Set(rows.map(r => (r.department || '').trim()).filter(Boolean));
    const deptIdMap = new Map(); // name → id

    for (const deptName of allDeptNames) {
      const res = await client.query(
        `INSERT INTO departments (name, description)
         VALUES ($1, $2)
         ON CONFLICT (name) DO UPDATE SET description = EXCLUDED.description
         RETURNING id, name`,
        [deptName, `${deptName} care`]
      );
      deptIdMap.set(res.rows[0].name, res.rows[0].id);
      deptUpserted++;
    }
    console.log(`   ${deptUpserted} departments upserted.\n`);

    // ── Step B: Process each hospital ────────────────────────────────────────
    console.log('🏥 Seeding hospitals…');

    for (const [hEmail, entry] of hospitalMap) {
      const { row } = entry;
      const hName = (row.hospital || '').trim();
      const providerType = (row.profile_type || 'clinic').trim().toLowerCase();
      const fee = parseFee(row.consultation_fee);
      const rating = parseRating(row.rating);
      const nameParts = hospitalNameParts(hName);
      const expYears = parseExp(row.experience);
      const bedCount = row.bed_count ? parseInt(row.bed_count) : null;

      // -- Users row for hospital
      const existingUser = await client.query(
        'SELECT id FROM users WHERE email = $1', [hEmail]
      );
      let hospitalUserId;
      if (existingUser.rows.length > 0) {
        hospitalUserId = existingUser.rows[0].id;
        hospSkipped++;
      } else {
        const uRes = await client.query(
          `INSERT INTO users (email, password_hash, first_name, last_name, role, is_verified)
           VALUES ($1, $2, $3, $4, 'hospital', true)
           RETURNING id`,
          [hEmail, passwordHash, nameParts.first, nameParts.last]
        );
        hospitalUserId = uRes.rows[0].id;
        hospCreated++;
      }

      // -- Providers row for hospital
      const existingProv = await client.query(
        'SELECT id FROM providers WHERE email = $1', [hEmail]
      );
      let hospitalProviderId;
      if (existingProv.rows.length > 0) {
        hospitalProviderId = existingProv.rows[0].id;
        // Update is_active / is_verified to ensure approved state
        await client.query(
          `UPDATE providers SET is_active=true, is_verified=true WHERE id=$1`,
          [hospitalProviderId]
        );
      } else {
        const pRes = await client.query(
          `INSERT INTO providers
             (name, type, email, address, city, state,
              consultation_fee, rating, services, bio,
              experience_years, subscription_tier, is_active, is_verified)
           VALUES ($1,$2,$3,$4,$5,'Odisha',$6,$7,$8,$9,$10,'standard',true,true)
           RETURNING id`,
          [
            hName,
            providerType,
            hEmail,
            row.address || null,
            row.city    || null,
            fee,
            rating,
            row.services || null,
            [
              row.has_pharmacy === 'Yes' ? 'Has Pharmacy' : null,
              row.pharmacy_note || null,
              bedCount ? `Beds: ${bedCount}` : null,
            ].filter(Boolean).join(' | ') || null,
            expYears,
          ]
        );
        hospitalProviderId = pRes.rows[0].id;
      }

      // -- hospital_departments links
      for (const deptName of entry.departments) {
        const deptId = deptIdMap.get(deptName);
        if (!deptId) continue;
        await client.query(
          `INSERT INTO hospital_departments (hospital_provider_id, department_id)
           VALUES ($1, $2) ON CONFLICT DO NOTHING`,
          [hospitalProviderId, deptId]
        );
      }

      // ── Step C: Doctors for this hospital ──────────────────────────────────
      for (const [dEmail, dRow] of entry.doctors) {
        const deptName = (dRow.department || '').trim();
        const deptId   = deptIdMap.get(deptName) || null;
        const dName    = (dRow.doctor_name || '').trim();
        const dParts   = splitName(dName);
        const dFee     = parseFee(dRow.consultation_fee);
        const dExp     = parseExp(dRow.experience);
        const dRating  = parseRating(dRow.rating);

        // Users row for doctor
        const existingDoc = await client.query(
          'SELECT id FROM users WHERE email = $1', [dEmail]
        );
        if (existingDoc.rows.length > 0) {
          docSkipped++;
        } else {
          await client.query(
            `INSERT INTO users (email, password_hash, first_name, last_name, role, is_verified)
             VALUES ($1, $2, $3, $4, 'doctor', true)`,
            [dEmail, passwordHash, dParts.first, dParts.last]
          );
          docCreated++;
        }

        // Providers row for doctor
        const existingDocProv = await client.query(
          'SELECT id FROM providers WHERE email = $1', [dEmail]
        );
        if (existingDocProv.rows.length === 0) {
          await client.query(
            `INSERT INTO providers
               (name, type, email, city, state, specialization,
                consultation_fee, rating, experience_years,
                hospital_id, department_id,
                subscription_tier, is_active, is_verified)
             VALUES ($1,'doctor',$2,$3,'Odisha',$4,$5,$6,$7,$8,$9,'standard',true,true)`,
            [
              dName || dEmail,
              dEmail,
              dRow.city    || null,
              deptName     || null,
              dFee,
              dRating,
              dExp,
              hospitalProviderId,
              deptId,
            ]
          );
        } else {
          // Ensure doctor is linked to this hospital
          await client.query(
            `UPDATE providers SET hospital_id=$1, department_id=$2, is_active=true, is_verified=true WHERE email=$3`,
            [hospitalProviderId, deptId, dEmail]
          );
        }
      }
    }

    await client.query('COMMIT');

    // ── Summary ───────────────────────────────────────────────────────────────
    console.log('\n✅ Seed complete!\n');
    console.log('┌─────────────────────────────────────┐');
    console.log(`│ Departments upserted : ${String(deptUpserted).padStart(4)}          │`);
    console.log(`│ Hospitals created    : ${String(hospCreated).padStart(4)}          │`);
    console.log(`│ Hospitals skipped    : ${String(hospSkipped).padStart(4)} (exist)   │`);
    console.log(`│ Doctors   created    : ${String(docCreated).padStart(4)}          │`);
    console.log(`│ Doctors   skipped    : ${String(docSkipped).padStart(4)} (exist)   │`);
    console.log('└─────────────────────────────────────┘');
    console.log(`\n🔑 All accounts password: ${PASSWORD_PLAIN}`);
    console.log('🟢 All accounts: is_verified = true (auto-approved)\n');

  } catch (err) {
    await client.query('ROLLBACK');
    console.error('\n❌ Seed failed — transaction rolled back.');
    console.error(err.message);
    if (err.detail) console.error('Detail:', err.detail);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
