const express = require('express');
const { pool } = require('../config/database');
const ProviderModel = require('../models/Provider');
const { departmentAuth } = require('../middleware/departmentAuth');

const router = express.Router();

router.get('/:departmentId', departmentAuth, async (req, res) => {
  try {
    // Always use the JWT's departmentId — it's cryptographically verified.
    // The URL param may be stale (e.g. cached from a different dept session).
    const deptIdInt = parseInt(req.departmentAuth?.departmentId, 10);
    if (!deptIdInt) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    // Run all three queries in parallel for speed
    const [providersResult, bedsResult, apptResult] = await Promise.all([
      // Doctors/providers in this department
      ProviderModel.list({ departmentId: deptIdInt }),

      // Bed counts: total, occupied (ADMITTED), available
      pool.query(
        `SELECT
           COUNT(*)                                                        AS total,
           COUNT(a.id) FILTER (WHERE a.status = 'ADMITTED')               AS occupied,
           COUNT(*) FILTER (WHERE a.id IS NULL OR a.status != 'ADMITTED') AS available
         FROM department_beds b
         LEFT JOIN patient_admissions a ON a.bed_id = b.id AND a.status = 'ADMITTED'
         WHERE b.department_id = $1 AND b.is_active = true`,
        [deptIdInt]
      ),

      // Today's appointment count for this department
      pool.query(
        `SELECT COUNT(*) AS total,
                COUNT(*) FILTER (WHERE status IN ('scheduled','confirmed','in_progress'))  AS active,
                COUNT(*) FILTER (WHERE status = 'completed')                               AS completed,
                COUNT(*) FILTER (WHERE status = 'discharged')                              AS discharged
         FROM appointments
         WHERE department_id = $1
           AND appointment_date = CURRENT_DATE`,
        [deptIdInt]
      ),
    ]);

    const providers  = providersResult;
    const bedRow     = bedsResult.rows[0]  || {};
    const apptRow    = apptResult.rows[0]  || {};

    res.json({
      departmentId: deptIdInt,
      doctors:      providers.filter((p) => p.type === 'doctor').length,
      // Beds
      bedsTotal:    parseInt(bedRow.total    || 0, 10),
      bedsOccupied: parseInt(bedRow.occupied || 0, 10),
      bedsAvailable:parseInt(bedRow.available|| 0, 10),
      beds:         parseInt(bedRow.total    || 0, 10), // legacy field kept for compat
      // Appointments (today)
      appointments:         parseInt(apptRow.total     || 0, 10),
      appointmentsActive:   parseInt(apptRow.active    || 0, 10),
      appointmentsCompleted:parseInt(apptRow.completed || 0, 10),
      appointmentsDischarged:parseInt(apptRow.discharged|| 0, 10),
    });
  } catch (err) {
    console.error('Department dashboard failed', err);
    res.status(500).json({ error: 'Failed to load department dashboard' });
  }
});

module.exports = router;
