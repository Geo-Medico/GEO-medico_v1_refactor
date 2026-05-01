const express  = require('express');
const bcrypt   = require('bcryptjs');
const jwt      = require('jsonwebtoken');
const router   = express.Router();
const { pool } = require('../config/database');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');

const jwtSecret   = () => process.env.AMBULANCE_JWT_SECRET || process.env.JWT_SECRET || 'ambulance-jwt-secret';
const JWT_EXPIRES  = process.env.JWT_EXPIRES_IN || '7d';

// ─── Public ───────────────────────────────────────────────────────────────────

// POST /ambulance/api/v1/staff/login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password)
    return res.status(400).json({ error: 'email and password required' });
  try {
    const { rows } = await pool.query(
      `SELECT * FROM ambulance_staff WHERE email=$1 AND is_active=TRUE`,
      [email.toLowerCase().trim()]
    );
    if (!rows.length) return res.status(401).json({ error: 'Invalid credentials' });
    const staff = rows[0];
    const valid = await bcrypt.compare(password, staff.password_hash);
    if (!valid) return res.status(401).json({ error: 'Invalid credentials' });

    const token = jwt.sign(
      { id: staff.id, email: staff.email, role: staff.role, name: `${staff.first_name} ${staff.last_name}` },
      jwtSecret(),
      { expiresIn: JWT_EXPIRES }
    );
    const { password_hash, ...safeStaff } = staff;
    res.json({ token, staff: safeStaff });
  } catch (err) {
    console.error('[ambu:staff] login:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ─── Protected ────────────────────────────────────────────────────────────────

// GET /ambulance/api/v1/staff/me
router.get('/me', authMiddleware, async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT id, email, first_name, last_name, role, phone, vehicle_number,
              is_available, last_lat, last_lng, last_location_at
       FROM ambulance_staff WHERE id=$1`,
      [req.staff.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Staff not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /ambulance/api/v1/staff/availability
router.put('/availability', authMiddleware, async (req, res) => {
  const { is_available } = req.body;
  try {
    const { rows } = await pool.query(
      `UPDATE ambulance_staff SET is_available=$1, updated_at=NOW()
       WHERE id=$2 RETURNING id, is_available`,
      [Boolean(is_available), req.staff.id]
    );
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /ambulance/api/v1/staff  — list all (dispatcher / supervisor only)
router.get('/', authMiddleware, roleMiddleware('dispatcher', 'supervisor'), async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT id, email, first_name, last_name, role, phone, vehicle_number,
             is_available, is_active, last_lat, last_lng, last_location_at
      FROM ambulance_staff ORDER BY role, last_name
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /ambulance/api/v1/staff/register  — dispatcher / supervisor creates staff
router.post('/register', authMiddleware, roleMiddleware('dispatcher', 'supervisor'), async (req, res) => {
  const { email, password, first_name, last_name, role, phone, vehicle_number } = req.body;
  if (!email || !password || !first_name || !last_name)
    return res.status(400).json({ error: 'email, password, first_name and last_name required' });
  const VALID_ROLES = ['driver', 'dispatcher', 'supervisor'];
  if (role && !VALID_ROLES.includes(role))
    return res.status(400).json({ error: `role must be one of: ${VALID_ROLES.join(', ')}` });
  try {
    const password_hash = await bcrypt.hash(password, 12);
    const { rows } = await pool.query(`
      INSERT INTO ambulance_staff (email, password_hash, first_name, last_name, role, phone, vehicle_number)
      VALUES ($1,$2,$3,$4,$5,$6,$7)
      RETURNING id, email, first_name, last_name, role, phone, vehicle_number
    `, [email.toLowerCase().trim(), password_hash, first_name, last_name,
        role || 'driver', phone || null, vehicle_number || null]);
    res.status(201).json(rows[0]);
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'Email already registered' });
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
