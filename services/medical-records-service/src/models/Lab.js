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
    let query = `SELECT l.*,
      COALESCE(
        NULLIF(TRIM(COALESCE(u.first_name,'') || ' ' || COALESCE(u.last_name,'')), ''),
        u.email
      ) AS patient_name,
      lp.name AS assigned_lab_provider_name,
      a.appointment_id AS appointment_number,
      dp.name AS doctor_name,
      dept.name AS department_name,
      hp.name AS hospital_name
    FROM labs l
    LEFT JOIN users u ON u.id = l.patient_id
    LEFT JOIN providers lp ON lp.id = l.assigned_lab_provider_id
    LEFT JOIN appointments a ON a.id = l.appointment_id
    LEFT JOIN providers dp ON dp.id = l.doctor_id
    LEFT JOIN departments dept ON dept.id = a.department_id
    LEFT JOIN providers hp ON hp.id = a.hospital_id
    WHERE 1=1`;
    const values = [];
    let idx = 1;

    if (filters.appointmentId) {
      query += ` AND l.appointment_id = $${idx}`;
      values.push(filters.appointmentId);
      idx++;
    }

    if (filters.medicalRecordId) {
      query += ` AND l.medical_record_id = $${idx}`;
      values.push(filters.medicalRecordId);
      idx++;
    }

    if (filters.patientId) {
      query += ` AND l.patient_id = $${idx}`;
      values.push(filters.patientId);
      idx++;
    }

    if (filters.providerId) {
      query += ` AND l.doctor_id = $${idx}`;
      values.push(filters.providerId);
      idx++;
    }

    if (filters.visitDate) {
      query += ` AND l.visit_date = $${idx}`;
      values.push(filters.visitDate);
      idx++;
    }

    // Filter by assigned lab provider (used by the Lab Portal)
    if (filters.assignedLabProviderId) {
      query += ` AND l.assigned_lab_provider_id = $${idx}`;
      values.push(filters.assignedLabProviderId);
      idx++;
    }

    query += ' ORDER BY l.visit_date DESC NULLS LAST, l.created_at DESC';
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
        // Only assign to a lab when the caller explicitly provides a lab provider ID.
        // Never auto-assign randomly — tests without a chosen lab stay unassigned (NULL)
        // so they don't appear in any lab portal until a lab is explicitly selected.
        const assignedLabProviderId = labProviderId || null;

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
      // lab module v2 additions
      labOrderId:            'lab_order_id',
      priority:              'priority',
      interpretation:        'interpretation',
      resultValue:           'result_value',
      rangeLow:              'range_low',
      rangeHigh:             'range_high',
      // dynamic fields & cost
      testMasterId:          'test_master_id',
      typeData:              'type_data',
      cost:                  'cost',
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

  static async create({ medicalRecordId, patientId, providerId, appointmentId, visitDate, name, result, units, normalRange, status, notes, assignedLabProviderId, testMasterId, typeData, cost }) {
    // Only assign to a lab when explicitly requested; null means unassigned (no random pick).
    const labProviderId = assignedLabProviderId || null;

    const res = await pool.query(
      `INSERT INTO labs
         (medical_record_id, patient_id, doctor_id, appointment_id, visit_date,
          name, result, units, normal_range, status, notes, assigned_lab_provider_id,
          test_master_id, type_data, cost,
          created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP)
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
        testMasterId || null,
        typeData && typeof typeData === 'object' ? JSON.stringify(typeData) : null,
        cost != null ? parseFloat(cost) : null,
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
