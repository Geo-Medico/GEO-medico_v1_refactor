const express = require('express');
const { pool }          = require('../config/database');
const { getCollection } = require('../config/mongo');
const { captureHospitalSnapshot } = require('../jobs/bedSnapshot');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// Inline role guard (provider-service auth middleware doesn't expose roleMiddleware)
const requireRole = (...roles) => (req, res, next) => {
  if (!req.user) return res.status(401).json({ error: 'Authentication required' });
  if (!roles.includes(req.user.role)) return res.status(403).json({ error: 'Insufficient permissions' });
  return next();
};

// ── GET /api/beds/summary  ────────────────────────────────────────────────
// Admin-only: aggregated bed stats per hospital (no departmentId required)
router.get('/summary', authMiddleware, requireRole('admin'), async (req, res, next) => {
  try {
    const result = await pool.query(`
      SELECT
        b.hospital_provider_id,
        p.name                        AS hospital_name,
        COUNT(DISTINCT b.department_id)::int AS department_count,
        COUNT(b.id)::int              AS total_beds,
        COUNT(a.id)::int              AS occupied_beds,
        (COUNT(b.id) - COUNT(a.id))::int AS available_beds
      FROM department_beds b
      LEFT JOIN providers p ON p.id = b.hospital_provider_id
      LEFT JOIN patient_admissions a
             ON a.bed_id = b.id AND a.status = 'ADMITTED'
      WHERE b.is_active = true
      GROUP BY b.hospital_provider_id, p.name
      ORDER BY p.name ASC
    `);
    const rows = result.rows;
    const totals = rows.reduce(
      (acc, r) => ({
        department_count: acc.department_count + r.department_count,
        total_beds:       acc.total_beds       + r.total_beds,
        occupied_beds:    acc.occupied_beds    + r.occupied_beds,
        available_beds:   acc.available_beds   + r.available_beds,
      }),
      { department_count: 0, total_beds: 0, occupied_beds: 0, available_beds: 0 }
    );
    res.json({ hospitals: rows, totals });
  } catch (err) { next(err); }
});

// ── GET /api/beds/trend  ──────────────────────────────────────────────────
// Admin-only: admission counts grouped by period for occupancy trend chart
// ?period=daily|weekly|monthly|yearly
router.get('/trend', authMiddleware, requireRole('admin'), async (req, res, next) => {
  try {
    const { period = 'daily' } = req.query;
    const periodMap = {
      yearly:  { trunc: 'year',  interval: '5 years' },
      monthly: { trunc: 'month', interval: '12 months' },
      weekly:  { trunc: 'week',  interval: '12 weeks' },
      daily:   { trunc: 'day',   interval: '30 days' },
    };
    const p = periodMap[period] || periodMap.daily;
    const result = await pool.query(
      `SELECT DATE_TRUNC($1, admitted_at) AS period_start,
              COUNT(*)::int               AS admitted_count
       FROM   patient_admissions
       WHERE  admitted_at >= NOW() - $2::INTERVAL
       GROUP  BY DATE_TRUNC($1, admitted_at)
       ORDER  BY period_start ASC`,
      [p.trunc, p.interval]
    );
    res.json({ trend: result.rows, period });
  } catch (err) { next(err); }
});

// ── GET /api/beds/hospital/:hospitalId  ──────────────────────────────────
// Admin or the owning hospital: beds + appointment counts per department
router.get('/hospital/:hospitalId', authMiddleware, requireRole('admin', 'hospital'), async (req, res, next) => {
  try {
    const { hospitalId } = req.params;

    // Hospital users may only query their own data
    if (req.user.role === 'hospital') {
      const ownerCheck = await pool.query(
        `SELECT id FROM providers WHERE LOWER(email) = LOWER($1) AND type = 'hospital' LIMIT 1`,
        [req.user.email]
      );
      const ownId = ownerCheck.rows[0]?.id;
      if (!ownId || String(ownId) !== String(hospitalId)) {
        return res.status(403).json({ error: 'Access denied: you can only view your own hospital data' });
      }
    }
    const { fromDate, toDate } = req.query;

    // Validate date format — must be YYYY-MM-DD to prevent SQL injection
    const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
    if (fromDate && !DATE_RE.test(fromDate)) {
      return res.status(400).json({ error: 'Invalid fromDate: must be YYYY-MM-DD' });
    }
    if (toDate && !DATE_RE.test(toDate)) {
      return res.status(400).json({ error: 'Invalid toDate: must be YYYY-MM-DD' });
    }

    // Build admission filter clause for date range:
    // A bed is "occupied in range" if: admitted_at <= rangeEnd AND (discharged_at IS NULL OR discharged_at >= rangeStart)
    const admissionFilter = (alias = 'a') => {
      if (!fromDate && !toDate) return `${alias}.status = 'ADMITTED'`;
      const parts = [];
      if (toDate)   parts.push(`${alias}.admitted_at <= '${toDate} 23:59:59'::timestamp`);
      if (fromDate) parts.push(`(${alias}.discharged_at IS NULL OR ${alias}.discharged_at >= '${fromDate} 00:00:00'::timestamp)`);
      return parts.length ? parts.join(' AND ') : `${alias}.status = 'ADMITTED'`;
    };

    // Restrict beds to those that existed during the selected date range:
    // Only include beds created on or before the range end date.
    const bedExistsFilter = (alias = 'b') => {
      if (!toDate) return '';
      return `AND ${alias}.created_at <= '${toDate} 23:59:59'::timestamp`;
    };

    const apptDateFilter = (alias = 'ap') => {
      const parts = [];
      if (fromDate) parts.push(`${alias}.appointment_date >= '${fromDate}'::date`);
      if (toDate)   parts.push(`${alias}.appointment_date <= '${toDate}'::date`);
      return parts.length ? `AND ${parts.join(' AND ')}` : '';
    };

    const [bedsResult, apptResult, bedTypeResult] = await Promise.all([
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
               ${bedExistsFilter('b')}
         LEFT JOIN patient_admissions a
                ON a.bed_id = b.id AND ${admissionFilter('a')}
         WHERE hd.hospital_provider_id = $1
         GROUP BY d.id, d.name
         ORDER BY d.name ASC`,
        [hospitalId]
      ),
      pool.query(
        `SELECT
           d.id                   AS department_id,
           d.name                 AS department_name,
           COUNT(ap.id)::int      AS total_appointments,
           COUNT(CASE WHEN ap.status IN ('completed','served') THEN 1 END)::int AS completed,
           COUNT(CASE WHEN ap.status = 'pending' THEN 1 END)::int              AS pending
         FROM hospital_departments hd
         JOIN departments d ON d.id = hd.department_id
         LEFT JOIN appointments ap ON ap.department_id = hd.department_id
                                   AND ap.hospital_id = hd.hospital_provider_id
                                   ${apptDateFilter('ap')}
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
               ${bedExistsFilter('b')}
         LEFT JOIN patient_admissions a ON a.bed_id = b.id AND ${admissionFilter('a')}
         WHERE hd.hospital_provider_id = $1
         GROUP BY d.id, b.bed_type
         ORDER BY d.id, b.bed_type ASC`,
        [hospitalId]
      ),
    ]);

    // Merge beds + appointments by department_id
    const apptMap = {};
    for (const r of apptResult.rows) { apptMap[r.department_id] = r; }

    // Bed type breakdown per department
    const bedTypeMap = {};
    for (const r of bedTypeResult.rows) {
      if (!bedTypeMap[r.department_id]) bedTypeMap[r.department_id] = {};
      bedTypeMap[r.department_id][r.bed_type] = {
        total: r.total, occupied: r.occupied, available: r.available,
      };
    }

    const departments = bedsResult.rows.map((r) => ({
      department_id:          r.department_id,
      department_name:        r.department_name,
      total_beds:             r.total_beds,
      occupied_beds:          r.occupied_beds,
      available_beds:         r.available_beds,
      total_appointments:     apptMap[r.department_id]?.total_appointments || 0,
      completed_appointments: apptMap[r.department_id]?.completed || 0,
      pending_appointments:   apptMap[r.department_id]?.pending || 0,
      bed_type_breakdown:     bedTypeMap[r.department_id] || {},
    }));

    res.json({ hospitalId, departments, fromDate: fromDate || null, toDate: toDate || null });
  } catch (err) { next(err); }
});

// ── GET /api/beds  ─────────────────────────────────────────────────────────
// List beds for a department with live occupancy status
// ?departmentId=X&hospitalProviderId=Y
router.get('/', authMiddleware, async (req, res, next) => {
  try {
    const { departmentId, hospitalProviderId } = req.query;
    if (!departmentId || !hospitalProviderId) {
      return res.status(400).json({ error: 'departmentId and hospitalProviderId are required' });
    }
    const result = await pool.query(
      `SELECT b.*,
              a.id                AS admission_id,
              a.admission_number,
              a.patient_id,
              a.criticality,
              a.admitted_at,
              a.status            AS admission_status,
              u.first_name        AS patient_first_name,
              u.last_name         AS patient_last_name,
              u.email             AS patient_email,
              p.name              AS admitting_doctor_name
       FROM   department_beds b
       LEFT JOIN patient_admissions a ON a.bed_id = b.id AND a.status = 'ADMITTED'
       LEFT JOIN users u              ON u.user_id = a.patient_id
       LEFT JOIN providers p          ON p.id = a.admitting_provider_id
       WHERE  b.department_id        = $1
         AND  b.hospital_provider_id = $2
         AND  b.is_active = true
       ORDER BY b.bed_number`,
      [departmentId, hospitalProviderId]
    );
    res.json({
      beds:      result.rows,
      total:     result.rows.length,
      occupied:  result.rows.filter((r) => r.admission_id).length,
      available: result.rows.filter((r) => !r.admission_id).length,
    });
  } catch (err) { next(err); }
});

// ── POST /api/beds/configure  ──────────────────────────────────────────────
// Bulk upsert numbered beds for a department (hospital admin sets the bed layout)
// body: { departmentId, hospitalProviderId, beds: [{bedNumber, bedType}] }
router.post('/configure', authMiddleware, requireRole('admin', 'hospital'), async (req, res, next) => {
  try {
    const { departmentId, hospitalProviderId, beds } = req.body;
    if (!departmentId || !hospitalProviderId || !Array.isArray(beds) || beds.length === 0) {
      return res.status(400).json({ error: 'departmentId, hospitalProviderId and beds[] required' });
    }
    const upserted = [];
    for (const b of beds) {
      const bedNumber = String(b.bedNumber || b.bed_number || '').trim();
      if (!bedNumber) continue;
      const bedType = (b.bedType || b.bed_type || 'GENERAL').toUpperCase();
      const row = await pool.query(
        `INSERT INTO department_beds (department_id, hospital_provider_id, bed_number, bed_type)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (department_id, hospital_provider_id, bed_number)
         DO UPDATE SET bed_type = EXCLUDED.bed_type, is_active = true
         RETURNING *`,
        [departmentId, hospitalProviderId, bedNumber, bedType]
      );
      upserted.push(row.rows[0]);
    }
    res.status(201).json({ message: 'Beds configured', beds: upserted, count: upserted.length });
  } catch (err) { next(err); }
});

// ── GET /api/beds/admissions  ──────────────────────────────────────────────
// NOTE: Must be registered BEFORE /:bedId routes to avoid Express treating
// 'admissions' as a bedId parameter.
// ?departmentId&hospitalProviderId&status&patientId&appointmentId&patientUserId
// patientUserId: integer users.id — resolved to UUID via subquery (avoids UUID/int mismatch)
router.get('/admissions', authMiddleware, async (req, res, next) => {
  try {
    const { departmentId, hospitalProviderId, status, patientId, appointmentId, patientUserId } = req.query;
    const conds = []; const params = []; let i = 1;
    if (departmentId)       { conds.push(`a.department_id = $${i++}`);        params.push(departmentId); }
    if (hospitalProviderId) { conds.push(`a.hospital_provider_id = $${i++}`); params.push(hospitalProviderId); }
    if (status)             { conds.push(`a.status = $${i++}`);               params.push(status.toUpperCase()); }
    if (patientId)          { conds.push(`a.patient_id = $${i++}`);           params.push(patientId); }
    if (appointmentId)      { conds.push(`a.appointment_id = $${i++}`);       params.push(parseInt(appointmentId)); }
    if (patientUserId)      { conds.push(`a.patient_id = (SELECT user_id FROM users WHERE id = $${i++})`); params.push(parseInt(patientUserId)); }
    const where = conds.length ? `WHERE ${conds.join(' AND ')}` : '';
    const result = await pool.query(
      `SELECT a.*,
              b.bed_number,  b.bed_type,
              u.first_name   AS patient_first,  u.last_name AS patient_last,  u.email AS patient_email,
              p.name         AS admitting_doctor_name,
              dp.name        AS discharging_doctor_name,
              hp.name        AS hospital_name,
              d.name         AS department_name
       FROM   patient_admissions a
       JOIN   department_beds b  ON a.bed_id = b.id
       LEFT JOIN users u         ON u.user_id = a.patient_id
       LEFT JOIN providers p     ON p.id = a.admitting_provider_id
       LEFT JOIN providers dp    ON dp.id = a.discharged_by_provider_id
       LEFT JOIN providers hp    ON hp.id = a.hospital_provider_id
       LEFT JOIN departments d   ON d.id = a.department_id
       ${where}
       ORDER BY a.admitted_at DESC`,
      params
    );
    res.json({ admissions: result.rows, count: result.rows.length });
  } catch (err) { next(err); }
});

// ── POST /api/beds/admissions/:id/discharge  ───────────────────────────────
// Discharge a patient, free the bed, and write a discharge summary to medical_records
// Must be before /:bedId routes.
router.post('/admissions/:id/discharge', authMiddleware, requireRole('admin', 'hospital', 'doctor', 'department_admin'), async (req, res, next) => {
  try {
    const { id } = req.params;
    const {
      dischargedByProviderId,
      dischargeDiagnosis,
      dischargeNotes,
      dischargeMedications,
      dischargeInstructions,
      followUpDate,
    } = req.body;
    if (!dischargedByProviderId) return res.status(400).json({ error: 'dischargedByProviderId required' });

    // Fetch the admission — accept ADMITTED or already-DISCHARGED (idempotent on retry after partial failure)
    const admRes = await pool.query(
      `SELECT a.*, b.bed_number, ap.name AS admitting_doctor_name
       FROM   patient_admissions a
       JOIN   department_beds b  ON a.bed_id = b.id
       LEFT JOIN providers ap   ON ap.id = a.admitting_provider_id
       WHERE  a.id = $1 AND a.status IN ('ADMITTED','DISCHARGED')`,
      [id]
    );
    if (!admRes.rows[0]) return res.status(404).json({ error: 'Admission not found' });
    const adm = admRes.rows[0];

    // Update admission → DISCHARGED (skip if already discharged — idempotent retry)
    let discharged = adm;
    if (adm.status === 'ADMITTED') {
      const updRes = await pool.query(
        `UPDATE patient_admissions SET
           status                    = 'DISCHARGED',
           discharged_at             = NOW(),
           discharged_by_provider_id = $1,
           discharge_diagnosis       = $2,
           discharge_notes           = $3,
           discharge_medications     = $4,
           discharge_instructions    = $5,
           follow_up_date            = $6,
           updated_at                = NOW()
         WHERE id = $7 RETURNING *`,
        [
          dischargedByProviderId,
          dischargeDiagnosis    || null,
          dischargeNotes        || null,
          dischargeMedications  ? JSON.stringify(dischargeMedications) : null,
          dischargeInstructions || null,
          followUpDate          || null,
          id,
        ]
      );
      discharged = updRes.rows[0];
    }

    // Fetch discharging doctor name for the summary
    const docRes = await pool.query(`SELECT name FROM providers WHERE id = $1`, [dischargedByProviderId]);
    const doctorName = docRes.rows[0]?.name || 'Unknown';

    // Build the discharge summary text
    const summaryLines = [
      `DISCHARGE SUMMARY`,
      `Admission No: ${adm.admission_number}`,
      `Bed No: ${adm.bed_number}`,
      `Admitted By: ${adm.admitting_doctor_name || 'N/A'}`,
      `Discharged By: ${doctorName}`,
      `Criticality: ${adm.criticality}`,
      dischargeDiagnosis    ? `Diagnosis: ${dischargeDiagnosis}` : null,
      dischargeNotes        ? `Notes: ${dischargeNotes}` : null,
      dischargeInstructions ? `Instructions: ${dischargeInstructions}` : null,
      followUpDate          ? `Follow-up Date: ${followUpDate}` : null,
    ].filter(Boolean).join('\n');

    // Insert discharge summary into medical_records (shared PostgreSQL instance).
    // patient_admissions.patient_id is a UUID; medical_records.patient_id is INTEGER (users.id).
    // Resolve via subquery. provider_id is the correct column name (doctor_id doesn't exist).
    await pool.query(
      `INSERT INTO medical_records
         (patient_id, provider_id, record_type, title, description, diagnosis, medications,
          visit_date, is_sensitive, ai_suggested)
       VALUES (
         (SELECT id FROM users WHERE user_id = $1),
         $2, 'DISCHARGE_SUMMARY', $3, $4, $5, $6, CURRENT_DATE, false, NULL
       )`,
      [
        adm.patient_id,
        dischargedByProviderId,
        `Discharge Summary – ${adm.admission_number}`,
        summaryLines,
        dischargeDiagnosis || null,
        dischargeMedications ? JSON.stringify(dischargeMedications) : null,
      ]
    );

    // Update linked appointment status → discharged
    if (adm.appointment_id) {
      await pool.query(
        `UPDATE appointments SET status = 'discharged', updated_at = NOW() WHERE id = $1`,
        [adm.appointment_id]
      ).catch(() => {});
    } else {
      // Auto-find the admitted appointment for this patient
      await pool.query(
        `UPDATE appointments SET status = 'discharged', updated_at = NOW()
         WHERE id = (
           SELECT a.id FROM appointments a
           JOIN   users u ON u.id = a.patient_id
           WHERE  u.user_id = $1
             AND  a.status = 'admitted'
           ORDER BY a.appointment_date DESC
           LIMIT 1
         )`,
        [adm.patient_id]
      ).catch(() => {});
    }

    res.json({ message: 'Patient discharged successfully', admission: discharged });
  } catch (err) { next(err); }
});

// ── POST /api/beds/:bedId/admit  ────────────────────────────────────────────
// Admit a patient to a free bed
// body: { patientId (UUID), admittingProviderId, criticality, appointmentId? }
router.post('/:bedId/admit', authMiddleware, requireRole('admin', 'hospital', 'doctor', 'department_admin'), async (req, res, next) => {
  try {
    const { bedId } = req.params;
    const { patientId, admittingProviderId, appointmentId, criticality } = req.body;
    if (!patientId || !admittingProviderId) {
      return res.status(400).json({ error: 'patientId and admittingProviderId are required' });
    }

    // Verify bed exists and is free
    const bedCheck = await pool.query(
      `SELECT b.*, a.id AS occupied_admission_id
       FROM   department_beds b
       LEFT JOIN patient_admissions a ON a.bed_id = b.id AND a.status = 'ADMITTED'
       WHERE  b.id = $1 AND b.is_active = true`,
      [bedId]
    );
    if (!bedCheck.rows[0])                      return res.status(404).json({ error: 'Bed not found or inactive' });
    if (bedCheck.rows[0].occupied_admission_id) return res.status(409).json({ error: 'Bed is already occupied' });
    const bed = bedCheck.rows[0];

    // Sequential admission number per calendar year
    const seqRes = await pool.query(
      `SELECT COUNT(*) AS cnt FROM patient_admissions
       WHERE EXTRACT(YEAR FROM created_at) = EXTRACT(YEAR FROM NOW())`
    );
    const admissionNumber = `ADM-${new Date().getFullYear()}-${String(Number(seqRes.rows[0].cnt) + 1).padStart(4, '0')}`;

    const result = await pool.query(
      `INSERT INTO patient_admissions
         (admission_number, patient_id, bed_id, department_id, hospital_provider_id,
          admitting_provider_id, appointment_id, criticality, status, admitted_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'ADMITTED', NOW()) RETURNING *`,
      [admissionNumber, patientId, bedId, bed.department_id, bed.hospital_provider_id,
       admittingProviderId, appointmentId || null, (criticality || 'MEDIUM').toUpperCase()]
    );

    // Update linked appointment status → admitted
    // If appointmentId provided use it directly; otherwise auto-find by patient UUID
    if (appointmentId) {
      await pool.query(
        `UPDATE appointments SET status = 'admitted', updated_at = NOW() WHERE id = $1`,
        [appointmentId]
      ).catch(() => {});
    } else {
      // Auto-find the patient's most recent scheduled appointment (any department)
      const autoFind = await pool.query(
        `SELECT a.id FROM appointments a
         JOIN   users u ON u.id = a.patient_id
         WHERE  u.user_id = $1
           AND  a.status IN ('scheduled', 'pending', 'confirmed')
         ORDER BY a.appointment_date DESC
         LIMIT 1`,
        [patientId]
      ).catch(() => null);
      if (autoFind && autoFind.rows[0]) {
        const autoApptId = autoFind.rows[0].id;
        await pool.query(
          `UPDATE appointments SET status = 'admitted', updated_at = NOW() WHERE id = $1`,
          [autoApptId]
        ).catch(() => {});
        // Also backfill appointment_id into the admission record
        await pool.query(
          `UPDATE patient_admissions SET appointment_id = $1 WHERE id = $2`,
          [autoApptId, result.rows[0].id]
        ).catch(() => {});
      }
    }

    res.status(201).json({ message: 'Patient admitted', admission: result.rows[0] });
  } catch (err) { next(err); }
});

// ── DELETE /api/beds/:bedId  ────────────────────────────────────────────────
// Deactivate an empty bed (cannot remove occupied beds)
router.delete('/:bedId', authMiddleware, requireRole('admin', 'hospital'), async (req, res, next) => {
  try {
    const { bedId } = req.params;
    const occupied = await pool.query(
      `SELECT id FROM patient_admissions WHERE bed_id = $1 AND status = 'ADMITTED' LIMIT 1`, [bedId]
    );
    if (occupied.rows[0]) return res.status(409).json({ error: 'Cannot remove an occupied bed' });
    await pool.query(`UPDATE department_beds SET is_active = false WHERE id = $1`, [bedId]);
    res.json({ message: 'Bed deactivated' });
  } catch (err) { next(err); }
});

// ── GET /api/beds/snapshots/:hospitalId  ──────────────────────────────────
// Returns daily bed snapshots from MongoDB for a date range.
// ?fromDate=YYYY-MM-DD&toDate=YYYY-MM-DD  (both optional)
// Response: { hospitalId, snapshots: [{ snapshot_date, snapshot_ts, departments[] }], fromDate, toDate }
router.get('/snapshots/:hospitalId', authMiddleware, requireRole('admin', 'hospital'), async (req, res, next) => {
  try {
    const { hospitalId } = req.params;
    const { fromDate, toDate } = req.query;

    // Hospital users may only query their own data
    if (req.user.role === 'hospital') {
      const ownerCheck = await pool.query(
        `SELECT id FROM providers WHERE LOWER(email) = LOWER($1) AND type = 'hospital' LIMIT 1`,
        [req.user.email]
      );
      const ownId = ownerCheck.rows[0]?.id;
      if (!ownId || String(ownId) !== String(hospitalId)) {
        return res.status(403).json({ error: 'Access denied: you can only view your own hospital data' });
      }
    }

    // Ensure today's snapshot exists (fire-and-forget, non-blocking)
    captureHospitalSnapshot(hospitalId).catch((err) =>
      console.error(`[beds/snapshots] Background snapshot failed for hospital ${hospitalId}:`, err.message)
    );

    const col = getCollection('bed_daily_snapshots');
    if (!col) return res.status(503).json({ error: 'MongoDB not connected' });

    // Build date filter
    const filter = { hospital_provider_id: Number(hospitalId) };
    if (fromDate || toDate) {
      filter.snapshot_date = {};
      if (fromDate) filter.snapshot_date.$gte = fromDate;
      if (toDate)   filter.snapshot_date.$lte = toDate;
    }

    const docs = await col
      .find(filter, { projection: { _id: 0, hospital_provider_id: 0 } })
      .sort({ snapshot_date: 1 })
      .toArray();

    res.json({
      hospitalId: Number(hospitalId),
      snapshots: docs,
      fromDate: fromDate || null,
      toDate:   toDate   || null,
    });
  } catch (err) { next(err); }
});

// ── GET /api/beds/queue/:hospitalId  ─────────────────────────────────────
// Real-time bed queue: admitted patients grouped by department (sorted by
// criticality) + recent discharges from the last 24 hours.
router.get('/queue/:hospitalId', authMiddleware, requireRole('admin', 'hospital'), async (req, res, next) => {
  try {
    const { hospitalId } = req.params;

    if (req.user.role === 'hospital') {
      const ownerCheck = await pool.query(
        `SELECT id FROM providers WHERE LOWER(email) = LOWER($1) AND type = 'hospital' LIMIT 1`,
        [req.user.email]
      );
      const ownId = ownerCheck.rows[0]?.id;
      if (!ownId || String(ownId) !== String(hospitalId)) {
        return res.status(403).json({ error: 'Access denied' });
      }
    }

    const [admittedRes, dischargesRes] = await Promise.all([
      pool.query(
        `SELECT
           a.id, a.admission_number, a.criticality, a.status, a.admitted_at,
           b.id AS bed_id, b.bed_number, b.bed_type,
           d.id AS department_id, d.name AS department_name,
           TRIM(CONCAT(u.first_name, ' ', u.last_name)) AS patient_name,
           u.email                                       AS patient_email,
           p.name                                        AS admitting_doctor_name,
           ap.status                                     AS appointment_status
         FROM patient_admissions a
         JOIN department_beds b  ON b.id = a.bed_id
         JOIN departments d      ON d.id = a.department_id
         LEFT JOIN users u       ON u.user_id = a.patient_id
         LEFT JOIN providers p   ON p.id = a.admitting_provider_id
         LEFT JOIN appointments ap ON ap.id = a.appointment_id
         WHERE a.hospital_provider_id = $1
           AND a.status = 'ADMITTED'
         ORDER BY
           CASE a.criticality WHEN 'CRITICAL' THEN 1 WHEN 'HIGH' THEN 2 WHEN 'MEDIUM' THEN 3 ELSE 4 END,
           a.admitted_at ASC`,
        [hospitalId]
      ),
      pool.query(
        `SELECT
           a.id, a.admission_number, a.criticality, a.status,
           a.admitted_at, a.discharged_at, a.discharge_diagnosis,
           b.bed_number, b.bed_type,
           d.id AS department_id, d.name AS department_name,
           TRIM(CONCAT(u.first_name, ' ', u.last_name)) AS patient_name,
           p.name  AS admitting_doctor_name,
           dp.name AS discharging_doctor_name
         FROM patient_admissions a
         JOIN department_beds b  ON b.id = a.bed_id
         JOIN departments d      ON d.id = a.department_id
         LEFT JOIN users u       ON u.user_id = a.patient_id
         LEFT JOIN providers p   ON p.id = a.admitting_provider_id
         LEFT JOIN providers dp  ON dp.id = a.discharged_by_provider_id
         WHERE a.hospital_provider_id = $1
           AND a.status = 'DISCHARGED'
           AND a.discharged_at >= NOW() - INTERVAL '24 hours'
         ORDER BY a.discharged_at DESC
         LIMIT 30`,
        [hospitalId]
      ),
    ]);

    // Group admitted patients by department, sorted by worst criticality first
    const deptMap = new Map();
    for (const r of admittedRes.rows) {
      if (!deptMap.has(r.department_id)) {
        deptMap.set(r.department_id, { department_id: r.department_id, department_name: r.department_name, admitted: [] });
      }
      deptMap.get(r.department_id).admitted.push(r);
    }
    const critScore = (dept) => dept.admitted.reduce((s, p) => {
      if (p.criticality === 'CRITICAL') return s + 10;
      if (p.criticality === 'HIGH')     return s + 5;
      if (p.criticality === 'MEDIUM')   return s + 2;
      return s + 1;
    }, 0);
    const departments = [...deptMap.values()].sort((a, b) => critScore(b) - critScore(a));

    // Criticality summary counts
    const summary = { CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0 };
    for (const r of admittedRes.rows) { summary[r.criticality] = (summary[r.criticality] || 0) + 1; }

    res.json({
      hospitalId:       Number(hospitalId),
      totalAdmitted:    admittedRes.rows.length,
      summary,
      departments,
      recentDischarges: dischargesRes.rows,
      fetchedAt:        new Date().toISOString(),
    });
  } catch (err) { next(err); }
});

module.exports = router;
