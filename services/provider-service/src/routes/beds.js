const express = require('express');
const { pool } = require('../config/database');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// Inline role guard (provider-service auth middleware doesn't expose roleMiddleware)
const requireRole = (...roles) => (req, res, next) => {
  if (!req.user) return res.status(401).json({ error: 'Authentication required' });
  if (!roles.includes(req.user.role)) return res.status(403).json({ error: 'Insufficient permissions' });
  return next();
};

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
              dp.name        AS discharging_doctor_name
       FROM   patient_admissions a
       JOIN   department_beds b  ON a.bed_id = b.id
       LEFT JOIN users u         ON u.user_id = a.patient_id
       LEFT JOIN providers p     ON p.id = a.admitting_provider_id
       LEFT JOIN providers dp    ON dp.id = a.discharged_by_provider_id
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

module.exports = router;
