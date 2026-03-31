const express = require('express');
const { body, validationResult } = require('express-validator');
const ProviderModel = require('../models/Provider');
const DepartmentModel = require('../models/Department');
const { publishEvent } = require('../config/pubsub');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// Get all providers
router.get('/', authMiddleware, async (req, res, next) => {
  try {
    const { type, city, specialization, isVerified, limit, offset, departmentId, showAll } = req.query;
    const isAdmin = req.user?.role === 'admin';

    const providers = await ProviderModel.list({
      type,
      city,
      specialization,
      isVerified: isVerified !== undefined ? isVerified === 'true' : undefined,
      limit: limit ? parseInt(limit) : undefined,
      offset: offset ? parseInt(offset) : undefined,
      departmentId: departmentId ? parseInt(departmentId) : undefined,
      includeInactive: showAll === 'true' && isAdmin,
    });

    res.json({ providers, count: providers.length });
  } catch (error) {
    next(error);
  }
});

// Search nearby providers
router.get('/nearby', async (req, res, next) => {
  try {
    const { latitude, longitude, radius, type } = req.query;

    if (!latitude || !longitude) {
      return res.status(400).json({ error: 'Latitude and longitude are required' });
    }

    const providers = await ProviderModel.searchNearby(
      parseFloat(latitude),
      parseFloat(longitude),
      radius ? parseFloat(radius) : 10,
      { type }
    );

    res.json({ providers, count: providers.length });
  } catch (error) {
    next(error);
  }
});

// List pending (inactive) provider profiles awaiting admin approval
router.get('/pending', async (req, res, next) => {
  try {
    if (!req.user || req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }
    const providers = await ProviderModel.listPending();
    res.json({ providers, count: providers.length });
  } catch (error) {
    next(error);
  }
});

// Get provider by ID
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const provider = await ProviderModel.findById(id);

    if (!provider) {
      return res.status(404).json({ error: 'Provider not found' });
    }

    res.json({ provider });
  } catch (error) {
    next(error);
  }
});

// Get departments for a hospital provider
router.get('/:id/departments', async (req, res, next) => {
  try {
    const { id } = req.params;
    const provider = await ProviderModel.findById(id);
    if (!provider) {
      return res.status(404).json({ error: 'Provider not found' });
    }
    if (provider.type !== 'hospital') {
      return res.status(400).json({ error: 'Departments applicable only to hospital providers' });
    }
    const departments = await DepartmentModel.getForHospital(id);
    res.json({ departments, count: departments.length });
  } catch (error) {
    next(error);
  }
});

// Approve a pending provider profile
router.patch('/:id/approve', async (req, res, next) => {
  try {
    if (!req.user || req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }
    const provider = await ProviderModel.update(req.params.id, { is_active: true, isVerified: true });
    if (!provider) return res.status(404).json({ error: 'Provider not found' });
    res.json({ message: 'Provider approved', provider });
  } catch (error) {
    next(error);
  }
});

// Reject (delete) a pending provider profile
router.patch('/:id/reject', async (req, res, next) => {
  try {
    if (!req.user || req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }
    await ProviderModel.delete(req.params.id);
    res.json({ message: 'Provider request rejected and removed' });
  } catch (error) {
    next(error);
  }
});

// Create provider
router.post(
  '/',
  [
    body('name').trim().notEmpty(),
    body('type').isIn(['hospital', 'doctor', 'lab', 'pharmacy']),
    body('email').optional().isEmail(),
    body('phone').optional().trim(),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      // Admins create approved providers; doctors/hospitals create pending profiles
      const isAdmin = req.user && req.user.role === 'admin';
      const provider = await ProviderModel.create({ ...req.body, isActive: isAdmin });

      // Publish event
      await publishEvent('provider-events', {
        type: 'PROVIDER_CREATED',
        providerId: provider.id,
        providerType: provider.type,
        timestamp: new Date().toISOString(),
      });

      res.status(201).json({
        message: isAdmin ? 'Provider created successfully' : 'Provider profile submitted. Awaiting admin approval.',
        provider,
        pending: !isAdmin,
      });
    } catch (error) {
      next(error);
    }
  }
);

// Update provider
router.put('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const provider = await ProviderModel.update(id, req.body);

    if (!provider) {
      return res.status(404).json({ error: 'Provider not found' });
    }

    // Publish event
    await publishEvent('provider-events', {
      type: 'PROVIDER_UPDATED',
      providerId: provider.id,
      timestamp: new Date().toISOString(),
    });

    res.json({
      message: 'Provider updated successfully',
      provider,
    });
  } catch (error) {
    next(error);
  }
});

// Rate provider
router.post(
  '/:id/rate',
  [body('rating').isFloat({ min: 1, max: 5 })],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }
      const { id } = req.params;
      const rating = Number(req.body.rating);
      const provider = await ProviderModel.update(id, { rating });
      if (!provider) {
        return res.status(404).json({ error: 'Provider not found' });
      }
      res.json({ message: 'Rating updated', provider });
    } catch (error) {
      next(error);
    }
  }
);

// Delete provider
router.delete('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    await ProviderModel.delete(id);

    res.json({ message: 'Provider deleted successfully' });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
