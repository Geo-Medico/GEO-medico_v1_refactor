const express = require('express');
const { body, validationResult } = require('express-validator');
const { pool } = require('../config/database');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');

const router = express.Router();

// ─── POST /api/demo-requests ──────────────────────────────────────────────────
// Public — no auth required. Anyone can submit a demo request.
router.post(
  '/',
  [
    body('fullName').trim().notEmpty().withMessage('Full name is required').isLength({ max: 200 }),
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
    body('phone').optional({ checkFalsy: true }).trim().isLength({ max: 20 }),
    body('organization').optional({ checkFalsy: true }).trim().isLength({ max: 200 }),
    body('role').optional({ checkFalsy: true }).trim().isLength({ max: 100 }),
    body('message').optional({ checkFalsy: true }).trim().isLength({ max: 2000 }),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { fullName, email, phone, organization, role, message } = req.body;

    try {
      const result = await pool.query(
        `INSERT INTO demo_requests (full_name, email, phone, organization, role, message)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING id, full_name, email, organization, created_at`,
        [fullName, email, phone || null, organization || null, role || null, message || null]
      );

      return res.status(201).json({
        success: true,
        message: 'Demo request submitted successfully. Our team will contact you shortly.',
        request: result.rows[0],
      });
    } catch (err) {
      console.error('[DemoRequests] POST error:', err);
      return res.status(500).json({ error: 'Failed to submit demo request' });
    }
  }
);

// ─── GET /api/demo-requests ───────────────────────────────────────────────────
// Admin only — list all demo requests with optional status filter.
router.get('/', authMiddleware, roleMiddleware('admin'), async (req, res) => {
  const { status, page = 1, limit = 50 } = req.query;
  const offset = (parseInt(page, 10) - 1) * parseInt(limit, 10);

  try {
    const conditions = [];
    const params = [];

    if (status) {
      params.push(status);
      conditions.push(`status = $${params.length}`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const [rows, countResult] = await Promise.all([
      pool.query(
        `SELECT id, full_name, email, phone, organization, role, message, status, admin_notes, created_at, updated_at
         FROM demo_requests
         ${where}
         ORDER BY created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, parseInt(limit, 10), offset]
      ),
      pool.query(`SELECT COUNT(*) FROM demo_requests ${where}`, params),
    ]);

    return res.json({
      requests: rows.rows,
      total: parseInt(countResult.rows[0].count, 10),
      page: parseInt(page, 10),
      limit: parseInt(limit, 10),
    });
  } catch (err) {
    console.error('[DemoRequests] GET error:', err);
    return res.status(500).json({ error: 'Failed to fetch demo requests' });
  }
});

// ─── PATCH /api/demo-requests/:id/status ─────────────────────────────────────
// Admin only — update status and/or add admin notes.
router.patch(
  '/:id/status',
  authMiddleware,
  roleMiddleware('admin'),
  [
    body('status')
      .isIn(['new', 'contacted', 'demo_scheduled', 'closed'])
      .withMessage('status must be one of: new, contacted, demo_scheduled, closed'),
    body('adminNotes').optional({ checkFalsy: true }).trim().isLength({ max: 2000 }),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { id } = req.params;
    const { status, adminNotes } = req.body;

    try {
      const result = await pool.query(
        `UPDATE demo_requests
         SET status = $1, admin_notes = COALESCE($2, admin_notes), updated_at = CURRENT_TIMESTAMP
         WHERE id = $3
         RETURNING *`,
        [status, adminNotes || null, id]
      );

      if (result.rowCount === 0) {
        return res.status(404).json({ error: 'Demo request not found' });
      }

      return res.json({ success: true, request: result.rows[0] });
    } catch (err) {
      console.error('[DemoRequests] PATCH error:', err);
      return res.status(500).json({ error: 'Failed to update demo request' });
    }
  }
);

module.exports = router;
