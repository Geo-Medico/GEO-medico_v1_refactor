const express = require('express');
const { pool } = require('../config/database');
const { publishLabEvent, localBus } = require('../config/pubsub');

const router = express.Router();

// ── Helper: insert notification (non-fatal) ───────────────────────────────────
const insertNotification = async (type, title, body, recipientUserId) => {
  if (!recipientUserId) return;
  try {
    await pool.query(
      'INSERT INTO notifications (type, title, body, recipient_user_id) VALUES ($1, $2, $3, $4)',
      [type, title, body, recipientUserId]
    );
  } catch (e) {
    console.error('[labConsent] insertNotification failed:', e.message);
  }
};

// ── Helper: resolve provider_id → user_id via email join ──────────────────────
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

// ── SSE /stream ───────────────────────────────────────────────────────────────
// Clients connect for real-time lab consent lifecycle updates.
// Auth via ?token= query param (EventSource cannot set Authorization headers).
const LAB_CONSENT_EVENTS = new Set([
  'lab_consent_created', 'lab_consent_selected', 'lab_consent_report_uploaded',
  'lab_consent_completed', 'lab_rated',
]);

router.get('/stream', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  if (res.flushHeaders) res.flushHeaders();
  res.write(': connected\n\n');

  const handler = (payload) => {
    if (!LAB_CONSENT_EVENTS.has(payload.event)) return;
    try {
      res.write(`event: ${payload.event}\ndata: ${JSON.stringify(payload)}\n\n`);
    } catch (_) { /* client disconnected */ }
  };
  localBus.on('lab_event', handler);

  const keepAlive = setInterval(() => {
    try { res.write(': ping\n\n'); } catch (_) {}
  }, 15000);

  req.on('close', () => {
    clearInterval(keepAlive);
    localBus.off('lab_event', handler);
  });
});

// ── GET /api/lab-consent/labs  ────────────────────────────────────────────────
// Returns all active lab providers with avg rating + discount (for patient selection)
router.get('/labs', async (req, res, next) => {
  try {
    const result = await pool.query(`
      SELECT p.id, p.name, p.specialization, p.email, p.phone, p.address, p.city,
             COALESCE(p.discount_percent, 0)    AS discount_percent,
             ROUND(AVG(lr.rating)::NUMERIC, 1)  AS avg_rating,
             COUNT(lr.id)::INTEGER              AS rating_count
      FROM providers p
      LEFT JOIN lab_ratings lr ON lr.lab_provider_id = p.id
      WHERE p.type = 'lab' AND (p.is_active IS NULL OR p.is_active = true)
      GROUP BY p.id
      ORDER BY avg_rating DESC NULLS LAST, p.name
    `);
    res.json({ labs: result.rows });
  } catch (err) { next(err); }
});

// ── GET /api/lab-consent  ─────────────────────────────────────────────────────
// List lab consent requests – filterable by patientId, doctorId, status, appointmentId
router.get('/', async (req, res, next) => {
  try {
    const { patientId, doctorId, status, appointmentId, labProviderId } = req.query;
    const conds = []; const params = []; let i = 1;
    if (patientId)     { conds.push(`lcr.patient_id = $${i++}`);                  params.push(parseInt(patientId)); }
    if (doctorId)      { conds.push(`lcr.doctor_id = $${i++}`);                   params.push(parseInt(doctorId)); }
    if (labProviderId) { conds.push(`lcr.selected_lab_provider_id = $${i++}`);    params.push(parseInt(labProviderId)); }
    if (status)        { conds.push(`lcr.status = $${i++}`);                      params.push(status); }
    if (appointmentId) { conds.push(`lcr.appointment_id = $${i++}`);              params.push(parseInt(appointmentId)); }
    const where = conds.length ? `WHERE ${conds.join(' AND ')}` : '';

    const result = await pool.query(`
      SELECT lcr.*,
             lp.name         AS selected_lab_name,
             lp.specialization AS selected_lab_specialization,
             COALESCE(lp.discount_percent, 0) AS selected_lab_discount,
             ROUND(AVG(lr.rating)::NUMERIC, 1) AS selected_lab_avg_rating,
             COUNT(lr.id)::INTEGER             AS selected_lab_rating_count,
             dp.name         AS doctor_name,
             CONCAT(u.first_name, ' ', u.last_name) AS patient_name,
             EXISTS(
               SELECT 1 FROM lab_ratings lrx
               WHERE lrx.lab_consent_request_id = lcr.id AND lrx.patient_id = lcr.patient_id
             ) AS patient_rated,
             a.appointment_id  AS apmt_ref,
             a.appointment_date AS apmt_date
      FROM lab_consent_requests lcr
      LEFT JOIN providers lp ON lp.id = lcr.selected_lab_provider_id
      LEFT JOIN lab_ratings lr ON lr.lab_provider_id = lcr.selected_lab_provider_id
      LEFT JOIN providers dp ON dp.id = lcr.doctor_id
      LEFT JOIN users u ON u.id = lcr.patient_id
      LEFT JOIN appointments a ON a.id = lcr.appointment_id
      ${where}
      GROUP BY lcr.id, lp.name, lp.specialization, lp.discount_percent, dp.name, u.first_name, u.last_name, a.appointment_id, a.appointment_date
      ORDER BY lcr.created_at DESC
    `, params);

    // Enrich each row with the lab test details
    for (const row of result.rows) {
      if (row.lab_ids?.length) {
        const labRes = await pool.query(
          'SELECT id, name, status, result, units, normal_range, notes FROM labs WHERE id = ANY($1)',
          [row.lab_ids]
        );
        row.labs = labRes.rows;
      } else if (row.appointment_id) {
        // lab_ids not stored — fall back to looking up labs by appointment_id
        const labRes = await pool.query(
          'SELECT id, name, status, result, units, normal_range, notes FROM labs WHERE appointment_id = $1 ORDER BY created_at ASC',
          [row.appointment_id]
        );
        row.labs = labRes.rows;
        // back-fill lab_ids so future calls are fast
        if (labRes.rows.length > 0) {
          const ids = labRes.rows.map((l) => l.id);
          pool.query(
            'UPDATE lab_consent_requests SET lab_ids = $1 WHERE id = $2 AND (lab_ids IS NULL OR lab_ids = \'{}\')',
            [ids, row.id]
          ).catch(() => {});
        }
      } else {
        row.labs = [];
      }
    }

    res.json({ requests: result.rows });
  } catch (err) { next(err); }
});

// ── POST /api/lab-consent  ────────────────────────────────────────────────────
// Doctor creates a lab consent request after prescribing tests
router.post('/', async (req, res, next) => {
  try {
    const { appointmentId, patientId, doctorId, labIds, notes } = req.body;
    if (!patientId || !doctorId) {
      return res.status(400).json({ error: 'patientId and doctorId are required' });
    }

    // Auto-populate lab_ids from any labs already ordered for this appointment
    let resolvedLabIds = labIds || [];
    if ((!resolvedLabIds.length) && appointmentId) {
      const existingLabs = await pool.query(
        'SELECT id FROM labs WHERE appointment_id = $1',
        [parseInt(appointmentId)]
      ).catch(() => ({ rows: [] }));
      resolvedLabIds = existingLabs.rows.map((r) => r.id);
    }

    const doctorRow = await pool.query(
      'SELECT name FROM providers WHERE id = $1 LIMIT 1', [parseInt(doctorId)]
    ).catch(() => ({ rows: [] }));
    const doctorName = doctorRow.rows[0]?.name || 'Your doctor';

    const result = await pool.query(
      `INSERT INTO lab_consent_requests (appointment_id, patient_id, doctor_id, lab_ids, notes)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [appointmentId || null, patientId, doctorId, resolvedLabIds, notes || null]
    );
    const created = result.rows[0];

    publishLabEvent('lab_consent_created', {
      id: created.id, patientId: parseInt(patientId), doctorId: parseInt(doctorId),
      labIds: resolvedLabIds, appointmentId: appointmentId || null,
    }).catch(() => {});

    await insertNotification(
      'LAB_CONSENT_CREATED',
      'Lab Test Request 🔬',
      `${doctorName} has sent you a lab test request. Please open Lab Tests to select your preferred diagnostic lab.`,
      parseInt(patientId)
    );

    res.status(201).json({ request: created });
  } catch (err) { next(err); }
});

// ── POST /api/lab-consent/:id/select-lab  ────────────────────────────────────
// Patient chooses a lab + gives consent
router.post('/:id/select-lab', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { labProviderId, discountApplied } = req.body;
    if (!labProviderId) {
      return res.status(400).json({ error: 'labProviderId is required' });
    }
    const result = await pool.query(
      `UPDATE lab_consent_requests
       SET selected_lab_provider_id = $1,
           discount_applied = $2,
           status = 'consented',
           consent_given_at = NOW(),
           updated_at = NOW()
       WHERE id = $3 AND status = 'pending'
       RETURNING *`,
      [labProviderId, discountApplied ?? null, parseInt(id)]
    );
    if (!result.rows.length) {
      return res.status(404).json({ error: 'Request not found or already processed' });
    }
    const updated = result.rows[0];

    // ── Assign the individual lab test records to the chosen lab provider ──
    // This makes the tests show up in the Lab Portal's queue.
    if (updated.lab_ids?.length) {
      await pool.query(
        'UPDATE labs SET assigned_lab_provider_id = $1, updated_at = CURRENT_TIMESTAMP WHERE id = ANY($2)',
        [parseInt(labProviderId), updated.lab_ids]
      ).catch((e) => console.error('[labConsent] failed to assign lab_ids to provider:', e.message));
    }

    // ── Create a lab_order so the work appears in the lab portal Order Queue ──
    try {
      const genOrderCode = () => `ORD-${Date.now().toString().slice(-7)}`;
      // Idempotent check — skip if an order already exists for this appointment+lab
      const existingOrder = await pool.query(
        'SELECT id FROM lab_orders WHERE consent_request_id = $1 LIMIT 1',
        [parseInt(id)]
      );
      if (!existingOrder.rows.length) {
        const orderCode = genOrderCode();
        const orderRes = await pool.query(
          `INSERT INTO lab_orders
             (order_code, appointment_id, patient_id, doctor_id, lab_provider_id,
              consent_request_id, status, notes)
           VALUES ($1,$2,$3,$4,$5,$6,'new',$7) RETURNING id`,
          [orderCode, updated.appointment_id || null, updated.patient_id,
           updated.doctor_id || null, parseInt(labProviderId),
           parseInt(id), `Consent request #${id}`]
        );
        const orderId = orderRes.rows[0]?.id;
        // Link the labs records to this order
        if (orderId && updated.lab_ids?.length) {
          await pool.query(
            'UPDATE labs SET lab_order_id = $1 WHERE id = ANY($2) AND lab_order_id IS NULL',
            [orderId, updated.lab_ids]
          );
        }
        // Also link labs by appointment+provider for any that were synced without lab_ids
        if (orderId && updated.appointment_id) {
          await pool.query(
            `UPDATE labs SET lab_order_id = $1
             WHERE appointment_id = $2 AND assigned_lab_provider_id = $3 AND lab_order_id IS NULL`,
            [orderId, updated.appointment_id, parseInt(labProviderId)]
          );
        }
        // Write audit entry
        await pool.query(
          `INSERT INTO lab_order_audit (lab_order_id, actor_label, actor_role, trigger_type, to_status, notes)
           VALUES ($1,'patient','patient','consent',$2,$3)`,
          [orderId, 'new', `Order created from consent request #${id}`]
        ).catch(() => {});
        publishLabEvent('lab_order_created', {
          orderId, orderCode, patientId: updated.patient_id, labProviderId: parseInt(labProviderId),
        }).catch(() => {});
      }
    } catch (orderErr) {
      console.error('[labConsent] failed to create lab_order:', orderErr.message);
    }

    const labRow = await pool.query(
      'SELECT name FROM providers WHERE id = $1 LIMIT 1', [labProviderId]
    ).catch(() => ({ rows: [] }));
    const labName = labRow.rows[0]?.name || 'the selected lab';

    publishLabEvent('lab_consent_selected', {
      id: updated.id, patientId: updated.patient_id, doctorId: updated.doctor_id,
      labProviderId: parseInt(labProviderId), labName,
      discountApplied: updated.discount_applied,
    }).catch(() => {});

    const doctorUserId = await getProviderUserId(updated.doctor_id);
    await insertNotification(
      'LAB_CONSENT_SELECTED',
      'Patient Selected a Lab ✅',
      `Patient has selected ${labName} for their lab tests and given consent.`,
      doctorUserId
    );

    const labUserId = await getProviderUserId(labProviderId);
    await insertNotification(
      'LAB_CONSENT_ASSIGNED',
      'New Lab Test Assignment 🧪',
      `A patient has selected your lab for their prescribed tests. Please proceed and upload the report when ready.`,
      labUserId
    );

    res.json({ request: updated });
  } catch (err) { next(err); }
});

// ── POST /api/lab-consent/:id/upload-report  ─────────────────────────────────
// Lab marks report uploaded (optionally stores a URL)
router.post('/:id/upload-report', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { reportUrl } = req.body;
    const result = await pool.query(
      `UPDATE lab_consent_requests
       SET status = 'report_uploaded', report_url = $1, updated_at = NOW()
       WHERE id = $2 AND status = 'consented'
       RETURNING *`,
      [reportUrl || null, parseInt(id)]
    );
    if (!result.rows.length) {
      return res.status(404).json({ error: 'Request not found or not in consented state' });
    }
    const updated = result.rows[0];

    const labRow = await pool.query(
      'SELECT name FROM providers WHERE id = $1 LIMIT 1', [updated.selected_lab_provider_id]
    ).catch(() => ({ rows: [] }));
    const labName = labRow.rows[0]?.name || 'The lab';

    publishLabEvent('lab_consent_report_uploaded', {
      id: updated.id, patientId: updated.patient_id, doctorId: updated.doctor_id,
      labProviderId: updated.selected_lab_provider_id, reportUrl: updated.report_url,
    }).catch(() => {});

    await insertNotification(
      'LAB_REPORT_UPLOADED',
      'Lab Report Ready 📋',
      `${labName} has uploaded your lab report. Please open Lab Tests to view it and rate the lab.`,
      updated.patient_id
    );

    const doctorUserId = await getProviderUserId(updated.doctor_id);
    await insertNotification(
      'LAB_REPORT_UPLOADED',
      'Patient Lab Report Available 📋',
      `A lab report for your patient has been uploaded by ${labName}.`,
      doctorUserId
    );

    res.json({ request: updated });
  } catch (err) { next(err); }
});

// ── POST /api/lab-consent/:id/complete  ──────────────────────────────────────
// Patient views report — marks as completed, ready for rating
router.post('/:id/complete', async (req, res, next) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      `UPDATE lab_consent_requests
       SET status = 'completed', updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [parseInt(id)]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Not found' });
    const updated = result.rows[0];

    publishLabEvent('lab_consent_completed', {
      id: updated.id, patientId: updated.patient_id, doctorId: updated.doctor_id,
    }).catch(() => {});

    res.json({ request: updated });
  } catch (err) { next(err); }
});

module.exports = router;
