const { pool } = require('../config/database');

class LabRequestModel {
  static async create({ patientId, doctorId, appointmentId, medicalRecordId, testName, visitDate, notes }) {
    const res = await pool.query(
      `INSERT INTO lab_requests
         (patient_id, doctor_id, appointment_id, medical_record_id, test_name, visit_date, notes, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'pending')
       RETURNING *`,
      [patientId, doctorId || null, appointmentId || null, medicalRecordId || null,
       testName, visitDate || null, notes || null]
    );
    return res.rows[0];
  }

  static async listPending() {
    const res = await pool.query(`
      SELECT
        r.*,
        COALESCE(
          NULLIF(TRIM(COALESCE(u.first_name,'') || ' ' || COALESCE(u.last_name,'')), ''),
          u.email
        ) AS patient_name,
        a.appointment_id AS appointment_number
      FROM lab_requests r
      LEFT JOIN users u ON u.id = r.patient_id
      LEFT JOIN appointments a ON a.id = r.appointment_id
      WHERE r.status = 'pending'
      ORDER BY r.created_at ASC
    `);
    return res.rows;
  }

  static async accept(id, labProviderId) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Atomic claim — only succeeds if still pending
      const claimRes = await client.query(
        `UPDATE lab_requests
         SET status = 'accepted', accepted_lab_id = $1, accepted_at = NOW(), updated_at = NOW()
         WHERE id = $2 AND status = 'pending'
         RETURNING *`,
        [labProviderId, id]
      );

      if (claimRes.rowCount === 0) {
        await client.query('ROLLBACK');
        return null; // Already claimed by another lab
      }

      const req = claimRes.rows[0];

      // Fetch lab provider name for real-time notifications
      const provRes = await client.query(
        'SELECT name FROM providers WHERE id = $1',
        [labProviderId]
      );
      const labName = provRes.rows[0]?.name || `Lab #${labProviderId}`;

      // Create a labs row assigned to the accepting lab provider
      const labRes = await client.query(
        `INSERT INTO labs
           (patient_id, doctor_id, appointment_id, medical_record_id,
            visit_date, name, status, notes, assigned_lab_provider_id, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, 'ordered', $7, $8, NOW(), NOW())
         RETURNING *`,
        [req.patient_id, req.doctor_id, req.appointment_id, req.medical_record_id,
         req.visit_date, req.test_name, req.notes, labProviderId]
      );

      await client.query('COMMIT');
      return { request: req, lab: labRes.rows[0], labName };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  static async listAcceptedByLab(labProviderId) {
    const res = await pool.query(`
      SELECT
        r.*,
        COALESCE(
          NULLIF(TRIM(COALESCE(u.first_name,'') || ' ' || COALESCE(u.last_name,'')), ''),
          u.email
        ) AS patient_name,
        a.appointment_id AS appointment_number
      FROM lab_requests r
      LEFT JOIN users u ON u.id = r.patient_id
      LEFT JOIN appointments a ON a.id = r.appointment_id
      WHERE r.accepted_lab_id = $1
      ORDER BY r.accepted_at DESC
    `, [labProviderId]);
    return res.rows;
  }
}

module.exports = LabRequestModel;
