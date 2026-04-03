const express = require('express');
const { body, query, param, validationResult } = require('express-validator');
const LabRequestModel = require('../models/LabRequest');

const router = express.Router();

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
  next();
};

// Doctor: broadcast a lab test request to all registered labs
router.post(
  '/',
  [
    body('patientId').isInt({ min: 1 }).withMessage('patientId must be a positive integer'),
    body('testName').trim().notEmpty().withMessage('testName is required'),
  ],
  validate,
  async (req, res, next) => {
    try {
      const request = await LabRequestModel.create({
        patientId:       parseInt(req.body.patientId, 10),
        doctorId:        req.body.doctorId        ? parseInt(req.body.doctorId, 10)        : null,
        appointmentId:   req.body.appointmentId   ? parseInt(req.body.appointmentId, 10)   : null,
        medicalRecordId: req.body.medicalRecordId ? parseInt(req.body.medicalRecordId, 10) : null,
        testName:        req.body.testName,
        visitDate:       req.body.visitDate || null,
        notes:           req.body.notes     || null,
      });
      res.status(201).json({ message: 'Lab request broadcast successfully', request });
    } catch (err) {
      next(err);
    }
  }
);

// Lab portal: poll for all pending requests
router.get('/pending', async (req, res, next) => {
  try {
    const requests = await LabRequestModel.listPending();
    res.json({ requests, count: requests.length });
  } catch (err) {
    next(err);
  }
});

// Lab portal: accept a request (first-come-first-served, atomic)
router.post(
  '/:id/accept',
  [
    param('id').isInt({ min: 1 }),
    body('labProviderId').isInt({ min: 1 }).withMessage('labProviderId must be a positive integer'),
  ],
  validate,
  async (req, res, next) => {
    try {
      const result = await LabRequestModel.accept(
        parseInt(req.params.id, 10),
        parseInt(req.body.labProviderId, 10)
      );
      if (!result) {
        return res.status(409).json({ error: 'This request has already been accepted by another lab' });
      }
      res.json({ message: 'Request accepted successfully', ...result });
    } catch (err) {
      next(err);
    }
  }
);

// Lab portal: list requests accepted by a specific lab
router.get(
  '/mine',
  [query('labProviderId').isInt({ min: 1 }).withMessage('labProviderId query param required')],
  validate,
  async (req, res, next) => {
    try {
      const requests = await LabRequestModel.listAcceptedByLab(parseInt(req.query.labProviderId, 10));
      res.json({ requests, count: requests.length });
    } catch (err) {
      next(err);
    }
  }
);

module.exports = router;
