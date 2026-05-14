const express = require('express');
const { body, validationResult } = require('express-validator');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const QRCode = require('qrcode');
const UserModel = require('../models/User');
const { pool } = require('../config/database');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');
const { sendRegistrationCardEmail } = require('./auth');

const router = express.Router();

// POST /api/users/admin-create — admin creates a user that is auto-approved
router.post(
  '/admin-create',
  authMiddleware,
  roleMiddleware('admin'),
  [
    body('email').isEmail().normalizeEmail(),
    body('password').isLength({ min: 8 }),
    body('firstName').trim().notEmpty(),
    body('lastName').trim().notEmpty(),
    body('role').isIn(['patient', 'doctor', 'admin', 'staff', 'hospital', 'nurse']),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

      const SINGLETON_ROLES = ['admin'];
      if (SINGLETON_ROLES.includes(req.body.role)) {
        const count = await UserModel.countByRole(req.body.role);
        if (count > 0) {
          return res.status(409).json({
            error: `Super admin already exists. Only one account is allowed for this role.`,
          });
        }
      }

      const existing = await UserModel.findByEmail(req.body.email);
      if (existing) return res.status(409).json({ error: 'Email already registered' });

      const user = await UserModel.create({ ...req.body, approvalStatus: 'approved' });
      res.status(201).json({ message: 'User created', user });
    } catch (error) {
      next(error);
    }
  }
);

// Get all users (admin, doctor, or hospital)
router.get('/', authMiddleware, roleMiddleware('admin', 'doctor', 'hospital'), async (req, res, next) => {
  try {
    const { role, isActive, limit, offset } = req.query;
    const users = await UserModel.list({
      role,
      isActive: isActive !== undefined ? isActive === 'true' : undefined,
      limit: limit ? parseInt(limit) : undefined,
      offset: offset ? parseInt(offset) : undefined,
    });

    res.json({ users, count: users.length });
  } catch (error) {
    next(error);
  }
});

// ── Approval workflow (admin only) ──────────────────────────────────────────
// MUST be before /:id routes so Express doesn't treat 'pending'/'approve'/'reject' as an ID

// GET /api/users/pending  — list users awaiting approval
router.get('/pending', authMiddleware, roleMiddleware('admin'), async (req, res, next) => {
  try {
    const users = await UserModel.list({ approvalStatus: 'pending' });
    res.json({ users, count: users.length });
  } catch (error) {
    next(error);
  }
});

// PATCH /me/avatar — update the authenticated user's profile photo
router.patch('/me/avatar', authMiddleware, async (req, res, next) => {
  try {
    const { avatar } = req.body;
    // Allow null/empty to clear the avatar
    if (avatar !== null && avatar !== '' && (typeof avatar !== 'string' || !avatar.startsWith('data:image/'))) {
      return res.status(400).json({ error: 'Invalid image data. Must be a base64 image.' });
    }
    const avatarValue = avatar || null;
    // ~600 KB base64 limit keeps stored photos small (≈450 KB actual)
    if (avatarValue && avatarValue.length > 614400) {
      return res.status(400).json({ error: 'Image too large. Please choose a smaller photo.' });
    }
    const updated = await UserModel.updateAvatar(req.user.userId, avatarValue);
    if (!updated) return res.status(404).json({ error: 'User not found' });
    res.json({
      success: true,
      avatarUrl: avatarValue,
      user: { id: updated.id, email: updated.email, firstName: updated.first_name, lastName: updated.last_name, role: updated.role, avatarUrl: avatarValue },
    });
  } catch (error) {
    next(error);
  }
});

// Get user by ID
router.get('/:id', authMiddleware, async (req, res, next) => {
  try {
    const { id } = req.params;

    // Users can view themselves; admins, doctors, hospital and department staff can view others
    if (req.user.userId !== parseInt(id) && !['admin', 'doctor', 'hospital', 'department_admin'].includes(req.user.role)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const user = await UserModel.findById(id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ user });
  } catch (error) {
    next(error);
  }
});

// Update user
router.put(
  '/:id',
  authMiddleware,
  [
    body('email').optional({ values: 'falsy' }).trim().isEmail().withMessage('Invalid email address'),
    body('firstName').optional({ values: 'falsy' }).trim(),
    body('lastName').optional({ values: 'falsy' }).trim(),
    body('phone').optional({ values: 'falsy' }).trim(),
    body('address').optional({ values: 'falsy' }).trim(),
    body('dateOfBirth').optional({ values: 'falsy' }).trim(),
    body('isActive').optional().isBoolean(),
  ],
  async (req, res, next) => {
    try {
      const { id } = req.params;

      // Users can only update their own profile unless they're admin
      if (req.user.userId !== parseInt(id) && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Access denied' });
      }

      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const b = req.body;
      const updates = {};
      if (b.email      !== undefined && b.email      !== '') updates.email        = b.email;
      if (b.firstName  !== undefined && b.firstName  !== '') updates.first_name   = b.firstName;
      if (b.lastName   !== undefined && b.lastName   !== '') updates.last_name    = b.lastName;
      if (b.phone      !== undefined)                        updates.phone        = b.phone || null;
      if (b.address    !== undefined)                        updates.address      = b.address || null;
      if (b.dateOfBirth !== undefined)                       updates.date_of_birth = b.dateOfBirth || null;
      if (b.isActive   !== undefined)                        updates.is_active    = b.isActive;

      const user = await UserModel.update(id, updates);
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      res.json({ message: 'User updated successfully', user });
    } catch (error) {
      next(error);
    }
  }
);

// Delete user (admin only)
router.delete('/:id', authMiddleware, roleMiddleware('admin'), async (req, res, next) => {
  try {
    const { id } = req.params;
    const target = await UserModel.findById(id);
    if (target && target.role === 'admin') {
      return res.status(403).json({ error: 'Admin accounts cannot be deleted.' });
    }
    await UserModel.delete(id);
    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    next(error);
  }
});

// POST /api/users/:id/change-password — user changes own password (verifies current first)
router.post('/:id/change-password', authMiddleware, async (req, res, next) => {
  try {
    const { id } = req.params;
    if (req.user.userId !== parseInt(id) && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied' });
    }
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'currentPassword and newPassword are required.' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters.' });
    }
    const row = await pool.query('SELECT password_hash FROM users WHERE id = $1', [id]);
    if (!row.rows[0]) return res.status(404).json({ error: 'User not found' });
    const valid = await bcrypt.compare(currentPassword, row.rows[0].password_hash);
    if (!valid) return res.status(401).json({ error: 'Current password is incorrect.' });
    const hash = await bcrypt.hash(newPassword, 10);
    await pool.query('UPDATE users SET password_hash = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2', [hash, id]);
    res.json({ message: 'Password updated successfully.' });
  } catch (error) {
    next(error);
  }
});

// POST /api/users/admin-reset-credentials — admin resets email/password for any user by email or phone
router.post(
  '/admin-reset-credentials',
  authMiddleware,
  roleMiddleware('admin'),
  [
    body('identifier').trim().notEmpty().withMessage('Email or phone is required'),
    body('newEmail').optional().trim().isEmail().withMessage('Invalid new email'),
    body('newPassword').optional().isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

      const { identifier, newEmail, newPassword } = req.body;
      if (!newEmail && !newPassword) {
        return res.status(400).json({ error: 'Provide at least newEmail or newPassword to update.' });
      }

      // Look up by email or phone
      const lookup = await pool.query(
        'SELECT id, email, phone, first_name, last_name, role FROM users WHERE email = $1 OR phone = $1 LIMIT 1',
        [identifier.trim()]
      );
      if (!lookup.rows[0]) {
        return res.status(404).json({ error: 'No user found with that email or phone number.' });
      }
      const target = lookup.rows[0];

      // Build update set
      const setClauses = ['updated_at = CURRENT_TIMESTAMP'];
      const params = [];

      if (newEmail) {
        // Ensure new email isn't taken by another user
        const emailCheck = await pool.query('SELECT id FROM users WHERE email = $1 AND id != $2', [newEmail, target.id]);
        if (emailCheck.rows[0]) return res.status(409).json({ error: 'That email is already in use by another account.' });
        params.push(newEmail);
        setClauses.push(`email = $${params.length}`);
      }
      if (newPassword) {
        const hash = await bcrypt.hash(newPassword, 10);
        params.push(hash);
        setClauses.push(`password_hash = $${params.length}`);
      }

      params.push(target.id);
      await pool.query(
        `UPDATE users SET ${setClauses.join(', ')} WHERE id = $${params.length}`,
        params
      );

      res.json({
        message: 'Credentials updated successfully.',
        user: {
          id: target.id,
          role: target.role,
          email: newEmail || target.email,
          name: `${target.first_name || ''} ${target.last_name || ''}`.trim() || target.email,
        },
      });
    } catch (error) {
      next(error);
    }
  }
);

// PATCH /api/users/:id/approve
router.patch('/:id/approve', authMiddleware, roleMiddleware('admin'), async (req, res, next) => {
  try {
    const user = await UserModel.setApprovalStatus(req.params.id, 'approved', req.user.userId, null);
    if (!user) return res.status(404).json({ error: 'User not found' });

    // Send registration card email to newly approved user (non-blocking)
    if (user.email) {
      const displayName = [user.first_name, user.last_name].filter(Boolean).join(' ') || user.email;
      sendRegistrationCardEmail(user.id, user.email, displayName, user.role).catch(() => {});
    }

    res.json({ message: 'User approved', user });
  } catch (error) {
    next(error);
  }
});

// PATCH /api/users/:id/reject
router.patch(
  '/:id/reject',
  authMiddleware,
  roleMiddleware('admin'),
  [body('reason').optional().trim()],
  async (req, res, next) => {
    try {
      const user = await UserModel.setApprovalStatus(
        req.params.id,
        'rejected',
        req.user.userId,
        req.body.reason || null
      );
      if (!user) return res.status(404).json({ error: 'User not found' });
      res.json({ message: 'User rejected', user });
    } catch (error) {
      next(error);
    }
  }
);

// POST /api/users/:id/send-qr-card — admin manually sends registration card email
router.post('/:id/send-qr-card', authMiddleware, roleMiddleware('admin'), async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT id, email, first_name, last_name, role, is_active FROM users WHERE id = $1`,
      [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'User not found' });
    const u = rows[0];
    if (!u.email) return res.status(400).json({ error: 'User has no email address' });

    const displayName = [u.first_name, u.last_name].filter(Boolean).join(' ') || u.email;
    await sendRegistrationCardEmail(u.id, u.email, displayName, u.role);

    // Return updated counts
    const updated = await pool.query(
      `SELECT qr_card_sent_count, qr_card_last_sent FROM users WHERE id = $1`,
      [u.id]
    );
    res.json({
      message: 'Registration card sent',
      qrCardSentCount: updated.rows[0]?.qr_card_sent_count || 0,
      qrCardLastSent: updated.rows[0]?.qr_card_last_sent || null,
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/users/:id/id-card — generate registration card data (admin only)
router.get('/:id/id-card', authMiddleware, roleMiddleware('admin'), async (req, res, next) => {
  try {
    const { id } = req.params;
    const { rows } = await pool.query(
      `SELECT id, email, first_name, last_name, role, is_active, created_at
       FROM users WHERE id = $1`,
      [id]
    );
    if (!rows.length) return res.status(404).json({ error: 'User not found' });
    const u = rows[0];

    // Generate a 365-day card token (same mechanic as /auth/admin/users/:userId/card-token)
    const cardToken = jwt.sign(
      { userId: u.id, cardLogin: true },
      process.env.JWT_SECRET,
      { expiresIn: '365d' }
    );

    const scanUrl = `https://geomedico.com/scan-login?token=${cardToken}`;
    const qrDataUrl = await QRCode.toDataURL(scanUrl, { width: 200, margin: 1 });

    const name = [u.first_name, u.last_name].filter(Boolean).join(' ') || u.email;
    const userIdCode = `GEO-${String(u.id).padStart(6, '0')}`;

    res.set('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.set('Pragma', 'no-cache');
    res.json({ userIdCode, name, role: u.role, email: u.email, regDate: u.created_at, qrDataUrl });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
