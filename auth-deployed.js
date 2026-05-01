const express = require('express');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { body, validationResult } = require('express-validator');
const UserModel = require('../models/User');
const PatientModel = require('../models/Patient');
const { publishEvent } = require('../config/pubsub');
const { pool } = require('../config/database');
const { OAuth2Client } = require('google-auth-library');

const router = express.Router();

// ── OTP column migration (idempotent) ─────────────────────────────────────
pool.query(`
  ALTER TABLE users
    ADD COLUMN IF NOT EXISTS otp_code VARCHAR(6),
    ADD COLUMN IF NOT EXISTS otp_expires_at TIMESTAMP,
    ADD COLUMN IF NOT EXISTS mfa_enabled BOOLEAN NOT NULL DEFAULT FALSE;
`).catch((e) => console.warn('OTP migration warning:', e.message));

// ── ID Card columns migration ──────────────────────────────────────────────
pool.query(`
  ALTER TABLE users
    ADD COLUMN IF NOT EXISTS user_id_code VARCHAR(20),
    ADD COLUMN IF NOT EXISTS qr_token     VARCHAR(64);
`).then(async () => {
  // Backfill existing users that have no user_id_code yet
  const { rows } = await pool.query(
    `SELECT id, role, created_at FROM users WHERE user_id_code IS NULL`
  );
  const roleCodes = { patient:'PT', doctor:'DR', hospital:'HS', admin:'AD', staff:'ST', nurse:'NS', lab:'LB', lab_admin:'LA' };
  for (const u of rows) {
    const year = new Date(u.created_at || Date.now()).getFullYear();
    const yearCode = String(year - 2000).padStart(3, '0');
    const rc = roleCodes[u.role] || 'XX';
    const code = 'GE' + yearCode + rc + String(u.id).padStart(6, '0');
    const token = require('crypto').randomBytes(32).toString('hex');
    await pool.query(
      `UPDATE users SET user_id_code=$1, qr_token=$2 WHERE id=$3 AND user_id_code IS NULL`,
      [code, token, u.id]
    ).catch(() => {});
  }
  if (rows.length) console.log('[IDCard] Generated codes for', rows.length, 'existing users');
}).catch(e => console.warn('ID card migration:', e.message));

// Helper: generate a user_id_code
function generateUserIdCode(role, userId, createdAt) {
  const year = new Date(createdAt || Date.now()).getFullYear();
  const yearCode = String(year - 2000).padStart(3, '0');
  const roleCodes = { patient:'PT', doctor:'DR', hospital:'HS', admin:'AD', staff:'ST', nurse:'NS', lab:'LB', lab_admin:'LA' };
  return 'GE' + yearCode + (roleCodes[role] || 'XX') + String(userId).padStart(6, '0');
}

// ── OTP helpers ───────────────────────────────────────────────────────────
function generateOtp() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

async function sendOtpEmail(toEmail, otp) {
  const host = process.env.SMTP_HOST;
  if (!host) {
    // Dev fallback — print to console
    console.log(`[MFA OTP] To: ${toEmail}  Code: ${otp}`);
    return;
  }
  try {
    const nodemailer = require('nodemailer');
    const transporter = nodemailer.createTransport({
      host,
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: process.env.SMTP_SECURE === 'true',
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
    await transporter.sendMail({
      from: process.env.SMTP_FROM || 'noreply@geomedico.com',
      to: toEmail,
      subject: 'GeoMedico — Your verification code',
      html: `<div style="font-family:sans-serif;max-width:480px;margin:auto;padding:32px;border:1px solid #e0e0e0;border-radius:8px">
        <h2 style="color:#1a1a2e">GeoMedico — Verification Code</h2>
        <p>Enter this code to complete your login:</p>
        <div style="font-size:40px;font-weight:bold;letter-spacing:10px;color:#6c63ff;text-align:center;padding:20px;background:#f0eeff;border-radius:8px;margin:16px 0">${otp}</div>
        <p style="color:#888;font-size:13px">This code expires in <strong>10 minutes</strong>. Never share it with anyone.</p>
      </div>`,
    });
  } catch (e) {
    console.error('Failed to send OTP email:', e.message);
    console.log(`[MFA OTP fallback] To: ${toEmail}  Code: ${otp}`);
  }
}

// ── SMS OTP helper (Twilio — graceful no-op if env vars not set) ─────────────
async function sendOtpSms(toPhone, otp) {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken  = process.env.TWILIO_AUTH_TOKEN;
  const fromNumber = process.env.TWILIO_FROM_NUMBER;
  if (!accountSid || !authToken || !fromNumber) {
    console.log(`[SMS OTP] To: ${toPhone}  Code: ${otp}`);
    return;
  }
  try {
    const client = require('twilio')(accountSid, authToken);
    await client.messages.create({
      body: `Your GeoMedico verification code is: ${otp}. Valid for 10 minutes. Do not share it.`,
      from: fromNumber,
      to:   toPhone,
    });
  } catch (e) {
    console.error('Failed to send OTP SMS:', e.message);
  }
}

function maskPhone(phone) {
  const s = String(phone).replace(/\s+/g, '');
  if (s.length <= 5) return s;
  return s.slice(0, 3) + '*'.repeat(s.length - 5) + s.slice(-2);
}

// Register
router.post(
  '/register',
  [
    body('email').isEmail().normalizeEmail({ gmail_remove_dots: false }),
    body('password').isLength({ min: 8 }),
    body('firstName')
      .if((value, { req }) => req.body.role !== 'hospital' && req.body.role !== 'lab' && req.body.role !== 'lab_admin' && req.body.role !== 'virtualcare_admin' && req.body.role !== 'virtualhome_admin')
      .trim()
      .notEmpty(),
    body('lastName')
      .if((value, { req }) => req.body.role !== 'hospital' && req.body.role !== 'lab' && req.body.role !== 'lab_admin' && req.body.role !== 'virtualcare_admin' && req.body.role !== 'virtualhome_admin')
      .trim()
      .notEmpty(),
    body('role').optional().isIn(['patient', 'doctor', 'admin', 'staff', 'hospital', 'nurse', 'lab', 'lab_admin', 'virtualcare_admin', 'virtualhome_admin']),
    body('dateOfBirth').optional({ checkFalsy: true }).isISO8601(),
    body('gender').optional().isLength({ max: 20 }).trim(),
    body('bloodGroup').optional().isLength({ max: 20 }).trim(),
    body('abhaNumber').optional().isLength({ max: 17 }).trim(),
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

      // Singleton roles — only one account allowed
      if (role === 'lab_admin') {
        const count = await UserModel.countByRole('lab_admin');
        if (count > 0) {
          return res.status(409).json({ error: 'A Lab Admin account already exists. Only one Lab Admin is allowed.' });
        }
      }

      const autoApproveRoles = ['hospital', 'lab', 'lab_admin', 'virtualcare_admin', 'virtualhome_admin'];
      const user = await UserModel.create({
        email,
        password,
        firstName,
        lastName,
        role,
        phone,
        dateOfBirth: dateOfBirth || null,
        address,
        approvalStatus: autoApproveRoles.includes(role) ? 'approved' : 'pending',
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
            dateOfBirth: dateOfBirth || null,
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

      // Assign user_id_code + qr_token (idempotent)
      try {
        const _code = generateUserIdCode(normalizedRole, user.id, user.created_at);
        const _qt   = require('crypto').randomBytes(32).toString('hex');
        await pool.query(
          `UPDATE users SET user_id_code=$1, qr_token=$2 WHERE id=$3 AND user_id_code IS NULL`,
          [_code, _qt, user.id]
        );
      } catch (_) {}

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
  [body('email').isEmail().normalizeEmail({ gmail_remove_dots: false }), body('password').notEmpty()],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { email, password, expectedRole } = req.body;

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

      // ── Role restriction ─────────────────────────────────────────────────
      if (expectedRole && user.role !== expectedRole) {
        const portalName = expectedRole.charAt(0).toUpperCase() + expectedRole.slice(1);
        return res.status(403).json({
          error: `This portal is for ${portalName}s only. Please use the correct login portal for your account type.`,
        });
      }

      // ── MFA: only for users with mfa_enabled = true ───────────────────
      if (user.mfa_enabled) {
        const otp = generateOtp();
        const expiresAt = new Date(Date.now() + 30 * 60 * 1000);
        await pool.query(
          'UPDATE users SET otp_code=$1, otp_expires_at=$2 WHERE id=$3',
          [otp, expiresAt, user.id]
        );
        await sendOtpEmail(user.email, otp);
        if (user.phone) await sendOtpSms(user.phone, otp);

        const mfaToken = jwt.sign(
          { userId: user.id, mfa: true },
          process.env.JWT_SECRET,
          { expiresIn: '30m' }
        );

        publishEvent('auth-events', {
          type: 'USER_LOGIN_MFA_INITIATED',
          userId: user.id,
          email: user.email,
          timestamp: new Date().toISOString(),
        }).catch(() => {});

        const maskedPhone = user.phone ? maskPhone(user.phone) : null;
        return res.json({
          mfaRequired: true,
          mfaToken,
          maskedPhone,
          message: 'A 6-digit verification code has been sent to your email' + (maskedPhone ? ' and mobile number' : '') + '.',
        });
      }

      // ── No MFA — issue full JWT directly ─────────────────────────────────
      publishEvent('auth-events', {
        type: 'USER_LOGIN',
        userId: user.id,
        email: user.email,
        timestamp: new Date().toISOString(),
      }).catch(() => {});

      const token = jwt.sign(
        { userId: user.id, email: user.email, role: user.role, subscriptionTier: user.subscription_tier },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
      );

      return res.json({
        message: 'Login successful',
        user: {
          id: user.id,
          email: user.email,
          firstName: user.first_name,
          lastName: user.last_name,
          role: user.role,
          subscriptionTier: user.subscription_tier,
          avatarUrl: user.avatar || null,
        },
        token,
      });
    } catch (error) {
      next(error);
    }
  }
);

// Verify OTP (complete MFA login)
router.post(
  '/verify-otp',
  [body('mfaToken').notEmpty(), body('otp').isLength({ min: 6, max: 6 }).isNumeric()],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { mfaToken, otp } = req.body;

      let decoded;
      try {
        decoded = jwt.verify(mfaToken, process.env.JWT_SECRET);
      } catch {
        return res.status(401).json({ error: 'Session expired. Please log in again.' });
      }

      if (!decoded.mfa) {
        return res.status(401).json({ error: 'Invalid MFA session.' });
      }

      const userRow = await pool.query(
        `SELECT id, email, first_name, last_name, role, is_active, subscription_tier,
                avatar, otp_code, otp_expires_at
         FROM users WHERE id = $1`,
        [decoded.userId]
      );
      const user = userRow.rows[0];
      if (!user) return res.status(404).json({ error: 'User not found.' });

      if (!user.otp_code || !user.otp_expires_at || new Date() > new Date(user.otp_expires_at)) {
        return res.status(400).json({ error: 'OTP has expired. Please log in again.' });
      }

      if (user.otp_code !== otp) {
        return res.status(400).json({ error: 'Invalid code. Please try again.' });
      }

      // Clear OTP after successful verification
      await pool.query('UPDATE users SET otp_code=NULL, otp_expires_at=NULL WHERE id=$1', [user.id]);

      // Publish successful login event
      publishEvent('auth-events', {
        type: 'USER_LOGIN',
        userId: user.id,
        email: user.email,
        timestamp: new Date().toISOString(),
      }).catch(() => {});

      // Issue full JWT
      const token = jwt.sign(
        { userId: user.id, email: user.email, role: user.role, subscriptionTier: user.subscription_tier },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
      );

      return res.json({
        message: 'Login successful',
        user: {
          id: user.id,
          email: user.email,
          firstName: user.first_name,
          lastName: user.last_name,
          role: user.role,
          subscriptionTier: user.subscription_tier,
          avatarUrl: user.avatar || null,
        },
        token,
      });
    } catch (error) {
      next(error);
    }
  }
);

// Google OAuth SSO login
router.post(
  '/google-login',
  [body('credential').notEmpty()],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { credential, expectedRole } = req.body;
      const clientId = process.env.GOOGLE_CLIENT_ID;
      if (!clientId) {
        return res.status(503).json({ error: 'Google OAuth is not configured on this server.' });
      }

      // Verify the Google ID token
      const client = new OAuth2Client(clientId);
      let payload;
      try {
        const ticket = await client.verifyIdToken({ idToken: credential, audience: clientId });
        payload = ticket.getPayload();
      } catch {
        return res.status(401).json({ error: 'Invalid Google credentials. Please try again.' });
      }

      const { email, given_name, family_name, picture } = payload;
      if (!email) return res.status(400).json({ error: 'Google account has no email address.' });

      let user = await UserModel.findByEmail(email);

      if (!user) {
        // Auto-register new Google user
        const role = expectedRole || 'patient';
        user = await UserModel.create({
          email,
          password: crypto.randomBytes(32).toString('hex'), // unguessable random password
          firstName: given_name || '',
          lastName: family_name || '',
          role,
          approvalStatus: 'approved', // Google-verified users are auto-approved
        });

        // Bootstrap patient profile if registering as patient
        if (role === 'patient') {
          try {
            await PatientModel.upsertProfile(user.id, {
              firstName: given_name || '',
              lastName: family_name || '',
              email,
            });
          } catch (_) {}
        }
      }

      // Role restriction check
      if (expectedRole && user.role !== expectedRole) {
        const portalName = expectedRole.charAt(0).toUpperCase() + expectedRole.slice(1);
        return res.status(403).json({
          error: `This portal is for ${portalName}s only. Your Google account is registered as a ${user.role}.`,
        });
      }

      if (!user.is_active) return res.status(403).json({ error: 'Account is disabled.' });
      if (user.approval_status === 'rejected') return res.status(403).json({ error: 'Account rejected. Contact support.' });
      if (user.approval_status === 'pending') return res.status(403).json({ error: 'Account pending approval.' });

      const token = jwt.sign(
        { userId: user.id, email: user.email, role: user.role, subscriptionTier: user.subscription_tier },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
      );

      publishEvent('auth-events', {
        type: 'USER_LOGIN',
        userId: user.id,
        email: user.email,
        method: 'google_oauth',
        timestamp: new Date().toISOString(),
      }).catch(() => {});

      return res.json({
        message: 'Login successful',
        user: {
          id: user.id,
          email: user.email,
          firstName: user.first_name,
          lastName: user.last_name,
          role: user.role,
          subscriptionTier: user.subscription_tier,
          avatarUrl: user.avatar || picture || null,
        },
        token,
      });
    } catch (error) {
      next(error);
    }
  }
);

// ── QR Code Login ────────────────────────────────────────────────────────────
// POST /auth/qr-request  – look up user by qr_token, send OTP email
router.post('/qr-request', [body('qrToken').notEmpty()], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { qrToken } = req.body;
    const { rows } = await pool.query(
      `SELECT id, email, first_name, last_name, phone, is_active FROM users WHERE qr_token = $1`,
      [qrToken]
    );
    if (!rows.length) return res.status(404).json({ error: 'Invalid or expired QR code.' });
    const user = rows[0];
    if (!user.is_active) return res.status(403).json({ error: 'Account is inactive.' });

    const otp = generateOtp();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
    await pool.query(`UPDATE users SET otp_code=$1, otp_expires_at=$2 WHERE id=$3`, [otp, expiresAt, user.id]);
    await sendOtpEmail(user.email, otp);
    if (user.phone) await sendOtpSms(user.phone, otp);

    const mfaToken = jwt.sign({ userId: user.id, mfa: true }, process.env.JWT_SECRET, { expiresIn: '10m' });
    const maskedEmail = user.email.replace(/(.{2})(.*)(@.*)/, (_, a, b, c) => a + '*'.repeat(b.length) + c);
    const maskedPhone = user.phone ? maskPhone(user.phone) : null;
    res.json({ message: `OTP sent to ${maskedEmail}` + (maskedPhone ? ` and ${maskedPhone}` : ''), mfaToken, maskedEmail, maskedPhone });
  } catch (error) { next(error); }
});

module.exports = router;

