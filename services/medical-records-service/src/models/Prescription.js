const { pool } = require('../config/database');
const { aliasProviderId } = require('../utils/providerAlias');

const normalizePrescriptionRow = (row) => aliasProviderId(row);

class PrescriptionModel {
  static async findExisting({ appointmentId, patientId, providerId, visitDate }) {
    if (appointmentId) {
      const byAppt = await pool.query(`SELECT * FROM prescriptions WHERE appointment_id = $1 LIMIT 1`, [appointmentId]);
      if (byAppt.rows[0]) return normalizePrescriptionRow(byAppt.rows[0]);
    }

    const res = await pool.query(
      `SELECT * FROM prescriptions WHERE patient_id = $1 AND doctor_id = $2 AND visit_date = $3 LIMIT 1`,
      [patientId, providerId, visitDate]
    );
    return normalizePrescriptionRow(res.rows[0]) || null;
  }

  static async create(data) {
    const {
      medicalRecordId,
      patientId,
      providerId,
      appointmentId,
      visitDate,
      prescriptionText,
      aiSuggested,
      aiSymptoms,
      aiHistory,
      aiMeds,
    } = data;

    const res = await pool.query(
      `INSERT INTO prescriptions (
         medical_record_id, patient_id, doctor_id, appointment_id, visit_date, prescription_text,
         ai_suggested, ai_symptoms, ai_history, ai_meds
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
      ON CONFLICT (appointment_id)
       DO UPDATE SET
         medical_record_id = EXCLUDED.medical_record_id,
         prescription_text = EXCLUDED.prescription_text,
         ai_suggested = EXCLUDED.ai_suggested,
         ai_symptoms = EXCLUDED.ai_symptoms,
         ai_history = EXCLUDED.ai_history,
         ai_meds = EXCLUDED.ai_meds,
         visit_date = EXCLUDED.visit_date,
         patient_id = EXCLUDED.patient_id,
         doctor_id = EXCLUDED.doctor_id,
         updated_at = CURRENT_TIMESTAMP
       RETURNING *`,
      [
        medicalRecordId || null,
        patientId,
        providerId,
        appointmentId || null,
        visitDate || null,
        prescriptionText || null,
        aiSuggested || null,
        aiSymptoms || null,
        aiHistory || null,
        aiMeds || null,
      ]
    );
    return normalizePrescriptionRow(res.rows[0]);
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
      prescriptionText: 'prescription_text',
      aiSuggested: 'ai_suggested',
      aiSymptoms: 'ai_symptoms',
      aiHistory: 'ai_history',
      aiMeds: 'ai_meds',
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
      `UPDATE prescriptions SET ${fields.join(', ')} WHERE id = $${idx} RETURNING *`,
      values
    );
    return normalizePrescriptionRow(res.rows[0]) || null;
  }

  static async list(filters = {}) {
    let query = 'SELECT * FROM prescriptions WHERE 1=1';
    const values = [];
    let idx = 1;

    if (filters.appointmentId) {
      query += ` AND appointment_id = $${idx}`;
      values.push(filters.appointmentId);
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
    return res.rows.map((row) => normalizePrescriptionRow(row));
  }

  static async findById(id) {
    const res = await pool.query('SELECT * FROM prescriptions WHERE id = $1', [id]);
    return normalizePrescriptionRow(res.rows[0]) || null;
  }
}

module.exports = PrescriptionModel;