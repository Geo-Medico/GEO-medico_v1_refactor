const express = require('express');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const UserModel = require('../models/User');
const PatientModel = require('../models/Patient');
const { publishEvent } = require('../config/pubsub');

const router = express.Router();

// Register
router.post(
  '/register',
  [
    body('email').isEmail().normalizeEmail(),
    body('password').isLength({ min: 8 }),
    body('firstName')
      .if((value, { req }) => req.body.role !== 'hospital')
      .trim()
      .notEmpty(),
    body('lastName')
      .if((value, { req }) => req.body.role !== 'hospital')
      .trim()
      .notEmpty(),
    body('role').optional().isIn(['patient', 'doctor', 'admin', 'staff', 'hospital']),
    body('dateOfBirth').optional().isISO8601(),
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
      });

      const normalizedRole = role || 'patient';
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

      const token = jwt.sign(
        { userId: user.id, email: user.email, role: user.role },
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
        { userId: user.id, email: user.email, role: user.role },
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
        },
        token,
      });
    } catch (error) {
      next(error);
    }
  }
);

module.exports = router;
