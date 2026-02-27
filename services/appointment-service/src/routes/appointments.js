const express = require('express');
const { body, validationResult } = require('express-validator');
const AppointmentModel = require('../models/Appointment');
const { publishEvent } = require('../config/pubsub');

const router = express.Router();

// Get all appointments
router.get('/', async (req, res, next) => {
  try {
    const { patientId, providerId, status, dateFrom, dateTo } = req.query;

    const appointments = await AppointmentModel.list({
      patientId: patientId ? parseInt(patientId) : undefined,
      providerId: providerId ? parseInt(providerId) : undefined,
      status,
      dateFrom,
      dateTo,
    });

    res.json({ appointments, count: appointments.length });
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
    body('providerId').isInt(),
    body('appointmentDate').isISO8601(),
    body('type').notEmpty(),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { providerId, appointmentDate, durationMinutes } = req.body;

      // Check availability
      const isAvailable = await AppointmentModel.checkAvailability(
        providerId,
        appointmentDate,
        durationMinutes || 30
      );

      if (!isAvailable) {
        return res.status(409).json({ error: 'Time slot not available' });
      }

      const appointment = await AppointmentModel.create(req.body);

      // Publish event
      await publishEvent('appointment-events', {
        type: 'APPOINTMENT_CREATED',
        appointmentId: appointment.id,
        patientId: appointment.patient_id,
        providerId: appointment.provider_id,
        appointmentDate: appointment.appointment_date,
        timestamp: new Date().toISOString(),
      });

      res.status(201).json({
        message: 'Appointment created successfully',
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
    const appointment = await AppointmentModel.update(id, req.body);

    if (!appointment) {
      return res.status(404).json({ error: 'Appointment not found' });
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

router.put(
  '/:id/voice-note',
  [
    body('transcript').optional().isString(),
    body('audioBase64').optional().isString(),
    body('mimeType').optional().isString(),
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

module.exports = router;
