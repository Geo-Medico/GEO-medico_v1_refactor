/**
 * bedSnapshot.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Captures a daily snapshot of every hospital's bed status into MongoDB
 * collection `bed_daily_snapshots`.
 *
 * Schema per document:
 * {
 *   snapshot_date        : "YYYY-MM-DD"   (indexed, unique per hospital)
 *   hospital_provider_id : Number
 *   snapshot_ts          : Date            (actual capture timestamp)
 *   departments: [{
 *     department_id   : Number,
 *     department_name : String,
 *     total_beds      : Number,
 *     occupied_beds   : Number,
 *     available_beds  : Number,
 *     bed_type_breakdown: {
 *       [type]: { total, occupied, available }
 *     }
 *   }]
 * }
 *
 * Unique index: { snapshot_date, hospital_provider_id }
 * Upsert is used so re-running on the same day just updates the document.
 */

const { pool }          = require('../config/database');
const { getCollection } = require('../config/mongo');

const COLLECTION = 'bed_daily_snapshots';

// ── Capture snapshot for ONE hospital ────────────────────────────────────────
async function captureHospitalSnapshot(hospitalId) {
  const now          = new Date();
  const snapshotDate = now.toISOString().slice(0, 10); // "YYYY-MM-DD"

  const [bedsResult, bedTypeResult] = await Promise.all([
    pool.query(
      `SELECT
         d.id                                 AS department_id,
         d.name                               AS department_name,
         COUNT(b.id)::int                     AS total_beds,
         COUNT(a.id)::int                     AS occupied_beds,
         (COUNT(b.id) - COUNT(a.id))::int     AS available_beds
       FROM hospital_departments hd
       JOIN departments d ON d.id = hd.department_id
       LEFT JOIN department_beds b
              ON b.department_id = hd.department_id
             AND b.hospital_provider_id = hd.hospital_provider_id
             AND b.is_active = true
       LEFT JOIN patient_admissions a
              ON a.bed_id = b.id AND a.status = 'ADMITTED'
       WHERE hd.hospital_provider_id = $1
       GROUP BY d.id, d.name
       ORDER BY d.name ASC`,
      [hospitalId]
    ),
    pool.query(
      `SELECT
         d.id     AS department_id,
         b.bed_type,
         COUNT(b.id)::int                 AS total,
         COUNT(a.id)::int                 AS occupied,
         (COUNT(b.id) - COUNT(a.id))::int AS available
       FROM hospital_departments hd
       JOIN departments d ON d.id = hd.department_id
       JOIN department_beds b
              ON b.department_id = hd.department_id
             AND b.hospital_provider_id = hd.hospital_provider_id
             AND b.is_active = true
       LEFT JOIN patient_admissions a ON a.bed_id = b.id AND a.status = 'ADMITTED'
       WHERE hd.hospital_provider_id = $1
       GROUP BY d.id, b.bed_type
       ORDER BY d.id, b.bed_type ASC`,
      [hospitalId]
    ),
  ]);

  // Build bed_type_breakdown per department
  const bedTypeMap = {};
  for (const r of bedTypeResult.rows) {
    if (!bedTypeMap[r.department_id]) bedTypeMap[r.department_id] = {};
    bedTypeMap[r.department_id][r.bed_type] = {
      total: r.total, occupied: r.occupied, available: r.available,
    };
  }

  const departments = bedsResult.rows.map((r) => ({
    department_id:      r.department_id,
    department_name:    r.department_name,
    total_beds:         r.total_beds,
    occupied_beds:      r.occupied_beds,
    available_beds:     r.available_beds,
    bed_type_breakdown: bedTypeMap[r.department_id] || {},
  }));

  // Upsert into MongoDB (overwrite same-day snapshot if re-run)
  const col = getCollection(COLLECTION);
  await col.updateOne(
    { snapshot_date: snapshotDate, hospital_provider_id: Number(hospitalId) },
    {
      $set: {
        snapshot_date:        snapshotDate,
        hospital_provider_id: Number(hospitalId),
        snapshot_ts:          now,
        departments,
      },
    },
    { upsert: true }
  );

  return { snapshotDate, hospitalId, departmentCount: departments.length };
}

// ── Capture snapshots for ALL hospitals ──────────────────────────────────────
async function captureAllSnapshots() {
  let hospitals;
  try {
    const result = await pool.query(
      `SELECT DISTINCT hospital_provider_id FROM hospital_departments`
    );
    hospitals = result.rows.map((r) => r.hospital_provider_id);
  } catch (err) {
    console.error('[bedSnapshot] Failed to fetch hospital list:', err.message);
    return;
  }

  for (const hid of hospitals) {
    try {
      const info = await captureHospitalSnapshot(hid);
      console.log(`[bedSnapshot] Snapshot saved — hospital=${info.hospitalId} date=${info.snapshotDate} depts=${info.departmentCount}`);
    } catch (err) {
      console.error(`[bedSnapshot] Error capturing hospital ${hid}:`, err.message);
    }
  }
}

// ── Ensure MongoDB index (called once on startup) ─────────────────────────────
async function ensureIndexes() {
  try {
    const col = getCollection(COLLECTION);
    await col.createIndex(
      { snapshot_date: 1, hospital_provider_id: 1 },
      { unique: true, background: true }
    );
    console.log('[bedSnapshot] MongoDB index ensured on bed_daily_snapshots');
  } catch (err) {
    console.error('[bedSnapshot] Failed to create index:', err.message);
  }
}

// ── Schedule: run once at startup + every midnight ───────────────────────────
function scheduleDailySnapshots() {
  // Capture immediately on startup so today's data is always available
  captureAllSnapshots().catch((err) =>
    console.error('[bedSnapshot] Initial capture failed:', err.message)
  );

  // Then schedule for next midnight and repeat every 24 h
  const scheduleNext = () => {
    const now  = new Date();
    const next = new Date(now);
    next.setHours(24, 0, 5, 0); // 00:00:05 next day
    const msUntilMidnight = next - now;

    setTimeout(() => {
      captureAllSnapshots().catch((err) =>
        console.error('[bedSnapshot] Scheduled capture failed:', err.message)
      );
      // Re-schedule for the next midnight
      setInterval(() => {
        captureAllSnapshots().catch((err) =>
          console.error('[bedSnapshot] Periodic capture failed:', err.message)
        );
      }, 24 * 60 * 60 * 1000);
    }, msUntilMidnight);

    console.log(
      `[bedSnapshot] Next snapshot scheduled in ${Math.round(msUntilMidnight / 60000)} min`
    );
  };

  scheduleNext();
}

module.exports = { scheduleDailySnapshots, captureHospitalSnapshot, captureAllSnapshots, ensureIndexes };
