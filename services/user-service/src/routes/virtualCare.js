const express = require('express');
const router  = express.Router();
const { pool } = require('../config/database');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');

const ADMIN_ROLES = ['admin', 'virtualcare_admin', 'virtualhome_admin'];

// ─────────────────────────────────────────────────────────────────────────────
// VIRTUAL HOMES
// ─────────────────────────────────────────────────────────────────────────────

// GET  /api/virtual-care/homes
router.get('/homes', authMiddleware, async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT vh.*,
             u.first_name || ' ' || u.last_name AS admin_name,
             COUNT(DISTINCT vcc.id)              AS center_count
      FROM virtual_homes vh
      LEFT JOIN users u     ON u.id  = vh.admin_id
      LEFT JOIN virtual_care_centers vcc ON vcc.virtual_home_id = vh.id AND vcc.is_active = TRUE
      WHERE vh.is_active = TRUE
      GROUP BY vh.id, u.first_name, u.last_name
      ORDER BY vh.created_at DESC
    `);
    res.json(rows);
  } catch (err) {
    console.error('[virtualCare] GET /homes:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/virtual-care/homes
router.post('/homes', authMiddleware, roleMiddleware(...ADMIN_ROLES), async (req, res) => {
  const { name, description, address, city, state, phone, email } = req.body;
  if (!name) return res.status(400).json({ error: 'name is required' });
  try {
    const { rows } = await pool.query(`
      INSERT INTO virtual_homes (name, description, admin_id, address, city, state, phone, email)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *
    `, [name, description, req.user.id, address, city, state, phone, email]);
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET  /api/virtual-care/homes/:id
router.get('/homes/:id', authMiddleware, async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT vh.*,
             u.first_name || ' ' || u.last_name AS admin_name,
             COALESCE(json_agg(DISTINCT jsonb_build_object(
               'id', vcc.id, 'name', vcc.name, 'care_type', vct.care_type,
               'template_name', vct.name, 'color', vct.color, 'description', vcc.description
             )) FILTER (WHERE vcc.id IS NOT NULL), '[]') AS centers
      FROM virtual_homes vh
      LEFT JOIN users u ON u.id = vh.admin_id
      LEFT JOIN virtual_care_centers vcc ON vcc.virtual_home_id = vh.id AND vcc.is_active = TRUE
      LEFT JOIN virtual_care_templates vct ON vct.id = vcc.template_id
      WHERE vh.id = $1
      GROUP BY vh.id, u.first_name, u.last_name
    `, [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT  /api/virtual-care/homes/:id
router.put('/homes/:id', authMiddleware, roleMiddleware(...ADMIN_ROLES), async (req, res) => {
  const { name, description, address, city, state, phone, email, is_active } = req.body;
  try {
    const { rows } = await pool.query(`
      UPDATE virtual_homes
      SET name=COALESCE($1,name), description=COALESCE($2,description),
          address=COALESCE($3,address), city=COALESCE($4,city), state=COALESCE($5,state),
          phone=COALESCE($6,phone), email=COALESCE($7,email),
          is_active=COALESCE($8,is_active), updated_at=NOW()
      WHERE id=$9 RETURNING *
    `, [name, description, address, city, state, phone, email, is_active, req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// VIRTUAL CARE TEMPLATES
// ─────────────────────────────────────────────────────────────────────────────

// GET  /api/virtual-care/templates
router.get('/templates', authMiddleware, async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT * FROM virtual_care_templates WHERE is_active=TRUE ORDER BY name`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/virtual-care/templates
router.post('/templates', authMiddleware, roleMiddleware(...ADMIN_ROLES), async (req, res) => {
  const { name, description, care_type, color, icon } = req.body;
  if (!name || !care_type) return res.status(400).json({ error: 'name and care_type required' });
  try {
    const { rows } = await pool.query(`
      INSERT INTO virtual_care_templates (name, description, care_type, color, icon, created_by)
      VALUES ($1,$2,$3,$4,$5,$6) RETURNING *
    `, [name, description, care_type, color || '#00796B', icon || 'LocalHospital', req.user.id]);
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// VIRTUAL CARE CENTERS
// ─────────────────────────────────────────────────────────────────────────────

// GET  /api/virtual-care/centers
router.get('/centers', authMiddleware, async (req, res) => {
  const { virtualHomeId } = req.query;
  const params = [];
  let extra = '';
  if (virtualHomeId) { params.push(virtualHomeId); extra = `AND vcc.virtual_home_id=$${params.length}`; }
  try {
    const { rows } = await pool.query(`
      SELECT vcc.*,
             vct.name AS template_name, vct.care_type, vct.color, vct.icon,
             vh.name  AS virtual_home_name,
             COUNT(DISTINCT vcm.id)  AS member_count,
             COUNT(DISTINCT vce.id)  AS patient_count
      FROM virtual_care_centers vcc
      LEFT JOIN virtual_care_templates vct ON vct.id = vcc.template_id
      LEFT JOIN virtual_homes vh            ON vh.id  = vcc.virtual_home_id
      LEFT JOIN virtual_care_members vcm    ON vcm.virtual_care_id = vcc.id AND vcm.is_active = TRUE
      LEFT JOIN virtual_care_enrollments vce ON vce.virtual_care_id = vcc.id AND vce.status = 'active'
      WHERE vcc.is_active=TRUE ${extra}
      GROUP BY vcc.id, vct.name, vct.care_type, vct.color, vct.icon, vh.name
      ORDER BY vcc.created_at DESC
    `, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/virtual-care/centers
router.post('/centers', authMiddleware, roleMiddleware(...ADMIN_ROLES), async (req, res) => {
  const { template_id, virtual_home_id, name, description } = req.body;
  if (!name || !virtual_home_id) return res.status(400).json({ error: 'name and virtual_home_id required' });
  try {
    const { rows } = await pool.query(`
      INSERT INTO virtual_care_centers (template_id, virtual_home_id, name, description, admin_id)
      VALUES ($1,$2,$3,$4,$5) RETURNING *
    `, [template_id, virtual_home_id, name, description, req.user.id]);
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET  /api/virtual-care/centers/:id  (full dashboard data)
router.get('/centers/:id', authMiddleware, async (req, res) => {
  try {
    const [cRes, mRes, pRes] = await Promise.all([
      pool.query(`
        SELECT vcc.*, vct.name AS template_name, vct.care_type, vct.color, vct.icon,
               vh.name AS virtual_home_name
        FROM virtual_care_centers vcc
        LEFT JOIN virtual_care_templates vct ON vct.id = vcc.template_id
        LEFT JOIN virtual_homes vh            ON vh.id  = vcc.virtual_home_id
        WHERE vcc.id=$1
      `, [req.params.id]),
      pool.query(`
        SELECT vcm.id, vcm.member_role, vcm.joined_at,
               p.id AS provider_id, p.name AS provider_name, p.type AS provider_type,
               p.specialization, p.email AS provider_email
        FROM virtual_care_members vcm
        JOIN providers p ON p.id = vcm.provider_id
        WHERE vcm.virtual_care_id=$1 AND vcm.is_active=TRUE
        ORDER BY vcm.member_role, p.name
      `, [req.params.id]),
      pool.query(`
        SELECT vce.id, vce.status, vce.enrolled_at, vce.notes,
               u.id AS patient_id, u.first_name, u.last_name, u.email, u.phone,
               hr.primary_conditions, hr.address, hr.city
        FROM virtual_care_enrollments vce
        JOIN users u ON u.id = vce.patient_id
        LEFT JOIN home_registrations hr ON hr.user_id = vce.patient_id
        WHERE vce.virtual_care_id=$1 AND vce.status='active'
        ORDER BY u.first_name
      `, [req.params.id]),
    ]);
    if (!cRes.rows.length) return res.status(404).json({ error: 'Not found' });
    res.json({ ...cRes.rows[0], members: mRes.rows, patients: pRes.rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT  /api/virtual-care/centers/:id
router.put('/centers/:id', authMiddleware, roleMiddleware(...ADMIN_ROLES), async (req, res) => {
  const { name, description, is_active } = req.body;
  try {
    const { rows } = await pool.query(`
      UPDATE virtual_care_centers
      SET name=COALESCE($1,name), description=COALESCE($2,description),
          is_active=COALESCE($3,is_active), updated_at=NOW()
      WHERE id=$4 RETURNING *
    `, [name, description, is_active, req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/virtual-care/centers/:id/members  (add doctor/nurse/lab/pharma)
router.post('/centers/:id/members', authMiddleware, roleMiddleware(...ADMIN_ROLES), async (req, res) => {
  const { provider_id, member_role } = req.body;
  if (!provider_id) return res.status(400).json({ error: 'provider_id required' });
  try {
    await pool.query(`
      INSERT INTO virtual_care_members (virtual_care_id, provider_id, member_role)
      VALUES ($1,$2,$3)
      ON CONFLICT DO NOTHING
    `, [req.params.id, provider_id, member_role || 'member']);
    res.status(201).json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/virtual-care/centers/:id/members/:memberId
router.delete('/centers/:id/members/:memberId', authMiddleware, roleMiddleware(...ADMIN_ROLES), async (req, res) => {
  try {
    await pool.query(
      `UPDATE virtual_care_members SET is_active=FALSE WHERE id=$1 AND virtual_care_id=$2`,
      [req.params.memberId, req.params.id]
    );
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/virtual-care/centers/:id/enroll
router.post('/centers/:id/enroll', authMiddleware, async (req, res) => {
  const { patient_id, notes } = req.body;
  const pid = patient_id || (req.user.role === 'patient' ? req.user.id : null);
  if (!pid) return res.status(400).json({ error: 'patient_id required' });
  try {
    const { rows } = await pool.query(`
      INSERT INTO virtual_care_enrollments (virtual_care_id, patient_id, enrolled_by, notes)
      VALUES ($1,$2,$3,$4)
      ON CONFLICT (virtual_care_id, patient_id)
      DO UPDATE SET status='active', notes=EXCLUDED.notes, enrolled_at=NOW()
      RETURNING *
    `, [req.params.id, pid, req.user.id, notes]);
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/virtual-care/centers/:id/discharge-patient
router.post('/centers/:id/discharge-patient', authMiddleware, async (req, res) => {
  const { patient_id } = req.body;
  if (!patient_id) return res.status(400).json({ error: 'patient_id required' });
  try {
    await pool.query(
      `UPDATE virtual_care_enrollments SET status='discharged' WHERE virtual_care_id=$1 AND patient_id=$2`,
      [req.params.id, patient_id]
    );
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// DOCTOR/NURSE: my virtual care centers
// ─────────────────────────────────────────────────────────────────────────────

// GET /api/virtual-care/my/centers
router.get('/my/centers', authMiddleware, async (req, res) => {
  try {
    const provRes = await pool.query(`SELECT id FROM providers WHERE email=$1 LIMIT 1`, [req.user.email]);
    if (!provRes.rows.length) return res.json([]);
    const { rows } = await pool.query(`
      SELECT vcc.*, vct.name AS template_name, vct.care_type, vct.color,
             vh.name AS virtual_home_name, vcm.member_role
      FROM virtual_care_members vcm
      JOIN virtual_care_centers vcc   ON vcc.id = vcm.virtual_care_id
      LEFT JOIN virtual_care_templates vct ON vct.id = vcc.template_id
      LEFT JOIN virtual_homes vh           ON vh.id  = vcc.virtual_home_id
      WHERE vcm.provider_id=$1 AND vcm.is_active=TRUE AND vcc.is_active=TRUE
      ORDER BY vcc.name
    `, [provRes.rows[0].id]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// PATIENT: my enrollments
// ─────────────────────────────────────────────────────────────────────────────

// GET /api/virtual-care/my/enrollments
router.get('/my/enrollments', authMiddleware, async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT vce.id, vce.status, vce.enrolled_at, vce.notes,
             vcc.id AS center_id, vcc.name AS center_name, vcc.description AS center_desc,
             vct.care_type, vct.color, vct.icon, vct.name AS template_name,
             vh.name AS virtual_home_name, vh.phone AS home_phone
      FROM virtual_care_enrollments vce
      JOIN virtual_care_centers vcc   ON vcc.id = vce.virtual_care_id
      LEFT JOIN virtual_care_templates vct ON vct.id = vcc.template_id
      LEFT JOIN virtual_homes vh           ON vh.id  = vcc.virtual_home_id
      WHERE vce.patient_id=$1
      ORDER BY vce.enrolled_at DESC
    `, [req.user.id]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// HOME REGISTRATIONS
// ─────────────────────────────────────────────────────────────────────────────

// POST /api/virtual-care/home-registration
router.post('/home-registration', authMiddleware, async (req, res) => {
  const { address, city, state, pin_code, latitude, longitude, primary_conditions, care_preferences } = req.body;
  if (!address) return res.status(400).json({ error: 'address required' });
  try {
    const { rows } = await pool.query(`
      INSERT INTO home_registrations
        (user_id, address, city, state, pin_code, latitude, longitude, primary_conditions, care_preferences)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
      ON CONFLICT (user_id) DO UPDATE SET
        address=EXCLUDED.address, city=EXCLUDED.city, state=EXCLUDED.state,
        pin_code=EXCLUDED.pin_code, latitude=EXCLUDED.latitude, longitude=EXCLUDED.longitude,
        primary_conditions=EXCLUDED.primary_conditions, care_preferences=EXCLUDED.care_preferences,
        updated_at=NOW()
      RETURNING *
    `, [req.user.id, address, city, state, pin_code, latitude || null, longitude || null,
        primary_conditions || [], care_preferences || []]);
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET  /api/virtual-care/home-registration/me
router.get('/home-registration/me', authMiddleware, async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT hr.*,
             vh.name  AS assigned_home_name,
             vcc.name AS assigned_care_name
      FROM home_registrations hr
      LEFT JOIN virtual_homes vh           ON vh.id  = hr.assigned_virtual_home_id
      LEFT JOIN virtual_care_centers vcc   ON vcc.id = hr.assigned_virtual_care_id
      WHERE hr.user_id=$1
    `, [req.user.id]);
    res.json(rows[0] || null);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET  /api/virtual-care/home-registrations  (admin: all pending)
router.get('/home-registrations', authMiddleware, roleMiddleware(...ADMIN_ROLES), async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT hr.*, u.first_name, u.last_name, u.email, u.phone,
             vh.name AS assigned_home_name
      FROM home_registrations hr
      JOIN users u ON u.id = hr.user_id
      LEFT JOIN virtual_homes vh ON vh.id = hr.assigned_virtual_home_id
      ORDER BY hr.created_at DESC
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT  /api/virtual-care/home-registrations/:userId/assign
router.put('/home-registrations/:userId/assign', authMiddleware, roleMiddleware(...ADMIN_ROLES), async (req, res) => {
  const { assigned_virtual_home_id, assigned_virtual_care_id } = req.body;
  try {
    const { rows } = await pool.query(`
      UPDATE home_registrations
      SET assigned_virtual_home_id=$1, assigned_virtual_care_id=$2, updated_at=NOW()
      WHERE user_id=$3 RETURNING *
    `, [assigned_virtual_home_id || null, assigned_virtual_care_id || null, req.params.userId]);
    res.json(rows[0] || null);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// REFERRALS
// ─────────────────────────────────────────────────────────────────────────────

// POST /api/virtual-care/referrals
router.post('/referrals', authMiddleware, async (req, res) => {
  const { to_provider_id, to_virtual_care_id, patient_id, appointment_id,
          referral_reason, clinical_notes, priority } = req.body;
  if (!patient_id || (!to_provider_id && !to_virtual_care_id)) {
    return res.status(400).json({ error: 'patient_id and at least one destination required' });
  }
  try {
    const provRes = await pool.query(`SELECT id FROM providers WHERE email=$1 LIMIT 1`, [req.user.email]);
    const from_provider_id = provRes.rows[0]?.id || null;
    const { rows } = await pool.query(`
      INSERT INTO referrals
        (from_provider_id, to_provider_id, to_virtual_care_id, patient_id,
         appointment_id, referral_reason, clinical_notes, priority)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *
    `, [from_provider_id, to_provider_id || null, to_virtual_care_id || null,
        patient_id, appointment_id || null, referral_reason, clinical_notes,
        priority || 'routine']);
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET  /api/virtual-care/referrals
router.get('/referrals', authMiddleware, async (req, res) => {
  const { patientId, toVirtualCareId, status } = req.query;
  let where = 'WHERE 1=1';
  const params = [];
  if (patientId)       { params.push(patientId);       where += ` AND r.patient_id=$${params.length}`; }
  if (toVirtualCareId) { params.push(toVirtualCareId); where += ` AND r.to_virtual_care_id=$${params.length}`; }
  if (status)          { params.push(status);           where += ` AND r.status=$${params.length}`; }
  try {
    const { rows } = await pool.query(`
      SELECT r.*,
             fp.name  AS from_provider_name,
             tp.name  AS to_provider_name,
             vcc.name AS to_virtual_care_name,
             u.first_name || ' ' || u.last_name AS patient_name
      FROM referrals r
      LEFT JOIN providers fp ON fp.id = r.from_provider_id
      LEFT JOIN providers tp ON tp.id = r.to_provider_id
      LEFT JOIN virtual_care_centers vcc ON vcc.id = r.to_virtual_care_id
      LEFT JOIN users u ON u.id = r.patient_id
      ${where}
      ORDER BY r.created_at DESC
    `, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT  /api/virtual-care/referrals/:id  (accept / reject / complete)
router.put('/referrals/:id', authMiddleware, async (req, res) => {
  const { status } = req.body;
  const VALID = ['pending','accepted','rejected','completed'];
  if (!VALID.includes(status)) return res.status(400).json({ error: 'invalid status' });
  try {
    const { rows } = await pool.query(`
      UPDATE referrals SET status=$1, responded_at=NOW() WHERE id=$2 RETURNING *
    `, [status, req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
