const { pool } = require('../config/database');

class DepartmentModel {
  static async listAll() {
    const res = await pool.query('SELECT id, name, description, phone FROM departments ORDER BY name ASC');
    return res.rows;
  }

  static async getForHospital(hospitalProviderId) {
    const res = await pool.query(
      `SELECT d.id, d.name, d.description, d.phone
       FROM departments d
       JOIN hospital_departments hd ON hd.department_id = d.id
       WHERE hd.hospital_provider_id = $1
       ORDER BY d.name ASC`,
      [hospitalProviderId]
    );
    return res.rows;
  }

  static async upsert(name, description, phone) {
    const res = await pool.query(
      `INSERT INTO departments (name, description, phone)
       VALUES ($1, $2, $3)
       ON CONFLICT (name) DO UPDATE SET description = EXCLUDED.description, phone = EXCLUDED.phone
       RETURNING id, name, description, phone`,
      [name, description || null, phone || null]
    );
    return res.rows[0];
  }

  static async linkHospitalDepartment(hospitalProviderId, departmentId) {
    await pool.query(
      `INSERT INTO hospital_departments (hospital_provider_id, department_id)
       VALUES ($1, $2) ON CONFLICT DO NOTHING`,
      [hospitalProviderId, departmentId]
    );
  }

  static async unlinkHospitalDepartment(hospitalProviderId, departmentId) {
    await pool.query(
      `DELETE FROM hospital_departments WHERE hospital_provider_id = $1 AND department_id = $2`,
      [hospitalProviderId, departmentId]
    );
    // Clean up role-policy rows for this hospital+department pair
    await pool.query(
      `DELETE FROM department_role_policy_assignments WHERE hospital_provider_id = $1 AND department_id = $2`,
      [hospitalProviderId, departmentId]
    );
  }

  static async setHospitalDepartments(hospitalProviderId, departmentIds = []) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query('DELETE FROM hospital_departments WHERE hospital_provider_id = $1', [hospitalProviderId]);
      // Also wipe role-policy data for all this hospital's departments (will be reseeded on next open)
      await client.query('DELETE FROM department_role_policy_assignments WHERE hospital_provider_id = $1', [hospitalProviderId]);
      if (Array.isArray(departmentIds) && departmentIds.length) {
        const values = departmentIds
          .filter((id) => id !== null && id !== undefined)
          .map((id) => [hospitalProviderId, Number(id)]);
        if (values.length) {
          const params = values
            .map((_, idx) => `($1, $${idx + 2})`)
            .join(', ');
          const flat = [hospitalProviderId, ...values.map((v) => v[1])];
          await client.query(
            `INSERT INTO hospital_departments (hospital_provider_id, department_id) VALUES ${params} ON CONFLICT DO NOTHING`,
            flat
          );
        }
      }
      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }
}

module.exports = DepartmentModel;
