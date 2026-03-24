const { pool } = require('../config/database');
const { getCollection } = require('../config/mongo');
const bcrypt = require('bcryptjs');

const collectionName = 'users';

async function syncToMongo(user) {
  try {
    const col = getCollection(collectionName);
    if (!col || !user) return;
    const doc = { ...user, _id: Number(user.id) };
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

class UserModel {
  static async create(userData) {
    const { email, password, firstName, lastName, role, phone, dateOfBirth, address } = userData;
    const passwordHash = await bcrypt.hash(password, 10);

    const result = await pool.query(
      `INSERT INTO users (email, password_hash, first_name, last_name, role, phone, date_of_birth, address)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id, email, first_name, last_name, role, phone, date_of_birth, address, is_active, email_verified, created_at`,
      [email, passwordHash, firstName, lastName, role || 'patient', phone, dateOfBirth, address]
    );
    const user = result.rows[0];
    await syncToMongo(user);
    return user;
  }

  static async findByEmail(email) {
    const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    return result.rows[0];
  }

  static async findById(id) {
    const result = await pool.query(
      `SELECT id, email, first_name, last_name, role, phone, date_of_birth, address, 
              is_active, email_verified, created_at, updated_at 
       FROM users WHERE id = $1`,
      [id]
    );
    return result.rows[0];
  }

  static async update(id, userData) {
    const fields = [];
    const values = [];
    let paramIndex = 1;

    Object.keys(userData).forEach((key) => {
      if (userData[key] !== undefined && key !== 'id' && key !== 'password') {
        fields.push(`${key} = $${paramIndex}`);
        values.push(userData[key]);
        paramIndex++;
      }
    });

    fields.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(id);

    const query = `UPDATE users SET ${fields.join(', ')} WHERE id = $${paramIndex} 
                   RETURNING id, email, first_name, last_name, role, phone, date_of_birth, address, is_active, email_verified, created_at, updated_at`;

    const result = await pool.query(query, values);
    const user = result.rows[0];
    if (user) {
      await syncToMongo(user);
    }
    return user;
  }

  static async delete(id) {
    await pool.query('DELETE FROM users WHERE id = $1', [id]);
    await removeFromMongo(id);
  }

  static async list(filters = {}) {
    let query = `SELECT id, user_id, email, first_name, last_name, role, phone, is_active, email_verified, created_at 
                 FROM users WHERE 1=1`;
    const values = [];
    let paramIndex = 1;

    if (filters.role) {
      query += ` AND role = $${paramIndex}`;
      values.push(filters.role);
      paramIndex++;
    }

    if (filters.isActive !== undefined) {
      query += ` AND is_active = $${paramIndex}`;
      values.push(filters.isActive);
      paramIndex++;
    }

    query += ` ORDER BY created_at DESC`;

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

  static async verifyPassword(user, password) {
    return bcrypt.compare(password, user.password_hash);
  }
}

module.exports = UserModel;
