const { pool } = require('../config/database');

const parseJsonArray = (value) => {
  if (!value) return [];
  if (Array.isArray(value)) return value.filter(Boolean);
  if (typeof value === 'object') return Object.values(value).filter(Boolean);
  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) return parsed.filter(Boolean);
    return [];
  } catch (_) {
    return [];
  }
};

const parseJsonObject = (value) => {
  if (!value) return null;
  if (typeof value === 'object') return value;
  try {
    return JSON.parse(value);
  } catch (_) {
    return null;
  }
};

const serializeProfile = (row) => {
  if (!row) return null;
  return {
    patientId: row.patient_id || null,
    userId: row.user_id_numeric,
    userUuid: row.user_uuid,
    email: row.patient_email || row.email,
    phoneNumber: row.phone_number || row.phone,
    firstName: row.patient_first_name || row.first_name,
    lastName: row.patient_last_name || row.last_name,
    address: row.address,
    dateOfBirth: row.patient_date_of_birth || row.date_of_birth,
    gender: row.gender,
    bloodGroup: row.blood_group,
    abhaNumber: row.abha_number,
    baselineHeightCm: row.baseline_height_cm ? Number(row.baseline_height_cm) : null,
    baselineWeightKg: row.baseline_weight_kg ? Number(row.baseline_weight_kg) : null,
    chronicConditions: parseJsonArray(row.chronic_conditions),
    permanentMedications: parseJsonArray(row.permanent_medications),
    knownAllergies: parseJsonArray(row.known_allergies),
    emergencyContact: parseJsonObject(row.emergency_contact),
    createdAt: row.patient_created_at || row.user_created_at,
    updatedAt: row.patient_updated_at || row.user_updated_at,
    role: row.role,
  };
};

class PatientModel {
  static async getProfileByUserId(userId) {
    const result = await pool.query(
      `SELECT 
        u.id AS user_id_numeric,
        u.user_id AS user_uuid,
        u.email,
        u.first_name,
        u.last_name,
        u.phone,
        u.address,
        u.date_of_birth,
        u.role,
        u.created_at AS user_created_at,
        u.updated_at AS user_updated_at,
        p.patient_id,
        p.abha_number,
        p.first_name AS patient_first_name,
        p.last_name AS patient_last_name,
        p.date_of_birth AS patient_date_of_birth,
        p.gender,
        p.blood_group,
        p.phone_number,
        p.email AS patient_email,
        p.baseline_height_cm,
        p.baseline_weight_kg,
        p.chronic_conditions,
        p.permanent_medications,
        p.known_allergies,
        p.emergency_contact,
        p.created_at AS patient_created_at,
        p.updated_at AS patient_updated_at
      FROM users u
      LEFT JOIN patients p ON p.user_id = u.user_id
      WHERE u.id = $1`,
      [userId]
    );
    return serializeProfile(result.rows[0]);
  }

  static async upsertProfile(userId, profile) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const userUuidRes = await client.query(
        `UPDATE users
         SET user_id = COALESCE(user_id, uuid_generate_v4()),
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $1
         RETURNING user_id`,
        [userId]
      );

      if (!userUuidRes.rowCount) {
        throw new Error('User not found');
      }

      const userUuid = userUuidRes.rows[0].user_id;
      const params = [
        userUuid,
        profile.abhaNumber || null,
        profile.firstName || null,
        profile.lastName || null,
        profile.dateOfBirth || null,
        profile.gender || null,
        profile.bloodGroup || null,
        profile.phoneNumber || null,
        profile.email || null,
        profile.emergencyContact ? JSON.stringify(profile.emergencyContact) : null,
      ];

      const existing = await client.query('SELECT patient_id FROM patients WHERE user_id = $1', [userUuid]);

      if (existing.rowCount) {
        await client.query(
          `UPDATE patients SET
            abha_number = $2,
            first_name = $3,
            last_name = $4,
            date_of_birth = $5,
            gender = $6,
            blood_group = $7,
            phone_number = $8,
            email = $9,
            emergency_contact = $10::jsonb,
            updated_at = CURRENT_TIMESTAMP
          WHERE user_id = $1`,
          params
        );
      } else {
        await client.query(
          `INSERT INTO patients (
            user_id,
            abha_number,
            first_name,
            last_name,
            date_of_birth,
            gender,
            blood_group,
            phone_number,
            email,
            emergency_contact
          ) VALUES (
            $1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb
          )`,
          params
        );
      }

      await client.query('COMMIT');
      return this.getProfileByUserId(userId);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
}

module.exports = PatientModel;
