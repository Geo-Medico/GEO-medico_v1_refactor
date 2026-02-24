const { pool } = require('../config/database');

class AnalyticsModel {
  static async recordEvent(eventData) {
    const { eventType, eventSource, userId, metadata, timestamp } = eventData;

    const result = await pool.query(
      `INSERT INTO analytics_events (event_type, event_source, user_id, metadata, timestamp)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [eventType, eventSource, userId, metadata, timestamp || new Date()]
    );

    return result.rows[0];
  }

  static async getEventsByType(eventType, dateFrom, dateTo) {
    const query = `
      SELECT * FROM analytics_events 
      WHERE event_type = $1 
        AND timestamp >= $2 
        AND timestamp <= $3
      ORDER BY timestamp DESC
    `;

    const result = await pool.query(query, [eventType, dateFrom, dateTo]);
    return result.rows;
  }

  static async getEventsByUser(userId, dateFrom, dateTo) {
    const query = `
      SELECT * FROM analytics_events 
      WHERE user_id = $1 
        AND timestamp >= $2 
        AND timestamp <= $3
      ORDER BY timestamp DESC
    `;

    const result = await pool.query(query, [userId, dateFrom, dateTo]);
    return result.rows;
  }

  static async getEventStats(dateFrom, dateTo) {
    const query = `
      SELECT 
        event_source,
        event_type,
        COUNT(*) as count
      FROM analytics_events 
      WHERE timestamp >= $1 AND timestamp <= $2
      GROUP BY event_source, event_type
      ORDER BY count DESC
    `;

    const result = await pool.query(query, [dateFrom, dateTo]);
    return result.rows;
  }

  static async getUserActivity(dateFrom, dateTo, limit = 100) {
    const query = `
      SELECT 
        user_id,
        COUNT(*) as event_count,
        COUNT(DISTINCT event_type) as unique_events,
        MAX(timestamp) as last_activity
      FROM analytics_events 
      WHERE timestamp >= $1 AND timestamp <= $2
        AND user_id IS NOT NULL
      GROUP BY user_id
      ORDER BY event_count DESC
      LIMIT $3
    `;

    const result = await pool.query(query, [dateFrom, dateTo, limit]);
    return result.rows;
  }
}

module.exports = AnalyticsModel;
