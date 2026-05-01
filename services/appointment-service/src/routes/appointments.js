const express = require('express');
const { body, validationResult } = require('express-validator');
const AppointmentModel = require('../models/Appointment');
const { publishEvent } = require('../config/pubsub');
const { Pool } = require('pg');
const pool = new Pool({ host: process.env.DB_HOST, port: process.env.DB_PORT, database: process.env.DB_NAME, user: process.env.DB_USER, password: process.env.DB_PASSWORD });

const router = express.Router();

// ── Notification helpers — direct DB insert; works without PubSub ────────────
const getProviderUserId = async (providerId) => {
  if (!providerId) return null;
  try {
    const r = await pool.query(
      `SELECT u.id FROM users u
       JOIN providers p ON LOWER(p.email) = LOWER(u.email)
       WHERE p.id = $1 LIMIT 1`,
      [providerId]
    );
    return r.rows[0]?.id || null;
  } catch (_) { return null; }
};

const insertNotification = async (type, title, body, recipientUserId, appointmentId) => {
  if (!recipientUserId) return;
  try {
    await pool.query(
      `INSERT INTO notifications (type, title, body, recipient_user_id, appointment_id)
       VALUES ($1, $2, $3, $4, $5)`,
      [type, title, body, recipientUserId, appointmentId]
    );
  } catch (e) {
    console.error('insertNotification failed:', e.message);
  }
};
// ─────────────────────────────────────────────────────────────────────────────

// Get all appointments
router.get('/', async (req, res, next) => {
  try {
    const { patientId, providerId, status, dateFrom, dateTo, departmentId, hospitalId, directOnly } = req.query;

    const appointments = await AppointmentModel.list({
      patientId: patientId ? parseInt(patientId) : undefined,
      providerId: providerId ? parseInt(providerId) : undefined,
      departmentId: departmentId ? parseInt(departmentId) : undefined,
      hospitalId: hospitalId ? parseInt(hospitalId) : undefined,
      directOnly: directOnly === 'true',
      status,
      dateFrom,
      dateTo,
    });

    res.json({ appointments, count: appointments.length });
  } catch (error) {
    next(error);
  }
});

// Get available time slots for a provider on a given date
// GET /available-slots?providerId=X&date=YYYY-MM-DD&duration=30
router.get('/available-slots', async (req, res, next) => {
  try {
    const { providerId, date, duration } = req.query;
    if (!providerId || !date) {
      return res.status(400).json({ error: 'providerId and date are required' });
    }

    const slotDuration = parseInt(duration) || 30; // minutes
    const WORK_START = 9;   // 09:00
    const WORK_END   = 17;  // until 17:00 (last slot 16:30)

    const baseDate = new Date(`${date}T00:00:00`);
    const dayOfWeek = baseDate.getDay(); // 0=Sun,6=Sat
    if (dayOfWeek === 0 || dayOfWeek === 6) {
      return res.json({ slots: [], date, note: 'No slots on weekends' });
    }

    // Build all theoretical slots for the day
    const slots = [];
    for (let h = WORK_START; h < WORK_END; h++) {
      for (let m = 0; m < 60; m += slotDuration) {
        const hh = String(h).padStart(2, '0');
        const mm = String(m).padStart(2, '0');
        const localIso = `${date}T${hh}:${mm}:00`;
        const slotStart = new Date(localIso);
        slots.push({ time: `${hh}:${mm}`, isoTime: slotStart.toISOString(), available: true });
      }
    }

    // Fetch booked appointments for that provider on that day
    const dayStart = new Date(`${date}T00:00:00`).toISOString();
    const dayEnd   = new Date(`${date}T23:59:59`).toISOString();
    const booked = await AppointmentModel.list({
      providerId: parseInt(providerId),
      dateFrom: dayStart,
      dateTo: dayEnd,
    });

    // Mark slots that overlap a booked appointment as unavailable
    booked.forEach((appt) => {
      if (['cancelled', 'completed'].includes(appt.status)) return;
      const apptStart = new Date(appt.appointment_date).getTime();
      const apptEnd   = apptStart + ((appt.duration_minutes || 30) * 60000);
      slots.forEach((slot) => {
        const slotStart = new Date(slot.isoTime).getTime();
        const slotEnd   = slotStart + (slotDuration * 60000);
        if (slotStart < apptEnd && slotEnd > apptStart) {
          slot.available = false;
        }
      });
    });

    // Don't return past slots
    const now = Date.now();
    slots.forEach((slot) => {
      if (new Date(slot.isoTime).getTime() < now) slot.available = false;
    });

    res.json({ slots, date, providerId: parseInt(providerId), slotDuration });
  } catch (error) {
    next(error);
  }
});

// Get appointment by ID
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const appointment = await AppointmentModel.findById(id);

    if (!appointment) {
      return res.status(404).json({ error: 'Appointment not found' });
    }

    res.json({ appointment });
  } catch (error) {
    next(error);
  }
});

// Create appointment
router.post(
  '/',
  [
    body('patientId').isInt(),
    body('doctorId').isInt().optional({ nullable: true }),
    body('providerId').isInt().optional({ nullable: true }),
    body('appointmentDate').isISO8601(),
    body('type').notEmpty(),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { doctorId, providerId, appointmentDate, durationMinutes } = req.body;

      if (!doctorId && !providerId) {
        return res.status(400).json({ error: 'doctorId or providerId is required' });
      }

      // Emergency appointments bypass the slot conflict check
      const isEmergency = req.body.appointmentSource === 'emergency' || req.body.type === 'emergency';

      if (!isEmergency) {
        // Check availability (doctorId is preferred; providerId kept for backward compat)
        const isAvailable = await AppointmentModel.checkAvailability(
          doctorId || providerId,
          appointmentDate,
          durationMinutes || 30
        );

        if (!isAvailable) {
          return res.status(409).json({ error: 'Time slot not available' });
        }
      }

      const appointment = await AppointmentModel.create(req.body);

      // If this is a video consultation, create the video session row now
      if (req.body.type && req.body.type.toLowerCase().includes('video')) {
        await pool.query(
          'INSERT INTO video_sessions (appointment_id) VALUES ($1) ON CONFLICT DO NOTHING',
          [appointment.id]
        );
      }

      // Publish event to appointment-events topic
      await publishEvent('appointment-events', {
        type: 'APPOINTMENT_REQUESTED',
        appointmentId: appointment.id,
        patientId: appointment.patient_id,
        providerId: appointment.doctor_id,
        appointmentDate: appointment.appointment_date,
        timestamp: new Date().toISOString(),
      });

      // Notify the doctor via DB (reliable fallback, works without PubSub)
      const doctorUserId = await getProviderUserId(appointment.doctor_id);
      const apptDateStr = appointment.appointment_date
        ? new Date(appointment.appointment_date).toLocaleDateString('en-US', { dateStyle: 'medium' })
        : 'TBD';
      await insertNotification(
        'APPOINTMENT_REQUESTED',
        'New Appointment Request',
        `${appointment.patient_name || 'A patient'} requested a ${appointment.type || 'consultation'} on ${apptDateStr}`,
        doctorUserId,
        appointment.id
      );

      res.status(201).json({
        message: 'Appointment created successfully',
        appointmentId: appointment.appointment_id,
        appointment,
      });
    } catch (error) {
      next(error);
    }
  }
);

// Update appointment
router.put('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    // Block marking as 'served' while the patient is currently admitted
    if (status === 'served') {
      const admCheck = await pool.query(
        `SELECT pa.id FROM patient_admissions pa
         JOIN appointments a ON a.id = $1
         JOIN users u ON u.id = a.patient_id
         WHERE pa.patient_id = u.user_id AND pa.status = 'ADMITTED'
         LIMIT 1`,
        [id]
      );
      if (admCheck.rows.length > 0) {
        return res.status(409).json({ error: 'Cannot mark as served: patient is currently admitted. Discharge the patient first.' });
      }
    }

    const appointment = await AppointmentModel.update(id, req.body);

    if (!appointment) {
      return res.status(404).json({ error: 'Appointment not found' });
    }

    // Notify patient when appointment is rescheduled by the doctor
    if (status === 'rescheduled') {
      const apptDateStr = appointment.appointment_date
        ? new Date(appointment.appointment_date).toLocaleDateString('en-US', { dateStyle: 'medium' })
        : 'TBD';
      const apptTimeStr = appointment.appointment_date
        ? new Date(appointment.appointment_date).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
        : '';
      await insertNotification(
        'APPOINTMENT_RESCHEDULED',
        'Appointment Rescheduled',
        `Your appointment has been rescheduled to ${apptDateStr}${apptTimeStr ? ' at ' + apptTimeStr : ''} by your doctor.`,
        appointment.patient_id,
        appointment.id
      );
    }

    await publishEvent('appointment-events', {
      type: 'APPOINTMENT_UPDATED',
      appointmentId: appointment.id,
      timestamp: new Date().toISOString(),
    });

    res.json({ message: 'Appointment updated successfully', appointment });
  } catch (error) {
    next(error);
  }
});

// Cancel appointment
router.post('/:id/cancel', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    const appointment = await AppointmentModel.cancel(id, reason);

    if (!appointment) {
      return res.status(404).json({ error: 'Appointment not found' });
    }

    await publishEvent('appointment-events', {
      type: 'APPOINTMENT_CANCELLED',
      appointmentId: appointment.id,
      timestamp: new Date().toISOString(),
    });

    res.json({ message: 'Appointment cancelled successfully', appointment });
  } catch (error) {
    next(error);
  }
});

// PATCH /appointments/:id/status  — quick status update (accept / reject / etc.)
router.patch('/:id/status', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const VALID = ['scheduled', 'cancelled', 'served', 'completed', 'pending', 'proposed', 'no-show'];
    if (!status || !VALID.includes(status)) {
      return res.status(400).json({ error: `status must be one of: ${VALID.join(', ')}` });
    }

    const appointment = await AppointmentModel.update(id, { status });
    if (!appointment) {
      return res.status(404).json({ error: 'Appointment not found' });
    }

    // Notify patient when doctor accepts or rejects
    const apptDateStr = appointment.appointment_date
      ? new Date(appointment.appointment_date).toLocaleDateString('en-US', { dateStyle: 'medium' })
      : 'TBD';
    if (status === 'scheduled') {
      await insertNotification(
        'APPOINTMENT_ACCEPTED',
        'Appointment Confirmed ✅',
        `Your appointment on ${apptDateStr} has been confirmed by the doctor.`,
        appointment.patient_id,
        appointment.id
      );
    } else if (status === 'cancelled') {
      await insertNotification(
        'APPOINTMENT_REJECTED',
        'Appointment Request Declined',
        'Your appointment request has been declined by the doctor.',
        appointment.patient_id,
        appointment.id
      );
    }

    const evtType = status === 'scheduled' ? 'APPOINTMENT_ACCEPTED'
      : status === 'cancelled' ? 'APPOINTMENT_DECLINED'
      : 'APPOINTMENT_UPDATED';

    await publishEvent('appointment-events', {
      type: evtType,
      appointmentId: appointment.id,
      status,
      timestamp: new Date().toISOString(),
    });

    res.json({ message: 'Appointment status updated', appointment });
  } catch (error) {
    next(error);
  }
});

// PATCH /appointments/:id/propose-time — doctor proposes an alternative time
router.patch('/:id/propose-time', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { proposedTime, note } = req.body;

    if (!proposedTime) return res.status(400).json({ error: 'proposedTime is required (ISO 8601)' });

    const appointment = await AppointmentModel.update(id, {
      status: 'proposed',
      proposedTime,
      proposedNote: note || null,
    });
    if (!appointment) return res.status(404).json({ error: 'Appointment not found' });

    const timeStr = new Date(proposedTime).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' });
    await insertNotification(
      'TIME_PROPOSED',
      'Doctor proposed a new appointment time 📅',
      `Proposed time: ${timeStr}${note ? ' — ' + note : ''}`,
      appointment.patient_id,
      appointment.id
    );

    await publishEvent('appointment-events', {
      type: 'APPOINTMENT_TIME_PROPOSED',
      appointmentId: appointment.id,
      proposedTime,
      timestamp: new Date().toISOString(),
    });

    res.json({ message: 'New time proposed', appointment });
  } catch (error) {
    next(error);
  }
});

router.put(
  '/:id/voice-note',
  [
    body('transcript').optional({ nullable: true }).isString(),
    body('audioBase64').optional({ nullable: true }).isString(),
    body('mimeType').optional({ nullable: true }).isString(),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { id } = req.params;
      const { transcript, audioBase64, mimeType } = req.body;
      if (
        transcript === undefined &&
        audioBase64 === undefined &&
        mimeType === undefined
      ) {
        return res.status(400).json({ error: 'Provide transcript, audioBase64, or mimeType' });
      }

      const appointment = await AppointmentModel.update(id, {
        voiceNoteTranscript: transcript ?? null,
        voiceNoteAudioBase64: audioBase64 ?? null,
        voiceNoteMimeType: mimeType ?? null,
      });

      if (!appointment) {
        return res.status(404).json({ error: 'Appointment not found' });
      }

      res.json({ message: 'Voice note saved', appointment });
    } catch (error) {
      next(error);
    }
  }
);

// =============================================================================
// VIDEO CONSULTATION — session management
// =============================================================================

/**
 * GET /api/appointments/:id/video
 * Returns the video_sessions row for this appointment.
 * Auto-creates the row if the appointment type contains 'video' but the row is missing.
 */
router.get('/:id/video', async (req, res, next) => {
  try {
    const appointmentId = parseInt(req.params.id, 10);

    // Verify appointment exists
    const apptRes = await pool.query(
      'SELECT id, type, status FROM appointments WHERE id = $1',
      [appointmentId]
    );
    if (!apptRes.rows.length) {
      return res.status(404).json({ error: 'Appointment not found' });
    }

    // Fetch or auto-create video session
    let { rows } = await pool.query(
      'SELECT * FROM video_sessions WHERE appointment_id = $1',
      [appointmentId]
    );

    if (!rows.length) {
      // Auto-create if missing
      const created = await pool.query(
        `INSERT INTO video_sessions (appointment_id) VALUES ($1)
         ON CONFLICT (appointment_id) DO NOTHING
         RETURNING *`,
        [appointmentId]
      );
      rows = created.rows.length ? created.rows :
        (await pool.query('SELECT * FROM video_sessions WHERE appointment_id = $1', [appointmentId])).rows;
    }

    res.json({ session: rows[0] });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/appointments/:id/video/join
 * Patient or doctor calls this to mark they've joined.
 * role = 'patient' | 'doctor'
 * Returns the room_id so the frontend can open the PeerJS room.
 */
router.post('/:id/video/join', async (req, res, next) => {
  try {
    const appointmentId = parseInt(req.params.id, 10);
    const { role } = req.body; // 'patient' | 'doctor'

    if (!['patient', 'doctor'].includes(role)) {
      return res.status(400).json({ error: 'role must be "patient" or "doctor"' });
    }

    // Upsert session
    await pool.query(
      `INSERT INTO video_sessions (appointment_id)
       VALUES ($1)
       ON CONFLICT (appointment_id) DO NOTHING`,
      [appointmentId]
    );

    const joinCol    = role === 'patient' ? 'patient_joined' : 'doctor_joined';
    const otherCol   = role === 'patient' ? 'doctor_joined'  : 'patient_joined';

    // Update joined flag; if both joined → mark active + set started_at
    const { rows } = await pool.query(
      `UPDATE video_sessions
          SET ${joinCol} = TRUE,
              status = CASE
                WHEN ${otherCol} = TRUE AND status = 'waiting' THEN 'active'
                ELSE status
              END,
              started_at = CASE
                WHEN ${otherCol} = TRUE AND status = 'waiting' THEN NOW()
                ELSE started_at
              END,
              updated_at = NOW()
        WHERE appointment_id = $1
        RETURNING *`,
      [appointmentId]
    );

    res.json({ session: rows[0] });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/appointments/:id/video/end
 * Either party ends the call.
 */
router.post('/:id/video/end', async (req, res, next) => {
  try {
    const appointmentId = parseInt(req.params.id, 10);

    const { rows } = await pool.query(
      `UPDATE video_sessions
          SET status = 'ended',
              ended_at = NOW(),
              duration_mins = EXTRACT(EPOCH FROM (NOW() - COALESCE(started_at, NOW()))) / 60,
              updated_at = NOW()
        WHERE appointment_id = $1
        RETURNING *`,
      [appointmentId]
    );

    if (!rows.length) return res.status(404).json({ error: 'Video session not found' });
    res.json({ session: rows[0] });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
