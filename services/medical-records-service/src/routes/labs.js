const express = require('express');
const { body, validationResult } = require('express-validator');
const LabModel = require('../models/Lab');

const router = express.Router();

// List labs
router.get('/', async (req, res, next) => {
  try {
    const { medicalRecordId, patientId, providerId, appointmentId, visitDate } = req.query;
    const records = await LabModel.list({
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

// Sync labs for a medical record / visit (replace existing set)
router.post(
  '/sync',
  [
    body('patientId').isInt(),
    body('providerId').isInt(),
    body('labs').isArray(),
    body('appointmentId').optional().isInt(),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const labs = await LabModel.syncForRecord({
        medicalRecordId: req.body.medicalRecordId,
        patientId: req.body.patientId,
        providerId: req.body.providerId,
        appointmentId: req.body.appointmentId ? parseInt(req.body.appointmentId, 10) : null,
        visitDate: req.body.visitDate,
        labs: req.body.labs,
      });

      res.status(201).json({ message: 'Labs synced', records: labs });
    } catch (err) {
      next(err);
    }
  }
);

// Update a single lab
router.put('/:id', async (req, res, next) => {
  try {
    const record = await LabModel.update(req.params.id, req.body);
    if (!record) return res.status(404).json({ error: 'Lab not found' });
    res.json({ message: 'Lab updated', record });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
