const express = require('express');
const { pool } = require('../config/database');

const router = express.Router();

/**
 * GET /api/lab-trace?apmt=APMT5672023025
 *
 * Returns a full cross-table trace for a given appointment reference:
 *   - appointment record (patient, doctor, date, status)
 *   - labs ordered (labs table)
 *   - lab consent requests (lab_consent_requests table)
 *   - lab orders (lab_orders table)
 */
router.get('/', async (req, res, next) => {
  try {
    const { apmt } = req.query;
    if (!apmt || typeof apmt !== 'string' || !/^APMT\d+$/i.test(apmt.trim())) {
      return res.status(400).json({ error: 'apmt query param is required and must be a valid APMT reference' });
    }
    const apmtRef = apmt.trim().toUpperCase();

    // 1. Find the appointment
    const apptResult = await pool.query(
      `SELECT a.id, a.appointment_id, a.appointment_date, a.status, a.type, a.reason,
              a.patient_id, a.doctor_id,
              COALESCE(a.patient_name, NULLIF(TRIM(COALESCE(u.first_name,'') || ' ' || COALESCE(u.last_name,'')), ''), u.email) AS patient_name,
              u.email AS patient_email,
              COALESCE(a.doctor_name, p.name) AS doctor_name,
              p.name AS provider_name,
              d.name AS department_name
       FROM appointments a
       LEFT JOIN users u ON u.id = a.patient_id
       LEFT JOIN providers p ON p.id = a.doctor_id
       LEFT JOIN departments d ON d.id = a.department_id
       WHERE a.appointment_id = $1
       LIMIT 1`,
      [apmtRef]
    );

    if (!apptResult.rows.length) {
      return res.json({
        apmt: apmtRef,
        found: false,
        appointment: null,
        labs: [],
        consentRequests: [],
        labOrders: [],
        summary: 'No appointment found with this reference.',
      });
    }

    const appt = apptResult.rows[0];
    const apptId = appt.id;

    // 2. Labs ordered for this appointment
    const labsResult = await pool.query(
      `SELECT l.id, l.name, l.status, l.result, l.units, l.normal_range,
              l.assigned_lab_provider_id, l.lab_order_id, l.visit_date,
              lp.name AS assigned_lab_name
       FROM labs l
       LEFT JOIN providers lp ON lp.id = l.assigned_lab_provider_id
       WHERE l.appointment_id = $1
       ORDER BY l.created_at ASC`,
      [apptId]
    );

    // 3. Lab consent requests for this appointment
    const consentResult = await pool.query(
      `SELECT lcr.id, lcr.status, lcr.lab_ids, lcr.created_at, lcr.consent_given_at,
              lcr.selected_lab_provider_id, lcr.report_url,
              lp.name AS selected_lab_name,
              COALESCE(dp.name, 'Unknown Doctor') AS doctor_name
       FROM lab_consent_requests lcr
       LEFT JOIN providers lp ON lp.id = lcr.selected_lab_provider_id
       LEFT JOIN providers dp ON dp.id = lcr.doctor_id
       WHERE lcr.appointment_id = $1
       ORDER BY lcr.created_at ASC`,
      [apptId]
    );

    // 4. Lab orders for this appointment
    const ordersResult = await pool.query(
      `SELECT lo.id, lo.status, lo.created_at, lo.patient_id,
              lp.name AS lab_provider_name
       FROM lab_orders lo
       LEFT JOIN providers lp ON lp.id = lo.lab_provider_id
       WHERE lo.appointment_id = $1
       ORDER BY lo.created_at ASC`,
      [apptId]
    );

    // Build a plain-English summary of the current state
    const hasLabs          = labsResult.rows.length > 0;
    const hasConsent       = consentResult.rows.length > 0;
    const hasOrders        = ordersResult.rows.length > 0;
    const pendingConsent   = consentResult.rows.filter((r) => r.status === 'pending').length;
    const consentedConsent = consentResult.rows.filter((r) => r.status === 'consented').length;

    let summary = '';
    if (!hasLabs && !hasConsent && !hasOrders) {
      summary = 'No lab activity found for this appointment. The doctor has not ordered any lab tests or sent a lab consent request yet.';
    } else {
      const parts = [];
      if (hasLabs)    parts.push(`${labsResult.rows.length} lab test(s) ordered`);
      if (hasConsent) {
        parts.push(`${consentResult.rows.length} consent request(s)`);
        if (pendingConsent)   parts.push(`${pendingConsent} awaiting patient lab selection`);
        if (consentedConsent) parts.push(`${consentedConsent} lab(s) selected by patient`);
      }
      if (hasOrders)  parts.push(`${ordersResult.rows.length} lab order(s) in portal`);
      summary = parts.join(' · ');
    }

    res.json({
      apmt: apmtRef,
      found: true,
      appointment: appt,
      labs: labsResult.rows,
      consentRequests: consentResult.rows,
      labOrders: ordersResult.rows,
      summary,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
