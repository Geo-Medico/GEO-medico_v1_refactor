/**
 * HPR (Health Professional Registry) Routes
 *
 * POST /api/hpr/verify
 *   Body: { hprId, providerId }
 *   Verifies the supplied HPR ID against NHA's HPR registry.
 *   On success marks providers.abdm_registered = true, stores hpr_id.
 *
 * GET  /api/hpr/status/:providerId
 *   Returns current abdm_registered status + hpr_id for a provider.
 *
 * Credentials (shared with ABHA, from .env):
 *   ABDM_CLIENT_ID, ABDM_CLIENT_SECRET
 *   ABDM_GATEWAY_URL — NHA gateway for access token
 *   ABDM_HPR_BASE_URL — defaults to HPR sandbox
 */

const crypto = require('crypto');
const express = require('express');
const { body, param, validationResult } = require('express-validator');
const { authMiddleware } = require('../middleware/auth');
const { pool } = require('../config/database');

const router = express.Router();

// ── Config ─────────────────────────────────────────────────────────────────
const ABDM_GATEWAY_URL = process.env.ABDM_GATEWAY_URL || 'https://dev.abdm.gov.in/api/hiecm/gateway/v3/sessions';
const ABDM_HPR_BASE_URL = process.env.ABDM_HPR_BASE_URL || 'https://hprsandbox.abdm.gov.in';
const CLIENT_ID     = process.env.ABDM_CLIENT_ID;
const CLIENT_SECRET = process.env.ABDM_CLIENT_SECRET;

// ── Access token (cached, refreshes on expiry) ─────────────────────────────
let _tokenCache = { token: null, expiresAt: 0 };

async function getAccessToken() {
  if (_tokenCache.token && Date.now() < _tokenCache.expiresAt - 30000) {
    return _tokenCache.token;
  }
  if (!CLIENT_ID || !CLIENT_SECRET) {
    throw new Error('ABDM_CLIENT_ID and ABDM_CLIENT_SECRET must be set in environment');
  }
  const res = await fetch(ABDM_GATEWAY_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'REQUEST-ID': crypto.randomUUID(),
      'TIMESTAMP': new Date().toISOString(),
      'X-CM-ID': 'sbx',
    },
    body: JSON.stringify({
      clientId: CLIENT_ID,
      clientSecret: CLIENT_SECRET,
      grantType: 'client_credentials',
    }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`NHA token fetch failed: ${res.status} ${text}`);
  }
  const data = await res.json();
  _tokenCache = {
    token: data.accessToken,
    expiresAt: Date.now() + (data.expiresIn || 1800) * 1000,
  };
  return _tokenCache.token;
}

// Normalize HPR ID — strip leading zeros, dashes; return 14-digit string or original
function normalizeHprId(raw) {
  // Accept "HPR-IN-XXXXXXXXXXXXXXXX" or plain digit string
  const digits = raw.replace(/[^0-9]/g, '');
  return digits || raw.trim();
}

// ── POST /api/hpr/verify ────────────────────────────────────────────────────
router.post(
  '/verify',
  authMiddleware,
  [
    body('hprId').trim().notEmpty().withMessage('hprId is required'),
    body('providerId').isInt({ min: 1 }).withMessage('providerId must be a positive integer'),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { hprId, providerId } = req.body;
      const normalizedId = normalizeHprId(hprId);

      // ── Confirm this provider belongs to the requesting user ─────────────
      const ownerCheck = await pool.query(
        'SELECT id, email, hpr_id, abdm_registered FROM providers WHERE id = $1',
        [providerId]
      );
      if (!ownerCheck.rows.length) {
        return res.status(404).json({ error: 'Provider not found' });
      }
      const provider = ownerCheck.rows[0];

      // Only the provider themselves or an admin may trigger verification
      if (req.user.role !== 'admin' && req.user.email !== provider.email) {
        return res.status(403).json({ error: 'You can only verify your own HPR ID' });
      }

      // ── Call NHA HPR search API ──────────────────────────────────────────
      let nhaProfile = null;
      let nhaError   = null;
      try {
        const token = await getAccessToken();
        // NHA HPR: search doctor by HPR number
        // Endpoint: GET /api/v1/doctors/{hprId}
        const nhaRes = await fetch(
          `${ABDM_HPR_BASE_URL}/api/v1/doctors/${encodeURIComponent(normalizedId)}`,
          {
            method: 'GET',
            headers: {
              Authorization: `Bearer ${token}`,
              'REQUEST-ID': crypto.randomUUID(),
              'TIMESTAMP': new Date().toISOString(),
              Accept: 'application/json',
            },
            signal: AbortSignal.timeout(12000),
          }
        );

        if (nhaRes.ok) {
          nhaProfile = await nhaRes.json();
          console.log('[hpr] NHA HPR response:', JSON.stringify(nhaProfile).slice(0, 400));
        } else {
          const errText = await nhaRes.text();
          console.warn('[hpr] NHA HPR lookup failed:', nhaRes.status, errText.slice(0, 200));
          nhaError = `NHA returned ${nhaRes.status}`;

          // 404 from NHA means HPR ID does not exist in registry
          if (nhaRes.status === 404) {
            return res.status(422).json({
              error: 'HPR ID not found in NHA registry. Please check the ID and try again.',
              nhaStatus: 404,
            });
          }
        }
      } catch (fetchErr) {
        // NHA sandbox may be temporarily unavailable — allow bypass in dev/sandbox mode
        console.error('[hpr] NHA HPR fetch error:', fetchErr.message);
        nhaError = fetchErr.message;
      }

      // ── If NHA is unreachable in sandbox, still save the HPR ID but mark
      //    abdm_registered only when NHA confirmed ──────────────────────────
      const abdmRegistered = nhaProfile !== null; // true only if NHA confirmed
      const now = abdmRegistered ? new Date() : null;

      // Build profile fields from NHA response (if available)
      const updates = {
        hprId: hprId.trim(),
        abdmRegistered,
        abdmRegisteredAt: now,
      };

      if (nhaProfile) {
        // Map NHA HPR fields → providers table columns
        // NHA returns: name, qualification, registrationNumber, council, specialization, yearOfRegistration
        if (nhaProfile.name)               updates.name           = nhaProfile.name;
        if (nhaProfile.specialization)     updates.specialization = nhaProfile.specialization;
        if (nhaProfile.registrationNumber) updates.licenseNumber  = nhaProfile.registrationNumber;
      }

      // ── Persist to DB ────────────────────────────────────────────────────
      const setClauses = [
        'hpr_id = $1',
        'abdm_registered = $2',
        'abdm_registered_at = $3',
        'updated_at = CURRENT_TIMESTAMP',
      ];
      const params = [
        updates.hprId,
        updates.abdmRegistered,
        updates.abdmRegisteredAt,
      ];
      let idx = 4;

      if (updates.name) {
        setClauses.push(`name = $${idx++}`);
        params.push(updates.name);
      }
      if (updates.specialization) {
        setClauses.push(`specialization = $${idx++}`);
        params.push(updates.specialization);
      }
      if (updates.licenseNumber) {
        setClauses.push(`license_number = $${idx++}`);
        params.push(updates.licenseNumber);
      }

      params.push(providerId);
      const updateRes = await pool.query(
        `UPDATE providers SET ${setClauses.join(', ')} WHERE id = $${idx} RETURNING *`,
        params
      );

      const updated = updateRes.rows[0];

      res.json({
        verified: abdmRegistered,
        hprId: updated.hpr_id,
        abdmRegistered: updated.abdm_registered,
        abdmRegisteredAt: updated.abdm_registered_at,
        name: updated.name,
        specialization: updated.specialization,
        licenseNumber: updated.license_number,
        ...(nhaError && !abdmRegistered
          ? { warning: 'NHA registry unreachable — HPR ID saved but not yet verified. Try again later.' }
          : {}),
      });
    } catch (error) {
      next(error);
    }
  }
);

// ── GET /api/hpr/status/:providerId ────────────────────────────────────────
router.get(
  '/status/:providerId',
  authMiddleware,
  [param('providerId').isInt({ min: 1 })],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }
      const { providerId } = req.params;
      const result = await pool.query(
        'SELECT hpr_id, abdm_registered, abdm_registered_at FROM providers WHERE id = $1',
        [providerId]
      );
      if (!result.rows.length) {
        return res.status(404).json({ error: 'Provider not found' });
      }
      res.json(result.rows[0]);
    } catch (error) {
      next(error);
    }
  }
);

module.exports = router;
