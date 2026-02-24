const express = require('express');
const { body, validationResult } = require('express-validator');
const VitalModel = require('../models/Vital');

const router = express.Router();

// List vitals
router.get('/', async (req, res, next) => {
  try {
    const { medicalRecordId, patientId, providerId, appointmentId, visitDate } = req.query;
    const records = await VitalModel.list({
      medicalRecordId: medicalRecordId ? parseInt(medicalRecordId, 10) : undefined,
      patientId: patientId ? parseInt(patientId, 10) : undefined,
      providerId: providerId ? parseInt(providerId, 10) : undefined,
      appointmentId: appointmentId ? parseInt(appointmentId, 10) : undefined,
      visitDate,
    });
    res.json({ records, count: records.length });
  } catch (err) {
    next(err);
  }
});

// Sync vitals for a record/visit (replace existing)
router.post(
  '/sync',
  [
    body('patientId').isInt(),
    body('providerId').isInt(),
    body('vitals').isObject(),
    body('appointmentId').optional().isInt(),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const record = await VitalModel.syncForRecord({
        medicalRecordId: req.body.medicalRecordId,
        patientId: req.body.patientId,
        providerId: req.body.providerId,
        appointmentId: req.body.appointmentId ? parseInt(req.body.appointmentId, 10) : null,
        visitDate: req.body.visitDate,
        vitals: req.body.vitals || {},
      });

      res.status(201).json({ message: 'Vitals synced', record });
    } catch (err) {
      next(err);
    }
  }
);

// Update single vitals row
router.put('/:id', async (req, res, next) => {
  try {
    const record = await VitalModel.update(req.params.id, req.body);
    if (!record) return res.status(404).json({ error: 'Vitals not found' });
    res.json({ message: 'Vitals updated', record });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
