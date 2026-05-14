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
    const { email, password, firstName, lastName, role, phone, dateOfBirth, address, subscriptionTier } = userData;
    const passwordHash = await bcrypt.hash(password, 10);
    // admins & existing-role staff registered by another admin are auto-approved;
    // all self-registered users start as 'pending'
    const approvalStatus = userData.approvalStatus || 'pending';
    const tierValue = subscriptionTier || 'silver';

    const result = await pool.query(
      `INSERT INTO users (email, password_hash, first_name, last_name, role, phone, date_of_birth, address, approval_status, subscription_tier)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING id, email, first_name, last_name, role, phone, date_of_birth, address, is_active, email_verified, approval_status, subscription_tier, created_at`,
      [email, passwordHash, firstName, lastName, role || 'patient', phone, dateOfBirth, address, approvalStatus, tierValue]
    );
    const user = result.rows[0];
    await syncToMongo(user);
    return user;
  }

  static async findByEmail(email) {
    const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    return result.rows[0];
  }

  static async countByRole(role) {
    const result = await pool.query('SELECT COUNT(*) FROM users WHERE role = $1', [role]);
    return parseInt(result.rows[0].count, 10);
  }

  static async findById(id) {
    const result = await pool.query(
      `SELECT id, email, first_name, last_name, role, phone, date_of_birth, address,
              is_active, email_verified, approval_status, approved_by, approved_at,
              rejection_reason, avatar, created_at, updated_at
       FROM users WHERE id = $1`,
      [id]
    );
    return result.rows[0];
  }

  static async updateAvatar(id, avatarData) {
    const result = await pool.query(
      `UPDATE users SET avatar = $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2
       RETURNING id, email, first_name, last_name, role, avatar`,
      [avatarData, id]
    );
    const user = result.rows[0];
    if (user) await syncToMongo(user);
    return user;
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
    // Fetch the user's UUID (user_id) so we can delete dependent records first
    const userResult = await pool.query('SELECT user_id FROM users WHERE id = $1', [id]);
    if (userResult.rows.length > 0) {
      const userUuid = userResult.rows[0].user_id;
      // Delete the patient profile linked by UUID (no CASCADE on this FK)
      await pool.query('DELETE FROM patients WHERE user_id = $1', [userUuid]);
    }
    await pool.query('DELETE FROM users WHERE id = $1', [id]);
    await removeFromMongo(id);
  }

  static async list(filters = {}) {
    let query = `SELECT id, user_id, email, first_name, last_name, role, phone, is_active, email_verified, approval_status, avatar, created_at,
                        qr_card_sent_count, qr_card_last_sent
                 FROM users WHERE 1=1`;
    const values = [];
    let paramIndex = 1;

    if (filters.role) {
      query += ` AND role = $${paramIndex}`;
      values.push(filters.role);
      paramIndex++;
    }

    if (filters.approvalStatus) {
      query += ` AND approval_status = $${paramIndex}`;
      values.push(filters.approvalStatus);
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

  static async setApprovalStatus(id, status, adminId, rejectionReason) {
    const approvedAt = status === 'approved' ? new Date() : null;
    const result = await pool.query(
      `UPDATE users
       SET approval_status  = $1,
           approved_by      = $2,
           approved_at      = $3,
           rejection_reason = $4,
           updated_at       = CURRENT_TIMESTAMP
       WHERE id = $5
       RETURNING id, email, first_name, last_name, role, approval_status`,
      [status, adminId || null, approvedAt, rejectionReason || null, id]
    );
    const user = result.rows[0];
    if (user) await syncToMongo(user);
    return user;
  }

  static async verifyPassword(user, password) {
    return bcrypt.compare(password, user.password_hash);
  }
}

module.exports = UserModel;
