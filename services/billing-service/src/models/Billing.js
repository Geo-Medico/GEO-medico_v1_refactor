const { pool } = require('../config/database');

class SubscriptionModel {
  static async create(subscriptionData) {
    const { userId, plan, amount, currency, billingCycle, nextBillingDate } = subscriptionData;

    const result = await pool.query(
      `INSERT INTO subscriptions (user_id, plan, amount, currency, billing_cycle, next_billing_date)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [userId, plan, amount, currency || 'USD', billingCycle, nextBillingDate]
    );

    return result.rows[0];
  }

  static async findById(id) {
    const result = await pool.query('SELECT * FROM subscriptions WHERE id = $1', [id]);
    return result.rows[0];
  }

  static async findByUserId(userId) {
    const result = await pool.query(
      'SELECT * FROM subscriptions WHERE user_id = $1 ORDER BY created_at DESC',
      [userId]
    );
    return result.rows;
  }

  static async update(id, subscriptionData) {
    const fields = [];
    const values = [];
    let paramIndex = 1;

    Object.keys(subscriptionData).forEach((key) => {
      if (subscriptionData[key] !== undefined) {
        fields.push(`${key} = $${paramIndex}`);
        values.push(subscriptionData[key]);
        paramIndex++;
      }
    });

    fields.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(id);

    const query = `UPDATE subscriptions SET ${fields.join(', ')} WHERE id = $${paramIndex} RETURNING *`;
    const result = await pool.query(query, values);
    return result.rows[0];
  }

  static async cancel(id) {
    const result = await pool.query(
      `UPDATE subscriptions 
       SET status = 'cancelled', cancelled_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
       WHERE id = $1 RETURNING *`,
      [id]
    );
    return result.rows[0];
  }
}

class TransactionModel {
  static async create(transactionData) {
    const {
      userId,
      subscriptionId,
      type,
      amount,
      currency,
      paymentMethod,
      transactionRef,
      description,
    } = transactionData;

    const result = await pool.query(
      `INSERT INTO transactions 
       (user_id, subscription_id, type, amount, currency, payment_method, transaction_ref, description)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
      [userId, subscriptionId, type, amount, currency || 'USD', paymentMethod, transactionRef, description]
    );

    return result.rows[0];
  }

  static async findById(id) {
    const result = await pool.query('SELECT * FROM transactions WHERE id = $1', [id]);
    return result.rows[0];
  }

  static async findByUserId(userId) {
    const result = await pool.query(
      'SELECT * FROM transactions WHERE user_id = $1 ORDER BY created_at DESC',
      [userId]
    );
    return result.rows;
  }

  static async updateStatus(id, status) {
    const result = await pool.query(
      'UPDATE transactions SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *',
      [status, id]
    );
    return result.rows[0];
  }
}

module.exports = { SubscriptionModel, TransactionModel };
