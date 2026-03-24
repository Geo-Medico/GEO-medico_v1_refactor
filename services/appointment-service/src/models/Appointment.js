const { pool } = require('../config/database');

class AppointmentModel {
  static schemaReady = false;

  static generateAppointmentId() {
    const rand = Math.floor(Math.random() * 9000000000) + 1000000000; // 10-digit random
    return `APMT${rand}`;
  }

  static async ensureSchema() {
    if (AppointmentModel.schemaReady) return;
    await pool.query(`
      ALTER TABLE appointments ADD COLUMN IF NOT EXISTS type VARCHAR(100);
      ALTER TABLE appointments ADD COLUMN IF NOT EXISTS appointment_id VARCHAR(24);
      CREATE UNIQUE INDEX IF NOT EXISTS idx_appointments_appointment_id ON appointments(appointment_id) WHERE appointment_id IS NOT NULL;
    `);
    AppointmentModel.schemaReady = true;
  }

  static async create(appointmentData) {
    await AppointmentModel.ensureSchema();

    const { patientId, doctorId, providerId, appointmentDate, durationMinutes, type, reason, notes, departmentId, hospitalId, appointmentSource } = appointmentData;
    // Backward compat: old clients sent providerId for the doctor; new clients send doctorId
    const actualDoctorId = doctorId || providerId;
    const actualProviderId = doctorId ? (providerId || null) : null;

    let tries = 0;
    while (tries < 5) {
      const appointmentPublicId = AppointmentModel.generateAppointmentId();
      try {
        const result = await pool.query(
          `INSERT INTO appointments (patient_id, doctor_id, provider_id, appointment_date, duration_minutes, type, reason, notes, department_id, hospital_id, appointment_source, appointment_id)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) RETURNING *`,
          [patientId, actualDoctorId, actualProviderId, appointmentDate, durationMinutes || 30, type, reason, notes, departmentId || null, hospitalId || null, appointmentSource || 'direct', appointmentPublicId]
        );
        return result.rows[0];
      } catch (error) {
        if (error.code === '23505' && String(error.constraint || '').includes('appointment_id')) {
          tries += 1;
          continue;
        }
        throw error;
      }
    }

    throw new Error('Failed to allocate unique appointment ID');
  }

  static async findById(id) {
    const result = await pool.query('SELECT * FROM appointments WHERE id = $1', [id]);
    return result.rows[0];
  }

  static async list(filters = {}) {
    let query = 'SELECT * FROM appointments WHERE 1=1';
    const values = [];
    let paramIndex = 1;

    if (filters.patientId) {
      query += ` AND patient_id = $${paramIndex}`;
      values.push(filters.patientId);
      paramIndex++;
    }

    if (filters.doctorId || filters.providerId) {
      query += ` AND doctor_id = $${paramIndex}`;
      values.push(filters.doctorId || filters.providerId);
      paramIndex++;
    }

    if (filters.departmentId) {
      query += ` AND department_id = $${paramIndex}`;
      values.push(filters.departmentId);
      paramIndex++;
    }

    if (filters.hospitalId) {
      query += ` AND hospital_id = $${paramIndex}`;
      values.push(filters.hospitalId);
      paramIndex++;
    }

    if (filters.directOnly) {
      // Only return appointments NOT booked through a hospital department
      query += ` AND department_id IS NULL`;
    }

    if (filters.status) {
      query += ` AND status = $${paramIndex}`;
      values.push(filters.status);
      paramIndex++;
    }

    if (filters.dateFrom) {
      query += ` AND appointment_date >= $${paramIndex}`;
      values.push(filters.dateFrom);
      paramIndex++;
    }

    if (filters.dateTo) {
      query += ` AND appointment_date <= $${paramIndex}`;
      values.push(filters.dateTo);
      paramIndex++;
    }

    query += ` ORDER BY appointment_date ASC`;

    const result = await pool.query(query, values);
    return result.rows;
  }

  static async update(id, appointmentData) {
    const fields = [];
    const values = [];
    let paramIndex = 1;

    Object.keys(appointmentData).forEach((key) => {
      if (appointmentData[key] === undefined) return;

      let column = key;
      switch (key) {
        case 'appointmentDate':
          column = 'appointment_date';
          break;
        case 'durationMinutes':
          column = 'duration_minutes';
          break;
        case 'patientId':
          column = 'patient_id';
          break;
        case 'doctorId':
          column = 'doctor_id';
          break;
        case 'providerId':
          column = 'provider_id';
          break;
        case 'servedAt':
          column = 'served_at';
          break;
        case 'servedByProviderId':
          column = 'served_by_doctor_id';
          break;
        case 'appointmentSource':
          column = 'appointment_source';
          break;
        case 'voiceNoteTranscript':
          column = 'voice_note_transcript';
          break;
        case 'voiceNoteAudioBase64':
          column = 'voice_note_audio_base64';
          break;
        case 'voiceNoteMimeType':
          column = 'voice_note_mime_type';
          break;
        default:
          column = key;
      }

      fields.push(`${column} = $${paramIndex}`);
      values.push(appointmentData[key]);
      paramIndex++;
    });

    fields.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(id);

    const query = `UPDATE appointments SET ${fields.join(', ')} WHERE id = $${paramIndex} RETURNING *`;
    const result = await pool.query(query, values);
    return result.rows[0];
  }

  static async cancel(id, reason) {
    const result = await pool.query(
      `UPDATE appointments SET status = 'cancelled', cancellation_reason = $1, updated_at = CURRENT_TIMESTAMP 
       WHERE id = $2 RETURNING *`,
      [reason, id]
    );
    return result.rows[0];
  }

  static async checkAvailability(providerId, date, durationMinutes) {
    const endTime = new Date(new Date(date).getTime() + durationMinutes * 60000);
    
    const result = await pool.query(
      `SELECT COUNT(*) as count FROM appointments 
       WHERE doctor_id = $1 
         AND status NOT IN ('cancelled', 'completed')
         AND appointment_date < $2
         AND (appointment_date + (duration_minutes || ' minutes')::INTERVAL) > $3`,
      [providerId, endTime, date]
    );

    return result.rows[0].count === '0';
  }
}

module.exports = AppointmentModel;
