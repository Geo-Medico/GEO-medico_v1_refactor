/**
 * seed-beds-from-excel.js
 *
 * Seeds department_beds from doctor_hospital_bbsr_cuttack_latest.xlsx.
 *
 * The Excel bed_count column is PER DEPARTMENT per hospital — use it directly.
 * For each unique (hospital_email, department) combo:
 *   - bed_count = 10  →  insert BED-001 … BED-010 for that dept at that hospital
 *
 * Steps:
 *   1. DELETE all existing department_beds rows for hospitals in the Excel (clean re-seed)
 *   2. INSERT bed_count beds per (hospital, department) combo
 *      - Capped at MAX_BEDS_PER_DEPT (default 50) for named-bed tracking manageability
 *
 * Safe to re-run — deletes and re-inserts each time.
 *
 * Usage (inside container):
 *   export DB_HOST=postgres DB_NAME=healthcaredb DB_USER=healthcare DB_PASSWORD=healthcare123
 *   export EXCEL_PATH=/tmp/doctor_hospital_bbsr_cuttack_latest.xlsx
 *   node /tmp/seed-beds-from-excel.js
 */

'use strict';

const xlsx     = require('xlsx');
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

// Cap beds per department for named-bed tracking table manageability
const MAX_BEDS_PER_DEPT = parseInt(process.env.MAX_BEDS_PER_DEPT || '50');

async function main() {
  console.log('\n╔══════════════════════════════════════════════════╗');
  console.log('║  GeoMedico  –  Seed Beds from Excel              ║');
  console.log('╚══════════════════════════════════════════════════╝\n');

  console.log('📄 Loading Excel:', EXCEL_PATH);
  const wb   = xlsx.readFile(EXCEL_PATH);
  const rows = xlsx.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]]);
  console.log(`   ${rows.length} total rows\n`);

  // Build unique (hospital_email, department) → bed_count map
  // bed_count is per-department; use first-seen value for each unique combo
  const comboMap = new Map(); // "email|dept" → { hospitalEmail, deptName, bedCount }
  const hospitalEmails = new Set();

  for (const r of rows) {
    const email    = (r.email || '').trim().toLowerCase();
    const deptName = (r.department || '').trim();
    if (!email || !deptName) continue;
    hospitalEmails.add(email);
    const key = `${email}|${deptName}`;
    if (!comboMap.has(key)) {
      const bc = parseInt(r.bed_count);
      comboMap.set(key, {
        hospitalEmail: email,
        deptName,
        bedCount: isNaN(bc) || bc <= 0 ? 0 : bc,
      });
    }
  }

  console.log(`📊 Unique hospital+department combos: ${comboMap.size}`);
  console.log(`   Hospitals in Excel:    ${hospitalEmails.size}`);
  console.log(`   MAX_BEDS_PER_DEPT cap: ${MAX_BEDS_PER_DEPT}\n`);

  const client = await pool.connect();
  let bedsDeleted = 0, bedsInserted = 0, combosSkipped = 0, notFound = 0;

  try {
    // Pre-fetch hospital provider IDs by email
    const hospRes = await client.query(
      `SELECT id, email FROM providers WHERE type = 'hospital' AND is_active = true`
    );
    const hospIdMap = new Map();
    for (const h of hospRes.rows) hospIdMap.set(h.email.toLowerCase(), h.id);
    console.log(`🏥 Found ${hospIdMap.size} active hospital providers\n`);

    // Pre-fetch department IDs by name
    const deptRes = await client.query(`SELECT id, name FROM departments`);
    const deptIdMap = new Map();
    for (const d of deptRes.rows) deptIdMap.set(d.name.trim(), d.id);
    console.log(`📋 Found ${deptIdMap.size} departments\n`);

    await client.query('BEGIN');

    // Step 1: Delete all existing department_beds for hospitals in the Excel
    console.log('🗑  Clearing existing beds for Excel hospitals…');
    for (const email of hospitalEmails) {
      const hId = hospIdMap.get(email);
      if (!hId) continue;
      const del = await client.query(
        `DELETE FROM department_beds WHERE hospital_provider_id = $1`, [hId]
      );
      bedsDeleted += del.rowCount;
    }
    console.log(`   Deleted ${bedsDeleted} existing bed rows\n`);

    // Step 2: Insert bed_count beds per (hospital, department) combo
    console.log('🛏  Seeding beds (bed_count per department from Excel)…');
    for (const { hospitalEmail, deptName, bedCount } of comboMap.values()) {
      const hospitalProviderId = hospIdMap.get(hospitalEmail);
      const departmentId       = deptIdMap.get(deptName);

      if (!hospitalProviderId) {
        console.warn(`  ⚠  Hospital not found: ${hospitalEmail}`);
        notFound++;
        continue;
      }
      if (!departmentId) {
        console.warn(`  ⚠  Department not found: ${deptName}`);
        notFound++;
        continue;
      }
      if (bedCount === 0) {
        combosSkipped++;
        continue;
      }

      const count = Math.min(bedCount, MAX_BEDS_PER_DEPT);
      for (let n = 1; n <= count; n++) {
        const bedNumber = `BED-${String(n).padStart(3, '0')}`;
        await client.query(
          `INSERT INTO department_beds
             (department_id, hospital_provider_id, bed_number, bed_type, is_active)
           VALUES ($1, $2, $3, 'GENERAL', true)`,
          [departmentId, hospitalProviderId, bedNumber]
        );
        bedsInserted++;
      }
    }

    await client.query('COMMIT');

    console.log('\n✅ Done!');
    console.log(`   Beds deleted (old):            ${bedsDeleted}`);
    console.log(`   Beds inserted (new):           ${bedsInserted}`);
    console.log(`   Combos skipped (bed_count=0):  ${combosSkipped}`);
    console.log(`   Not found in DB:               ${notFound}`);

    const summary = await client.query(
      `SELECT COUNT(id)::int AS total_beds,
              COUNT(DISTINCT hospital_provider_id)::int AS hospitals,
              COUNT(DISTINCT department_id)::int AS departments
       FROM department_beds WHERE is_active = true`
    );
    const s = summary.rows[0];
    console.log(`\n📈 department_beds table now:`);
    console.log(`   Total beds:          ${s.total_beds}`);
    console.log(`   Hospitals covered:   ${s.hospitals}`);
    console.log(`   Departments covered: ${s.departments}`);

  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Error, rolled back:', err.message);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

main();