const express = require('express');
const { pool } = require('../config/database');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// GET /api/notifications/mine  — returns recent notifications for the logged-in user
router.get('/mine', authMiddleware, async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const { unreadOnly } = req.query;

    let query = `SELECT * FROM notifications WHERE recipient_user_id = $1`;
    if (unreadOnly === 'true') query += ` AND is_read = false`;
    query += ` ORDER BY created_at DESC LIMIT 50`;

    const result = await pool.query(query, [userId]);

    res.json({
      notifications: result.rows,
      unreadCount: result.rows.filter((n) => !n.is_read).length,
    });
  } catch (error) {
    next(error);
  }
});

// PATCH /api/notifications/read-all  — mark all as read for the logged-in user
// MUST come before /:id to prevent Express treating "read-all" as an ID
router.patch('/read-all', authMiddleware, async (req, res, next) => {
  try {
    const userId = req.user.userId;
    await pool.query(
      `UPDATE notifications SET is_read = true WHERE recipient_user_id = $1`,
      [userId]
    );
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
});

// PATCH /api/notifications/:id/read  — mark one notification as read
router.patch('/:id/read', authMiddleware, async (req, res, next) => {
  try {
    const userId = req.user.userId;
    await pool.query(
      `UPDATE notifications SET is_read = true WHERE id = $1 AND recipient_user_id = $2`,
      [req.params.id, userId]
    );
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
