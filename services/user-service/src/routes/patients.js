const express = require('express');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');
const PatientModel = require('../models/Patient');
const UserModel = require('../models/User');
const {
  hydrateProfile,
  syncPatientVitals,
  syncClinicalSummary,
} = require('../services/medicalRecordsService');

const router = express.Router();

const sanitizeArray = (value) => {
  if (!value) return [];
  if (Array.isArray(value)) {
    return value.map((entry) => (typeof entry === 'string' ? entry.trim() : entry)).filter(Boolean);
  }
  return [];
};

const normalizeEmergencyContact = (contact) => {
  if (!contact || typeof contact !== 'object') return undefined;
  const normalized = {
    name: typeof contact.name === 'string' ? contact.name.trim() : undefined,
    relationship: typeof contact.relationship === 'string' ? contact.relationship.trim() : undefined,
    phone: typeof contact.phone === 'string' ? contact.phone.trim() : undefined,
  };
  return Object.values(normalized).some(Boolean) ? normalized : undefined;
};

router.get('/me', authMiddleware, roleMiddleware('patient'), async (req, res, next) => {
  try {
    const profile = await PatientModel.getProfileByUserId(req.user.userId);
    if (!profile) {
      return res.status(404).json({ error: 'Profile not found' });
    }
    const authHeader = req.headers.authorization;
    if (authHeader) {
      try {
        const enriched = await hydrateProfile(profile, {
          patientId: req.user.userId,
          authToken: authHeader,
        });
        return res.json({ profile: enriched || profile });
      } catch (err) {
        console.warn('[patient-health] Failed to hydrate profile:', err.message);
      }
    }
    res.json({ profile });
  } catch (error) {
    next(error);
  }
});

router.put(
  '/me',
  authMiddleware,
  roleMiddleware('patient'),
  [
    body('firstName').optional().isLength({ max: 100 }).trim(),
    body('lastName').optional().isLength({ max: 100 }).trim(),
    body('dateOfBirth')
      .optional()
      .isISO8601()
      .customSanitizer((value) => (typeof value === 'string' ? value.slice(0, 10) : value)),
    body('gender').optional().isLength({ max: 10 }).trim(),
    body('bloodGroup').optional().isLength({ max: 5 }).trim(),
    body('abhaNumber').optional().isLength({ max: 14 }).trim(),
    body('phoneNumber').optional().isLength({ max: 15 }).trim(),
    body('address').optional().isLength({ max: 500 }).trim(),
    body('baselineHeightCm').optional().isFloat({ min: 0 }).toFloat(),
    body('baselineWeightKg').optional().isFloat({ min: 0 }).toFloat(),
    body('chronicConditions').optional().isArray(),
    body('permanentMedications').optional().isArray(),
    body('knownAllergies').optional().isArray(),
    body('chronicConditions.*').optional().isString().trim().isLength({ max: 120 }),
    body('permanentMedications.*').optional().isString().trim().isLength({ max: 120 }),
    body('knownAllergies.*').optional().isString().trim().isLength({ max: 120 }),
    body('emergencyContact').optional().isObject(),
    body('emergencyContact.name').optional().isLength({ max: 100 }).trim(),
    body('emergencyContact.relationship').optional().isLength({ max: 60 }).trim(),
    body('emergencyContact.phone').optional().isLength({ max: 20 }).trim(),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const {
        firstName,
        lastName,
        dateOfBirth,
        gender,
        bloodGroup,
        abhaNumber,
        phoneNumber,
        address,
        baselineHeightCm,
        baselineWeightKg,
        chronicConditions,
        permanentMedications,
        knownAllergies,
        emergencyContact,
      } = req.body;

      await UserModel.update(req.user.userId, {
        first_name: firstName,
        last_name: lastName,
        phone: phoneNumber,
        address,
        date_of_birth: dateOfBirth,
      });

      const normalizedContact = normalizeEmergencyContact(emergencyContact);
      const authHeader = req.headers.authorization;
      const normalizedConditions = sanitizeArray(chronicConditions);
      const normalizedMedications = sanitizeArray(permanentMedications);
      const normalizedAllergies = sanitizeArray(knownAllergies);
      const normalizedHeight = Number.isFinite(baselineHeightCm) ? baselineHeightCm : undefined;
      const normalizedWeight = Number.isFinite(baselineWeightKg) ? baselineWeightKg : undefined;

      const profile = await PatientModel.upsertProfile(req.user.userId, {
        firstName,
        lastName,
        dateOfBirth,
        gender,
        bloodGroup,
        abhaNumber,
        phoneNumber,
        email: req.user.email,
        emergencyContact: normalizedContact,
      });

      if (authHeader) {
        const downstream = [];
        if (normalizedHeight !== undefined || normalizedWeight !== undefined) {
          downstream.push(
            syncPatientVitals({
              patientId: req.user.userId,
              heightCm: normalizedHeight,
              weightKg: normalizedWeight,
              authToken: authHeader,
            })
          );
        }

        downstream.push(
          syncClinicalSummary({
            patientId: req.user.userId,
            chronicConditions: normalizedConditions,
            medications: normalizedMedications,
            allergies: normalizedAllergies,
            authToken: authHeader,
          })
        );

        try {
          await Promise.all(downstream);
        } catch (err) {
          // Sync failure is non-fatal — profile data was already saved to DB.
          console.warn('[patient-health] Medical records sync failed (non-fatal):', err.message);
        }
      }

      const updatedUser = await UserModel.findById(req.user.userId);
      let responseProfile = profile;
      if (authHeader) {
        try {
          responseProfile =
            (await hydrateProfile(profile, { patientId: req.user.userId, authToken: authHeader })) || profile;
        } catch (err) {
          console.warn('[patient-health] Failed to refresh hydrated profile:', err.message);
        }
      }

      res.json({
        message: 'Profile updated successfully',
        profile: responseProfile,
        user: updatedUser
          ? {
              id: updatedUser.id,
              email: updatedUser.email,
              firstName: updatedUser.first_name,
              lastName: updatedUser.last_name,
              role: updatedUser.role,
              phone: updatedUser.phone,
            }
          : null,
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * POST /api/patients/lookup
 * Check whether a patient already exists by phone / email / aadhar / driving licence / ABDM ID.
 * Auth required (doctor, admin, staff, or hospital roles only).
 */
router.post(
  '/lookup',
  authMiddleware,
  roleMiddleware('doctor', 'admin', 'staff', 'hospital', 'department_admin', 'nurse'),
  [
    body('phone').optional().matches(/^\+?[\d\s\-().]{6,20}$/).withMessage('Invalid phone number'),
    body('email').optional().isEmail().normalizeEmail(),
    body('aadharNumber').optional().isLength({ min: 12, max: 12 }).withMessage('Aadhar must be 12 digits'),
    body('drivingLicence').optional().isLength({ min: 4, max: 20 }),
    body('abdmId').optional().isLength({ min: 4, max: 32 }),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }
      const { phone, email, aadharNumber, drivingLicence, abdmId } = req.body;
      if (!phone && !email && !aadharNumber && !drivingLicence && !abdmId) {
        return res.status(400).json({ error: 'Provide at least one identity field (phone, email, aadharNumber, drivingLicence, or abdmId)' });
      }
      const patient = await PatientModel.lookup({ phone, email, aadharNumber, drivingLicence, abdmId });
      if (patient) {
        return res.json({ exists: true, patient });
      }
      return res.json({ exists: false });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * POST /api/patients/walkin
 * Register a walk-in patient on behalf of a doctor / hospital staff.
 * Auth required (doctor, admin, staff, or hospital roles only).
 */
router.post(
  '/walkin',
  authMiddleware,
  roleMiddleware('doctor', 'admin', 'staff', 'hospital', 'department_admin', 'nurse'),
  [
    body('firstName').trim().notEmpty().withMessage('First name is required'),
    body('lastName').optional().trim(),
    body('phone').optional().matches(/^\+?[\d\s\-().]{6,20}$/).withMessage('Invalid phone number'),
    body('email').optional().isEmail().normalizeEmail(),
    body('gender').optional().isIn(['male', 'female', 'other']),
    body('dateOfBirth').optional().isISO8601(),
    body('age').optional().isInt({ min: 0, max: 150 }).toInt(),
    body('bloodGroup').optional().isLength({ max: 5 }).trim(),
    body('address').optional().isLength({ max: 500 }).trim(),
    body('chronicConditions').optional().isArray(),
    body('chronicConditions.*').optional().isString().trim().isLength({ max: 120 }),
    body('permanentMedications').optional().isArray(),
    body('permanentMedications.*').optional().isString().trim().isLength({ max: 120 }),
    body('aadharNumber').optional().isLength({ min: 12, max: 12 }).withMessage('Aadhar must be 12 digits'),
    body('drivingLicence').optional().isLength({ min: 4, max: 20 }),
    body('abdmId').optional().isLength({ min: 4, max: 32 }),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }
      const { firstName, lastName, phone, email, gender, dateOfBirth, aadharNumber, drivingLicence, abdmId,
              address, bloodGroup, age, chronicConditions, permanentMedications } = req.body;

      // Pre-check: avoid duplicate registration if identity exists
      const existing = await PatientModel.lookup({ phone, email, aadharNumber, drivingLicence, abdmId });
      if (existing) {
        return res.status(409).json({
          error: 'Patient already exists',
          patient: existing,
        });
      }

      const patient = await PatientModel.registerWalkin({
        firstName, lastName, phone, email, gender, dateOfBirth,
        aadharNumber, drivingLicence, abdmId,
        address, bloodGroup, age,
        chronicConditions: sanitizeArray(chronicConditions),
        permanentMedications: sanitizeArray(permanentMedications),
      });
      return res.status(201).json({ patient });
    } catch (error) {
      next(error);
    }
  }
);

// ── Generate registration card token ──────────────────────────────────────────
// Issues a long-lived signed JWT that the patient embeds in their QR code.
// When scanned, /auth/card-login verifies it and issues a full session JWT.
router.get('/me/card-token', authMiddleware, roleMiddleware('patient'), (req, res, next) => {
  try {
    const cardToken = jwt.sign(
      { userId: req.user.userId, cardLogin: true },
      process.env.JWT_SECRET,
      { expiresIn: '365d' }
    );
    res.json({ cardToken });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
