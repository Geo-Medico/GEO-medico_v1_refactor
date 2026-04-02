const { pool } = require('../config/database');
const { aliasProviderId } = require('../utils/providerAlias');

const normalizeLabRow = (row) => aliasProviderId(row);

class LabModel {
  /**
   * Pick a random active lab provider to assign a new order to.
   * Returns the provider id, or null if no lab providers exist yet.
   */
  static async pickLabProvider() {
    const res = await pool.query(
      `SELECT id FROM providers WHERE type = 'lab' AND is_active = TRUE ORDER BY RANDOM() LIMIT 1`
    );
    return res.rows[0]?.id || null;
  }

  static async list(filters = {}) {
    let query = 'SELECT * FROM labs WHERE 1=1';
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

    // Filter by assigned lab provider (used by the Lab Portal)
    if (filters.assignedLabProviderId) {
      query += ` AND assigned_lab_provider_id = $${idx}`;
      values.push(filters.assignedLabProviderId);
      idx++;
    }

    query += ' ORDER BY visit_date DESC NULLS LAST, created_at DESC';
    const res = await pool.query(query, values);
    return res.rows.map((row) => normalizeLabRow(row));
  }

  static async syncForRecord({ medicalRecordId, patientId, providerId, appointmentId, visitDate, labs, labProviderId }) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      if (medicalRecordId) {
        await client.query('DELETE FROM labs WHERE medical_record_id = $1', [medicalRecordId]);
      } else if (patientId && providerId && visitDate) {
        if (appointmentId) {
          await client.query(
            'DELETE FROM labs WHERE medical_record_id IS NULL AND patient_id = $1 AND doctor_id = $2 AND visit_date = $3 AND appointment_id = $4',
            [patientId, providerId, visitDate, appointmentId]
          );
        } else {
          await client.query(
            'DELETE FROM labs WHERE medical_record_id IS NULL AND patient_id = $1 AND doctor_id = $2 AND visit_date = $3',
            [patientId, providerId, visitDate]
          );
        }
      }

      if (Array.isArray(labs) && labs.length) {
        // Use the caller-supplied lab provider; fall back to random auto-assign.
        let assignedLabProviderId = labProviderId || null;
        if (!assignedLabProviderId) {
          const labProviderRes = await client.query(
            `SELECT id FROM providers WHERE type = 'lab' AND is_active = TRUE ORDER BY RANDOM() LIMIT 1`
          );
          assignedLabProviderId = labProviderRes.rows[0]?.id || null;
        }

        const insertValues = [];
        const placeholders = labs.map((lab, i) => {
          const base = i * 12;
          insertValues.push(
            medicalRecordId || null,
            patientId,
            providerId,
            appointmentId || lab.appointmentId || null,
            visitDate || null,
            lab.name || lab.test || lab.lab || 'Lab/Imaging',
            lab.result || null,
            lab.units || null,
            lab.normalRange || lab.normal_range || null,
            lab.status || 'ordered',
            lab.notes || null,
            assignedLabProviderId,
          );
          return `($${base + 1}, $${base + 2}, $${base + 3}, $${base + 4}, $${base + 5}, $${base + 6}, $${base + 7}, $${base + 8}, $${base + 9}, $${base + 10}, $${base + 11}, $${base + 12}, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`;
        });

        const insertQuery = `
          INSERT INTO labs (
            medical_record_id, patient_id, doctor_id, appointment_id, visit_date, name, result, units, normal_range, status, notes, assigned_lab_provider_id, created_at, updated_at
          ) VALUES ${placeholders.join(', ')}
          RETURNING *`;

        const res = await client.query(insertQuery, insertValues);
        await client.query('COMMIT');
        return res.rows.map((row) => normalizeLabRow(row));
      }

      await client.query('COMMIT');
      return [];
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
      medicalRecordId:       'medical_record_id',
      patientId:             'patient_id',
      providerId:            'doctor_id',
      appointmentId:         'appointment_id',
      visitDate:             'visit_date',
      name:                  'name',
      result:                'result',
      units:                 'units',
      normalRange:           'normal_range',
      status:                'status',
      notes:                 'notes',
      assignedLabProviderId: 'assigned_lab_provider_id',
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
      `UPDATE labs SET ${fields.join(', ')} WHERE id = $${idx} RETURNING *`,
      values
    );
    return normalizeLabRow(res.rows[0]) || null;
  }

  static async create({ medicalRecordId, patientId, providerId, appointmentId, visitDate, name, result, units, normalRange, status, notes, assignedLabProviderId }) {
    // If no specific lab is requested, auto-assign to a random active lab provider
    let labProviderId = assignedLabProviderId || null;
    if (!labProviderId) {
      const lpRes = await pool.query(
        `SELECT id FROM providers WHERE type = 'lab' AND is_active = TRUE ORDER BY RANDOM() LIMIT 1`
      );
      labProviderId = lpRes.rows[0]?.id || null;
    }

    const res = await pool.query(
      `INSERT INTO labs
         (medical_record_id, patient_id, doctor_id, appointment_id, visit_date,
          name, result, units, normal_range, status, notes, assigned_lab_provider_id, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP)
       RETURNING *`,
      [
        medicalRecordId || null,
        patientId,
        providerId || null,
        appointmentId || null,
        visitDate || null,
        name,
        result || null,
        units || null,
        normalRange || null,
        status || 'ordered',
        notes || null,
        labProviderId,
      ]
    );
    return normalizeLabRow(res.rows[0]);
  }

  static async delete(id) {
    const res = await pool.query('DELETE FROM labs WHERE id = $1 RETURNING *', [id]);
    return res.rows[0] ? normalizeLabRow(res.rows[0]) : null;
  }
}

module.exports = LabModel;
