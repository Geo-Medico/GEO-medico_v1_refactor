/**
 * Hospital Billing Routes
 * Mounted at /api/hospital-billing (authMiddleware applied in index.js)
 * Mounted at /api/dept-billing    (departmentAuth applied in index.js)
 */
const express = require('express');
const { pool } = require('../config/database');
const { departmentAuth } = require('../middleware/departmentAuth');

const router = express.Router();

// ─────────────────────────────────────────────────────────────────────────────
// Helper: seed default subscription plans for a department (idempotent)
// ─────────────────────────────────────────────────────────────────────────────
const DEFAULT_PLANS = [
  {
    plan_tier: 'BASIC',
    plan_name: 'Basic Plan',
    monthly_fee: 2999,
    yearly_fee: 29990,
    setup_fee: 0,
    modules_included: ['APPOINTMENTS', 'EHR'],
    max_doctors: 5,
    max_staff: 20,
    max_monthly_appointments: 200,
    storage_gb: 5,
    features: ['patient_portal'],
  },
  {
    plan_tier: 'STANDARD',
    plan_name: 'Standard Plan',
    monthly_fee: 5999,
    yearly_fee: 59990,
    setup_fee: 0,
    modules_included: ['APPOINTMENTS', 'EHR', 'BILLING', 'LAB'],
    max_doctors: 10,
    max_staff: 50,
    max_monthly_appointments: 500,
    storage_gb: 10,
    features: ['patient_portal', 'analytics'],
  },
  {
    plan_tier: 'PREMIUM',
    plan_name: 'Premium Plan',
    monthly_fee: 9999,
    yearly_fee: 99990,
    setup_fee: 0,
    modules_included: ['APPOINTMENTS', 'EHR', 'BILLING', 'LAB', 'PHARMACY'],
    max_doctors: 20,
    max_staff: 100,
    max_monthly_appointments: 1000,
    storage_gb: 25,
    features: ['patient_portal', 'analytics', 'api_access', 'telemedicine'],
  },
  {
    plan_tier: 'ENTERPRISE',
    plan_name: 'Enterprise Plan',
    monthly_fee: 19999,
    yearly_fee: 199990,
    setup_fee: 5000,
    modules_included: ['APPOINTMENTS', 'EHR', 'BILLING', 'LAB', 'PHARMACY', 'TELEMEDICINE'],
    max_doctors: 100,
    max_staff: 500,
    max_monthly_appointments: 5000,
    storage_gb: 100,
    features: ['patient_portal', 'analytics', 'api_access', 'telemedicine', 'custom_branding'],
  },
];

async function seedDefaultPlans(departmentId, client) {
  for (const p of DEFAULT_PLANS) {
    await client.query(
      `INSERT INTO department_subscription_plans
         (department_id, plan_name, plan_tier, monthly_fee, yearly_fee, setup_fee,
          modules_included, max_doctors, max_staff, max_monthly_appointments, storage_gb, features)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
       ON CONFLICT (department_id, plan_tier) DO NOTHING`,
      [
        departmentId, p.plan_name, p.plan_tier, p.monthly_fee, p.yearly_fee, p.setup_fee,
        JSON.stringify(p.modules_included), p.max_doctors, p.max_staff,
        p.max_monthly_appointments, p.storage_gb, JSON.stringify(p.features),
      ]
    );
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// HOSPITAL ADMIN ENDPOINTS (auth via JWT middleware applied in index.js)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * GET /api/hospital-billing/summary/:hospitalId
 * Billing summary for all departments of a hospital (current month)
 */
router.get('/summary/:hospitalId', async (req, res) => {
  try {
    const { hospitalId } = req.params;
    const result = await pool.query(
      `SELECT
         d.id                                      AS department_id,
         d.name                                    AS department_name,
         COALESCE(SUM(dr.amount), 0)               AS revenue,
         COALESCE(SUM(dr.collected_amount), 0)     AS collected,
         COALESCE(SUM(COALESCE(dr.pending_amount, dr.amount - dr.collected_amount)), 0) AS pending,
         ds.subscription_status,
         ds.end_date                               AS subscription_expiry,
         dsp.plan_tier,
         dsp.plan_name
       FROM hospital_departments hd
       JOIN departments d ON hd.department_id = d.id
       LEFT JOIN department_revenue dr
              ON d.id = dr.department_id
             AND dr.revenue_date >= date_trunc('month', CURRENT_DATE)
       LEFT JOIN department_subscriptions ds
              ON d.id = ds.department_id
             AND ds.subscription_status = 'ACTIVE'
       LEFT JOIN department_subscription_plans dsp ON ds.plan_id = dsp.id
       WHERE hd.hospital_provider_id = $1
       GROUP BY d.id, d.name, ds.subscription_status, ds.end_date, dsp.plan_tier, dsp.plan_name
       ORDER BY d.name`,
      [hospitalId]
    );
    res.json(result.rows);
  } catch (err) {
    console.error('[hospital-billing] summary error:', err);
    res.status(500).json({ error: 'Failed to fetch billing summary' });
  }
});

/**
 * GET /api/hospital-billing/financial-report/:hospitalId
 * Financial report for a date range
 */
router.get('/financial-report/:hospitalId', async (req, res) => {
  try {
    const { hospitalId } = req.params;
    const { fromDate, toDate } = req.query;
    const from = fromDate || new Date(new Date().setDate(1)).toISOString().split('T')[0];
    const to   = toDate   || new Date().toISOString().split('T')[0];

    const [revResult, expResult, deptResult] = await Promise.all([
      pool.query(
        `SELECT COALESCE(SUM(dr.amount), 0) AS total_revenue,
                COALESCE(SUM(dr.collected_amount), 0) AS collected_revenue
         FROM hospital_departments hd
         JOIN department_revenue dr ON hd.department_id = dr.department_id
         WHERE hd.hospital_provider_id = $1
           AND dr.revenue_date BETWEEN $2 AND $3`,
        [hospitalId, from, to]
      ),
      pool.query(
        `SELECT COALESCE(SUM(dbi.total_amount), 0) AS total_expenses
         FROM hospital_departments hd
         JOIN department_billing_items dbi ON hd.department_id = dbi.department_id
         WHERE hd.hospital_provider_id = $1
           AND dbi.transaction_date BETWEEN $2 AND $3`,
        [hospitalId, from, to]
      ),
      pool.query(
        `SELECT COUNT(DISTINCT hd.department_id) AS active_departments
         FROM hospital_departments hd
         JOIN department_subscriptions ds ON hd.department_id = ds.department_id
         WHERE hd.hospital_provider_id = $1
           AND ds.subscription_status = 'ACTIVE'`,
        [hospitalId]
      ),
    ]);

    const revenue    = parseFloat(revResult.rows[0]?.total_revenue  || 0);
    const collected  = parseFloat(revResult.rows[0]?.collected_revenue || 0);
    const expenses   = parseFloat(expResult.rows[0]?.total_expenses || 0);
    const activeDepts = parseInt(deptResult.rows[0]?.active_departments || 0, 10);

    res.json({
      from_date:          from,
      to_date:            to,
      total_revenue:      revenue,
      collected_revenue:  collected,
      pending_revenue:    revenue - collected,
      total_expenses:     expenses,
      net_profit:         revenue - expenses,
      active_departments: activeDepts,
    });
  } catch (err) {
    console.error('[hospital-billing] financial-report error:', err);
    res.status(500).json({ error: 'Failed to fetch financial report' });
  }
});

/**
 * GET /api/hospital-billing/plans/:departmentId
 * Get available subscription plans for a department (seed defaults if none exist)
 */
router.get('/plans/:departmentId', async (req, res) => {
  try {
    const { departmentId } = req.params;
    const client = await pool.connect();
    try {
      await seedDefaultPlans(parseInt(departmentId, 10), client);
      const result = await client.query(
        `SELECT * FROM department_subscription_plans
         WHERE department_id = $1 AND is_active = true
         ORDER BY monthly_fee ASC`,
        [departmentId]
      );
      res.json(result.rows);
    } finally {
      client.release();
    }
  } catch (err) {
    console.error('[hospital-billing] plans error:', err);
    res.status(500).json({ error: 'Failed to fetch plans' });
  }
});

/**
 * POST /api/hospital-billing/subscribe
 * Subscribe a department to a plan
 * Body: { departmentId, planTier, billingCycle, hospitalProviderId }
 */
router.post('/subscribe', async (req, res) => {
  const { departmentId, planTier, billingCycle = 'MONTHLY', hospitalProviderId } = req.body;
  if (!departmentId || !planTier || !hospitalProviderId) {
    return res.status(400).json({ error: 'departmentId, planTier, and hospitalProviderId are required' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Seed default plans if not present
    await seedDefaultPlans(parseInt(departmentId, 10), client);

    // Fetch the requested plan
    const planRes = await client.query(
      `SELECT * FROM department_subscription_plans
       WHERE department_id = $1 AND plan_tier = $2 AND is_active = true`,
      [departmentId, planTier]
    );
    if (planRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Plan not found' });
    }
    const plan = planRes.rows[0];

    // Cancel any existing active subscription
    await client.query(
      `UPDATE department_subscriptions
       SET subscription_status = 'CANCELLED', end_date = CURRENT_DATE, updated_at = NOW()
       WHERE department_id = $1 AND subscription_status = 'ACTIVE'`,
      [departmentId]
    );

    const startDate = new Date();
    const endDate   = new Date(startDate);
    if (billingCycle === 'YEARLY') {
      endDate.setFullYear(endDate.getFullYear() + 1);
    } else if (billingCycle === 'QUARTERLY') {
      endDate.setMonth(endDate.getMonth() + 3);
    } else {
      endDate.setMonth(endDate.getMonth() + 1);
    }

    const amount = parseFloat(
      billingCycle === 'YEARLY' ? (plan.yearly_fee || plan.monthly_fee * 12) : plan.monthly_fee
    );

    // Create invoice
    const invoiceNumber = `INV-DEPT-${departmentId}-${Date.now()}`;
    const invoiceRes = await client.query(
      `INSERT INTO invoices (invoice_number, billed_to_id, billed_to_type, total_amount, due_date, description)
       VALUES ($1, $2, 'DEPARTMENT', $3, $4, $5)
       RETURNING invoice_id`,
      [invoiceNumber, departmentId, amount, endDate.toISOString().split('T')[0],
       `${plan.plan_name} subscription (${billingCycle})`]
    );
    const invoiceId = invoiceRes.rows[0].invoice_id;

    // Create subscription
    const subRes = await client.query(
      `INSERT INTO department_subscriptions
         (department_id, plan_id, hospital_provider_id, start_date, end_date,
          billing_cycle, amount_paid, payment_status, last_invoice_id,
          next_billing_date, current_usage, subscription_status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'PAID', $8, $9,
               '{"appointments":0,"doctors":0,"storage_gb":0}', 'ACTIVE')
       ON CONFLICT (department_id, plan_id, start_date) DO UPDATE SET
         subscription_status  = 'ACTIVE',
         end_date             = EXCLUDED.end_date,
         hospital_provider_id = EXCLUDED.hospital_provider_id,
         billing_cycle        = EXCLUDED.billing_cycle,
         amount_paid          = EXCLUDED.amount_paid,
         payment_status       = EXCLUDED.payment_status,
         last_invoice_id      = EXCLUDED.last_invoice_id,
         next_billing_date    = EXCLUDED.next_billing_date,
         updated_at           = NOW()
       RETURNING *`,
      [departmentId, plan.id, hospitalProviderId,
       startDate.toISOString().split('T')[0], endDate.toISOString().split('T')[0],
       billingCycle, amount, invoiceId, endDate.toISOString().split('T')[0]]
    );

    // Create billing item for the subscription charge
    const taxAmount = Math.round(amount * 0.18 * 100) / 100;
    await client.query(
      `INSERT INTO department_billing_items
         (department_id, subscription_id, invoice_number, charge_type,
          unit_price, quantity, subtotal, tax_amount, total_amount,
          description, payment_status, payment_date)
       VALUES ($1, $2, $3, 'SUBSCRIPTION', $4, 1, $4, $5, $6, $7, 'PAID', NOW())`,
      [departmentId, subRes.rows[0].id, invoiceNumber, amount, taxAmount,
       amount + taxAmount, `${plan.plan_name} (${billingCycle})`]
    );

    await client.query('COMMIT');

    res.status(201).json({
      subscription: subRes.rows[0],
      invoice_id: invoiceId,
      invoice_number: invoiceNumber,
      plan: plan,
    });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('[hospital-billing] subscribe error:', err);
    res.status(500).json({ error: 'Failed to create subscription' });
  } finally {
    client.release();
  }
});

/**
 * POST /api/hospital-billing/upgrade/:departmentId
 * Upgrade/change subscription plan
 * Body: { newPlanTier, billingCycle }
 */
router.post('/upgrade/:departmentId', async (req, res) => {
  const { departmentId } = req.params;
  const { newPlanTier, billingCycle = 'MONTHLY' } = req.body;
  if (!newPlanTier) return res.status(400).json({ error: 'newPlanTier is required' });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const currentSub = await client.query(
      `SELECT * FROM department_subscriptions
       WHERE department_id = $1 AND subscription_status = 'ACTIVE'`,
      [departmentId]
    );

    const newPlan = await client.query(
      `SELECT * FROM department_subscription_plans
       WHERE department_id = $1 AND plan_tier = $2 AND is_active = true`,
      [departmentId, newPlanTier]
    );
    if (newPlan.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Plan not found' });
    }
    const plan = newPlan.rows[0];
    const hospitalProviderId = currentSub.rows[0]?.hospital_provider_id;

    // Cancel current
    await client.query(
      `UPDATE department_subscriptions
       SET subscription_status = 'CANCELLED', end_date = CURRENT_DATE, updated_at = NOW()
       WHERE department_id = $1 AND subscription_status = 'ACTIVE'`,
      [departmentId]
    );

    const startDate = new Date();
    const endDate   = new Date(startDate);
    if (billingCycle === 'YEARLY') {
      endDate.setFullYear(endDate.getFullYear() + 1);
    } else if (billingCycle === 'QUARTERLY') {
      endDate.setMonth(endDate.getMonth() + 3);
    } else {
      endDate.setMonth(endDate.getMonth() + 1);
    }

    const amount = parseFloat(
      billingCycle === 'YEARLY' ? (plan.yearly_fee || plan.monthly_fee * 12) : plan.monthly_fee
    );
    const invoiceNumber = `INV-UPG-${departmentId}-${Date.now()}`;

    const invoiceRes = await client.query(
      `INSERT INTO invoices (invoice_number, billed_to_id, billed_to_type, total_amount, due_date, description)
       VALUES ($1, $2, 'DEPARTMENT', $3, $4, $5)
       RETURNING invoice_id`,
      [invoiceNumber, departmentId, amount, endDate.toISOString().split('T')[0],
       `Upgraded to ${plan.plan_name} (${billingCycle})`]
    );
    const invoiceId = invoiceRes.rows[0].invoice_id;

    const subRes = await client.query(
      `INSERT INTO department_subscriptions
         (department_id, plan_id, hospital_provider_id, start_date, end_date,
          billing_cycle, amount_paid, payment_status, last_invoice_id,
          next_billing_date, current_usage, subscription_status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'PAID', $8, $9,
               '{"appointments":0,"doctors":0,"storage_gb":0}', 'ACTIVE')
       ON CONFLICT (department_id, plan_id, start_date) DO UPDATE SET
         subscription_status  = 'ACTIVE',
         end_date             = EXCLUDED.end_date,
         hospital_provider_id = EXCLUDED.hospital_provider_id,
         billing_cycle        = EXCLUDED.billing_cycle,
         amount_paid          = EXCLUDED.amount_paid,
         payment_status       = EXCLUDED.payment_status,
         last_invoice_id      = EXCLUDED.last_invoice_id,
         next_billing_date    = EXCLUDED.next_billing_date,
         updated_at           = NOW()
       RETURNING *`,
      [departmentId, plan.id, hospitalProviderId,
       startDate.toISOString().split('T')[0], endDate.toISOString().split('T')[0],
       billingCycle, amount, invoiceId, endDate.toISOString().split('T')[0]]
    );

    const taxAmount = Math.round(amount * 0.18 * 100) / 100;
    await client.query(
      `INSERT INTO department_billing_items
         (department_id, subscription_id, invoice_number, charge_type,
          unit_price, quantity, subtotal, tax_amount, total_amount,
          description, payment_status, payment_date)
       VALUES ($1, $2, $3, 'SUBSCRIPTION', $4, 1, $4, $5, $6, $7, 'PAID', NOW())`,
      [departmentId, subRes.rows[0].id, invoiceNumber, amount, taxAmount,
       amount + taxAmount, `Upgraded to ${plan.plan_name} (${billingCycle})`]
    );

    await client.query('COMMIT');
    res.json({ message: `Upgraded to ${newPlanTier}`, subscription: subRes.rows[0] });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('[hospital-billing] upgrade error:', err);
    res.status(500).json({ error: 'Failed to upgrade subscription' });
  } finally {
    client.release();
  }
});

/**
 * POST /api/hospital-billing/revenue
 * Record a revenue entry for a department
 * Body: { departmentId, revenueType, amount, gstAmount, paymentStatus }
 */
router.post('/revenue', async (req, res) => {
  const { departmentId, revenueType, amount, gstAmount = 0, paymentStatus = 'PENDING', appointmentId } = req.body;
  if (!departmentId || !revenueType || amount === undefined) {
    return res.status(400).json({ error: 'departmentId, revenueType, and amount are required' });
  }
  try {
    const totalAmount   = parseFloat(amount) + parseFloat(gstAmount);
    const collectedAmt  = paymentStatus === 'PAID' ? totalAmount : 0;
    const pendingAmt    = totalAmount - collectedAmt;
    const result = await pool.query(
      `INSERT INTO department_revenue
         (department_id, revenue_type, amount, gst_amount, total_amount,
          collected_amount, pending_amount, appointment_id, payment_status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
       RETURNING *`,
      [departmentId, revenueType, amount, gstAmount, totalAmount,
       collectedAmt, pendingAmt, appointmentId || null, paymentStatus]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('[hospital-billing] revenue error:', err);
    res.status(500).json({ error: 'Failed to record revenue' });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// DEPARTMENT PORTAL ENDPOINTS — require departmentAuth token
// ─────────────────────────────────────────────────────────────────────────────

/**
 * GET /api/dept-billing/:departmentId
 * Full billing info for dept portal (subscription, invoices, usage, financial summary)
 */
router.get('/dept/:departmentId', departmentAuth, async (req, res) => {
  try {
    // Use the URL param as the authoritative department to query.
    // The departmentAuth middleware already verified the JWT is a valid dept token.
    const deptId = parseInt(req.params.departmentId, 10);
    if (!deptId) return res.status(400).json({ error: 'Invalid departmentId' });

    const [subRes, invoiceRes, usageRes, revenueRes, expenseRes] = await Promise.all([
      // Active subscription + plan details
      pool.query(
        `SELECT ds.*, dsp.plan_name, dsp.plan_tier, dsp.modules_included, dsp.features,
                dsp.max_doctors, dsp.max_staff, dsp.max_monthly_appointments, dsp.storage_gb
         FROM department_subscriptions ds
         JOIN department_subscription_plans dsp ON ds.plan_id = dsp.id
         WHERE ds.department_id = $1 AND ds.subscription_status = 'ACTIVE'
         LIMIT 1`,
        [deptId]
      ),
      // Recent invoices
      pool.query(
        `SELECT invoice_number, total_amount, status, due_date, created_at, description
         FROM invoices
         WHERE billed_to_id = $1 AND billed_to_type = 'DEPARTMENT'
         ORDER BY created_at DESC LIMIT 10`,
        [deptId]
      ),
      // Current month usage
      pool.query(
        `SELECT
           (SELECT COUNT(*) FROM appointments
            WHERE department_id = $1
              AND appointment_date >= date_trunc('month', CURRENT_DATE)) AS appointments_this_month,
           (SELECT COUNT(*) FROM department_users WHERE department_id = $1) AS total_staff`,
        [deptId]
      ),
      // Revenue last 30 days
      pool.query(
        `SELECT
           COALESCE(SUM(amount), 0)           AS total_revenue,
           COALESCE(SUM(collected_amount), 0) AS collected,
           COALESCE(SUM(COALESCE(pending_amount, amount - collected_amount)), 0) AS pending,
           revenue_type,
           COUNT(*) as txn_count
         FROM department_revenue
         WHERE department_id = $1
           AND revenue_date >= CURRENT_DATE - INTERVAL '30 days'
         GROUP BY revenue_type`,
        [deptId]
      ),
      // Platform expenses last 30 days
      pool.query(
        `SELECT COALESCE(SUM(total_amount), 0) AS platform_expenses
         FROM department_billing_items
         WHERE department_id = $1
           AND transaction_date >= CURRENT_DATE - INTERVAL '30 days'`,
        [deptId]
      ),
    ]);

    const subscription  = subRes.rows[0] || null;
    const revenueRows   = revenueRes.rows;
    const totalRevenue  = revenueRows.reduce((s, r) => s + parseFloat(r.total_revenue), 0);
    const totalCollected = revenueRows.reduce((s, r) => s + parseFloat(r.collected), 0);
    const totalPending  = revenueRows.reduce((s, r) => s + parseFloat(r.pending), 0);
    const platformFees  = parseFloat(expenseRes.rows[0]?.platform_expenses || 0);
    const usage         = usageRes.rows[0] || {};

    res.json({
      subscription,
      invoices: invoiceRes.rows,
      usage: {
        appointments_this_month: parseInt(usage.appointments_this_month || 0, 10),
        total_staff:             parseInt(usage.total_staff || 0, 10),
      },
      financial: {
        total_revenue:     totalRevenue,
        collected:         totalCollected,
        pending:           totalPending,
        platform_fees:     platformFees,
        net_profit:        totalRevenue - platformFees,
        revenue_by_source: revenueRows.map((r) => ({
          source: r.revenue_type,
          amount: parseFloat(r.total_revenue),
          count:  parseInt(r.txn_count, 10),
        })),
      },
    });
  } catch (err) {
    console.error('[dept-billing] error:', err);
    res.status(500).json({ error: 'Failed to fetch department billing' });
  }
});

module.exports = router;
