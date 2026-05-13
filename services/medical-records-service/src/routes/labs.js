const express = require('express');
const { body, validationResult } = require('express-validator');
const LabModel = require('../models/Lab');
const { publishLabEvent, localBus } = require('../config/pubsub');
const { pool } = require('../config/database');
const { logAudit } = require('../middleware/auditLog');
const { filterByConsent } = require('../middleware/consentGuard');

const router = express.Router();

// ── helper: send non-fatal notification ─────────────────────────────────────
const insertNotification = async (type, title, body, recipientUserId) => {
  if (!recipientUserId) return;
  try {
    await pool.query(
      'INSERT INTO notifications (type, title, body, recipient_user_id) VALUES ($1, $2, $3, $4)',
      [type, title, body, recipientUserId]
    );
  } catch (e) {
    console.error('[labs] insertNotification failed:', e.message);
  }
};

// ── helper: provider_id → user_id ────────────────────────────────────────────
const getProviderUserId = async (providerId) => {
  if (!providerId) return null;
  try {
    const r = await pool.query(
      'SELECT u.id FROM users u JOIN providers p ON LOWER(p.email) = LOWER(u.email) WHERE p.id = $1 LIMIT 1',
      [parseInt(providerId)]
    );
    return r.rows[0]?.id || null;
  } catch { return null; }
};

// ── SSE /stream  — real-time lab result updates ──────────────────────────────
const LAB_RESULT_EVENTS = new Set(['lab_result_updated']);

router.get('/stream', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  if (res.flushHeaders) res.flushHeaders();
  res.write(': connected\n\n');

  const handler = (payload) => {
    if (!LAB_RESULT_EVENTS.has(payload.event)) return;
    try {
      res.write(`event: ${payload.event}\ndata: ${JSON.stringify(payload)}\n\n`);
    } catch (_) {}
  };
  localBus.on('lab_event', handler);

  const ping = setInterval(() => {
    try { res.write(': ping\n\n'); } catch (_) {}
  }, 25000);

  req.on('close', () => {
    clearInterval(ping);
    localBus.off('lab_event', handler);
  });
});

// List labs
router.get('/', async (req, res, next) => {
  try {
    const { medicalRecordId, patientId, providerId, appointmentId, visitDate, assignedLabProviderId } = req.query;
    let records = await LabModel.list({
      medicalRecordId: medicalRecordId ? parseInt(medicalRecordId, 10) : undefined,
      patientId: patientId ? parseInt(patientId, 10) : undefined,
      providerId: providerId ? parseInt(providerId, 10) : undefined,
      appointmentId: appointmentId ? parseInt(appointmentId, 10) : undefined,
      visitDate,
      assignedLabProviderId: assignedLabProviderId ? parseInt(assignedLabProviderId, 10) : undefined,
    });
    // ABDM M1: filter cross-provider records by consent when querying by patientId
    if (patientId) {
      records = await filterByConsent(req, records, parseInt(patientId), 'provider_id');
    }
    res.json({ records, count: records.length });
  } catch (err) {
    next(err);
  }
});

// Sync labs for a medical record / visit (replace existing set)
router.post(
  '/sync',
  [
    body('patientId').isInt(),
    body('providerId').isInt(),
    body('labs').isArray(),
    body('appointmentId').optional().isInt(),
    body('labProviderId').optional().isInt(),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const labs = await LabModel.syncForRecord({
        medicalRecordId: req.body.medicalRecordId,
        patientId: req.body.patientId,
        providerId: req.body.providerId,
        appointmentId: req.body.appointmentId ? parseInt(req.body.appointmentId, 10) : null,
        visitDate: req.body.visitDate,
        labs: req.body.labs,
        labProviderId: req.body.labProviderId ? parseInt(req.body.labProviderId, 10) : null,
      });

      res.status(201).json({ message: 'Labs synced', records: labs });
    } catch (err) {
      next(err);
    }
  }
);

// ── auto-interpret numeric result vs reference range ─────────────────────────
const computeInterpretation = (resultValue, rangeLow, rangeHigh) => {
  const v = parseFloat(resultValue);
  if (isNaN(v)) return null;
  const lo = rangeLow != null ? parseFloat(rangeLow) : null;
  const hi = rangeHigh != null ? parseFloat(rangeHigh) : null;
  if (hi != null && v > hi) return v > hi * 1.5 ? 'critical_high' : 'high';
  if (lo != null && v < lo) return v < lo * 0.5  ? 'critical_low'  : 'low';
  if (lo != null || hi != null) return 'normal';
  return null;
};

// ── auto-advance parent order based on test statuses ────────────────────────
// When all tests are reviewed → advance order from 'collected' → 'review'
// When all tests are completed → advance order to 'completed'
const autoAdvanceOrder = async (labOrderId, triggeredByStatus) => {
  if (!labOrderId) return;
  try {
    const orderRes = await pool.query('SELECT id, status FROM lab_orders WHERE id = $1', [labOrderId]);
    if (!orderRes.rows[0]) return;
    const orderStatus = orderRes.rows[0].status;

    if (triggeredByStatus === 'reviewed' || triggeredByStatus === 'completed') {
      // Check if all tests have reached reviewed or completed state
      const notReviewed = await pool.query(
        `SELECT id FROM labs WHERE lab_order_id = $1 AND status NOT IN ('reviewed','completed') LIMIT 1`,
        [labOrderId]
      );
      if (notReviewed.rows.length === 0 && orderStatus === 'collected') {
        await pool.query(
          `UPDATE lab_orders SET status = 'review', updated_at = NOW() WHERE id = $1`,
          [labOrderId]
        );
        await pool.query(
          `INSERT INTO lab_order_audit (lab_order_id, actor_label, actor_role, trigger_type, from_status, to_status, notes)
           VALUES ($1,'System','system','auto','collected','review','All tests reviewed — automatically advanced to Under Review')`,
          [labOrderId]
        );
        publishLabEvent('lab_order_status_changed', { orderId: labOrderId, fromStatus: 'collected', toStatus: 'review' }).catch(() => {});
      }
    }

    if (triggeredByStatus === 'completed') {
      // Check if all tests are completed
      const notDone = await pool.query(
        `SELECT id FROM labs WHERE lab_order_id = $1 AND status != 'completed' LIMIT 1`,
        [labOrderId]
      );
      if (notDone.rows.length === 0 && orderStatus !== 'completed') {
        await pool.query(
          `UPDATE lab_orders SET status = 'completed', updated_at = NOW() WHERE id = $1`,
          [labOrderId]
        );
        await pool.query(
          `INSERT INTO lab_order_audit (lab_order_id, actor_label, actor_role, trigger_type, from_status, to_status, notes)
           VALUES ($1,'System','system','auto',$2,'completed','All tests completed — automatically marked Completed')`,
          [labOrderId, orderStatus]
        );
        publishLabEvent('lab_order_status_changed', { orderId: labOrderId, fromStatus: orderStatus, toStatus: 'completed' }).catch(() => {});
      }
    }
  } catch (_) { /* non-fatal */ }
};

// Update a single lab
router.put('/:id', async (req, res, next) => {
  try {
    // Compute interpretation from numeric result + ranges
    const { result, units, normalRange, status, notes, priority } = req.body;
    const resultValue = req.body.resultValue ?? (result != null ? parseFloat(result) : undefined);
    const rangeLow    = req.body.rangeLow    ?? null;
    const rangeHigh   = req.body.rangeHigh   ?? null;

    const auto = computeInterpretation(resultValue, rangeLow, rangeHigh);
    const interpretation = req.body.interpretation ?? auto;

    const record = await LabModel.update(req.params.id, {
      ...req.body,
      resultValue: !isNaN(resultValue) ? resultValue : undefined,
      rangeLow,
      rangeHigh,
      interpretation: interpretation || undefined,
      priority: priority || undefined,
    });
    if (!record) return res.status(404).json({ error: 'Lab not found' });
    await logAudit(req, 'UPDATE_LAB_RESULT', 'lab', record.id, record.patient_id, { status: req.body.status || record.status });

    // Auto-advance parent lab order when all tests reach reviewed or completed state
    const effectiveStatus = status ?? record.status;
    if (record.lab_order_id && (effectiveStatus === 'reviewed' || effectiveStatus === 'completed')) {
      autoAdvanceOrder(record.lab_order_id, effectiveStatus);
    }

    // Only notify/publish when a real result is being submitted
    const hasResult = result !== undefined && result !== null && String(result).trim() !== '';
    if (hasResult) {
      // Fire-and-forget: publish SSE event
      publishLabEvent('lab_result_updated', {
        labId:          record.id,
        labOrderId:     record.lab_order_id,
        patientId:      record.patient_id,
        doctorId:       record.doctor_id,
        appointmentId:  record.appointment_id,
        name:           record.name,
        result:         record.result,
        resultValue:    record.result_value,
        normalRange:    record.normal_range,
        interpretation: record.interpretation,
        priority:       record.priority,
        status:         record.status,
      }).catch(() => {});

      // Notify patient
      if (record.patient_id) {
        await insertNotification(
          'LAB_RESULT_READY',
          'Lab Result Ready 🧪',
          `Your result for "${record.name}" is now available. Visit Lab Tests to view it.`,
          record.patient_id
        );
      }

      // Notify doctor (doctor_id is a provider id — resolve to user_id)
      if (record.doctor_id) {
        const doctorUserId = await getProviderUserId(record.doctor_id);
        await insertNotification(
          'LAB_RESULT_READY',
          'Lab Result Ready 🧪',
          `Result for "${record.name}" is ready for your patient (ID ${record.patient_id}).`,
          doctorUserId
        );
      }
    }

    res.json({ message: 'Lab updated', record });
  } catch (err) {
    next(err);
  }
});

// Create a single lab test order
router.post(
  '/',
  [
    body('patientId').isInt({ min: 1 }),
    body('name').trim().notEmpty(),
    body('providerId').optional({ nullable: true }).isInt(),
    body('appointmentId').optional({ nullable: true }).isInt(),
    body('assignedLabProviderId').optional({ nullable: true }).isInt(),
    body('status').optional({ nullable: true }).isIn(['ordered', 'in_progress', 'completed', 'delivered']),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

      // Auto-populate cost from catalogue if testMasterId is provided and cost not given
      const testMasterId = req.body.testMasterId ? parseInt(req.body.testMasterId, 10) : null;
      let cost = req.body.cost != null && req.body.cost !== '' ? parseFloat(req.body.cost) : null;
      if (testMasterId && cost == null) {
        try {
          const masterRes = await pool.query('SELECT cost FROM lab_test_master WHERE id = $1', [testMasterId]);
          if (masterRes.rows[0]?.cost != null) cost = parseFloat(masterRes.rows[0].cost);
        } catch (_) { /* non-fatal */ }
      }

      const record = await LabModel.create({
        medicalRecordId: req.body.medicalRecordId ? parseInt(req.body.medicalRecordId, 10) : null,
        patientId: parseInt(req.body.patientId, 10),
        providerId: req.body.providerId ? parseInt(req.body.providerId, 10) : null,
        appointmentId: req.body.appointmentId ? parseInt(req.body.appointmentId, 10) : null,
        visitDate: req.body.visitDate || null,
        name: req.body.name,
        result: req.body.result || null,
        units: req.body.units || null,
        normalRange: req.body.normalRange || null,
        status: req.body.status || 'ordered',
        notes: req.body.notes || null,
        assignedLabProviderId: req.body.assignedLabProviderId ? parseInt(req.body.assignedLabProviderId, 10) : null,
        testMasterId,
        typeData: req.body.typeData && typeof req.body.typeData === 'object' ? req.body.typeData : null,
        cost,
      });
      res.status(201).json({ message: 'Lab created', record });
    } catch (err) {
      next(err);
    }
  }
);

// Delete a lab test order
router.delete('/:id', async (req, res, next) => {
  try {
    const record = await LabModel.delete(req.params.id);
    if (!record) return res.status(404).json({ error: 'Lab not found' });
    res.json({ message: 'Lab deleted', record });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
