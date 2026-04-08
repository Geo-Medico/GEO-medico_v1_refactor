'use strict';

/**
 * Department–Specialization Auto-Assignment Agent
 * ─────────────────────────────────────────────────────────────────────────────
 * Runs continuously inside provider-service.  Every DEPT_SPEC_AGENT_INTERVAL_MS
 * (default: 60 s) it queries all doctors that have a department assigned and
 * ensures the `specialization` column reflects the department's specialty
 * derived via regex pattern matching.
 *
 * Also exports:
 *   matchSpecialization(deptName) → string|null   (for inline / unit use)
 *   syncOne(providerId, deptName)                 (instant update from routes)
 *   getStatus()                                   (admin status endpoint)
 */

// ─── Regex → Specialization mapping ──────────────────────────────────────────
// Rules are evaluated top-to-bottom; put more-specific patterns first.
const SPEC_RULES = [
  // ── Cardiology ────────────────────────────────────────────────────────────
  { pattern: /cardi/i,                                              specialization: 'Cardiology' },
  // ── Nephrology (before Neurology — "nephr" must win over "neuro") ─────────
  { pattern: /nephr|renal\s*care/i,                                 specialization: 'Nephrology' },
  // ── Neurology ─────────────────────────────────────────────────────────────
  { pattern: /neuro/i,                                              specialization: 'Neurology' },
  // ── Orthopedics ───────────────────────────────────────────────────────────
  { pattern: /ortho|bone\s*care|joint\s*care/i,                     specialization: 'Orthopedics' },
  // ── Pediatrics ────────────────────────────────────────────────────────────
  { pattern: /pedia|paedia|\bpeds\b|child\s*care|children/i,        specialization: 'Pediatrics' },
  // ── Oncology ─────────────────────────────────────────────────────────────
  { pattern: /onco/i,                                               specialization: 'Oncology' },
  // ── Dermatology ──────────────────────────────────────────────────────────
  { pattern: /derm|skin\s*care/i,                                   specialization: 'Dermatology' },
  // ── Gynecology / Obstetrics ───────────────────────────────────────────────
  { pattern: /gynae?|gynaec|obstet|maternal|womens?\s*health/i,     specialization: 'Gynecology & Obstetrics' },
  // ── Urology ──────────────────────────────────────────────────────────────
  { pattern: /urol/i,                                               specialization: 'Urology' },
  // ── Pulmonology ──────────────────────────────────────────────────────────
  { pattern: /pulmo|respirat|lung|chest\s*care/i,                   specialization: 'Pulmonology' },
  // ── Gastroenterology ─────────────────────────────────────────────────────
  { pattern: /gastro|digest/i,                                      specialization: 'Gastroenterology' },
  // ── Endocrinology ────────────────────────────────────────────────────────
  { pattern: /endocri|diabet|thyroid|hormone/i,                     specialization: 'Endocrinology' },
  // ── Hematology ───────────────────────────────────────────────────────────
  { pattern: /hemat|haema|blood\s*care/i,                           specialization: 'Hematology' },
  // ── Psychiatry ───────────────────────────────────────────────────────────
  { pattern: /psych/i,                                              specialization: 'Psychiatry' },
  // ── Ophthalmology ────────────────────────────────────────────────────────
  { pattern: /ophthal|\beye\s*care\b|\beye\b/i,                     specialization: 'Ophthalmology' },
  // ── ENT ──────────────────────────────────────────────────────────────────
  { pattern: /\bent\b|otolary|ear.*(nose|throat)|nose.*throat/i,    specialization: 'ENT (Otolaryngology)' },
  // ── Radiology ────────────────────────────────────────────────────────────
  { pattern: /radio|imaging|scan\s*center/i,                        specialization: 'Radiology' },
  // ── Anesthesiology ───────────────────────────────────────────────────────
  { pattern: /anesth|anaesth/i,                                     specialization: 'Anesthesiology' },
  // ── ICU / Critical Care ───────────────────────────────────────────────────
  { pattern: /\bicu\b|critical\s*care|intensive\s*care/i,           specialization: 'Critical Care (ICU)' },
  // ── Emergency ────────────────────────────────────────────────────────────
  { pattern: /emerg/i,                                              specialization: 'Emergency Medicine' },
  // ── Rheumatology ─────────────────────────────────────────────────────────
  { pattern: /rheumat/i,                                            specialization: 'Rheumatology' },
  // ── Geriatrics ───────────────────────────────────────────────────────────
  { pattern: /geriat|elderly\s*care|senior\s*care/i,                specialization: 'Geriatrics' },
  // ── Neonatology ──────────────────────────────────────────────────────────
  { pattern: /neonat|newborn/i,                                     specialization: 'Neonatology' },
  // ── Pathology ────────────────────────────────────────────────────────────
  { pattern: /pathol/i,                                             specialization: 'Pathology' },
  // ── Physiotherapy / Rehab ────────────────────────────────────────────────
  { pattern: /physio|rehab/i,                                       specialization: 'Physiotherapy & Rehabilitation' },
  // ── Dentistry ────────────────────────────────────────────────────────────
  { pattern: /dental|dent|oral/i,                                   specialization: 'Dentistry' },
  // ── Vascular Surgery ─────────────────────────────────────────────────────
  { pattern: /vasc/i,                                               specialization: 'Vascular Surgery' },
  // ── Thoracic Surgery ─────────────────────────────────────────────────────
  { pattern: /thorac/i,                                             specialization: 'Thoracic Surgery' },
  // ── Plastic / Cosmetic Surgery ───────────────────────────────────────────
  { pattern: /plastic|cosmetic/i,                                   specialization: 'Plastic & Cosmetic Surgery' },
  // ── Trauma Surgery ───────────────────────────────────────────────────────
  { pattern: /trauma/i,                                             specialization: 'Trauma Surgery' },
  // ── Immunology / Allergy ─────────────────────────────────────────────────
  { pattern: /immuno|allerg/i,                                      specialization: 'Immunology & Allergy' },
  // ── Infectious Diseases ──────────────────────────────────────────────────
  { pattern: /infect/i,                                             specialization: 'Infectious Diseases' },
  // ── Sports Medicine ──────────────────────────────────────────────────────
  { pattern: /sport/i,                                              specialization: 'Sports Medicine' },
  // ── Pain Management ──────────────────────────────────────────────────────
  { pattern: /\bpain\b/i,                                           specialization: 'Pain Management' },
  // ── Sleep Medicine ───────────────────────────────────────────────────────
  { pattern: /\bsleep\b/i,                                          specialization: 'Sleep Medicine' },
  // ── Nutrition / Dietetics ────────────────────────────────────────────────
  { pattern: /nutri|diet/i,                                         specialization: 'Nutrition & Dietetics' },
  // ── Palliative Care ──────────────────────────────────────────────────────
  { pattern: /palliati/i,                                           specialization: 'Palliative Care' },
  // ── General Surgery (before General Medicine) ────────────────────────────
  { pattern: /gen(eral)?\s*surg/i,                                  specialization: 'General Surgery' },
  // ── General Medicine / GP ────────────────────────────────────────────────
  { pattern: /gen(eral)?\s*(med|practice|phys)|\bgp\b|family\s*med|outpatient/i, specialization: 'General Medicine' },
];

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Match a department name against all rules and return the specialization
 * string, or null if nothing matched.
 * @param {string} deptName
 * @returns {string|null}
 */
function matchSpecialization(deptName) {
  if (!deptName) return null;
  const name = String(deptName).trim();
  for (const rule of SPEC_RULES) {
    if (rule.pattern.test(name)) return rule.specialization;
  }
  return null;
}

// ─── Core sync ────────────────────────────────────────────────────────────────
let _pool      = null;
let _timer     = null;
let lastRunAt  = null;
let lastRunResult = null;

async function runSync() {
  if (!_pool) return;
  const startedAt = new Date().toISOString();
  let updated = 0;
  let skipped = 0;
  const errors = [];

  try {
    // All doctors that have a department assigned
    const { rows } = await _pool.query(`
      SELECT p.id, p.specialization, d.name AS dept_name
      FROM   providers p
      JOIN   departments d ON d.id = p.department_id
      WHERE  p.type = 'doctor'
        AND  p.department_id IS NOT NULL
    `);

    for (const row of rows) {
      const expected = matchSpecialization(row.dept_name);
      if (!expected) { skipped++; continue; }          // no rule matched — leave untouched
      if (row.specialization === expected) { skipped++; continue; }  // already correct

      try {
        await _pool.query(
          `UPDATE providers
              SET specialization = $1, updated_at = NOW()
            WHERE id = $2`,
          [expected, row.id]
        );
        updated++;
        console.log(
          `[DeptSpecAgent] id=${row.id} dept="${row.dept_name}" → specialization="${expected}"`
        );
      } catch (err) {
        errors.push(`id=${row.id}: ${err.message}`);
      }
    }
  } catch (err) {
    errors.push(`query error: ${err.message}`);
    console.error('[DeptSpecAgent] sync error:', err.message);
  }

  lastRunAt     = startedAt;
  lastRunResult = {
    startedAt,
    finishedAt : new Date().toISOString(),
    updated,
    skipped,
    errors,
    status: errors.length ? 'partial' : 'ok',
  };

  if (updated > 0 || errors.length > 0) {
    console.log(
      `[DeptSpecAgent] done — updated=${updated} skipped=${skipped} errors=${errors.length}`
    );
  }

  return lastRunResult;
}

/**
 * Immediately update the specialization for ONE provider right after their
 * department assignment changes.  Called inline from PUT /providers/:id.
 *
 * @param {number} providerId
 * @param {string} deptName  — department name fetched from the DB
 */
async function syncOne(providerId, deptName) {
  if (!_pool) return;
  const expected = matchSpecialization(deptName);
  if (!expected) return;

  try {
    const res = await _pool.query(
      `UPDATE providers
          SET specialization = $1, updated_at = NOW()
        WHERE id = $2
          AND (specialization IS DISTINCT FROM $1)
        RETURNING id`,
      [expected, providerId]
    );
    if (res.rowCount > 0) {
      console.log(`[DeptSpecAgent] instant sync id=${providerId} dept="${deptName}" → "${expected}"`);
    }
  } catch (err) {
    console.error(`[DeptSpecAgent] syncOne error id=${providerId}:`, err.message);
  }
}

// ─── Lifecycle ────────────────────────────────────────────────────────────────
const AGENT_INTERVAL_MS = parseInt(process.env.DEPT_SPEC_AGENT_INTERVAL_MS) || 60_000;

/** Start the polling loop.  Called once from provider-service/src/index.js. */
function start(pool) {
  _pool = pool;
  if (_timer) clearInterval(_timer);
  // Run once immediately on startup to catch any un-synced rows
  runSync();
  _timer = setInterval(runSync, AGENT_INTERVAL_MS);
  console.log(`[DeptSpecAgent] started — polling every ${AGENT_INTERVAL_MS / 1000}s`);
}

function stop() {
  if (_timer) { clearInterval(_timer); _timer = null; }
}

function getStatus() {
  return {
    running         : !!_timer,
    intervalSeconds : AGENT_INTERVAL_MS / 1000,
    lastRunAt,
    lastRunResult,
    ruleCount       : SPEC_RULES.length,
  };
}

module.exports = { start, stop, runSync, syncOne, matchSpecialization, getStatus };
