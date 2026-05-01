/**
 * seed-odisha-labs.js
 *
 * Imports odisha_labs.xlsx into the providers table as type='lab'.
 * - Groups rows by lab_name so multiple test-category rows merge into one provider record
 * - Sets is_active=true, is_verified=true, is_lab_verified=true → auto-approved, no admin action needed
 * - Skips labs whose name already exists in providers(type='lab')
 * - state defaults to 'Odisha'
 *
 * Usage (inside Docker network):
 *   node /tmp/seed-odisha-labs.js
 *
 * DB env vars: DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD
 */

'use strict';

const path  = require('path');
const xlsx  = require('xlsx');
const { Pool } = require('pg');

// ── DB connection ─────────────────────────────────────────────────────────────
const pool = new Pool({
  host:     process.env.DB_HOST     || 'localhost',
  port:     parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME     || 'healthcaredb',
  user:     process.env.DB_USER     || 'postgres',
  password: process.env.DB_PASSWORD || 'Abhi&2014',
});

const EXCEL_PATH = process.env.EXCEL_PATH ||
  path.join('C:', 'Users', 'samit', 'Downloads', 'odisha_labs.xlsx');

// ── Helpers ───────────────────────────────────────────────────────────────────

/** Parse "53% off" → 53, or a bare number → that number, else null */
function parseDiscount(val) {
  if (!val && val !== 0) return null;
  const m = String(val).match(/(\d+(?:\.\d+)?)/);
  return m ? parseFloat(m[1]) : null;
}

function clean(val) {
  return val ? String(val).trim() : null;
}

// ── Main ──────────────────────────────────────────────────────────────────────
async function main() {
  console.log('\n╔══════════════════════════════════════════════╗');
  console.log('║    GeoMedico  Odisha Labs Import Tool        ║');
  console.log('╚══════════════════════════════════════════════╝\n');

  // 1. Load Excel
  console.log('📄 Loading:', EXCEL_PATH);
  const wb   = xlsx.readFile(EXCEL_PATH);
  const ws   = wb.Sheets[wb.SheetNames[0]];
  const rows = xlsx.utils.sheet_to_json(ws, { defval: '' });
  console.log(`   ${rows.length} rows loaded from sheet "${wb.SheetNames[0]}"\n`);

  // 2. Group by lab_name → collect categories, keep first non-empty address/phone
  const labMap = new Map(); // lab_name → { city, address, phone, categories: Set, discount }

  for (const row of rows) {
    const name = clean(row.lab_name);
    if (!name) continue;

    if (!labMap.has(name)) {
      labMap.set(name, {
        city:       clean(row.city) || 'Bhubaneswar',
        address:    clean(row.address),
        phone:      clean(row.phone),
        categories: new Set(),
        discount:   parseDiscount(row.discount),
      });
    }

    const entry = labMap.get(name);

    // Fill in address/phone if we got a better value later
    if (!entry.address && clean(row.address)) entry.address = clean(row.address);
    if (!entry.phone   && clean(row.phone))   entry.phone   = clean(row.phone);

    const labType = clean(row.lab_type);
    if (labType) entry.categories.add(labType);
  }

  console.log(`📊 Unique labs found: ${labMap.size}`);
  console.log(`   Categories sample: ${[...labMap.values()][0]?.categories ? [...[...labMap.values()][0].categories].join(', ') : 'n/a'}\n`);

  // 3. Check existing labs to skip duplicates
  const existingRes = await pool.query(
    `SELECT name FROM providers WHERE type = 'lab'`
  );
  const existingNames = new Set(existingRes.rows.map(r => r.name.trim().toLowerCase()));
  console.log(`ℹ️  Existing labs in DB: ${existingNames.size}\n`);

  // 4. Insert each new lab
  let created = 0;
  let skipped = 0;
  const errors = [];

  for (const [name, lab] of labMap.entries()) {
    if (existingNames.has(name.toLowerCase())) {
      console.log(`  ⏭  SKIP  "${name}" — already exists`);
      skipped++;
      continue;
    }

    const specialization = [...lab.categories].join(', ') || null;

    try {
      const res = await pool.query(
        `INSERT INTO providers
           (name, type, city, state, address, phone, specialization,
            is_active, is_verified, is_lab_verified,
            discount_percent, created_at, updated_at)
         VALUES ($1, 'lab', $2, 'Odisha', $3, $4, $5,
                 true, true, true,
                 $6, NOW(), NOW())
         RETURNING id`,
        [
          name,
          lab.city,
          lab.address,
          lab.phone,
          specialization,
          lab.discount ?? 0,
        ]
      );
      const id = res.rows[0].id;
      console.log(`  ✅ CREATED  id=${id}  "${name}"  [${specialization || 'no category'}]`);
      created++;
    } catch (err) {
      console.error(`  ❌ ERROR   "${name}":`, err.message);
      errors.push({ name, error: err.message });
    }
  }

  // 5. Summary
  console.log('\n══════════════════════════════════════════════');
  console.log(`  Total unique labs : ${labMap.size}`);
  console.log(`  Created           : ${created}`);
  console.log(`  Skipped (exist)   : ${skipped}`);
  console.log(`  Errors            : ${errors.length}`);
  if (errors.length) {
    errors.forEach(e => console.log(`    - "${e.name}": ${e.error}`));
  }
  console.log('══════════════════════════════════════════════\n');

  await pool.end();
}

main().catch((err) => {
  console.error('Fatal:', err);
  process.exit(1);
});
