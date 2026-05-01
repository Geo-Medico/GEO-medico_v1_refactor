const jwt      = require('jsonwebtoken');
const { pool } = require('../config/database');

const jwtSecret = () =>
  process.env.AMBULANCE_JWT_SECRET || process.env.JWT_SECRET || 'ambulance-jwt-secret';

const registerSocketHandlers = (io) => {
  // Authenticate every Socket.IO connection
  io.use((socket, next) => {
    const token =
      socket.handshake.auth?.token ||
      socket.handshake.headers?.authorization?.split(' ')[1];

    if (!token) return next(new Error('Authentication required'));
    try {
      socket.staff = jwt.verify(token, jwtSecret());
      next();
    } catch {
      next(new Error('Invalid or expired token'));
    }
  });

  io.on('connection', (socket) => {
    const { id, role, name } = socket.staff;
    console.log(`[Socket] Connected: staff ${id} (${role})`);

    // Join role rooms and personal room
    socket.join(`staff:${id}`);
    if (role === 'dispatcher' || role === 'supervisor') socket.join('dispatchers');
    if (role === 'driver') socket.join('drivers');

    // ── Join a specific trip room ─────────────────────────────────────────────
    socket.on('trip:join', (tripId) => {
      socket.join(`trip:${tripId}`);
    });

    // ── Driver GPS location (Socket.IO path — alternative to REST POST) ───────
    socket.on('driver:location', async ({ trip_id, lat, lng, speed_kmh, heading }) => {
      if (!lat || !lng) return;
      try {
        await pool.query(
          `INSERT INTO ambulance_locations (trip_id, staff_id, lat, lng, speed_kmh, heading)
           VALUES ($1,$2,$3,$4,$5,$6)`,
          [trip_id || null, id, lat, lng, speed_kmh || null, heading || null]
        );
        await pool.query(
          `UPDATE ambulance_staff SET last_lat=$1, last_lng=$2, last_location_at=NOW() WHERE id=$3`,
          [lat, lng, id]
        );
        const payload = { staff_id: id, trip_id: trip_id || null, lat, lng, speed_kmh, ts: new Date() };
        if (trip_id) socket.to(`trip:${trip_id}`).emit('driver:location', payload);
        socket.to('dispatchers').emit('driver:location', payload);
      } catch (err) {
        console.error('[Socket] driver:location error:', err.message);
      }
    });

    // ── Dispatch ↔ crew chat ──────────────────────────────────────────────────
    socket.on('chat:message', async ({ trip_id, message }) => {
      if (!trip_id || !message) return;
      try {
        const { rows } = await pool.query(
          `INSERT INTO ambulance_messages (trip_id, sender_id, sender_role, message)
           VALUES ($1,$2,$3,$4) RETURNING *`,
          [trip_id, id, role, message]
        );
        const msg = { ...rows[0], sender_name: name || `Staff ${id}` };
        io.to(`trip:${trip_id}`).emit('chat:message', msg);
      } catch (err) {
        console.error('[Socket] chat:message error:', err.message);
      }
    });

    socket.on('disconnect', () => {
      console.log(`[Socket] Disconnected: staff ${id}`);
    });
  });
};

module.exports = { registerSocketHandlers };
