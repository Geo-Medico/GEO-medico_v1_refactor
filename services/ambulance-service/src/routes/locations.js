const express  = require('express');
const router   = express.Router();
const { pool } = require('../config/database');
const { authMiddleware } = require('../middleware/auth');

// POST /ambulance/api/v1/locations  — driver posts GPS ping
router.post('/', authMiddleware, async (req, res) => {
  const { trip_id, lat, lng, speed_kmh, heading } = req.body;
  if (!lat || !lng)
    return res.status(400).json({ error: 'lat and lng are required' });

  try {
    await pool.query(`
      INSERT INTO ambulance_locations (trip_id, staff_id, lat, lng, speed_kmh, heading)
      VALUES ($1,$2,$3,$4,$5,$6)
    `, [trip_id || null, req.staff.id, lat, lng, speed_kmh || null, heading || null]);

    // Update staff last known position
    await pool.query(
      `UPDATE ambulance_staff SET last_lat=$1, last_lng=$2, last_location_at=NOW() WHERE id=$3`,
      [lat, lng, req.staff.id]
    );

    const payload = { staff_id: req.staff.id, trip_id: trip_id || null, lat, lng, speed_kmh, ts: new Date() };

    if (trip_id) req.io?.to(`trip:${trip_id}`).emit('driver:location', payload);
    req.io?.to('dispatchers').emit('driver:location', payload);

    res.json({ ok: true });
  } catch (err) {
    console.error('[ambu:locations] POST /:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// GET /ambulance/api/v1/locations/live  — live positions of all active drivers
router.get('/live', authMiddleware, async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT id, first_name, last_name, vehicle_number, is_available,
             last_lat, last_lng, last_location_at
      FROM ambulance_staff
      WHERE role='driver' AND is_active=TRUE AND last_lat IS NOT NULL
    `);
    res.json(rows);
  } catch (err) {
    console.error('[ambu:locations] GET /live:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// GET /ambulance/api/v1/locations/:tripId  — location history for a trip
router.get('/:tripId', authMiddleware, async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT * FROM ambulance_locations
      WHERE trip_id=$1
      ORDER BY recorded_at DESC
      LIMIT 200
    `, [req.params.tripId]);
    res.json(rows);
  } catch (err) {
    console.error('[ambu:locations] GET /:tripId:', err.message);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
