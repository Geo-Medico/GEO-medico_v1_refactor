const express = require('express');
const { body, validationResult } = require('express-validator');
const { pool } = require('../config/database');
const { getCollection } = require('../config/mongo');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');

const router = express.Router();

// ---------------------------------------------------------------------------
// POST /api/nurses/validate-registration
// Public: validate Indian Nursing Council registration number format + uniqueness
// ---------------------------------------------------------------------------
router.post('/validate-registration', async (req, res) => {
  const { registrationNumber } = req.body;
  if (!registrationNumber || !registrationNumber.trim()) {
    return res.status(400).json({ valid: false, message: 'Registration number is required' });
  }

  const trimmed = registrationNumber.trim().toUpperCase();

  // Accept common Indian nursing council formats:
  //   MH/2020/12345   (STATE/YEAR/NUMBER)
  //   KAR-123456      (STATE-NUMBER)
  //   INC/2019/ABC123
  //   12345/19        (NUMBER/YY)
  //   APNC12345       (COUNCIL+NUMBER, no separator)
  //   Catch-all: 5–20 alphanumeric with optional / or -
  const patterns = [
    /^[A-Z]{2,5}\/\d{4}\/[A-Z0-9]{3,10}$/,
    /^[A-Z]{2,5}-[A-Z0-9]{4,12}$/,
    /^INC\/\d{4}\/[A-Z0-9]{3,12}$/,
    /^\d{5,10}\/\d{2,4}$/,
    /^[A-Z]{2,6}\d{4,10}$/,
    /^[A-Z0-9]{5,20}$/,
  ];

  const formatOk = patterns.some((p) => p.test(trimmed));
  if (!formatOk) {
    return res.json({
      valid: false,
      message: 'Invalid format. Expected e.g. MH/2020/12345 or KAR-123456',
    });
  }

  // Check uniqueness in DB
  try {
    const result = await pool.query(
      'SELECT nurse_id FROM nurses WHERE registration_number = $1',
      [trimmed]
    );
    if (result.rows.length > 0) {
      return res.json({ valid: false, message: 'Registration number already registered in this system' });
    }
    return res.json({ valid: true, message: 'Valid registration number' });
  } catch (_err) {
    // DB unavailable — return format-only result
    return res.json({ valid: true, message: 'Valid registration number format' });
  }
});

// ---------------------------------------------------------------------------
// GET /api/nurses  — list nurses (admin: all; hospital: their own nurses)
// ---------------------------------------------------------------------------
router.get('/', authMiddleware, roleMiddleware('admin', 'hospital'), async (req, res, next) => {
  try {
    const { is_active, hospitalProviderId, limit = 100, offset = 0 } = req.query;
    const conditions = [];
    const params = [];
    let i = 1;

    // hospital role must query by their own hospitalProviderId
    // Include nurses already linked to this hospital OR unlinked nurses (available pool)
    if (req.user.role === 'hospital') {
      if (!hospitalProviderId) return res.json({ nurses: [], count: 0 });
      conditions.push(`(n.hospital_provider_id = $${i} OR n.hospital_provider_id IS NULL)`);
      params.push(parseInt(hospitalProviderId));
      i++;
    } else if (hospitalProviderId) {
      // admin can optionally filter by hospital
      conditions.push(`n.hospital_provider_id = $${i++}`);
      params.push(parseInt(hospitalProviderId));
    }

    if (is_active !== undefined) {
      conditions.push(`n.is_active = $${i++}`);
      params.push(is_active === 'true');
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    params.push(parseInt(limit), parseInt(offset));

    const result = await pool.query(
      `SELECT n.*, u.id AS user_int_id, u.first_name, u.last_name, u.email, u.phone AS user_phone, u.is_active AS user_active
       FROM nurses n
       JOIN users u ON n.user_id = u.user_id
       ${where}
       ORDER BY u.first_name, u.last_name
       LIMIT $${i} OFFSET $${i + 1}`,
      params
    );
    res.json({ nurses: result.rows, count: result.rows.length });
  } catch (error) {
    next(error);
  }
});

// ---------------------------------------------------------------------------
// GET /api/nurses/me  — own profile (nurse role)
// ---------------------------------------------------------------------------
router.get('/me', authMiddleware, roleMiddleware('nurse'), async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT n.*, u.first_name, u.last_name, u.email, u.phone AS user_phone
       FROM nurses n
       JOIN users u ON n.user_id = u.user_id
       WHERE u.id = $1`,
      [req.user.userId]
    );
    if (!result.rows[0]) return res.status(404).json({ error: 'Nurse profile not found' });
    res.json({ nurse: result.rows[0] });
  } catch (error) {
    next(error);
  }
});

// ---------------------------------------------------------------------------
// GET /api/nurses/me/caseload — full dashboard payload for logged-in nurse
// ---------------------------------------------------------------------------
router.get('/me/caseload', authMiddleware, roleMiddleware('nurse'), async (req, res, next) => {
  try {
    // Resolve nurse_id from the JWT integer userId
    const nurseRes = await pool.query(
      `SELECT n.nurse_id FROM nurses n JOIN users u ON n.user_id = u.user_id WHERE u.id = $1`,
      [req.user.userId]
    );
    if (!nurseRes.rows[0]) return res.status(404).json({ error: 'Nurse profile not found' });
    const nurseId = nurseRes.rows[0].nurse_id;

    const [assignments, tasks, shifts, performance] = await Promise.all([
      pool.query(
        `SELECT npa.*, p.first_name, p.last_name, p.gender, p.blood_group
         FROM nurse_patient_assignments npa
         JOIN patients p ON npa.patient_id = p.patient_id
         WHERE npa.nurse_id = $1 AND npa.is_active = true
         ORDER BY npa.assigned_at DESC LIMIT 20`,
        [nurseId]
      ),
      pool.query(
        `SELECT nt.*, p.first_name AS patient_first, p.last_name AS patient_last
         FROM nurse_tasks nt
         LEFT JOIN patients p ON nt.patient_id = p.patient_id
         WHERE nt.nurse_id = $1 AND nt.status IN ('PENDING','IN_PROGRESS','OVERDUE')
         ORDER BY
           CASE nt.priority WHEN 'URGENT' THEN 1 WHEN 'HIGH' THEN 2 WHEN 'MEDIUM' THEN 3 ELSE 4 END,
           nt.due_at ASC NULLS LAST
         LIMIT 30`,
        [nurseId]
      ),
      pool.query(
        `SELECT ns.* FROM nurse_shifts ns
         WHERE ns.nurse_id = $1 AND ns.shift_date >= CURRENT_DATE
         ORDER BY ns.shift_date, ns.start_time LIMIT 7`,
        [nurseId]
      ),
      pool.query(
        `SELECT overall_rating, patient_care_rating, tasks_completed, tasks_on_time,
                patient_satisfaction_score, evaluation_period_start, evaluation_period_end
         FROM nurse_performance
         WHERE nurse_id = $1
         ORDER BY evaluation_period_end DESC LIMIT 1`,
        [nurseId]
      ),
    ]);

    res.json({
      nurseId,
      assignments: assignments.rows,
      tasks: tasks.rows,
      upcoming_shifts: shifts.rows,
      latest_performance: performance.rows[0] || null,
    });
  } catch (error) {
    next(error);
  }
});

// ---------------------------------------------------------------------------
// GET /api/nurses/:id  — get nurse by nurse_id
// ---------------------------------------------------------------------------
router.get('/:id', authMiddleware, async (req, res, next) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      `SELECT n.*, u.first_name, u.last_name, u.email, u.phone AS user_phone
       FROM nurses n
       JOIN users u ON n.user_id = u.user_id
       WHERE n.nurse_id = $1`,
      [id]
    );
    if (!result.rows[0]) return res.status(404).json({ error: 'Nurse not found' });

    // Allow admin or own nurse to view
    if (req.user.role !== 'admin') {
      const userRes = await pool.query('SELECT user_id FROM users WHERE id = $1', [req.user.userId]);
      if (userRes.rows[0]?.user_id !== result.rows[0].user_id) {
        return res.status(403).json({ error: 'Access denied' });
      }
    }
    res.json({ nurse: result.rows[0] });
  } catch (error) {
    next(error);
  }
});

// ---------------------------------------------------------------------------
// PUT /api/nurses/:id  — update nurse profile
//   Admin: all fields including registration_number, is_verified, license_verified
//   Nurse (own): profile/availability fields only
// ---------------------------------------------------------------------------
router.put('/:id', authMiddleware, async (req, res, next) => {
  try {
    const { id } = req.params;

    // Verify ownership/access
    if (req.user.role !== 'admin' && req.user.role !== 'hospital') {
      const check = await pool.query(
        `SELECT nurse_id FROM nurses n JOIN users u ON n.user_id = u.user_id
         WHERE n.nurse_id = $1 AND u.id = $2`,
        [id, req.user.userId]
      );
      if (!check.rows[0]) return res.status(403).json({ error: 'Access denied' });
    }

    // hospital role can only update nurses associated with their hospital
    if (req.user.role === 'hospital') {
      const { hospitalProviderId } = req.body;
      if (!hospitalProviderId) return res.status(400).json({ error: 'hospitalProviderId required for hospital role' });
      const check = await pool.query(
        `SELECT nurse_id FROM nurses WHERE nurse_id = $1
         AND (hospital_provider_id = $2 OR hospital_provider_id IS NULL)`,
        [id, parseInt(hospitalProviderId)]
      );
      if (!check.rows[0]) return res.status(403).json({ error: 'Access denied' });
    }

    const {
      registrationNumber, nursingCouncilRegistration, qualification, specialization,
      experienceYears, licenseNumber, licenseIssuingAuthority, licenseValidFrom, licenseValidUntil,
      licenseVerified, employmentType, skills, certifications, languages,
      availableForTelehealth, availableForHomeVisits, serviceRadiusKm,
      preferredShift, maxHoursPerWeek, isActive, availabilityStatus, isVerified,
      departmentId, hospitalProviderId, workSchedule,
    } = req.body;

    const updateFields = [];
    const values = [];
    let i = 1;

    const addField = (col, val) => {
      if (val !== undefined) {
        updateFields.push(`${col} = $${i++}`);
        values.push(val);
      }
    };

    addField('qualification', qualification);
    addField('specialization', specialization);
    addField('nursing_council_registration', nursingCouncilRegistration);
    addField('experience_years', experienceYears !== undefined ? parseInt(experienceYears) : undefined);
    addField('license_number', licenseNumber);
    addField('license_issuing_authority', licenseIssuingAuthority);
    addField('license_valid_from', licenseValidFrom || null);
    addField('license_valid_until', licenseValidUntil || null);
    addField('employment_type', employmentType);
    addField('preferred_shift', preferredShift);
    addField('max_hours_per_week', maxHoursPerWeek !== undefined ? parseInt(maxHoursPerWeek) : undefined);
    addField('available_for_telehealth', availableForTelehealth);
    addField('available_for_home_visits', availableForHomeVisits);
    addField('service_radius_km', serviceRadiusKm !== undefined ? parseInt(serviceRadiusKm) : undefined);
    addField('availability_status', availabilityStatus);
    if (skills !== undefined) addField('skills', JSON.stringify(skills));
    if (certifications !== undefined) addField('certifications', JSON.stringify(certifications));
    if (languages !== undefined) addField('languages', JSON.stringify(languages));

    // Department + hospital assignment (admin or hospital role)
    if (req.user.role === 'admin' || req.user.role === 'hospital') {
      if (departmentId !== undefined) addField('department_id', departmentId ? parseInt(departmentId) : null);
      if (hospitalProviderId !== undefined) addField('hospital_provider_id', hospitalProviderId ? parseInt(hospitalProviderId) : null);
      if (workSchedule !== undefined) addField('work_schedule', workSchedule ? JSON.stringify(workSchedule) : null);
    }

    // Admin-only privileged fields
    if (req.user.role === 'admin') {
      addField('registration_number', registrationNumber);
      addField('license_verified', licenseVerified);
      addField('is_verified', isVerified);
      addField('is_active', isActive);
    }

    if (updateFields.length === 0) return res.status(400).json({ error: 'No fields to update' });

    updateFields.push(`updated_at = NOW()`);
    values.push(id);

    const result = await pool.query(
      `UPDATE nurses SET ${updateFields.join(', ')} WHERE nurse_id = $${i} RETURNING *`,
      values
    );
    if (!result.rows[0]) return res.status(404).json({ error: 'Nurse not found' });

    // Sync department assignment to MongoDB user document
    if (departmentId !== undefined) {
      try {
        const col = getCollection('users');
        if (col) {
          const nurseRow = result.rows[0];
          const userRes = await pool.query('SELECT id FROM users WHERE user_id = $1', [nurseRow.user_id]);
          if (userRes.rows[0]) {
            await col.updateOne(
              { _id: Number(userRes.rows[0].id) },
              { $set: { department_id: nurseRow.department_id } },
              { upsert: false }
            );
          }
        }
      } catch (mongoErr) {
        console.error('[nurses] MongoDB dept sync error:', mongoErr.message);
      }
    }

    res.json({ message: 'Nurse profile updated', nurse: result.rows[0] });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
