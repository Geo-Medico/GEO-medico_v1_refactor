const { pool } = require('../config/database');
const DepartmentModel = require('./Department');

class ProviderModel {
  static async listPending() {
    const result = await pool.query(
      'SELECT * FROM providers WHERE is_active = false ORDER BY created_at ASC'
    );
    return result.rows;
  }

  static async create(providerData) {
    const {
      name,
      type,
      specialization,
      licenseNumber,
      experienceYears,
      consultationFee,
      subscriptionTier,
      bio,
      email,
      phone,
      address,
      city,
      state,
      country,
      zipCode,
      latitude,
      longitude,
      operatingHours,
      services,
      hospitalId,
      departmentId,
      departmentIds,
      isActive = false,
    } = providerData;

    const result = await pool.query(
      `INSERT INTO providers 
       (name, type, specialization, license_number, experience_years, consultation_fee, subscription_tier, bio,
        email, phone, address, city, state, country, zip_code, 
        latitude, longitude, operating_hours, services, hospital_id, department_id, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22)
       RETURNING *`,
      [
        name,
        type,
        specialization,
        licenseNumber,
        experienceYears,
        consultationFee,
        subscriptionTier,
        bio,
        email,
        phone,
        address,
        city,
        state,
        country || null,
        zipCode,
        latitude,
        longitude,
        operatingHours,
        services ? JSON.stringify(services) : null,
        hospitalId || null,
        departmentId || null,
        isActive,
      ]
    );
    const provider = result.rows[0];

    // If hospital and department IDs are provided, map them
    if (provider.type === 'hospital' && Array.isArray(departmentIds)) {
      await DepartmentModel.setHospitalDepartments(provider.id, departmentIds);
    }

    return provider;
  }

  static async findById(id) {
    const result = await pool.query('SELECT * FROM providers WHERE id = $1', [id]);
    return result.rows[0];
  }

  static async list(filters = {}) {
    const baseSelect = 'SELECT p.*, u.avatar FROM providers p LEFT JOIN users u ON u.email = p.email';
    let query = filters.includeInactive
      ? `${baseSelect} WHERE 1=1`
      : `${baseSelect} WHERE p.is_active = true`;
    const values = [];
    let paramIndex = 1;

    if (filters.type) {
      query += ` AND p.type = $${paramIndex}`;
      values.push(filters.type);
      paramIndex++;
    }

    if (filters.city) {
      query += ` AND p.city ILIKE $${paramIndex}`;
      values.push(`%${filters.city}%`);
      paramIndex++;
    }

    if (filters.specialization) {
      query += ` AND p.specialization ILIKE $${paramIndex}`;
      values.push(`%${filters.specialization}%`);
      paramIndex++;
    }

    if (filters.hospitalId) {
      query += ` AND p.hospital_id = $${paramIndex}`;
      values.push(filters.hospitalId);
      paramIndex++;
    }

    if (filters.departmentId) {
      // Match providers whose primary department_id matches OR whose
      // work_schedule.deptAssignments JSONB array contains this department
      // (multi-department assignments stored by HospitalAdmin).
      query += ` AND (p.department_id = $${paramIndex} OR EXISTS (
        SELECT 1 FROM jsonb_array_elements(COALESCE(p.work_schedule->'deptAssignments', '[]'::jsonb)) AS _da
        WHERE _da->>'deptId' = $${paramIndex}::text
      ))`;
      values.push(filters.departmentId);
      paramIndex++;
    }

    if (filters.isVerified !== undefined) {
      query += ` AND p.is_verified = $${paramIndex}`;
      values.push(filters.isVerified);
      paramIndex++;
    }

    query += ` ORDER BY p.rating DESC, p.name ASC`;

    if (filters.limit) {
      query += ` LIMIT $${paramIndex}`;
      values.push(filters.limit);
      paramIndex++;
    }

    if (filters.offset) {
      query += ` OFFSET $${paramIndex}`;
      values.push(filters.offset);
    }

    const result = await pool.query(query, values);
    return result.rows;
  }

  static async update(id, providerData) {
    const fields = [];
    const values = [];
    let paramIndex = 1;

    const mapping = {
      name: 'name',
      type: 'type',
      specialization: 'specialization',
      licenseNumber: 'license_number',
      licensenumber: 'license_number',
      license_number: 'license_number',
      experienceYears: 'experience_years',
      experience_years: 'experience_years',
      consultationFee: 'consultation_fee',
      consultation_fee: 'consultation_fee',
      subscriptionTier: 'subscription_tier',
      subscription_tier: 'subscription_tier',
      bio: 'bio',
      rating: 'rating',
      email: 'email',
      phone: 'phone',
      address: 'address',
      city: 'city',
      state: 'state',
      country: 'country',
      zipCode: 'zip_code',
      zip_code: 'zip_code',
      latitude: 'latitude',
      longitude: 'longitude',
      operatingHours: 'operating_hours',
      operating_hours: 'operating_hours',
      services: 'services',
      is_active: 'is_active',
      isActive: 'is_active',
      is_verified: 'is_verified',
      isVerified: 'is_verified',
      hospitalId: 'hospital_id',
      hospital_id: 'hospital_id',
      departmentId: 'department_id',
      department_id: 'department_id',
      workSchedule: 'work_schedule',
      work_schedule: 'work_schedule',
      healthTips: 'health_tips',
      health_tips: 'health_tips',
      hprId: 'hpr_id',
      hpr_id: 'hpr_id',
      hfrId: 'hfr_id',
      hfr_id: 'hfr_id',
      abdmRegistered: 'abdm_registered',
      abdm_registered: 'abdm_registered',
    };

    Object.keys(providerData).forEach((key) => {
      if (providerData[key] !== undefined && mapping[key]) {
        const column = mapping[key];
        const val = providerData[key];
        fields.push(`${column} = $${paramIndex}`);
        // Serialize objects AND arrays to JSON string for JSONB columns
        values.push((val !== null && typeof val === 'object') ? JSON.stringify(val) : val);
        paramIndex++;
      }
    });

    fields.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(id);

    const query = `UPDATE providers SET ${fields.join(', ')} WHERE id = $${paramIndex} RETURNING *`;
    const result = await pool.query(query, values);
    const provider = result.rows[0];

    // If departmentIds provided for a hospital, update mapping
    if (provider && provider.type === 'hospital' && providerData.departmentIds) {
      await DepartmentModel.setHospitalDepartments(provider.id, providerData.departmentIds);
    }

    return provider;
  }

  static async delete(id) {
    // Remove patient_admissions that reference beds belonging to this provider
    await pool.query(`
      DELETE FROM patient_admissions
      WHERE bed_id IN (
        SELECT id FROM department_beds WHERE hospital_provider_id = $1
      )
    `, [id]);
    await pool.query('DELETE FROM providers WHERE id = $1', [id]);
  }

  static async searchNearby(latitude, longitude, radiusKm = 10, filters = {}) {
    const values = [latitude, longitude];
    let paramIndex = 3;
    let typeFilter = '';

    if (filters.type) {
      typeFilter = ` AND type = $${paramIndex}`;
      values.push(filters.type);
      paramIndex++;
    }

    values.push(radiusKm);

    // Wrap in subquery so we can filter on the computed `distance` alias.
    // LEAST(1.0, ...) guards against floating-point values slightly > 1 that
    // would cause acos() to return NaN for coordinates in close proximity.
    const query = `
      SELECT * FROM (
        SELECT *,
          (6371 * acos(
            LEAST(1.0, cos(radians($1)) * cos(radians(latitude)) *
            cos(radians(longitude) - radians($2)) + sin(radians($1)) * sin(radians(latitude)))
          )) AS distance
        FROM providers
        WHERE is_active = true
          AND latitude IS NOT NULL
          AND longitude IS NOT NULL
          ${typeFilter}
      ) sub
      WHERE distance < $${paramIndex}
      ORDER BY distance ASC
    `;

    const result = await pool.query(query, values);
    return result.rows;
  }
}

module.exports = ProviderModel;
