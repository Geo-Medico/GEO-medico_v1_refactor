const express = require('express');
const { body, validationResult } = require('express-validator');
const UserModel = require('../models/User');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');

const router = express.Router();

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
    await UserModel.delete(id);
    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
