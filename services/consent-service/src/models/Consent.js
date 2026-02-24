const { pool } = require('../config/database');

class ConsentModel {
  static async create(consentData) {
    const { patientId, providerId, consentType, purpose, dataScope, expiresAt, status } = consentData;

    const result = await pool.query(
      `INSERT INTO consents (patient_id, provider_id, consent_type, purpose, data_scope, expires_at, status)
       VALUES ($1, $2, $3, $4, $5, $6, COALESCE($7, 'active')) RETURNING *`,
      [patientId, providerId, consentType, purpose, dataScope, expiresAt, status]
    );

    return result.rows[0];
  }

  static async request({ patientId, providerId, consentType, purpose, durationMinutes, visitsCount }) {
    const safeDuration = Math.min(Math.max(Number(durationMinutes) || 10, 1), 30);
    const scope = {
      durationMinutes: safeDuration,
    };
    const result = await pool.query(
      `INSERT INTO consents (patient_id, provider_id, consent_type, purpose, data_scope, status)
       VALUES ($1, $2, $3, $4, $5, 'pending') RETURNING *`,
      [patientId, providerId, consentType, purpose, scope]
    );
    return result.rows[0];
  }

  static async approve(id, overrides = {}) {
    const safeDuration = Math.min(Math.max(Number(overrides.durationMinutes) || Number(overrides.duration) || 10, 1), 30);
    const visitsCount = Number.isFinite(Number(overrides.visitsCount)) ? Number(overrides.visitsCount) : null;
    const expiresAt = new Date(Date.now() + safeDuration * 60 * 1000);
    const result = await pool.query(
      `UPDATE consents
         SET status = 'active',
             granted_at = CURRENT_TIMESTAMP,
             expires_at = $1,
             data_scope = (
               CASE 
                 WHEN $3::int IS NULL THEN COALESCE(data_scope, '{}'::jsonb) || jsonb_build_object('durationMinutes', $2::int)
                 ELSE COALESCE(data_scope, '{}'::jsonb) || jsonb_build_object('durationMinutes', $2::int, 'visitsCount', $3::int)
               END
             ),
             updated_at = CURRENT_TIMESTAMP
       WHERE id = $4 AND status = 'pending'
       RETURNING *`,
      [expiresAt, safeDuration, visitsCount, id]
    );
    return result.rows[0];
  }

  static async reject(id, reason) {
    const result = await pool.query(
      `UPDATE consents
         SET status = 'rejected',
             revocation_reason = $1,
             updated_at = CURRENT_TIMESTAMP
       WHERE id = $2 AND status = 'pending'
       RETURNING *`,
      [reason || 'rejected by patient', id]
    );
    return result.rows[0];
  }

  static async findById(id) {
    const result = await pool.query('SELECT * FROM consents WHERE id = $1', [id]);
    return result.rows[0];
  }

  static async list(filters = {}) {
    let query = 'SELECT * FROM consents WHERE 1=1';
    const values = [];
    let paramIndex = 1;

    if (filters.patientId) {
      query += ` AND patient_id = $${paramIndex}`;
      values.push(filters.patientId);
      paramIndex++;
    }

    if (filters.providerId) {
      query += ` AND provider_id = $${paramIndex}`;
      values.push(filters.providerId);
      paramIndex++;
    }

    if (filters.status) {
      query += ` AND status = $${paramIndex}`;
      values.push(filters.status);
      paramIndex++;
    }

    if (filters.consentType) {
      query += ` AND consent_type = $${paramIndex}`;
      values.push(filters.consentType);
      paramIndex++;
    }

    query += ` ORDER BY created_at DESC`;

    const result = await pool.query(query, values);
    return result.rows;
  }

  static async revoke(id, reason) {
    const result = await pool.query(
      `UPDATE consents 
       SET status = 'revoked', revoked_at = CURRENT_TIMESTAMP, revocation_reason = $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2 RETURNING *`,
      [reason, id]
    );
    return result.rows[0];
  }

  static async checkConsent(patientId, providerId, consentType) {
    const result = await pool.query(
      `SELECT * FROM consents 
       WHERE patient_id = $1 
         AND (provider_id = $2 OR provider_id IS NULL)
         AND consent_type = $3
         AND status = 'active'
         AND (expires_at IS NULL OR expires_at > CURRENT_TIMESTAMP)
       ORDER BY granted_at DESC
       LIMIT 1`,
      [patientId, providerId, consentType]
    );
    return result.rows[0];
  }

  static async expireConsents() {
    const result = await pool.query(
      `UPDATE consents 
       SET status = 'expired', updated_at = CURRENT_TIMESTAMP
       WHERE status = 'active' AND expires_at < CURRENT_TIMESTAMP
       RETURNING *`
    );
    return result.rows;
  }
}

module.exports = ConsentModel;
