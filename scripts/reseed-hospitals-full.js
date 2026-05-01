/**
 * reseed-hospitals-full.js
 *
 * Full reconciliation of doctor_hospital_bbsr_cuttack_latest.xlsx into healthcaredb:
 *
 *  1. Migrate all providers with type='clinic' → type='hospital'
 *  2. Upsert all 18 departments from the Excel
 *  3. For every unique hospital row → ensure provider exists with type='hospital'
 *     and all its department links in hospital_departments
 *  4. For every Excel row (394 rows) → upsert a doctor:
 *       - users row  : email=department_email, role='doctor', is_verified=true
 *       - providers row: type='doctor', hospital_id, department_id,
 *                        specialization, consultation_fee, experience_years, rating
 *
 * Safe to re-run – all inserts use ON CONFLICT DO NOTHING / DO UPDATE.
 * Password for ALL accounts: Abhi@gmail.com
 */

'use strict';

const path   = require('path');
const xlsx   = require('xlsx');
const bcrypt = require('bcryptjs');
const { Pool } = require('pg');

const pool = new Pool({
  host:     process.env.DB_HOST     || 'localhost',
  port:     parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME     || 'healthcaredb',
  user:     process.env.DB_USER     || 'postgres',
  password: process.env.DB_PASSWORD || 'Abhi&2014',
});

const EXCEL_PATH = process.env.EXCEL_PATH ||
  'C:/Users/samit/Downloads/doctor_hospital_bbsr_cuttack_latest.xlsx';

const PASSWORD_PLAIN = 'Abhi@gmail.com';

// ── helpers ───────────────────────────────────────────────────────────────────
function parseFee(val) {
  if (!val) return null;
  const n = parseFloat(String(val).replace(/[^0-9.]/g, ''));
  return isNaN(n) ? null : n;
}
function parseExp(val) {
  if (!val) return null;
  const m = String(val).match(/(\d+)/);
  return m ? parseInt(m[1]) : null;
}
function parseRating(val) {
  if (val === null || val === undefined || val === '') return null;
  const n = parseFloat(val);
  if (isNaN(n)) return null;
  return Math.min(Math.max(n, 0), 5);
}
function splitName(full) {
  const parts = (full || '').trim().split(/\s+/);
  if (parts.length <= 1) return { first: parts[0] || 'Doctor', last: '' };
  return { first: parts[0], last: parts.slice(1).join(' ') };
}
function hospitalNameParts(name) {
  const words = (name || '').trim().split(/\s+/);
  if (words.length <= 1) return { first: words[0] || 'Hospital', last: '' };
  return { first: words[0], last: words.slice(1).join(' ') };
}

// ── main ──────────────────────────────────────────────────────────────────────
async function main() {
  console.log('\n╔══════════════════════════════════════════════════╗');
  console.log('║  GeoMedico Full Hospital + Doctor Reseed Tool    ║');
  console.log('╚══════════════════════════════════════════════════╝\n');

  console.log('📄 Loading Excel:', EXCEL_PATH);
  const wb   = xlsx.readFile(EXCEL_PATH);
  const rows = xlsx.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]]);
  console.log(`   ${rows.length} rows.\n`);

  console.log('🔑 Hashing password…');
  const passwordHash = await bcrypt.hash(PASSWORD_PLAIN, 10);

  const client = await pool.connect();

  let clinicMigrated = 0;
  let deptUpserted   = 0;
  let hospCreated = 0, hospUpdated = 0;
  let deptLinked  = 0;
  let docCreated  = 0, docUpdated  = 0;

  try {
    await client.query('BEGIN');

    // ── STEP 1: Migrate clinic → hospital ────────────────────────────────────
    console.log('🔄 Step 1: Migrating clinic → hospital type…');
    const migRes = await client.query(
      `UPDATE providers SET type = 'hospital' WHERE type = 'clinic' RETURNING id`
    );
    clinicMigrated = migRes.rowCount;
    // Also update the users role from 'hospital' stays same; providers with clinic
    // had users role='hospital' already (seeded that way).
    console.log(`   Migrated ${clinicMigrated} clinic providers → hospital.\n`);

    // ── STEP 2: Upsert departments ────────────────────────────────────────────
    console.log('📋 Step 2: Upserting departments…');
    const allDeptNames = [...new Set(rows.map(r => (r.department || '').trim()).filter(Boolean))];
    const deptIdMap = new Map();
    for (const name of allDeptNames) {
      const res = await client.query(
        `INSERT INTO departments (name, description)
         VALUES ($1, $2)
         ON CONFLICT (name) DO UPDATE SET description = EXCLUDED.description
         RETURNING id, name`,
        [name, `${name} care`]
      );
      deptIdMap.set(res.rows[0].name, res.rows[0].id);
      deptUpserted++;
    }
    console.log(`   ${deptUpserted} departments ready.\n`);

    // ── STEP 3: Build hospital map ────────────────────────────────────────────
    // Group rows by hospital email; collect all departments per hospital
    const hospitalMap = new Map();
    for (const row of rows) {
      const hEmail = (row.email || '').trim().toLowerCase();
      if (!hEmail) continue;
      if (!hospitalMap.has(hEmail)) {
        hospitalMap.set(hEmail, { row, departments: new Set() });
      }
      const dept = (row.department || '').trim();
      if (dept) hospitalMap.get(hEmail).departments.add(dept);
    }

    // ── STEP 4: Upsert hospitals + department links ───────────────────────────
    console.log(`🏥 Step 3: Upserting ${hospitalMap.size} hospitals + department links…`);
    const hospitalProviderIdMap = new Map(); // hEmail → provider.id

    for (const [hEmail, { row, departments }] of hospitalMap) {
      const hName     = (row.hospital || '').trim();
      const fee       = parseFee(row.consultation_fee);
      const rating    = parseRating(row.rating);
      const nameParts = hospitalNameParts(hName);
      const expYears  = parseExp(row.experience);
      const services  = row.services || null;
      const bio = [
        row.has_pharmacy === 'Yes' ? 'Has Pharmacy' : null,
        row.pharmacy_note || null,
        row.bed_count ? `Beds: ${row.bed_count}` : null,
      ].filter(Boolean).join(' | ') || null;

      // Upsert user (role=hospital)
      await client.query(
        `INSERT INTO users (email, password_hash, first_name, last_name, role, is_verified)
         VALUES ($1, $2, $3, $4, 'hospital', true)
         ON CONFLICT (email) DO UPDATE
           SET role='hospital', is_verified=true`,
        [hEmail, passwordHash, nameParts.first, nameParts.last]
      );

      // Check if provider already exists by email
      const existCheck = await client.query(
        `SELECT id FROM providers WHERE email = $1 LIMIT 1`, [hEmail]
      );
      let hProviderId;
      if (existCheck.rows.length > 0) {
        hProviderId = existCheck.rows[0].id;
        await client.query(
          `UPDATE providers SET
             type='hospital', name=$1, is_active=true, is_verified=true,
             address=COALESCE($2, address), city=COALESCE($3, city),
             consultation_fee=COALESCE($4, consultation_fee),
             rating=COALESCE($5, rating), services=COALESCE($6, services),
             bio=COALESCE($7, bio), experience_years=COALESCE($8, experience_years)
           WHERE id=$9`,
          [hName, row.address||null, row.city||null, fee, rating, services, bio, expYears, hProviderId]
        );
        hospUpdated++;
      } else {
        const ins = await client.query(
          `INSERT INTO providers
             (name, type, email, address, city, state,
              consultation_fee, rating, services, bio,
              experience_years, subscription_tier, is_active, is_verified)
           VALUES ($1,'hospital',$2,$3,$4,'Odisha',$5,$6,$7,$8,$9,'standard',true,true)
           RETURNING id`,
          [hName, hEmail, row.address||null, row.city||null, fee, rating, services, bio, expYears]
        );
        hProviderId = ins.rows[0].id;
        hospCreated++;
      }
      hospitalProviderIdMap.set(hEmail, hProviderId);

      // Upsert hospital_departments links
      for (const deptName of departments) {
        const deptId = deptIdMap.get(deptName);
        if (!deptId) continue;
        await client.query(
          `INSERT INTO hospital_departments (hospital_provider_id, department_id)
           VALUES ($1, $2) ON CONFLICT DO NOTHING`,
          [hProviderId, deptId]
        );
        deptLinked++;
      }
    }
    console.log(`   Created: ${hospCreated}  Updated: ${hospUpdated}`);
    console.log(`   Department links: ${deptLinked}\n`);

    // ── STEP 5: Upsert one doctor per Excel row ───────────────────────────────
    console.log(`👨‍⚕️  Step 4: Upserting ${rows.length} doctor rows…`);

    for (let rowIdx = 0; rowIdx < rows.length; rowIdx++) {
      const row = rows[rowIdx];
      const hEmail  = (row.email || '').trim().toLowerCase();
      // If department_email is empty, generate a deterministic synthetic one
      const rawDEmail = (row.department_email || '').trim().toLowerCase();
      const dEmail = rawDEmail || `doctor.row${rowIdx + 1}@geomedico.in`;
      if (!hEmail) continue;

      const deptName    = (row.department || '').trim();
      const deptId      = deptIdMap.get(deptName) || null;
      const hProviderId = hospitalProviderIdMap.get(hEmail);
      if (!hProviderId) continue;

      const dName    = (row.doctor_name || '').trim();
      const dParts   = splitName(dName);
      const dFee     = parseFee(row.consultation_fee);
      const dExp     = parseExp(row.experience);
      const dRating  = parseRating(row.rating);

      // Upsert user (role=doctor)
      await client.query(
        `INSERT INTO users (email, password_hash, first_name, last_name, role, is_verified)
         VALUES ($1, $2, $3, $4, 'doctor', true)
         ON CONFLICT (email) DO UPDATE
           SET first_name=EXCLUDED.first_name,
               last_name=EXCLUDED.last_name,
               role='doctor',
               is_verified=true`,
        [dEmail, passwordHash, dParts.first, dParts.last]
      );

      // Check if provider already exists by email
      const docCheck = await client.query(
        `SELECT id FROM providers WHERE email = $1 LIMIT 1`, [dEmail]
      );
      if (docCheck.rows.length > 0) {
        await client.query(
          `UPDATE providers SET
             name=$1, specialization=$2,
             consultation_fee=COALESCE($3, consultation_fee),
             rating=COALESCE($4, rating),
             experience_years=COALESCE($5, experience_years),
             hospital_id=$6, department_id=$7,
             is_active=true, is_verified=true
           WHERE id=$8`,
          [dName||dEmail, deptName||null, dFee, dRating, dExp, hProviderId, deptId, docCheck.rows[0].id]
        );
        docUpdated++;
      } else {
        await client.query(
          `INSERT INTO providers
             (name, type, email, city, state, specialization,
              consultation_fee, rating, experience_years,
              hospital_id, department_id,
              subscription_tier, is_active, is_verified)
           VALUES ($1,'doctor',$2,$3,'Odisha',$4,$5,$6,$7,$8,$9,'standard',true,true)`,
          [dName||dEmail, dEmail, row.city||null,
           deptName||null, dFee, dRating, dExp, hProviderId, deptId]
        );
        docCreated++;
      }
    }
    console.log(`   Created: ${docCreated}  Updated: ${docUpdated}\n`);

    await client.query('COMMIT');

    // ── Summary ───────────────────────────────────────────────────────────────
    console.log('✅ Done!\n');
    console.log('┌──────────────────────────────────────────────┐');
    console.log(`│ Clinics → hospital type  : ${String(clinicMigrated).padStart(4)}             │`);
    console.log(`│ Departments upserted     : ${String(deptUpserted).padStart(4)}             │`);
    console.log(`│ Hospitals created        : ${String(hospCreated).padStart(4)}             │`);
    console.log(`│ Hospitals updated        : ${String(hospUpdated).padStart(4)}             │`);
    console.log(`│ Dept links ensured       : ${String(deptLinked).padStart(4)}             │`);
    console.log(`│ Doctors created          : ${String(docCreated).padStart(4)}             │`);
    console.log(`│ Doctors updated          : ${String(docUpdated).padStart(4)}             │`);
    console.log('└──────────────────────────────────────────────┘');
    console.log(`\n🔑 All accounts password : ${PASSWORD_PLAIN}`);
    console.log('🟢 All accounts          : is_verified = true\n');

  } catch (err) {
    await client.query('ROLLBACK');
    console.error('\n❌ Failed — rolled back.');
    console.error(err.message);
    if (err.detail) console.error('Detail:', err.detail);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch(err => { console.error(err); process.exit(1); });
