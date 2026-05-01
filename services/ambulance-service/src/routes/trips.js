const express  = require('express');
const router   = express.Router();
const { pool } = require('../config/database');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');

const BROADCAST_TIMEOUT_S = Number(process.env.BROADCAST_TIMEOUT_SECONDS || 60);
const VALID_STATUSES = ['en_route', 'at_scene', 'transporting', 'completed', 'cancelled'];

// ─────────────────────────────────────────────────────────────────────────────
// LIST
// ─────────────────────────────────────────────────────────────────────────────

// GET /ambulance/api/v1/trips
router.get('/', authMiddleware, async (req, res) => {
  try {
    const { status, limit = 50 } = req.query;
    const params = [Number(limit)];
    let where = '';

    if (status) {
      params.push(status);
      where = `WHERE t.status=$${params.length}`;
    }

    // Drivers see only their own trips + broadcasts; dispatchers see all
    if (req.staff.role === 'driver') {
      params.push(req.staff.id);
      const cond = `(t.driver_id=$${params.length} OR t.status='broadcast')`;
      where = where ? `${where} AND ${cond}` : `WHERE ${cond}`;
    }

    const { rows } = await pool.query(`
      SELECT t.*,
             d.first_name  || ' ' || d.last_name  AS driver_name,
             d.phone                               AS driver_phone,
             d.vehicle_number,
             dp.first_name || ' ' || dp.last_name AS dispatcher_name
      FROM ambulance_trips t
      LEFT JOIN ambulance_staff d  ON d.id  = t.driver_id
      LEFT JOIN ambulance_staff dp ON dp.id = t.dispatcher_id
      ${where}
      ORDER BY t.created_at DESC
      LIMIT $1
    `, params);

    res.json(rows);
  } catch (err) {
    console.error('[ambu:trips] GET /:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// GET /ambulance/api/v1/trips/:id  (with messages + last location)
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT t.*,
             d.first_name  || ' ' || d.last_name  AS driver_name,
             d.phone AS driver_phone, d.vehicle_number,
             dp.first_name || ' ' || dp.last_name AS dispatcher_name
      FROM ambulance_trips t
      LEFT JOIN ambulance_staff d  ON d.id  = t.driver_id
      LEFT JOIN ambulance_staff dp ON dp.id = t.dispatcher_id
      WHERE t.id=$1
    `, [req.params.id]);

    if (!rows.length) return res.status(404).json({ error: 'Trip not found' });

    const [messages, locations] = await Promise.all([
      pool.query(`
        SELECT m.*, s.first_name || ' ' || s.last_name AS sender_name
        FROM ambulance_messages m
        JOIN ambulance_staff s ON s.id = m.sender_id
        WHERE m.trip_id=$1 ORDER BY m.sent_at ASC
      `, [req.params.id]),
      pool.query(`
        SELECT * FROM ambulance_locations WHERE trip_id=$1
        ORDER BY recorded_at DESC LIMIT 1
      `, [req.params.id]),
    ]);

    res.json({ ...rows[0], messages: messages.rows, last_location: locations.rows[0] || null });
  } catch (err) {
    console.error('[ambu:trips] GET /:id:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// CREATE (dispatcher / supervisor)
// ─────────────────────────────────────────────────────────────────────────────

// POST /ambulance/api/v1/trips
router.post('/', authMiddleware, roleMiddleware('dispatcher', 'supervisor'), async (req, res) => {
  const { patient_name, patient_phone, pickup_address, pickup_lat, pickup_lng,
          dropoff_address, dropoff_lat, dropoff_lng, hospital_id, hospital_name,
          chief_complaint, priority } = req.body;

  if (!pickup_address) return res.status(400).json({ error: 'pickup_address is required' });

  try {
    const broadcastExpires = new Date(Date.now() + BROADCAST_TIMEOUT_S * 1000);

    const { rows } = await pool.query(`
      INSERT INTO ambulance_trips
        (patient_name, patient_phone, pickup_address, pickup_lat, pickup_lng,
         dropoff_address, dropoff_lat, dropoff_lng, hospital_id, hospital_name,
         chief_complaint, priority, status, dispatcher_id, broadcast_expires_at)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,'broadcast',$13,$14)
      RETURNING *
    `, [patient_name || null, patient_phone || null,
        pickup_address, pickup_lat || null, pickup_lng || null,
        dropoff_address || null, dropoff_lat || null, dropoff_lng || null,
        hospital_id || null, hospital_name || null,
        chief_complaint || null, priority || 'high',
        req.staff.id, broadcastExpires]);

    const trip = rows[0];

    // Broadcast to all connected drivers + dispatchers
    req.io?.to('dispatchers').emit('trip:broadcast', trip);
    req.io?.to('drivers').emit('trip:broadcast', trip);

    res.status(201).json(trip);
  } catch (err) {
    console.error('[ambu:trips] POST /:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// DRIVER — accept broadcast trip
// ─────────────────────────────────────────────────────────────────────────────

// PUT /ambulance/api/v1/trips/:id/accept
router.put('/:id/accept', authMiddleware, roleMiddleware('driver'), async (req, res) => {
  try {
    const { rows } = await pool.query(`
      UPDATE ambulance_trips
      SET status='accepted', driver_id=$1, accepted_at=NOW(), updated_at=NOW()
      WHERE id=$2 AND status='broadcast'
      RETURNING *
    `, [req.staff.id, req.params.id]);

    if (!rows.length)
      return res.status(409).json({ error: 'Trip not available (already accepted or not found)' });

    const trip = rows[0];
    req.io?.to(`trip:${trip.id}`).emit('trip:accepted', trip);
    req.io?.to('dispatchers').emit('trip:accepted', trip);

    res.json(trip);
  } catch (err) {
    console.error('[ambu:trips] PUT /:id/accept:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// STATUS UPDATE (driver updates own trip; dispatcher can update any)
// ─────────────────────────────────────────────────────────────────────────────

// PUT /ambulance/api/v1/trips/:id/status
router.put('/:id/status', authMiddleware, async (req, res) => {
  const { status, notes } = req.body;
  if (!VALID_STATUSES.includes(status))
    return res.status(400).json({ error: `status must be one of: ${VALID_STATUSES.join(', ')}` });

  try {
    // Append timestamp columns for milestone statuses
    let extra = '';
    if (status === 'at_scene')    extra = ', arrived_at=NOW()';
    if (status === 'completed')   extra = ', completed_at=NOW()';

    // Drivers can only update their own trips; dispatchers & supervisors update any
    const { rows } = await pool.query(`
      UPDATE ambulance_trips
      SET status=$1, notes=COALESCE($2, notes)${extra}, updated_at=NOW()
      WHERE id=$3
        AND (driver_id=$4 OR $5 IN ('dispatcher','supervisor'))
      RETURNING *
    `, [status, notes || null, req.params.id, req.staff.id, req.staff.role]);

    if (!rows.length)
      return res.status(404).json({ error: 'Trip not found or not authorized' });

    const trip = rows[0];
    req.io?.to(`trip:${trip.id}`).emit('trip:status', trip);
    req.io?.to('dispatchers').emit('trip:status', trip);

    res.json(trip);
  } catch (err) {
    console.error('[ambu:trips] PUT /:id/status:', err.message);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
