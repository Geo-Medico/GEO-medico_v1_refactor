const express = require('express');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const UserModel = require('../models/User');
const PatientModel = require('../models/Patient');
const { publishEvent } = require('../config/pubsub');
const { pool } = require('../config/database');

const router = express.Router();

// Register
router.post(
  '/register',
  [
    body('email').isEmail().normalizeEmail(),
    body('password').isLength({ min: 8 }),
    body('firstName')
      .if((value, { req }) => req.body.role !== 'hospital' && req.body.role !== 'lab' && req.body.role !== 'virtualcare_admin' && req.body.role !== 'virtualhome_admin')
      .trim()
      .notEmpty(),
    body('lastName')
      .if((value, { req }) => req.body.role !== 'hospital' && req.body.role !== 'lab' && req.body.role !== 'virtualcare_admin' && req.body.role !== 'virtualhome_admin')
      .trim()
      .notEmpty(),
    body('role').optional().isIn(['patient', 'doctor', 'admin', 'staff', 'hospital', 'nurse', 'lab', 'virtualcare_admin', 'virtualhome_admin']),
    body('dateOfBirth').optional({ checkFalsy: true }).isISO8601(),
    body('gender').optional().isLength({ max: 10 }).trim(),
    body('bloodGroup').optional().isLength({ max: 5 }).trim(),
    body('abhaNumber').optional().isLength({ max: 14 }).trim(),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const {
        email,
        password,
        firstName,
        lastName,
        role,
        phone,
        dateOfBirth,
        address,
        gender,
        bloodGroup,
        abhaNumber,
        // Nurse-specific
        nurseRegistrationNumber,
        nursingCouncilRegistration,
        qualification,
        specialization,
        experienceYears,
        licenseNumber,
        licenseIssuingAuthority,
        licenseValidFrom,
        licenseValidUntil,
        employmentType,
        preferredShift,
        // Subscription
        subscriptionTier,
      } = req.body;

      const existingUser = await UserModel.findByEmail(email);
      if (existingUser) {
        return res.status(409).json({ error: 'Email already registered' });
      }

      const user = await UserModel.create({
        email,
        password,
        firstName,
        lastName,
        role,
        phone,
        dateOfBirth,
        address,
        approvalStatus: 'pending',
        subscriptionTier: subscriptionTier || 'silver',
      });

      const normalizedRole = role || 'patient';

      // Bootstrap nurse profile row
      if (normalizedRole === 'nurse') {
        try {
          await pool.query(
            `INSERT INTO nurses
               (user_id, registration_number, nursing_council_registration, qualification,
                specialization, experience_years, license_number, license_issuing_authority,
                license_valid_from, license_valid_until, employment_type, preferred_shift)
             SELECT u.user_id, $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11
             FROM users u WHERE u.id = $12`,
            [
              nurseRegistrationNumber || null,
              nursingCouncilRegistration || null,
              qualification || null,
              specialization || null,
              experienceYears ? parseInt(experienceYears) : 0,
              licenseNumber || null,
              licenseIssuingAuthority || null,
              licenseValidFrom || null,
              licenseValidUntil || null,
              employmentType || null,
              preferredShift || null,
              user.id,
            ]
          );
        } catch (nurseErr) {
          console.warn('Nurse profile bootstrap failed:', nurseErr.message);
        }
      }

      if (normalizedRole === 'patient') {
        try {
          await PatientModel.upsertProfile(user.id, {
            firstName,
            lastName,
            dateOfBirth,
            gender,
            bloodGroup,
            abhaNumber,
            phoneNumber: phone,
            email,
          });
        } catch (patientErr) {
          console.warn('Patient profile bootstrap failed:', patientErr.message);
        }
      }

      // Publish event (non-blocking)
      publishEvent('auth-events', {
        type: 'USER_REGISTERED',
        userId: user.id,
        email: user.email,
        role: user.role,
        timestamp: new Date().toISOString(),
      }).catch(err => console.error('Failed to publish event:', err));

      // Pending users do not get a session token — they must wait for admin approval
      if (user.approval_status === 'pending') {
        return res.status(201).json({
          message: 'Registration submitted. Your account is awaiting admin approval before you can log in.',
          pending: true,
          user: { id: user.id, email: user.email, role: user.role, subscriptionTier: user.subscription_tier },
        });
      }

      const token = jwt.sign(
        { userId: user.id, email: user.email, role: user.role, subscriptionTier: user.subscription_tier },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
      );

      res.status(201).json({
        message: 'User registered successfully',
        user,
        token,
      });
    } catch (error) {
      next(error);
    }
  }
);

// Login
router.post(
  '/login',
  [body('email').isEmail().normalizeEmail(), body('password').notEmpty()],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { email, password } = req.body;

      const user = await UserModel.findByEmail(email);
      if (!user) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      if (!user.is_active) {
        return res.status(403).json({ error: 'Account is disabled' });
      }

      if (user.approval_status === 'pending') {
        return res.status(403).json({ error: 'Your account is awaiting admin approval. You will be notified once approved.' });
      }
      if (user.approval_status === 'rejected') {
        return res.status(403).json({ error: 'Your registration was rejected. Please contact support.' });
      }

      const isValidPassword = await UserModel.verifyPassword(user, password);
      if (!isValidPassword) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      // Publish event (non-blocking)
      publishEvent('auth-events', {
        type: 'USER_LOGIN',
        userId: user.id,
        email: user.email,
        timestamp: new Date().toISOString(),
      }).catch(err => console.error('Failed to publish event:', err));

      const token = jwt.sign(
        { userId: user.id, email: user.email, role: user.role, subscriptionTier: user.subscription_tier },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
      );

      res.json({
        message: 'Login successful',
        user: {
          id: user.id,
          email: user.email,
          firstName: user.first_name,
          lastName: user.last_name,
          role: user.role,
          subscriptionTier: user.subscription_tier,
        },
        token,
      });
    } catch (error) {
      next(error);
    }
  }
);

module.exports = router;
