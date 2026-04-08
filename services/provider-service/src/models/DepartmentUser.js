const { pool } = require('../config/database');
const bcrypt = require('bcryptjs');

const DEFAULT_ROLE = 'department_admin';

class DepartmentUserModel {
  static async create({ departmentId, email, password, name }) {
    const hash = await bcrypt.hash(password, 10);
    const res = await pool.query(
      `INSERT INTO department_users (department_id, email, password_hash, name, role)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, department_id, email, name, role, is_active, created_at`,
      [departmentId, email.toLowerCase(), hash, name || null, DEFAULT_ROLE]
    );
    return res.rows[0];
  }

  static async findByEmail(email) {
    const res = await pool.query(
      `SELECT * FROM department_users WHERE email = $1 AND is_active = true LIMIT 1`,
      [email.toLowerCase()]
    );
    return res.rows[0];
  }

  static async findByEmailAndDept(email, departmentId) {
    const res = await pool.query(
      `SELECT * FROM department_users WHERE email = $1 AND department_id = $2 AND is_active = true`,
      [email.toLowerCase(), departmentId]
    );
    return res.rows[0];
  }

  static async findAllByEmail(email) {
    const res = await pool.query(
      `SELECT du.*, d.name AS dept_name
       FROM department_users du
       LEFT JOIN departments d ON d.id = du.department_id
       WHERE du.email = $1 AND du.is_active = true`,
      [email.toLowerCase()]
    );
    return res.rows;
  }

  static async validatePassword(user, password) {
    if (!user || !user.password_hash) return false;
    return bcrypt.compare(password, user.password_hash);
  }
}

module.exports = DepartmentUserModel;
