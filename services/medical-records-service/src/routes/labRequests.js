const express = require('express');
const { body, query, param, validationResult } = require('express-validator');
const LabRequestModel = require('../models/LabRequest');
const { publishLabEvent, localBus } = require('../config/pubsub');
const { pool } = require('../config/database');

const router = express.Router();

// ── SSE stream endpoint ───────────────────────────────────────────────────────
// Lab portals and doctor pages connect here.  Events are fed by GCP Pub/Sub
// (all instances receive every event) or the in-process localBus in dev mode.
//
// Auth: EventSource cannot set Authorization headers, so the JWT is passed
// via ?token= query param — accepted by authMiddleware.
router.get('/stream', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no'); // disable nginx / proxy buffering

  if (res.flushHeaders) res.flushHeaders();
  res.write(': connected\n\n');

  // Forward every lab_event from Pub/Sub pull → this SSE client
  const handler = (payload) => {
    try {
      res.write(`event: ${payload.event}\ndata: ${JSON.stringify(payload)}\n\n`);
    } catch (_) { /* client disconnected mid-write */ }
  };
  localBus.on('lab_event', handler);

  // Keep-alive comment every 25 s to prevent idle-timeout disconnects
  const keepAlive = setInterval(() => {
    try { res.write(': ping\n\n'); } catch (_) {}
  }, 25000);

  req.on('close', () => {
    clearInterval(keepAlive);
    localBus.off('lab_event', handler);
  });
});

// ── Validation helper ─────────────────────────────────────────────────────────
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
  next();
};

// ── Doctor: broadcast a lab test request to all registered labs ───────────────
router.post(
  '/',
  [
    body('patientId').isInt({ min: 1 }).withMessage('patientId must be a positive integer'),
    body('testName').trim().notEmpty().withMessage('testName is required'),
  ],
  validate,
  async (req, res, next) => {
    try {
      const request = await LabRequestModel.create({
        patientId:       parseInt(req.body.patientId, 10),
        doctorId:        req.body.doctorId        ? parseInt(req.body.doctorId, 10)        : null,
        appointmentId:   req.body.appointmentId   ? parseInt(req.body.appointmentId, 10)   : null,
        medicalRecordId: req.body.medicalRecordId ? parseInt(req.body.medicalRecordId, 10) : null,
        testName:        req.body.testName,
        visitDate:       req.body.visitDate || null,
        notes:           req.body.notes     || null,
      });

      // Publish to GCP Pub/Sub → all instances → all connected lab portals
      await publishLabEvent('new_request', { request });

      res.status(201).json({ message: 'Lab request broadcast successfully', request });
    } catch (err) {
      next(err);
    }
  }
);

// ── Lab portal: poll for all pending requests (initial load / SSE fallback) ───
router.get('/pending', async (req, res, next) => {
  try {
    const requests = await LabRequestModel.listPending();
    res.json({ requests, count: requests.length });
  } catch (err) {
    next(err);
  }
});

// ── Admin: aggregate lab request counts by status ─────────────────────────────
router.get('/stats', async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT status, COUNT(*)::int AS count FROM lab_requests GROUP BY status`
    );
    const counts = { total: 0, pending: 0, accepted: 0 };
    result.rows.forEach(({ status, count }) => {
      counts.total += count;
      if (status === 'pending')  counts.pending  = count;
      if (status === 'accepted') counts.accepted = count;
    });
    res.json(counts);
  } catch (err) {
    next(err);
  }
});

// ── Lab portal: accept a request (first-come-first-served, atomic) ────────────
router.post(
  '/:id/accept',
  [
    param('id').isInt({ min: 1 }),
    body('labProviderId').isInt({ min: 1 }).withMessage('labProviderId must be a positive integer'),
  ],
  validate,
  async (req, res, next) => {
    try {
      const result = await LabRequestModel.accept(
        parseInt(req.params.id, 10),
        parseInt(req.body.labProviderId, 10)
      );
      if (!result) {
        return res.status(409).json({ error: 'This request has already been accepted by another lab' });
      }

      const { request, lab, labName } = result;

      // Publish to GCP Pub/Sub → all instances receive it:
      //   • lab portals   → remove this card from the Incoming Requests list
      //   • doctor portal → show consent notification (which lab accepted)
      await publishLabEvent('request_accepted', {
        requestId:     request.id,
        labProviderId: request.accepted_lab_id,
        labName,
        testName:      request.test_name,
        patientId:     request.patient_id,
        doctorId:      request.doctor_id,
        appointmentId: request.appointment_id,
        acceptedAt:    request.accepted_at,
      });

      res.json({ message: 'Request accepted successfully', request, lab, labName });
    } catch (err) {
      next(err);
    }
  }
);

// ── Lab portal: list requests accepted by a specific lab ──────────────────────
router.get(
  '/mine',
  [query('labProviderId').isInt({ min: 1 }).withMessage('labProviderId query param required')],
  validate,
  async (req, res, next) => {
    try {
      const requests = await LabRequestModel.listAcceptedByLab(parseInt(req.query.labProviderId, 10));
      res.json({ requests, count: requests.length });
    } catch (err) {
      next(err);
    }
  }
);

module.exports = router;
