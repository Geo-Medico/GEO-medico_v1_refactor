const express = require('express');
const { pool } = require('../config/database');
const { publishLabEvent } = require('../config/pubsub');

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
    console.error('[labRatings] insertNotification failed:', e.message);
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

// ── POST /api/lab-ratings  ────────────────────────────────────────────────────
// Patient submits a rating + optional comment after report is viewed
router.post('/', async (req, res, next) => {
  try {
    const { labProviderId, patientId, labConsentRequestId, rating, comment } = req.body;
    if (!labProviderId || !patientId || !rating) {
      return res.status(400).json({ error: 'labProviderId, patientId, and rating are required' });
    }
    if (rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'rating must be between 1 and 5' });
    }
    const result = await pool.query(
      `INSERT INTO lab_ratings (lab_provider_id, patient_id, lab_consent_request_id, rating, comment)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (patient_id, lab_consent_request_id)
         DO UPDATE SET rating = EXCLUDED.rating, comment = EXCLUDED.comment
       RETURNING *`,
      [labProviderId, patientId, labConsentRequestId || null, rating, comment || null]
    );

    // Auto-complete the consent request if still in report_uploaded state
    if (labConsentRequestId) {
      await pool.query(
        `UPDATE lab_consent_requests SET status = 'completed', updated_at = NOW()
         WHERE id = $1 AND status = 'report_uploaded'`,
        [parseInt(labConsentRequestId)]
      ).catch(() => {});
    }

    // Publish to Pub/Sub fan-out bus → SSE clients
    publishLabEvent('lab_rated', {
      labProviderId: parseInt(labProviderId), patientId: parseInt(patientId),
      rating, labConsentRequestId: labConsentRequestId || null,
    }).catch(() => {});

    // Notify the lab about their new rating
    const labUserId = await getProviderUserId(labProviderId);
    const stars = '⭐'.repeat(Math.min(rating, 5));
    await insertNotification(
      'LAB_RATED',
      `New Rating: ${stars} (${rating}/5)`,
      `A patient rated your lab ${rating} out of 5 stars${comment ? `: "${comment}"` : '.'}`,
      labUserId
    );

    res.status(201).json({ rating: result.rows[0] });
  } catch (err) { next(err); }
});

// ── GET /api/lab-ratings  ─────────────────────────────────────────────────────
// Get all ratings for a specific lab provider (public — shown to patients choosing a lab)
router.get('/', async (req, res, next) => {
  try {
    const { labProviderId } = req.query;
    if (!labProviderId) {
      return res.status(400).json({ error: 'labProviderId is required' });
    }
    const [ratingsRes, statsRes] = await Promise.all([
      pool.query(
        `SELECT lr.id, lr.rating, lr.comment, lr.created_at,
                COALESCE(u.first_name || ' ' || u.last_name, u.email, 'Anonymous') AS patient_name
         FROM lab_ratings lr
         LEFT JOIN users u ON u.id = lr.patient_id
         WHERE lr.lab_provider_id = $1
         ORDER BY lr.created_at DESC`,
        [parseInt(labProviderId)]
      ),
      pool.query(
        `SELECT ROUND(AVG(rating)::NUMERIC, 1) AS avg_rating, COUNT(*)::INTEGER AS total
         FROM lab_ratings WHERE lab_provider_id = $1`,
        [parseInt(labProviderId)]
      ),
    ]);
    res.json({ ratings: ratingsRes.rows, stats: statsRes.rows[0] });
  } catch (err) { next(err); }
});

module.exports = router;
