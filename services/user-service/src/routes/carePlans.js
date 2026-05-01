const express = require('express');
const router  = express.Router();
const { pool } = require('../config/database');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');

// ─────────────────────────────────────────────────────────────────────────────
// IMPORTANT: specific routes must come before parameterised /:id routes
// ─────────────────────────────────────────────────────────────────────────────

// GET /api/care-plans/admin/all  — admin sees all plans (inc. drafts)
router.get('/admin/all', authMiddleware, roleMiddleware('admin'), async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT cp.*,
             u.first_name || ' ' || u.last_name AS created_by_name,
             COUNT(DISTINCT cpp.id)  FILTER (WHERE cpp.is_active)        AS provider_count,
             COUNT(DISTINCT cpe.id)                                       AS enrollment_count,
             COUNT(DISTINCT cpe.id)  FILTER (WHERE cpe.status = 'pending') AS pending_count
      FROM care_plans cp
      LEFT JOIN users u ON u.id = cp.created_by
      LEFT JOIN care_plan_providers  cpp ON cpp.care_plan_id = cp.id
      LEFT JOIN care_plan_enrollments cpe ON cpe.care_plan_id = cp.id
      GROUP BY cp.id, u.first_name, u.last_name
      ORDER BY cp.created_at DESC
    `);
    res.json(rows);
  } catch (err) {
    console.error('[carePlans] GET /admin/all:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/care-plans/admin/summary
router.get('/admin/summary', authMiddleware, roleMiddleware('admin'), async (req, res) => {
  try {
    const [plans, enrollments, providerCount, trends, patientCount, providerTypes, plansByType] = await Promise.all([
      pool.query(`
        SELECT
          COUNT(*)                                   AS total,
          COUNT(*) FILTER (WHERE is_published)       AS published
        FROM care_plans
      `),
      pool.query(`
        SELECT
          COUNT(*)                                        AS total,
          COUNT(*) FILTER (WHERE status = 'pending')     AS pending,
          COUNT(*) FILTER (WHERE status = 'approved'
                              OR  status = 'active')     AS approved
        FROM care_plan_enrollments
      `),
      pool.query(`
        SELECT COUNT(DISTINCT provider_ref_id) AS total
        FROM care_plan_providers WHERE is_active = TRUE
      `),
      pool.query(`
        SELECT DATE(enrolled_at) AS date, COUNT(*) AS count
        FROM care_plan_enrollments
        WHERE enrolled_at >= NOW() - INTERVAL '30 days'
        GROUP BY DATE(enrolled_at)
        ORDER BY date
      `),
      pool.query(`SELECT COUNT(*) AS total FROM users WHERE role = 'patient'`),
      pool.query(`
        SELECT type, COUNT(*) AS count
        FROM providers
        WHERE is_active = TRUE
          AND type IN ('doctor','lab','pharma','ambulance','therapist')
        GROUP BY type ORDER BY count DESC
      `),
      pool.query(`
        SELECT care_type, COUNT(*) AS count FROM care_plans
        GROUP BY care_type ORDER BY count DESC
      `),
    ]);
    res.json({
      plans:        plans.rows[0],
      enrollments:  enrollments.rows[0],
      providers:    providerCount.rows[0],
      trends:       trends.rows,
      patients:     patientCount.rows[0],
      providerTypes: providerTypes.rows,
      plansByType:   plansByType.rows,
    });
  } catch (err) {
    console.error('[carePlans] GET /admin/summary:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/care-plans/admin/enrollments — all enrollments
router.get('/admin/enrollments', authMiddleware, roleMiddleware('admin'), async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT cpe.*,
             cp.name AS plan_name, cp.tier, cp.care_type,
             u.first_name, u.last_name, u.email, u.phone
      FROM care_plan_enrollments cpe
      JOIN care_plans cp ON cp.id = cpe.care_plan_id
      JOIN users      u  ON u.id  = cpe.patient_id
      ORDER BY cpe.enrolled_at DESC
    `);
    res.json(rows);
  } catch (err) {
    console.error('[carePlans] GET /admin/enrollments:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/care-plans/admin/appointments — all appointments for care-plan patients, filtered to active providers only
router.get('/admin/appointments', authMiddleware, roleMiddleware('admin'), async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT DISTINCT
        a.id,
        a.appointment_date                              AS scheduled_at,
        a.status,
        a.notes,
        u.first_name || ' ' || u.last_name             AS patient_name,
        u.email                                        AS patient_email,
        cp.name                                        AS plan_name,
        COALESCE(p.name, a.doctor_name)                AS doctor_name,
        cpp.provider_type
      FROM appointments a
      JOIN care_plan_enrollments cpe ON cpe.patient_id = a.patient_id
      JOIN care_plan_providers cpp   ON cpp.care_plan_id = cpe.care_plan_id
        AND cpp.provider_ref_id = a.doctor_id AND cpp.is_active = TRUE
      JOIN care_plans cp ON cp.id = cpe.care_plan_id
      JOIN users u       ON u.id  = a.patient_id
      LEFT JOIN providers p ON p.id = a.doctor_id
      ORDER BY a.appointment_date DESC
      LIMIT 500
    `);
    res.json(rows);
  } catch (err) {
    console.error('[carePlans] GET /admin/appointments:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/care-plans/admin/records — all medical records for care-plan patients, filtered to active providers only
router.get('/admin/records', authMiddleware, roleMiddleware('admin'), async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT DISTINCT
        mr.id,
        mr.title,
        mr.record_type,
        mr.diagnosis,
        mr.medications,
        mr.created_at,
        u.first_name || ' ' || u.last_name             AS patient_name,
        u.email                                        AS patient_email,
        cp.name                                        AS plan_name,
        cp.tier,
        COALESCE(p.name, '')                           AS doctor_name,
        cpp.provider_type
      FROM medical_records mr
      JOIN care_plan_enrollments cpe ON cpe.patient_id = mr.patient_id
      JOIN care_plan_providers cpp   ON cpp.care_plan_id = cpe.care_plan_id
        AND cpp.provider_ref_id = mr.doctor_id AND cpp.is_active = TRUE
      JOIN care_plans cp ON cp.id = cpe.care_plan_id
      JOIN users u       ON u.id  = mr.patient_id
      LEFT JOIN providers p ON p.id = mr.doctor_id
      ORDER BY mr.created_at DESC
      LIMIT 500
    `);
    res.json(rows);
  } catch (err) {
    console.error('[carePlans] GET /admin/records:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/care-plans/admin/providers-list — only providers associated with any active care plan
router.get('/admin/providers-list', authMiddleware, roleMiddleware('admin'), async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT
        cpp.id,
        cpp.provider_ref_id,
        cpp.provider_name                              AS name,
        cpp.provider_type                              AS type,
        cpp.role,
        cpp.price,
        cp.id                                          AS plan_id,
        cp.name                                        AS plan_name,
        p.email,
        p.phone,
        p.city,
        p.is_verified
      FROM care_plan_providers cpp
      JOIN care_plans cp ON cp.id = cpp.care_plan_id
      LEFT JOIN providers p ON p.id = cpp.provider_ref_id
      WHERE cpp.is_active = TRUE
      ORDER BY cpp.provider_type, cpp.provider_name
    `);
    res.json(rows);
  } catch (err) {
    console.error('[carePlans] GET /admin/providers-list:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/care-plans/enrollments/:enrollmentId — admin approve / reject
router.put('/enrollments/:enrollmentId', authMiddleware, roleMiddleware('admin'), async (req, res) => {
  const { status, notes } = req.body;
  const VALID = ['pending', 'approved', 'rejected', 'active', 'cancelled'];
  if (!VALID.includes(status)) return res.status(400).json({ error: 'Invalid status' });
  try {
    const { rows } = await pool.query(`
      UPDATE care_plan_enrollments
      SET status=$1, notes=COALESCE($2, notes), updated_at=NOW()
      WHERE id=$3 RETURNING *
    `, [status, notes || null, req.params.enrollmentId]);
    if (!rows.length) return res.status(404).json({ error: 'Enrollment not found' });
    res.json(rows[0]);
  } catch (err) {
    console.error('[carePlans] PUT /enrollments/:id:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/care-plans/my/enrollments — patient's own enrollments
router.get('/my/enrollments', authMiddleware, async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT cpe.*,
             cp.name AS plan_name, cp.tier, cp.care_type,
             cp.description, cp.price_setup, cp.price_monthly, cp.hospital_name, cp.id AS cp_id
      FROM care_plan_enrollments cpe
      JOIN care_plans cp ON cp.id = cpe.care_plan_id
      WHERE cpe.patient_id = $1
      ORDER BY cpe.enrolled_at DESC
    `, [req.user.userId]);

    // For each enrollment, attach the active providers of that plan
    const enriched = await Promise.all(rows.map(async (enr) => {
      const provRes = await pool.query(
        `SELECT * FROM care_plan_providers WHERE care_plan_id=$1 AND is_active=TRUE ORDER BY provider_type, provider_name`,
        [enr.cp_id]
      );
      return { ...enr, providers: provRes.rows };
    }));

    res.json(enriched);
  } catch (err) {
    console.error('[carePlans] GET /my/enrollments:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// PUBLISHED PLANS (browsable)
// ─────────────────────────────────────────────────────────────────────────────

// GET /api/care-plans — list published plans (with optional filters)
router.get('/', authMiddleware, async (req, res) => {
  try {
    const { tier, care_type } = req.query;
    const params = [];
    let extra = '';
    if (tier)      { params.push(tier);      extra += ` AND cp.tier=$${params.length}`; }
    if (care_type) { params.push(care_type); extra += ` AND cp.care_type=$${params.length}`; }

    const { rows } = await pool.query(`
      SELECT cp.*,
             u.first_name || ' ' || u.last_name AS created_by_name,
             COUNT(DISTINCT cpp.id) FILTER (WHERE cpp.is_active)          AS provider_count,
             COUNT(DISTINCT cpe.id) FILTER (WHERE cpe.status = 'approved'
                                              OR  cpe.status = 'active')  AS enrolled_count
      FROM care_plans cp
      LEFT JOIN users u ON u.id = cp.created_by
      LEFT JOIN care_plan_providers   cpp ON cpp.care_plan_id = cp.id
      LEFT JOIN care_plan_enrollments cpe ON cpe.care_plan_id = cp.id
      WHERE cp.is_published = TRUE ${extra}
      GROUP BY cp.id, u.first_name, u.last_name
      ORDER BY cp.created_at DESC
    `, params);
    res.json(rows);
  } catch (err) {
    console.error('[carePlans] GET /:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// SINGLE PLAN — must come after all fixed-path routes
// ─────────────────────────────────────────────────────────────────────────────

// GET /api/care-plans/:id
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const planRes = await pool.query(`
      SELECT cp.*,
             u.first_name || ' ' || u.last_name AS created_by_name
      FROM care_plans cp
      LEFT JOIN users u ON u.id = cp.created_by
      WHERE cp.id = $1
    `, [req.params.id]);
    if (!planRes.rows.length) return res.status(404).json({ error: 'Plan not found' });

    const providersRes = await pool.query(`
      SELECT cpp.*,
             p.specialization,
             p.address,
             p.city    AS prov_city,
             p.state   AS prov_state,
             p.zip_code,
             p.services
      FROM care_plan_providers cpp
      LEFT JOIN providers p ON p.id = cpp.provider_ref_id
      WHERE cpp.care_plan_id=$1 AND cpp.is_active=TRUE
      ORDER BY cpp.provider_type, cpp.provider_name
    `, [req.params.id]);

    res.json({ ...planRes.rows[0], providers: providersRes.rows });
  } catch (err) {
    console.error('[carePlans] GET /:id:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// ADMIN PLAN CRUD
// ─────────────────────────────────────────────────────────────────────────────

// POST /api/care-plans — create
router.post('/', authMiddleware, roleMiddleware('admin'), async (req, res) => {
  const { name, tier, care_type, hospital_name, description, price_setup, price_monthly,
          duration, country, state, city } = req.body;
  if (!name || !tier || !care_type) {
    return res.status(400).json({ error: 'name, tier and care_type are required' });
  }
  try {
    const { rows } = await pool.query(`
      INSERT INTO care_plans
        (name, tier, care_type, hospital_name, description, price_setup, price_monthly,
         duration, country, state, city, created_by)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING *
    `, [name, tier, care_type, hospital_name || null, description || null,
        price_setup || 0, price_monthly || 0,
        duration || 'ongoing', country || null, state || null, city || null,
        req.user.userId]);
    res.status(201).json(rows[0]);
  } catch (err) {
    console.error('[carePlans] POST /:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/care-plans/:id — update
router.put('/:id', authMiddleware, roleMiddleware('admin'), async (req, res) => {
  const { name, tier, care_type, hospital_name, description, price_setup, price_monthly,
          duration, country, state, city } = req.body;
  try {
    const { rows } = await pool.query(`
      UPDATE care_plans
      SET name=COALESCE($1,name), tier=COALESCE($2,tier),
          care_type=COALESCE($3,care_type), hospital_name=COALESCE($4,hospital_name),
          description=COALESCE($5,description), price_setup=COALESCE($6,price_setup),
          price_monthly=COALESCE($7,price_monthly),
          duration=COALESCE($8,duration), country=COALESCE($9,country),
          state=COALESCE($10,state), city=COALESCE($11,city),
          updated_at=NOW()
      WHERE id=$12 RETURNING *
    `, [name, tier, care_type, hospital_name, description, price_setup, price_monthly,
        duration, country, state, city, req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Plan not found' });
    res.json(rows[0]);
  } catch (err) {
    console.error('[carePlans] PUT /:id:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/care-plans/:id/publish — toggle publish
router.put('/:id/publish', authMiddleware, roleMiddleware('admin'), async (req, res) => {
  try {
    const { rows } = await pool.query(`
      UPDATE care_plans
      SET is_published = NOT is_published, updated_at=NOW()
      WHERE id=$1 RETURNING *
    `, [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Plan not found' });
    res.json(rows[0]);
  } catch (err) {
    console.error('[carePlans] PUT /:id/publish:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/care-plans/:id
router.delete('/:id', authMiddleware, roleMiddleware('admin'), async (req, res) => {
  try {
    await pool.query(`DELETE FROM care_plans WHERE id=$1`, [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    console.error('[carePlans] DELETE /:id:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// PLAN PROVIDERS
// ─────────────────────────────────────────────────────────────────────────────

// POST /api/care-plans/:id/providers — add provider
router.post('/:id/providers', authMiddleware, roleMiddleware('admin'), async (req, res) => {
  const { provider_ref_id, provider_name, provider_type, role, price } = req.body;
  if (!provider_ref_id || !provider_name || !provider_type) {
    return res.status(400).json({ error: 'provider_ref_id, provider_name and provider_type required' });
  }
  try {
    const { rows } = await pool.query(`
      INSERT INTO care_plan_providers
        (care_plan_id, provider_ref_id, provider_name, provider_type, role, price)
      VALUES ($1,$2,$3,$4,$5,$6)
      ON CONFLICT (care_plan_id, provider_ref_id)
        DO UPDATE SET is_active=TRUE, role=EXCLUDED.role, price=EXCLUDED.price
      RETURNING *
    `, [req.params.id, provider_ref_id, provider_name, provider_type, role || 'member', price || 0]);
    res.status(201).json(rows[0]);
  } catch (err) {
    console.error('[carePlans] POST /:id/providers:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/care-plans/:id/providers/:providerRefId
router.delete('/:id/providers/:providerRefId', authMiddleware, roleMiddleware('admin'), async (req, res) => {
  try {
    await pool.query(`
      UPDATE care_plan_providers SET is_active=FALSE
      WHERE care_plan_id=$1 AND provider_ref_id=$2
    `, [req.params.id, req.params.providerRefId]);
    res.json({ success: true });
  } catch (err) {
    console.error('[carePlans] DELETE /:id/providers/:providerRefId:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// PATIENT ENROLLMENT
// ─────────────────────────────────────────────────────────────────────────────

// POST /api/care-plans/:id/enroll
router.post('/:id/enroll', authMiddleware, async (req, res) => {
  const { notes } = req.body;
  try {
    // Verify plan is published
    const planRes = await pool.query(
      `SELECT id FROM care_plans WHERE id=$1 AND is_published=TRUE`, [req.params.id]
    );
    if (!planRes.rows.length) return res.status(404).json({ error: 'Plan not found or not published' });

    const { rows } = await pool.query(`
      INSERT INTO care_plan_enrollments (care_plan_id, patient_id, notes)
      VALUES ($1,$2,$3)
      ON CONFLICT (care_plan_id, patient_id)
        DO UPDATE SET status='pending', notes=EXCLUDED.notes, updated_at=NOW()
      RETURNING *
    `, [req.params.id, req.user.userId, notes || null]);
    res.status(201).json(rows[0]);
  } catch (err) {
    console.error('[carePlans] POST /:id/enroll:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// PLAN DETAIL TABS (admin)
// ─────────────────────────────────────────────────────────────────────────────

// GET /api/care-plans/:id/patients — enrolled patients with full profile
router.get('/:id/patients', authMiddleware, roleMiddleware('admin'), async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT
        cpe.id              AS enrollment_id,
        cpe.status,
        cpe.enrolled_at,
        cp.tier,
        u.id                AS patient_id,
        u.first_name || ' ' || u.last_name AS name,
        u.email,
        u.phone,
        u.address,
        u.date_of_birth     AS dob,
        pat.gender,
        pat.blood_group,
        pat.emergency_contact
      FROM care_plan_enrollments cpe
      JOIN care_plans cp ON cp.id = cpe.care_plan_id
      JOIN users u  ON u.id = cpe.patient_id
      LEFT JOIN patients pat ON pat.user_id = u.user_id
      WHERE cpe.care_plan_id = $1
      ORDER BY cpe.enrolled_at DESC
    `, [req.params.id]);
    res.json(rows);
  } catch (err) {
    console.error('[carePlans] GET /:id/patients:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/care-plans/:id/appointments — appointments for enrolled patients in this plan
router.get('/:id/appointments', authMiddleware, roleMiddleware('admin'), async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT DISTINCT
        a.id,
        a.appointment_date  AS scheduled_at,
        a.status,
        a.notes,
        u.first_name || ' ' || u.last_name               AS patient_name,
        COALESCE(p.name, a.doctor_name)                  AS doctor_name
      FROM appointments a
      JOIN care_plan_enrollments cpe ON cpe.patient_id = a.patient_id
        AND cpe.care_plan_id = $1
      JOIN care_plan_providers cpp ON cpp.care_plan_id = $1
        AND cpp.provider_ref_id = a.doctor_id AND cpp.is_active = TRUE
      JOIN users u ON u.id = a.patient_id
      LEFT JOIN providers p ON p.id = a.doctor_id
      ORDER BY a.appointment_date DESC
      LIMIT 300
    `, [req.params.id]);
    res.json(rows);
  } catch (err) {
    console.error('[carePlans] GET /:id/appointments:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/care-plans/:id/records — medical records for enrolled patients
router.get('/:id/records', authMiddleware, roleMiddleware('admin'), async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT
        mr.id,
        mr.title,
        mr.record_type,
        mr.diagnosis,
        mr.medications,
        mr.created_at,
        u.id                AS patient_id,
        u.first_name || ' ' || u.last_name AS patient_name,
        u.email             AS patient_email,
        cp.tier             AS patient_tier
      FROM medical_records mr
      JOIN care_plan_enrollments cpe ON cpe.patient_id = mr.patient_id
        AND cpe.care_plan_id = $1
      JOIN care_plan_providers cpp ON cpp.care_plan_id = $1
        AND cpp.provider_ref_id = mr.doctor_id AND cpp.is_active = TRUE
      JOIN care_plans cp ON cp.id = cpe.care_plan_id
      JOIN users u ON u.id = mr.patient_id
      ORDER BY mr.created_at DESC
      LIMIT 300
    `, [req.params.id]);
    res.json(rows);
  } catch (err) {
    console.error('[carePlans] GET /:id/records:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/care-plans/:id/billing — billing overview for enrolled patients
router.get('/:id/billing', authMiddleware, roleMiddleware('admin'), async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT
        u.first_name || ' ' || u.last_name AS patient_name,
        u.email                            AS patient_email,
        cp.tier                            AS patient_tier,
        cpe.enrolled_at,
        cp.price_monthly,
        cp.price_setup
      FROM care_plan_enrollments cpe
      JOIN users u  ON u.id = cpe.patient_id
      JOIN care_plans cp ON cp.id = cpe.care_plan_id
      WHERE cpe.care_plan_id = $1
      ORDER BY cpe.enrolled_at DESC
    `, [req.params.id]);
    res.json(rows);
  } catch (err) {
    console.error('[carePlans] GET /:id/billing:', err.message);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
