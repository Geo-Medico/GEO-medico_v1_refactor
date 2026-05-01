const express = require('express');
const { body, validationResult } = require('express-validator');
const axios = require('axios');
const ProviderModel = require('../models/Provider');
const DepartmentModel = require('../models/Department');
const deptSpecAgent = require('../agents/deptSpecializationAgent');
const { publishEvent } = require('../config/pubsub');
const { authMiddleware } = require('../middleware/auth');
const { Pool } = require('pg');

const pool = new Pool({
  host:     process.env.DB_HOST,
  port:     process.env.DB_PORT,
  database: process.env.DB_NAME,
  user:     process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

// Mark a provider session as stale if last_seen_at is > 2 minutes ago
const ONLINE_TIMEOUT_MS = 2 * 60 * 1000;

const router = express.Router();

// ── Dept-Spec Agent admin routes ──────────────────────────────────────────────

/**
 * GET /api/providers/health-tips
 * Public endpoint — returns the latest health tips from all doctors.
 * Each entry: { providerId, name, specialization, avatarUrl, tips: [{title, body, publishedAt}] }
 */
router.get('/health-tips', async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT id, name, specialization, health_tips
       FROM providers
       WHERE type = 'doctor'
         AND is_active = true
         AND health_tips IS NOT NULL
         AND jsonb_array_length(health_tips) > 0
       ORDER BY updated_at DESC
       LIMIT 20`
    );
    const tips = result.rows
      .flatMap((row) => {
        const arr = Array.isArray(row.health_tips) ? row.health_tips : [];
        return arr.map((tip) => ({
          providerId: row.id,
          doctorName: row.name,
          specialization: row.specialization || '',
          title: tip.title || '',
          body: tip.body || '',
          publishedAt: tip.publishedAt || null,
        }));
      })
      .filter((t) => t.title && t.body)
      .sort((a, b) => new Date(b.publishedAt || 0) - new Date(a.publishedAt || 0))
      .slice(0, 12);
    res.json({ tips });
  } catch (error) {
    next(error);
  }
});

/** GET /api/providers/agent/dept-spec/status — view agent status (admin only) */
router.get('/agent/dept-spec/status', (req, res) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  res.json(deptSpecAgent.getStatus());
});

/** POST /api/providers/agent/dept-spec/run — trigger a full sync now (admin only) */
router.post('/agent/dept-spec/run', async (req, res) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  const result = await deptSpecAgent.runSync();
  res.json({ message: 'Dept-spec agent sync complete', result });
});

// ── Online presence ───────────────────────────────────────────────────────────

/**
 * GET /api/providers/online
 * Returns all providers with online_status=true and last_seen_at within 2 min.
 * Public (no auth required) — used by chatbot and patient booking form.
 */
router.get('/online', async (req, res, next) => {
  try {
    const { type, specialization } = req.query;
    const cutoff = new Date(Date.now() - ONLINE_TIMEOUT_MS);
    let q = `
      SELECT id, name, type, specialization, city, rating,
             consultation_fee, operating_hours, online_status, last_seen_at
      FROM providers
      WHERE online_status = TRUE
        AND last_seen_at >= $1
        AND is_active = TRUE
    `;
    const params = [cutoff];
    if (type) { q += ` AND type = $${params.length + 1}`; params.push(type); }
    if (specialization) { q += ` AND specialization ILIKE $${params.length + 1}`; params.push(`%${specialization}%`); }
    q += ' ORDER BY last_seen_at DESC';
    const result = await pool.query(q, params);
    res.json({ providers: result.rows, count: result.rows.length });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/providers/:id/go-online
 * Doctor marks themselves online for video consultations.
 */
router.post('/:id/go-online', authMiddleware, async (req, res, next) => {
  try {
    const providerId = parseInt(req.params.id, 10);
    const { rows } = await pool.query(
      `UPDATE providers
         SET online_status = TRUE, last_seen_at = NOW(), updated_at = NOW()
       WHERE id = $1
       RETURNING id, name, online_status, last_seen_at`,
      [providerId]
    );
    if (!rows.length) return res.status(404).json({ error: 'Provider not found' });
    res.json({ provider: rows[0], message: 'You are now online for video consultations' });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/providers/:id/go-offline
 * Doctor marks themselves offline.
 */
router.post('/:id/go-offline', authMiddleware, async (req, res, next) => {
  try {
    const providerId = parseInt(req.params.id, 10);
    const { rows } = await pool.query(
      `UPDATE providers
         SET online_status = FALSE, updated_at = NOW()
       WHERE id = $1
       RETURNING id, name, online_status`,
      [providerId]
    );
    if (!rows.length) return res.status(404).json({ error: 'Provider not found' });
    res.json({ provider: rows[0], message: 'You are now offline' });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/providers/:id/heartbeat
 * Called every 30s by the doctor portal to keep the online status alive.
 * Lightweight — no auth middleware (uses token from body if present,
 * otherwise relies on client calling frequently enough).
 */
router.post('/:id/heartbeat', authMiddleware, async (req, res, next) => {
  try {
    const providerId = parseInt(req.params.id, 10);
    await pool.query(
      `UPDATE providers SET last_seen_at = NOW() WHERE id = $1 AND online_status = TRUE`,
      [providerId]
    );
    res.json({ ok: true, ts: new Date().toISOString() });
  } catch (err) {
    next(err);
  }
});

// Get all providers
router.get('/', authMiddleware, async (req, res, next) => {
  try {
    const { type, city, specialization, isVerified, limit, offset, departmentId, hospitalId, showAll } = req.query;
    const isAdmin = req.user?.role === 'admin';

    const providers = await ProviderModel.list({
      type,
      city,
      specialization,
      isVerified: isVerified !== undefined ? isVerified === 'true' : undefined,
      limit: limit ? parseInt(limit) : undefined,
      offset: offset ? parseInt(offset) : undefined,
      departmentId: departmentId ? parseInt(departmentId) : undefined,
      hospitalId: hospitalId ? parseInt(hospitalId) : undefined,
      includeInactive: showAll === 'true' && isAdmin,
    });

    res.json({ providers, count: providers.length });
  } catch (error) {
    next(error);
  }
});

// Public doctor list for Abhi chatbot context — no auth required
router.get('/public-doctors', async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT id, name, specialization, city, consultation_fee
       FROM providers
       WHERE type = 'doctor' AND is_active = true
       ORDER BY name ASC
       LIMIT 60`
    );
    res.json({ providers: result.rows, count: result.rows.length });
  } catch (err) { next(err); }
});

// Public stats — live counts for landing page hero and chatbot (no auth)
router.get('/public-stats', async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT
        COUNT(*) FILTER (WHERE type='hospital' AND is_active=true)::int  AS hospitals,
        COUNT(*) FILTER (WHERE type='doctor'   AND is_active=true)::int  AS doctors,
        COALESCE(
          SUM(
            CASE
              WHEN total_beds > 0 THEN total_beds
              WHEN bio ~ 'Beds:\\s*\\d+' THEN
                CAST(regexp_replace(bio, '.*Beds:\\s*(\\d+).*', '\\1', 'i') AS INTEGER)
              ELSE 0
            END
          ) FILTER (WHERE type='hospital' AND is_active=true),
        0)::int AS beds
       FROM providers`
    );
    res.json(result.rows[0]);
  } catch (err) { next(err); }
});

// Public directory — all active onboarded providers (used by landing page marquee)
router.get('/directory', async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT id, name, specialization, type, city
       FROM providers
       WHERE is_active = TRUE
       ORDER BY name ASC`
    );
    res.json({ providers: result.rows, count: result.rows.length });
  } catch (err) {
    next(err);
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

    // If department assignment changed:
    //   1. Immediately sync specialization via agent
    //   2. Immediately sync department_id to MongoDB via user-service
    if (req.body.departmentId !== undefined && provider.department_id) {
      // Fetch the department name so the agent can match the specialization
      pool.query('SELECT name FROM departments WHERE id = $1', [provider.department_id])
        .then(({ rows }) => {
          if (rows[0]) deptSpecAgent.syncOne(provider.id, rows[0].name);
        })
        .catch(() => {});
    }
    if (req.body.departmentId !== undefined && provider.email) {
      const userServiceUrl = process.env.USER_SERVICE_URL || 'http://user-service:3001';
      axios.post(`${userServiceUrl}/api/sync/dept-update`, {
        email: provider.email,
        departmentId: provider.department_id,
      }).catch((err) => console.error('[provider PUT] MongoDB dept sync error:', err.message));
    }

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
