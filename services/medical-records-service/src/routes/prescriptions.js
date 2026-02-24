const express = require('express');
const { body, validationResult } = require('express-validator');
const PrescriptionModel = require('../models/Prescription');

const router = express.Router();

// List prescriptions
router.get('/', async (req, res, next) => {
  try {
    const { appointmentId, patientId, providerId, visitDate } = req.query;
    const records = await PrescriptionModel.list({
      appointmentId: appointmentId ? parseInt(appointmentId) : undefined,
      patientId: patientId ? parseInt(patientId) : undefined,
      providerId: providerId ? parseInt(providerId) : undefined,
      visitDate,
    });
    res.json({ records, count: records.length });
  } catch (err) {
    next(err);
  }
});

// Get by id
router.get('/:id', async (req, res, next) => {
  try {
    const record = await PrescriptionModel.findById(req.params.id);
    if (!record) return res.status(404).json({ error: 'Prescription not found' });
    res.json({ record });
  } catch (err) {
    next(err);
  }
});

// Create / upsert prescription
router.post(
  '/',
  [body('patientId').isInt(), body('providerId').isInt(), body('prescriptionText').notEmpty(), body('appointmentId').optional().isInt()],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const record = await PrescriptionModel.create({
        medicalRecordId: req.body.medicalRecordId,
        patientId: req.body.patientId,
        providerId: req.body.providerId,
        appointmentId: req.body.appointmentId ? parseInt(req.body.appointmentId, 10) : null,
        visitDate: req.body.visitDate,
        prescriptionText: req.body.prescriptionText,
        aiSuggested: req.body.aiSuggested,
        aiSymptoms: req.body.aiSymptoms,
        aiHistory: req.body.aiHistory,
        aiMeds: req.body.aiMeds,
      });

      res.status(201).json({ message: 'Prescription saved', record });
    } catch (err) {
      next(err);
    }
  }
);

// Update prescription
router.put('/:id', async (req, res, next) => {
  try {
    const record = await PrescriptionModel.update(req.params.id, req.body);
    if (!record) return res.status(404).json({ error: 'Prescription not found' });
    res.json({ message: 'Prescription updated', record });
  } catch (err) {
    next(err);
  }
});

module.exports = router;