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
      ALTER TABLE appointments ADD COLUMN IF NOT EXISTS patient_name TEXT;
      ALTER TABLE appointments ADD COLUMN IF NOT EXISTS doctor_name TEXT;
      ALTER TABLE appointments ADD COLUMN IF NOT EXISTS care_plan_id INTEGER;
      ALTER TABLE appointments ADD COLUMN IF NOT EXISTS care_plan_lab_id INTEGER;
      ALTER TABLE appointments ADD COLUMN IF NOT EXISTS appointment_source VARCHAR(50) DEFAULT 'direct';
      CREATE UNIQUE INDEX IF NOT EXISTS idx_appointments_appointment_id ON appointments(appointment_id) WHERE appointment_id IS NOT NULL;
    `);
    AppointmentModel.schemaReady = true;
  }

  static async create(appointmentData) {
    await AppointmentModel.ensureSchema();

    const { patientId, doctorId, providerId, appointmentDate, durationMinutes, type, reason, notes, departmentId, hospitalId, appointmentSource, status: passedStatus, patientName: passedPatientName, doctorName: passedDoctorName, carePlanId, carePlanLabId } = appointmentData;
    // Backward compat: old clients sent providerId for the doctor; new clients send doctorId
    const actualDoctorId = doctorId || providerId;
    const actualProviderId = doctorId ? (providerId || null) : null;

    // Resolve patient display name at creation time so it survives user record deletion
    let resolvedPatientName = passedPatientName || null;
    if (!resolvedPatientName && patientId) {
      try {
        const ur = await pool.query('SELECT first_name, last_name, email FROM users WHERE id = $1', [patientId]);
        if (ur.rows[0]) {
          const u = ur.rows[0];
          resolvedPatientName = `${u.first_name || ''} ${u.last_name || ''}`.trim() || u.email || null;
        }
      } catch (_) {}
    }

    // Resolve doctor display name at creation time so it survives provider deletion
    let resolvedDoctorName = passedDoctorName || null;
    if (!resolvedDoctorName && actualDoctorId) {
      try {
        const pr = await pool.query(
          `SELECT p.name AS doctor_name, d.name AS dept_name
           FROM providers p
           LEFT JOIN departments d ON d.id = $2
           WHERE p.id = $1`,
          [actualDoctorId, departmentId || null]
        );
        if (pr.rows[0]) {
          resolvedDoctorName = pr.rows[0].dept_name
            ? `${pr.rows[0].doctor_name} (${pr.rows[0].dept_name})`
            : pr.rows[0].doctor_name;
        }
      } catch (_) {}
    }

    let tries = 0;
    while (tries < 5) {
      const appointmentPublicId = AppointmentModel.generateAppointmentId();
      try {
        const result = await pool.query(
          `INSERT INTO appointments (patient_id, doctor_id, provider_id, appointment_date, duration_minutes, type, reason, notes, department_id, hospital_id, appointment_source, appointment_id, patient_name, doctor_name, status, care_plan_id, care_plan_lab_id)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17) RETURNING *`,
          [patientId, actualDoctorId, actualProviderId, appointmentDate, durationMinutes || 30, type, reason, notes, departmentId || null, hospitalId || null, appointmentSource || 'direct', appointmentPublicId, resolvedPatientName, resolvedDoctorName, passedStatus || 'pending', carePlanId || null, carePlanLabId || null]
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
    let query = `SELECT a.*,
      COALESCE(a.patient_name,
        NULLIF(TRIM(COALESCE(u.first_name,'') || ' ' || COALESCE(u.last_name,'')), ''),
        u.email
      ) AS patient_display_name,
      u.first_name AS patient_first_name,
      u.last_name  AS patient_last_name,
      u.email      AS patient_email,
      u.role       AS patient_role,
      u.avatar     AS patient_avatar_url,
      COALESCE(
        CASE WHEN d.name IS NOT NULL THEN p.name || ' (' || d.name || ')' ELSE p.name END,
        a.doctor_name
      ) AS doctor_name,
      d.name AS department_name,
      hp.name AS hospital_name,
      cp.name AS care_plan_name
    FROM appointments a
    LEFT JOIN users       u  ON a.patient_id    = u.id
    LEFT JOIN providers   p  ON a.doctor_id     = p.id
    LEFT JOIN departments d  ON a.department_id = d.id
    LEFT JOIN providers   hp ON hp.id = a.hospital_id
    LEFT JOIN care_plans  cp ON cp.id = a.care_plan_id
    WHERE 1=1`;
    const values = [];
    let paramIndex = 1;

    if (filters.patientId) {
      query += ` AND a.patient_id = $${paramIndex}`;
      values.push(filters.patientId);
      paramIndex++;
    }

    if (filters.doctorId || filters.providerId) {
      query += ` AND a.doctor_id = $${paramIndex}`;
      values.push(filters.doctorId || filters.providerId);
      paramIndex++;
    }

    if (filters.departmentId) {
      // Include appointments explicitly for this dept, OR appointments whose
      // department stamp is missing or stale (different dept ID) but whose
      // doctor belongs to this department (covers patient-direct bookings and
      // appointments originally created with an old/legacy department ID).
      query += ` AND (
        a.department_id = $${paramIndex}
        OR (
          a.department_id IS DISTINCT FROM $${paramIndex}
          AND EXISTS (
            SELECT 1 FROM providers pr
            WHERE pr.id = a.doctor_id
              AND (
                pr.department_id = $${paramIndex}
                OR EXISTS (
                  SELECT 1 FROM jsonb_array_elements(
                    COALESCE(pr.work_schedule->'deptAssignments', '[]'::jsonb)
                  ) AS da
                  WHERE (da->>'deptId')::int = $${paramIndex}
                )
              )
          )
        )
      )`;
      values.push(filters.departmentId);
      paramIndex++;
    }

    if (filters.hospitalId) {
      query += ` AND a.hospital_id = $${paramIndex}`;
      values.push(filters.hospitalId);
      paramIndex++;
    }

    if (filters.directOnly) {
      // Only return appointments NOT booked through a hospital department
      query += ` AND a.department_id IS NULL`;
    }

    if (filters.status) {
      query += ` AND a.status = $${paramIndex}`;
      values.push(filters.status);
      paramIndex++;
    }

    if (filters.dateFrom) {
      query += ` AND a.appointment_date >= $${paramIndex}`;
      values.push(filters.dateFrom);
      paramIndex++;
    }

    if (filters.dateTo) {
      query += ` AND a.appointment_date <= $${paramIndex}`;
      values.push(filters.dateTo);
      paramIndex++;
    }

    query += ` ORDER BY a.created_at DESC`;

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
        case 'proposedTime':
          column = 'proposed_time';
          break;
        case 'proposedNote':
          column = 'proposed_note';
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
