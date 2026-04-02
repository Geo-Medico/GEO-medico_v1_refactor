const express = require('express');
const { body, validationResult } = require('express-validator');
const LabModel = require('../models/Lab');

const router = express.Router();

// List labs
router.get('/', async (req, res, next) => {
  try {
    const { medicalRecordId, patientId, providerId, appointmentId, visitDate, assignedLabProviderId } = req.query;
    const records = await LabModel.list({
      medicalRecordId: medicalRecordId ? parseInt(medicalRecordId, 10) : undefined,
      patientId: patientId ? parseInt(patientId, 10) : undefined,
      providerId: providerId ? parseInt(providerId, 10) : undefined,
      appointmentId: appointmentId ? parseInt(appointmentId, 10) : undefined,
      visitDate,
      assignedLabProviderId: assignedLabProviderId ? parseInt(assignedLabProviderId, 10) : undefined,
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
    body('labProviderId').optional().isInt(),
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
        labProviderId: req.body.labProviderId ? parseInt(req.body.labProviderId, 10) : null,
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

// Create a single lab test order
router.post(
  '/',
  [
    body('patientId').isInt({ min: 1 }),
    body('name').trim().notEmpty(),
    body('providerId').optional({ nullable: true }).isInt(),
    body('appointmentId').optional({ nullable: true }).isInt(),
    body('assignedLabProviderId').optional({ nullable: true }).isInt(),
    body('status').optional({ nullable: true }).isIn(['ordered', 'in_progress', 'completed', 'delivered']),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

      const record = await LabModel.create({
        medicalRecordId: req.body.medicalRecordId ? parseInt(req.body.medicalRecordId, 10) : null,
        patientId: parseInt(req.body.patientId, 10),
        providerId: req.body.providerId ? parseInt(req.body.providerId, 10) : null,
        appointmentId: req.body.appointmentId ? parseInt(req.body.appointmentId, 10) : null,
        visitDate: req.body.visitDate || null,
        name: req.body.name,
        result: req.body.result || null,
        units: req.body.units || null,
        normalRange: req.body.normalRange || null,
        status: req.body.status || 'ordered',
        notes: req.body.notes || null,
        assignedLabProviderId: req.body.assignedLabProviderId ? parseInt(req.body.assignedLabProviderId, 10) : null,
      });
      res.status(201).json({ message: 'Lab created', record });
    } catch (err) {
      next(err);
    }
  }
);

// Delete a lab test order
router.delete('/:id', async (req, res, next) => {
  try {
    const record = await LabModel.delete(req.params.id);
    if (!record) return res.status(404).json({ error: 'Lab not found' });
    res.json({ message: 'Lab deleted', record });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
