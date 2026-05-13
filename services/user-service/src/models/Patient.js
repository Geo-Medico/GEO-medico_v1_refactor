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
    drivingLicence: row.driving_licence,
    aadharNumber: row.aadhar_number,
    abdmId: row.abdm_id,
    aadharLast4: row.aadhar_last4 || null,
    abhaAddress: row.abha_address || null,
    abhaVerified: row.abha_verified || false,
    abhaLinkedAt: row.abha_linked_at || null,
    isWalkin: row.is_walkin || false,
    age: row.age ? Number(row.age) : null,
    address: row.patient_address || row.address || null,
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
        p.driving_licence,
        p.aadhar_last4,
        p.abdm_id,
        p.abha_address,
        p.abha_verified,
        p.abha_linked_at,
        p.is_walkin,
        p.age,
        p.address AS patient_address,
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
        profile.address || null,
        profile.age != null ? Number(profile.age) : null,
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
            address = $11,
            age = $12,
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
            emergency_contact,
            address,
            age
          ) VALUES (
            $1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb,$11,$12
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
  /**
   * Look up an existing patient by any identity field.
   * Returns the serialized profile or null.
   */
  static async lookup({ phone, email, aadharNumber, drivingLicence, abdmId }) {
    const clauses = [];
    const values = [];
    let i = 1;
    if (phone)          { clauses.push(`p.phone_number = $${i++}`);    values.push(phone); }
    if (email)          { clauses.push(`u.email = $${i++}`);           values.push(email); }
    if (drivingLicence) { clauses.push(`p.driving_licence = $${i++}`); values.push(drivingLicence); }
    if (abdmId)         { clauses.push(`p.abdm_id = $${i++}`);         values.push(abdmId); }
    // aadharNumber lookup removed — only last4 stored now (Aadhaar Act 2016 compliance)

    if (!clauses.length) return null;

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
        p.driving_licence,
        p.aadhar_last4,
        p.abdm_id,
        p.abha_address,
        p.abha_verified,
        p.abha_linked_at,
        p.is_walkin,
        p.age,
        p.address AS patient_address,
        p.created_at AS patient_created_at,
        p.updated_at AS patient_updated_at
      FROM patients p
      JOIN users u ON u.user_id = p.user_id
      WHERE ${clauses.join(' OR ')}
      LIMIT 1`,
      values
    );
    return serializeProfile(result.rows[0]);
  }

  /**
   * Register a walk-in patient (no self-service login needed).
   * Creates a users row + patients row in a transaction.
   * Returns the serialized profile including the generated userId (serial int).
   */
  static async registerWalkin({ firstName, lastName, phone, email, gender, dateOfBirth, drivingLicence, abdmId, address, bloodGroup, chronicConditions, permanentMedications, age }) {
    // aadharNumber param removed — never store full Aadhaar (Aadhaar Act 2016)
    const crypto = require('crypto');
    const bcrypt = require('bcryptjs');

    // Auto-generate a throw-away email if none provided, so users.email UNIQUE is satisfied
    const effectiveEmail = email || `walkin-${crypto.randomBytes(6).toString('hex')}@walkin.internal`;
    // Random password — walk-in patients authenticate via OTP later, not password
    const randomPass = crypto.randomBytes(16).toString('hex');
    const passwordHash = await bcrypt.hash(randomPass, 10);

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const userRes = await client.query(
        `INSERT INTO users (email, password_hash, first_name, last_name, role, phone)
         VALUES ($1, $2, $3, $4, 'patient', $5)
         RETURNING id, user_id`,
        [effectiveEmail, passwordHash, firstName || '', lastName || '', phone || null]
      );
      const { id: userId, user_id: userUuid } = userRes.rows[0];

      await client.query(
        `INSERT INTO patients (
          user_id, first_name, last_name, phone_number, email,
          gender, date_of_birth, driving_licence, abdm_id,
          address, blood_group, chronic_conditions, permanent_medications, age, is_walkin
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12::jsonb,$13::jsonb,$14,true)`,
        [userUuid, firstName || null, lastName || null, phone || null,
         email || null, gender || null, dateOfBirth || null,
         drivingLicence || null, abdmId || null,
         address || null, bloodGroup || null,
         chronicConditions && chronicConditions.length ? JSON.stringify(chronicConditions) : null,
         permanentMedications && permanentMedications.length ? JSON.stringify(permanentMedications) : null,
         age != null ? Number(age) : null
        ]
      );

      await client.query('COMMIT');
      return this.getProfileByUserId(userId);
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }
}

module.exports = PatientModel;
