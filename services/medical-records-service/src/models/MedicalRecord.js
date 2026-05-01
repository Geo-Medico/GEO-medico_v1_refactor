const { pool } = require('../config/database');
const { getCollection } = require('../config/mongo');
const { aliasProviderIdArray } = require('../utils/providerAlias');

const collectionName = 'medical_records';

const normalizeRecordRow = (row) => {
  if (!row) return row;
  if (row.labs) {
    row.labs = aliasProviderIdArray(row.labs);
  }
  if (row.vitals) {
    row.vitals = aliasProviderIdArray(row.vitals);
  }
  return row;
};

async function syncToMongo(record) {
  try {
    const col = getCollection(collectionName);
    if (!col || !record) return;
    const doc = { ...record, _id: Number(record.id) };
    await col.updateOne({ _id: doc._id }, { $set: doc }, { upsert: true });
  } catch (err) {
    console.warn('Mongo sync (upsert) failed:', err.message);
  }
}

async function removeFromMongo(id) {
  try {
    const col = getCollection(collectionName);
    if (!col) return;
    await col.deleteOne({ _id: Number(id) });
  } catch (err) {
    console.warn('Mongo sync (delete) failed:', err.message);
  }
}

class MedicalRecordModel {
  static async create(recordData) {
    const {
      patientId,
      doctorId,
      providerId,
      appointmentId,
      recordType,
      title,
      description,
      diagnosis,
      labResults,
      fileUrl,
      fileType,
      visitDate,
      isSensitive,
      aiSuggested,
      voiceTranscript,
      symptomCategory,
    } = recordData;

    // Backward compat: old code passed providerId for the doctor; new code passes doctorId
    const actualDoctorId = doctorId || providerId;
    const actualProviderId = doctorId ? (providerId || null) : null;

    const result = await pool.query(
      `INSERT INTO medical_records 
       (patient_id, doctor_id, provider_id, appointment_id, record_type, title, description, diagnosis, medications, 
        lab_results, file_url, file_type, visit_date, is_sensitive, ai_suggested, voice_transcript, symptom_category)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17) RETURNING *`,
      [
        patientId,
        actualDoctorId,
        actualProviderId,
        appointmentId || null,
        recordType,
        title,
        description,
        diagnosis,
        null,  // medications (always null on create)
        labResults != null ? JSON.stringify(labResults) : null,
        fileUrl,
        fileType,
        visitDate,
        isSensitive,
        aiSuggested,
        voiceTranscript || null,
        symptomCategory || null,
      ]
    );
    const record = normalizeRecordRow(result.rows[0]);
    await syncToMongo(record);
    return record;
  }

  static async findById(id) {
    const result = await pool.query(
          `SELECT mr.*,
              p.id AS prescription_id, p.prescription_text, p.ai_suggested, p.ai_symptoms, p.ai_history, p.ai_meds,
              labs.labs AS labs, vitals.vitals AS vitals,
              prov.name AS provider_name
       FROM medical_records mr
      LEFT JOIN providers prov ON prov.id = mr.doctor_id
       LEFT JOIN LATERAL (
         SELECT *
         FROM prescriptions p
        WHERE (mr.appointment_id IS NOT NULL AND p.appointment_id = mr.appointment_id)
          OR (p.medical_record_id = mr.id)
          OR (p.patient_id = mr.patient_id AND p.doctor_id = mr.doctor_id AND (p.visit_date = mr.visit_date OR p.visit_date IS NULL OR mr.visit_date IS NULL))
        ORDER BY CASE WHEN mr.appointment_id IS NOT NULL AND p.appointment_id = mr.appointment_id THEN 0
                  WHEN p.medical_record_id = mr.id THEN 1 ELSE 2 END, p.updated_at DESC
         LIMIT 1
       ) p ON TRUE
       LEFT JOIN LATERAL (
         SELECT COALESCE(json_agg(l ORDER BY l.created_at DESC), '[]'::json) AS labs
         FROM labs l
        WHERE (mr.appointment_id IS NOT NULL AND l.appointment_id = mr.appointment_id)
           OR (l.medical_record_id = mr.id)
           OR (l.patient_id = mr.patient_id AND l.doctor_id = mr.doctor_id AND (l.visit_date = mr.visit_date OR l.visit_date IS NULL OR mr.visit_date IS NULL))
       ) labs ON TRUE
       LEFT JOIN LATERAL (
         SELECT COALESCE(json_agg(v ORDER BY v.created_at DESC), '[]'::json) AS vitals
         FROM vitals v
        WHERE (mr.appointment_id IS NOT NULL AND v.appointment_id = mr.appointment_id)
           OR (v.medical_record_id = mr.id)
           OR (v.patient_id = mr.patient_id AND v.doctor_id = mr.doctor_id AND (v.visit_date = mr.visit_date OR v.visit_date IS NULL OR mr.visit_date IS NULL))
       ) vitals ON TRUE
       WHERE mr.id = $1`,
      [id]
    );
    return normalizeRecordRow(result.rows[0]);
  }

  static async list(filters = {}) {
    // Require at least one scoping filter to prevent a full-table scan with 3 LATERAL subqueries
    if (!filters.patientId && !filters.appointmentId && !filters.providerId) {
      throw new Error('list() requires at least one of: patientId, appointmentId, or providerId');
    }
    let query = `SELECT mr.*,
            p.id AS prescription_id, p.prescription_text, p.ai_suggested, p.ai_symptoms, p.ai_history, p.ai_meds,
                        labs.labs AS labs, vitals.vitals AS vitals,
                        prov.name AS provider_name
                 FROM medical_records mr
                 LEFT JOIN providers prov ON prov.id = mr.doctor_id
                 LEFT JOIN LATERAL (
                   SELECT *
                   FROM prescriptions p
               WHERE (mr.appointment_id IS NOT NULL AND p.appointment_id = mr.appointment_id)
                 OR (p.medical_record_id = mr.id)
                 OR (p.patient_id = mr.patient_id AND p.doctor_id = mr.doctor_id AND (p.visit_date = mr.visit_date OR p.visit_date IS NULL OR mr.visit_date IS NULL))
               ORDER BY CASE WHEN mr.appointment_id IS NOT NULL AND p.appointment_id = mr.appointment_id THEN 0
                        WHEN p.medical_record_id = mr.id THEN 1 ELSE 2 END, p.updated_at DESC
                   LIMIT 1
                 ) p ON TRUE
                 LEFT JOIN LATERAL (
                   SELECT COALESCE(json_agg(l ORDER BY l.created_at DESC), '[]'::json) AS labs
                   FROM labs l
                  WHERE (mr.appointment_id IS NOT NULL AND l.appointment_id = mr.appointment_id)
                     OR (l.medical_record_id = mr.id)
                     OR (l.patient_id = mr.patient_id AND l.doctor_id = mr.doctor_id AND (l.visit_date = mr.visit_date OR l.visit_date IS NULL OR mr.visit_date IS NULL))
                 ) labs ON TRUE
                 LEFT JOIN LATERAL (
                   SELECT COALESCE(json_agg(v ORDER BY v.created_at DESC), '[]'::json) AS vitals
                   FROM vitals v
                  WHERE (mr.appointment_id IS NOT NULL AND v.appointment_id = mr.appointment_id)
                     OR (v.medical_record_id = mr.id)
                     OR (v.patient_id = mr.patient_id AND v.doctor_id = mr.doctor_id AND (v.visit_date = mr.visit_date OR v.visit_date IS NULL OR mr.visit_date IS NULL))
                 ) vitals ON TRUE
                 WHERE 1=1`;
    const values = [];
    let paramIndex = 1;

    if (filters.appointmentId) {
      query += ` AND mr.appointment_id = $${paramIndex}`;
      values.push(filters.appointmentId);
      paramIndex++;
    }

    if (filters.patientId) {
      query += ` AND mr.patient_id = $${paramIndex}`;
      values.push(filters.patientId);
      paramIndex++;
    }

    if (filters.providerId) {
      query += ` AND mr.doctor_id = $${paramIndex}`;
      values.push(filters.providerId);
      paramIndex++;
    }

    if (filters.recordType) {
      query += ` AND mr.record_type = $${paramIndex}`;
      values.push(filters.recordType);
      paramIndex++;
    }

    if (filters.dateFrom) {
      query += ` AND mr.visit_date >= $${paramIndex}`;
      values.push(filters.dateFrom);
      paramIndex++;
    }

    if (filters.dateTo) {
      query += ` AND mr.visit_date <= $${paramIndex}`;
      values.push(filters.dateTo);
      paramIndex++;
    }

    query += ` ORDER BY mr.visit_date DESC, mr.created_at DESC`;

    const result = await pool.query(query, values);
    return result.rows.map((row) => normalizeRecordRow(row));
  }

  static async update(id, recordData) {
    const fieldMap = {
      patientId: 'patient_id',
      doctorId: 'doctor_id',
      providerId: 'provider_id',
      recordType: 'record_type',
      title: 'title',
      description: 'description',
      diagnosis: 'diagnosis',
      labResults: 'lab_results',
      fileUrl: 'file_url',
      fileType: 'file_type',
      visitDate: 'visit_date',
      isSensitive: 'is_sensitive',
      aiSuggested: 'ai_suggested',
      appointmentId: 'appointment_id',
      voiceTranscript: 'voice_transcript',
      symptomCategory: 'symptom_category',
    };

    const fields = [];
    const values = [];
    let paramIndex = 1;

    Object.entries(fieldMap).forEach(([key, column]) => {
      if (recordData[key] === undefined) return;

      let value = recordData[key];
      if (key === 'medications' || key === 'labResults') {
        try {
          // Parse if received as string, then re-stringify so pg sends JSON
          // text to the JSONB column (not a PostgreSQL array literal)
          const parsed = typeof value === 'string' ? JSON.parse(value) : value;
          value = parsed != null ? JSON.stringify(parsed) : null;
        } catch (err) {
          // Plain text is not valid JSONB — store null rather than letting
          // PostgreSQL throw "invalid input syntax for type json"
          value = null;
        }
      }

      fields.push(`${column} = $${paramIndex}`);
      values.push(value);
      paramIndex++;
    });

    // Always bump updated_at even if no fields matched
    fields.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(id);

    const query = `UPDATE medical_records SET ${fields.join(', ')} WHERE id = $${paramIndex} RETURNING *`;
    const result = await pool.query(query, values);
    const record = normalizeRecordRow(result.rows[0]);
    if (record) {
      await syncToMongo(record);
    }
    return record;
  }

  static async delete(id) {
    const result = await pool.query('DELETE FROM medical_records WHERE id = $1 RETURNING file_url, id', [id]);
    const deleted = result.rows[0];
    if (deleted?.id) {
      await removeFromMongo(deleted.id);
    }
    return deleted;
  }
}

module.exports = MedicalRecordModel;
