// ─────────────────────────────────────────────────────────────────────────────
// Lab Orders — lifecycle management for grouped lab test orders
// Tables used: lab_orders, labs (via lab_order_id), lab_order_audit
// All existing tables are only extended (ADD COLUMN IF NOT EXISTS) — no breaking changes
// ─────────────────────────────────────────────────────────────────────────────
const express = require('express');
const { pool } = require('../config/database');
const { publishLabEvent } = require('../config/pubsub');

const router = express.Router();

// ── helpers ──────────────────────────────────────────────────────────────────

const genOrderCode = () => `ORD-${Date.now().toString().slice(-7)}`;

const VALID_STATUSES = ['new', 'collected', 'review', 'completed', 'cancelled'];
const NEXT_STATUS    = { new: 'collected', collected: 'review', review: 'completed' };

async function writeAudit(client, { labOrderId, labId, actorUserId, actorLabel, actorRole, triggerType, fromStatus, toStatus, notes }) {
  await client.query(
    `INSERT INTO lab_order_audit
       (lab_order_id, lab_id, actor_user_id, actor_label, actor_role, trigger_type, from_status, to_status, notes)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
    [labOrderId || null, labId || null, actorUserId || null, actorLabel || null,
     actorRole || null, triggerType || 'manual', fromStatus || null, toStatus || null, notes || null]
  );
}

// ── GET /api/lab-orders — list orders for a lab (with counts) ────────────────
router.get('/', async (req, res, next) => {
  try {
    const { labProviderId, status, appointmentId, patientId, page = '1', limit = '50' } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    const conds = ['1=1']; const params = []; let i = 1;

    // Security: lab-role users must always filter by their own labProviderId.
    // If a lab role caller sends no labProviderId, return empty rather than leaking all orders.
    if (!labProviderId && !appointmentId && !patientId && req.user?.role === 'lab') {
      return res.json({ orders: [], count: 0 });
    }

    if (labProviderId) { conds.push(`lo.lab_provider_id = $${i++}`); params.push(parseInt(labProviderId)); }
    if (status)        { conds.push(`lo.status = $${i++}`);          params.push(status); }
    if (appointmentId) { conds.push(`lo.appointment_id = $${i++}`);  params.push(parseInt(appointmentId)); }
    if (patientId)     { conds.push(`lo.patient_id = $${i++}`);      params.push(parseInt(patientId)); }

    params.push(parseInt(limit), offset);

    const result = await pool.query(`
      SELECT lo.*,
        TRIM(COALESCE(u.first_name,'') || ' ' || COALESCE(u.last_name,'')) AS patient_name,
        dp.name AS doctor_name,
        lp.name AS lab_name,
        a.appointment_id AS appointment_number,
        COUNT(l.id)::INTEGER                                                  AS test_count,
        COUNT(l.id) FILTER (WHERE l.status = 'completed')::INTEGER            AS completed_count,
        COUNT(l.id) FILTER (WHERE l.priority IN ('urgent','critical'))::INTEGER AS urgent_count
      FROM lab_orders lo
      LEFT JOIN users u       ON u.id   = lo.patient_id
      LEFT JOIN providers dp  ON dp.id  = lo.doctor_id
      LEFT JOIN providers lp  ON lp.id  = lo.lab_provider_id
      LEFT JOIN appointments a ON a.id  = lo.appointment_id
      LEFT JOIN labs l         ON l.lab_order_id = lo.id
      WHERE ${conds.join(' AND ')}
      GROUP BY lo.id, u.first_name, u.last_name, dp.name, lp.name, a.appointment_id
      ORDER BY lo.created_at DESC
      LIMIT $${i} OFFSET $${i + 1}
    `, params);

    res.json({ orders: result.rows, count: result.rowCount });
  } catch (err) { next(err); }
});

// ── GET /api/lab-orders/audit/log — audit events ─────────────────────────────
// Must be declared BEFORE /:id to avoid "audit" being treated as an id
router.get('/audit/log', async (req, res, next) => {
  try {
    const { labProviderId, date, page = '1', limit = '100' } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    const conds = ['1=1']; const params = []; let i = 1;

    if (labProviderId) { conds.push(`lo.lab_provider_id = $${i++}`); params.push(parseInt(labProviderId)); }
    if (date)          { conds.push(`a.created_at::date = $${i++}`); params.push(date); }
    params.push(parseInt(limit), offset);

    const result = await pool.query(`
      SELECT a.*,
        lo.order_code,
        TRIM(COALESCE(pu.first_name,'') || ' ' || COALESCE(pu.last_name,'')) AS patient_name,
        TRIM(COALESCE(au.first_name,'') || ' ' || COALESCE(au.last_name,'')) AS actor_name_resolved
      FROM lab_order_audit a
      LEFT JOIN lab_orders lo ON lo.id  = a.lab_order_id
      LEFT JOIN users pu       ON pu.id = lo.patient_id
      LEFT JOIN users au       ON au.id = a.actor_user_id
      WHERE ${conds.join(' AND ')}
      ORDER BY a.created_at DESC
      LIMIT $${i} OFFSET $${i + 1}
    `, params);

    res.json({ events: result.rows, count: result.rowCount });
  } catch (err) { next(err); }
});

// ── GET /api/lab-orders/:id — order detail with tests + lifecycle ─────────────
router.get('/:id', async (req, res, next) => {
  try {
    const orderRes = await pool.query(`
      SELECT lo.*,
        TRIM(COALESCE(u.first_name,'') || ' ' || COALESCE(u.last_name,'')) AS patient_name,
        dp.name AS doctor_name,
        lp.name AS lab_name,
        a.appointment_id AS appointment_number
      FROM lab_orders lo
      LEFT JOIN users u       ON u.id  = lo.patient_id
      LEFT JOIN providers dp  ON dp.id = lo.doctor_id
      LEFT JOIN providers lp  ON lp.id = lo.lab_provider_id
      LEFT JOIN appointments a ON a.id = lo.appointment_id
      WHERE lo.id = $1
    `, [req.params.id]);

    if (!orderRes.rows[0]) return res.status(404).json({ error: 'Order not found' });

    const testsRes = await pool.query(`
      SELECT l.*, TRIM(COALESCE(u.first_name,'') || ' ' || COALESCE(u.last_name,'')) AS patient_name
      FROM labs l
      LEFT JOIN users u ON u.id = l.patient_id
      WHERE l.lab_order_id = $1
      ORDER BY l.name
    `, [req.params.id]);

    const auditRes = await pool.query(`
      SELECT a.*, TRIM(COALESCE(u.first_name,'') || ' ' || COALESCE(u.last_name,'')) AS actor_name_resolved
      FROM lab_order_audit a
      LEFT JOIN users u ON u.id = a.actor_user_id
      WHERE a.lab_order_id = $1
      ORDER BY a.created_at ASC
    `, [req.params.id]);

    res.json({ ...orderRes.rows[0], tests: testsRes.rows, audit: auditRes.rows });
  } catch (err) { next(err); }
});

// ── POST /api/lab-orders — create order (or return existing) ─────────────────
router.post('/', async (req, res, next) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { appointmentId, patientId, doctorId, labProviderId, consentRequestId, orderType, orderCategory, notes } = req.body;
    if (!patientId) { await client.query('ROLLBACK'); return res.status(400).json({ error: 'patientId is required' }); }

    // Resolve lab provider: use explicitly chosen labProviderId only.
    // Auto-routing by category (ORDER BY id LIMIT 1) was removed because it routed
    // ALL orders to whichever single lab happened to have a matching specialization,
    // flooding that lab with unrelated orders. Orders without an explicit lab selection
    // are stored with lab_provider_id = NULL and remain in the unassigned pool.
    let resolvedLabProviderId = labProviderId ? parseInt(labProviderId) : null;

    // Idempotent — return existing order if one already exists for this appointment+lab
    if (appointmentId && resolvedLabProviderId) {
      const existing = await client.query(
        'SELECT id, order_code FROM lab_orders WHERE appointment_id = $1 AND lab_provider_id = $2 LIMIT 1',
        [parseInt(appointmentId), resolvedLabProviderId]
      );
      if (existing.rows[0]) {
        await client.query('ROLLBACK');
        return res.status(200).json({ ...existing.rows[0], alreadyExists: true });
      }
    }

    const orderCode = genOrderCode();
    const orderRes = await client.query(
      `INSERT INTO lab_orders
         (order_code, appointment_id, patient_id, doctor_id, lab_provider_id,
          consent_request_id, status, notes)
       VALUES ($1,$2,$3,$4,$5,$6,'new',$7) RETURNING *`,
      [orderCode, appointmentId || null, parseInt(patientId), doctorId || null,
       resolvedLabProviderId || null, consentRequestId || null,
       notes || null]
    );
    const order = orderRes.rows[0];

    // Link existing unlinked labs for this appointment + lab provider to this new order
    if (appointmentId && resolvedLabProviderId) {
      await client.query(
        `UPDATE labs SET lab_order_id = $1
         WHERE appointment_id = $2 AND assigned_lab_provider_id = $3 AND lab_order_id IS NULL`,
        [order.id, parseInt(appointmentId), resolvedLabProviderId]
      );
    }

    await writeAudit(client, {
      labOrderId:  order.id,
      toStatus:    'new',
      triggerType: 'system',
      notes:       `Order ${orderCode} created`,
    });

    await client.query('COMMIT');
    publishLabEvent('lab_order_created', { orderId: order.id, orderCode, patientId, labProviderId: resolvedLabProviderId }).catch(() => {});
    res.status(201).json(order);
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally { client.release(); }
});

// ── PATCH /api/lab-orders/:id/status — advance lifecycle ─────────────────────
router.patch('/:id/status', async (req, res, next) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { status, actorUserId, actorLabel, actorRole, notes } = req.body;

    if (!VALID_STATUSES.includes(status)) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: `Invalid status. Must be one of: ${VALID_STATUSES.join(', ')}` });
    }

    const orderRes = await client.query('SELECT * FROM lab_orders WHERE id = $1', [req.params.id]);
    if (!orderRes.rows[0]) { await client.query('ROLLBACK'); return res.status(404).json({ error: 'Order not found' }); }
    const order = orderRes.rows[0];

    await client.query('UPDATE lab_orders SET status = $1, updated_at = NOW() WHERE id = $2', [status, req.params.id]);

    // Cascade status to linked tests
    if (status === 'collected') {
      // Mark ordered tests as in_progress when sample is collected
      await client.query(
        `UPDATE labs SET status = 'in_progress', collected_at = NOW(), updated_at = NOW()
         WHERE lab_order_id = $1 AND status = 'ordered'`,
        [req.params.id]
      );
    } else if (status === 'completed') {
      // Mark all in-progress tests as completed
      await client.query(
        `UPDATE labs SET status = 'completed', reviewed_at = NOW(), updated_at = NOW()
         WHERE lab_order_id = $1 AND status != 'completed'`,
        [req.params.id]
      );
    }

    await writeAudit(client, {
      labOrderId:  req.params.id,
      actorUserId, actorLabel, actorRole,
      fromStatus:  order.status,
      toStatus:    status,
      triggerType: 'manual',
      notes,
    });

    await client.query('COMMIT');
    publishLabEvent('lab_order_status_changed', {
      orderId: req.params.id, fromStatus: order.status, toStatus: status,
      patientId: order.patient_id, labProviderId: order.lab_provider_id,
    }).catch(() => {});

    res.json({ success: true, orderId: req.params.id, status, prev: order.status });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally { client.release(); }
});

// ── PATCH /api/lab-orders/:id — update notes / report_url ───────────────────
router.patch('/:id', async (req, res, next) => {
  try {
    const { notes, reportUrl } = req.body;
    const result = await pool.query(
      `UPDATE lab_orders SET notes = COALESCE($1, notes), report_url = COALESCE($2, report_url), updated_at = NOW()
       WHERE id = $3 RETURNING *`,
      [notes ?? null, reportUrl ?? null, req.params.id]
    );
    if (!result.rows[0]) return res.status(404).json({ error: 'Order not found' });
    res.json(result.rows[0]);
  } catch (err) { next(err); }
});

module.exports = router;
