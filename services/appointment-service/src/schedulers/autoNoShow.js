/**
 * autoNoShow.js
 * Every minute: find appointments that are still 'scheduled' or 'pending'
 * but whose scheduled time passed more than 10 minutes ago → mark as 'no-show'.
 */
const { Pool } = require('pg');
const { publishEvent } = require('../config/pubsub');

const pool = new Pool({
  host:     process.env.DB_HOST,
  port:     process.env.DB_PORT,
  database: process.env.DB_NAME,
  user:     process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

const NO_SHOW_REASON = 'Patient did not appear within 10 minutes of the scheduled time.';
const CHECK_INTERVAL_MS = 60 * 1000; // run every 1 minute

const getProviderUserId = async (providerId) => {
  if (!providerId) return null;
  try {
    const r = await pool.query(
      `SELECT u.id FROM users u
       JOIN providers p ON LOWER(p.email) = LOWER(u.email)
       WHERE p.id = $1 LIMIT 1`,
      [providerId]
    );
    return r.rows[0]?.id || null;
  } catch (_) { return null; }
};

const insertNotification = async (type, title, body, recipientUserId, appointmentId) => {
  if (!recipientUserId) return;
  try {
    await pool.query(
      `INSERT INTO notifications (type, title, body, recipient_user_id, appointment_id)
       VALUES ($1, $2, $3, $4, $5)`,
      [type, title, body, recipientUserId, appointmentId]
    );
  } catch (e) {
    console.error('[autoNoShow] insertNotification failed:', e.message);
  }
};

const runCheck = async () => {
  try {
    // Find all scheduled/pending appointments whose time + 10 min has passed
    const { rows } = await pool.query(
      `UPDATE appointments
          SET status               = 'no-show',
              cancellation_reason  = $1,
              updated_at           = CURRENT_TIMESTAMP
        WHERE status IN ('scheduled', 'pending')
          AND appointment_date + INTERVAL '10 minutes' <= NOW()
        RETURNING id, patient_id, provider_id, appointment_date, appointment_id`,
      [NO_SHOW_REASON]
    );

    if (rows.length === 0) return;

    console.log(`[autoNoShow] Marked ${rows.length} appointment(s) as no-show`);

    for (const appt of rows) {
      // Pub/Sub event
      await publishEvent('appointment-events', {
        type:          'APPOINTMENT_CANCELLED',
        appointmentId: appt.id,
        reason:        'no-show',
        timestamp:     new Date().toISOString(),
      }).catch(() => {}); // non-fatal

      const apptLabel = appt.appointment_id || `#${appt.id}`;
      const dateLabel = new Date(appt.appointment_date).toLocaleString('en-IN', {
        dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata',
      });

      // Notify patient
      await insertNotification(
        'appointment_no_show',
        'Appointment marked as No-Show',
        `Your appointment ${apptLabel} on ${dateLabel} was automatically marked as no-show because you didn't arrive within 10 minutes.`,
        appt.patient_id,
        appt.id
      );

      // Notify provider
      const providerUserId = await getProviderUserId(appt.provider_id);
      await insertNotification(
        'appointment_no_show',
        'Patient did not show up',
        `Appointment ${apptLabel} scheduled for ${dateLabel} has been automatically cancelled — patient no-show after 10 minutes.`,
        providerUserId,
        appt.id
      );
    }
  } catch (err) {
    console.error('[autoNoShow] Check failed:', err.message);
  }
};

const startAutoNoShow = () => {
  console.log('[autoNoShow] Scheduler started — checking every 60 seconds');
  // Run once immediately on startup to catch any missed appointments
  runCheck();
  setInterval(runCheck, CHECK_INTERVAL_MS);
};

module.exports = { startAutoNoShow };
