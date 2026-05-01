const express = require('express');
const { body, validationResult } = require('express-validator');
const bcrypt = require('bcryptjs');
const UserModel = require('../models/User');
const { pool } = require('../config/database');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');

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
    body('role').isIn(['patient', 'doctor', 'admin', 'staff', 'hospital', 'nurse', 'lab', 'lab_admin']),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

      const SINGLETON_ROLES = ['admin', 'lab_admin'];
      if (SINGLETON_ROLES.includes(req.body.role)) {
        const count = await UserModel.countByRole(req.body.role);
        if (count > 0) {
          return res.status(409).json({
            error: `An account for this role already exists. Only one ${req.body.role} account is allowed.`,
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
router.get('/', authMiddleware, roleMiddleware('admin', 'doctor', 'hospital', 'lab_admin'), async (req, res, next) => {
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
    body('email').optional().trim().isEmail().withMessage('Invalid email address'),
    body('firstName').optional().trim().notEmpty(),
    body('lastName').optional().trim().notEmpty(),
    body('phone').optional().trim(),
    body('address').optional().trim(),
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

      const updates = {
        email: req.body.email,
        first_name: req.body.firstName,
        last_name: req.body.lastName,
        phone: req.body.phone,
        address: req.body.address,
      };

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

// PATCH /api/users/:id/approve
router.patch('/:id/approve', authMiddleware, roleMiddleware('admin'), async (req, res, next) => {
  try {
    const user = await UserModel.setApprovalStatus(req.params.id, 'approved', req.user.userId, null);
    if (!user) return res.status(404).json({ error: 'User not found' });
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

// GET /api/users/:id/id-card – return registration card data with QR code image
router.get('/:id/id-card', authMiddleware, async (req, res, next) => {
  try {
    const targetId = parseInt(req.params.id);
    const requesterId = req.user.userId;
    const requesterRole = req.user.role;

    if (requesterId !== targetId && requesterRole !== 'admin') {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const { rows } = await pool.query(
      `SELECT id, first_name, last_name, role, email, created_at, user_id_code, qr_token FROM users WHERE id = $1`,
      [targetId]
    );
    if (!rows.length) return res.status(404).json({ error: 'User not found' });
    const user = rows[0];

    // Ensure user_id_code and qr_token exist (lazy generate)
    if (!user.user_id_code || !user.qr_token) {
      const roleCodes = { patient:'PT', doctor:'DR', hospital:'HS', admin:'AD', staff:'ST', nurse:'NS', lab:'LB', lab_admin:'LA' };
      const year = new Date(user.created_at || Date.now()).getFullYear();
      const code = 'GE' + String(year - 2000).padStart(3,'0') + (roleCodes[user.role]||'XX') + String(user.id).padStart(6,'0');
      const token = require('crypto').randomBytes(32).toString('hex');
      await pool.query(
        `UPDATE users SET user_id_code=COALESCE(user_id_code,$1), qr_token=COALESCE(qr_token,$2) WHERE id=$3`,
        [code, token, user.id]
      );
      user.user_id_code = user.user_id_code || code;
      user.qr_token     = user.qr_token     || token;
    }

    const baseUrl = process.env.PUBLIC_URL || 'https://geomedico.com';
    const qrUrl   = `${baseUrl}/qr-login?t=${user.qr_token}`;
    const QRCode  = require('qrcode');
    const qrDataUrl = await QRCode.toDataURL(qrUrl, { width: 220, margin: 2, color: { dark: '#1a1a2e', light: '#ffffff' } });

    res.json({
      userIdCode: user.user_id_code,
      name: `${user.first_name || ''} ${user.last_name || ''}`.trim().toUpperCase(),
      role: user.role,
      email: user.email,
      regDate: user.created_at,
      qrDataUrl,
      qrUrl,
    });
  } catch (error) { next(error); }
});

module.exports = router;

