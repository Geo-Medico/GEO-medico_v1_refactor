const { pool } = require('../config/database');
const { aliasProviderId } = require('../utils/providerAlias');

const normalizeVitalRow = (row) => aliasProviderId(row);

class VitalModel {
  static async list(filters = {}) {
    let query = 'SELECT * FROM vitals WHERE 1=1';
    const values = [];
    let idx = 1;

    if (filters.appointmentId) {
      query += ` AND appointment_id = $${idx}`;
      values.push(filters.appointmentId);
      idx++;
    }

    if (filters.medicalRecordId) {
      query += ` AND medical_record_id = $${idx}`;
      values.push(filters.medicalRecordId);
      idx++;
    }

    if (filters.patientId) {
      query += ` AND patient_id = $${idx}`;
      values.push(filters.patientId);
      idx++;
    }

    if (filters.providerId) {
      query += ` AND doctor_id = $${idx}`;
      values.push(filters.providerId);
      idx++;
    }

    if (filters.visitDate) {
      query += ` AND visit_date = $${idx}`;
      values.push(filters.visitDate);
      idx++;
    }

    query += ' ORDER BY visit_date DESC NULLS LAST, created_at DESC';
    const res = await pool.query(query, values);
    return res.rows.map((row) => normalizeVitalRow(row));
  }

  static async syncForRecord({ medicalRecordId, patientId, providerId, appointmentId, visitDate, vitals }) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      if (medicalRecordId) {
        await client.query('DELETE FROM vitals WHERE medical_record_id = $1', [medicalRecordId]);
      } else if (patientId && providerId && visitDate) {
        if (appointmentId) {
          await client.query(
            'DELETE FROM vitals WHERE medical_record_id IS NULL AND patient_id = $1 AND doctor_id = $2 AND visit_date = $3 AND appointment_id = $4',
            [patientId, providerId, visitDate, appointmentId]
          );
        } else {
          await client.query(
            'DELETE FROM vitals WHERE medical_record_id IS NULL AND patient_id = $1 AND doctor_id = $2 AND visit_date = $3',
            [patientId, providerId, visitDate]
          );
        }
      }

      if (vitals && Object.values(vitals).some((v) => v)) {
        const res = await client.query(
          `INSERT INTO vitals (
             medical_record_id, patient_id, doctor_id, appointment_id, visit_date,
             bp, hr, spo2, temp, weight, height, glucose, notes
           ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
           RETURNING *`,
          [
            medicalRecordId || null,
            patientId,
            providerId,
            appointmentId || null,
            visitDate || null,
            vitals.bp || null,
            vitals.hr || null,
            vitals.spo2 || null,
            vitals.temp || null,
            vitals.weight || null,
            vitals.height || null,
            vitals.glucose || null,
            vitals.notes || null,
          ]
        );
        await client.query('COMMIT');
        return normalizeVitalRow(res.rows[0]) || null;
      }

      await client.query('COMMIT');
      return null;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  static async update(id, data) {
    const fields = [];
    const values = [];
    let idx = 1;
    const map = {
      medicalRecordId: 'medical_record_id',
      patientId: 'patient_id',
      providerId: 'doctor_id',
      appointmentId: 'appointment_id',
      visitDate: 'visit_date',
      bp: 'bp',
      hr: 'hr',
      spo2: 'spo2',
      temp: 'temp',
      weight: 'weight',
      height: 'height',
      glucose: 'glucose',
      notes: 'notes',
    };

    Object.entries(map).forEach(([key, column]) => {
      if (data[key] === undefined) return;
      fields.push(`${column} = $${idx}`);
      values.push(data[key]);
      idx++;
    });

    fields.push('updated_at = CURRENT_TIMESTAMP');
    values.push(id);

    const res = await pool.query(
      `UPDATE vitals SET ${fields.join(', ')} WHERE id = $${idx} RETURNING *`,
      values
    );
    return normalizeVitalRow(res.rows[0]) || null;
  }
}

module.exports = VitalModel;
