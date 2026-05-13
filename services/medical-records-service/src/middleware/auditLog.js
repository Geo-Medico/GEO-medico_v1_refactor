/**
 * Audit Log Middleware — PHI Access Trail
 * Required for ABDM compliance (NHA M1+ and DPDP Act 2023)
 *
 * Usage:
 *   const { logAudit } = require('../middleware/auditLog');
 *   await logAudit(req, 'VIEW_RECORD', 'medical_record', record.id, record.patient_id);
 *
 * Non-blocking — never fails the main request.
 */

const { pool } = require('../config/database');

/**
 * @param {import('express').Request} req
 * @param {string} action          - e.g. VIEW_RECORD, CREATE_PRESCRIPTION, DELETE_RECORD
 * @param {string} resourceType    - e.g. medical_record, prescription, lab, vital
 * @param {number|null} resourceId
 * @param {number|null} patientId
 * @param {object|null} details    - optional extra context as JSONB
 */
async function logAudit(req, action, resourceType, resourceId, patientId, details = null) {
  try {
    const ip = (req.headers['x-forwarded-for'] || req.ip || '').split(',')[0].trim() || null;
    await pool.query(
      `INSERT INTO audit_log
         (actor_user_id, actor_role, action, resource_type, resource_id, patient_id, ip_address, details)
       VALUES ($1, $2, $3, $4, $5, $6, $7::inet, $8)`,
      [
        req.user?.userId || req.user?.id || null,
        req.user?.role   || null,
        action,
        resourceType     || null,
        resourceId       || null,
        patientId        || null,
        ip               || null,
        details ? JSON.stringify(details) : null,
      ]
    );
  } catch (_) {
    // Audit logging is best-effort — never block the primary request
  }
}

module.exports = { logAudit };
