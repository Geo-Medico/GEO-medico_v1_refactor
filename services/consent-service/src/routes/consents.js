const express = require('express');
const { body, validationResult } = require('express-validator');
const ConsentModel = require('../models/Consent');
const { publishEvent } = require('../config/pubsub');

const router = express.Router();

// Get all consents
router.get('/', async (req, res, next) => {
  try {
    const { patientId, providerId, status, consentType } = req.query;

    const consents = await ConsentModel.list({
      patientId: patientId ? parseInt(patientId) : undefined,
      providerId: providerId ? parseInt(providerId) : undefined,
      status,
      consentType,
    });

    res.json({ consents, count: consents.length });
  } catch (error) {
    next(error);
  }
});

// Get consent by ID
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const consent = await ConsentModel.findById(id);

    if (!consent) {
      return res.status(404).json({ error: 'Consent not found' });
    }

    res.json({ consent });
  } catch (error) {
    next(error);
  }
});

// Check consent
router.get('/check/:patientId/:providerId/:consentType', async (req, res, next) => {
  try {
    const { patientId, providerId, consentType } = req.params;

    const consent = await ConsentModel.checkConsent(
      parseInt(patientId),
      parseInt(providerId),
      consentType
    );

    res.json({
      hasConsent: !!consent,
      consent: consent || null,
    });
  } catch (error) {
    next(error);
  }
});

// Doctor requests consent
router.post(
  '/request',
  [
    body('patientId').isInt(),
    body('providerId').isInt(),
    body('consentType').notEmpty(),
    body('purpose').notEmpty(),
    body('durationMinutes').optional().isInt({ min: 1, max: 60 }),
    body('visitsCount').optional().isInt({ min: 1, max: 20 }),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const consent = await ConsentModel.request(req.body);

      await publishEvent('consent-events', {
        type: 'CONSENT_REQUESTED',
        consentId: consent.id,
        patientId: consent.patient_id,
        providerId: consent.provider_id,
        consentType: consent.consent_type,
        timestamp: new Date().toISOString(),
      });

      res.status(201).json({
        message: 'Consent request created',
        consent,
      });
    } catch (error) {
      next(error);
    }
  }
);

// Approve consent
router.post('/:id/approve', async (req, res, next) => {
  try {
    const consent = await ConsentModel.approve(req.params.id, req.body || {});
    if (!consent) {
      return res.status(404).json({ error: 'Consent not found or not pending' });
    }

    await publishEvent('consent-events', {
      type: 'CONSENT_GRANTED',
      consentId: consent.id,
      patientId: consent.patient_id,
      providerId: consent.provider_id,
      consentType: consent.consent_type,
      timestamp: new Date().toISOString(),
    });

    res.json({ message: 'Consent approved', consent });
  } catch (error) {
    next(error);
  }
});

// Reject consent
router.post('/:id/reject', async (req, res, next) => {
  try {
    const consent = await ConsentModel.reject(req.params.id, req.body?.reason);
    if (!consent) {
      return res.status(404).json({ error: 'Consent not found or not pending' });
    }

    await publishEvent('consent-events', {
      type: 'CONSENT_REJECTED',
      consentId: consent.id,
      patientId: consent.patient_id,
      providerId: consent.provider_id,
      consentType: consent.consent_type,
      timestamp: new Date().toISOString(),
    });

    res.json({ message: 'Consent rejected', consent });
  } catch (error) {
    next(error);
  }
});

// Create consent directly (legacy / admin)
router.post(
  '/',
  [
    body('patientId').isInt(),
    body('consentType').notEmpty(),
    body('purpose').notEmpty(),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const consent = await ConsentModel.create({ ...req.body, status: req.body.status || 'active' });

      await publishEvent('consent-events', {
        type: 'CONSENT_GRANTED',
        consentId: consent.id,
        patientId: consent.patient_id,
        providerId: consent.provider_id,
        consentType: consent.consent_type,
        timestamp: new Date().toISOString(),
      });

      res.status(201).json({
        message: 'Consent granted successfully',
        consent,
      });
    } catch (error) {
      next(error);
    }
  }
);

// Revoke consent
router.post('/:id/revoke', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    const consent = await ConsentModel.revoke(id, reason);

    if (!consent) {
      return res.status(404).json({ error: 'Consent not found' });
    }

    await publishEvent('consent-events', {
      type: 'CONSENT_REVOKED',
      consentId: consent.id,
      patientId: consent.patient_id,
      timestamp: new Date().toISOString(),
    });

    res.json({
      message: 'Consent revoked successfully',
      consent,
    });
  } catch (error) {
    next(error);
  }
});

// Expire consents (should be run by cron job)
router.post('/expire', async (req, res, next) => {
  try {
    const expiredConsents = await ConsentModel.expireConsents();
    res.json({
      message: `Expired ${expiredConsents.length} consents`,
      count: expiredConsents.length,
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
