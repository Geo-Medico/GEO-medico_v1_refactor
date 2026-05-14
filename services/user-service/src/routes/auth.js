const express = require('express');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { body, validationResult } = require('express-validator');
const UserModel = require('../models/User');
const PatientModel = require('../models/Patient');
const { publishEvent } = require('../config/pubsub');
const { pool } = require('../config/database');
const { OAuth2Client } = require('google-auth-library');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');

const router = express.Router();

// ── In-process rate limiter (login brute-force protection) ───────────────────
// For production scale use Redis; this protects M1 certification requirements.
const loginAttempts = new Map(); // key: ip+email -> { count, resetAt }
const LOGIN_LIMIT   = 10;
const LOGIN_WINDOW  = 15 * 60 * 1000; // 15 minutes

function checkLoginRateLimit(ip, email) {
  const key = `${ip}:${(email || '').toLowerCase()}`;
  const now = Date.now();
  const entry = loginAttempts.get(key);
  if (!entry || now > entry.resetAt) {
    loginAttempts.set(key, { count: 1, resetAt: now + LOGIN_WINDOW });
    return true;
  }
  if (entry.count >= LOGIN_LIMIT) return false;
  entry.count++;
  return true;
}

function resetLoginRateLimit(ip, email) {
  loginAttempts.delete(`${ip}:${(email || '').toLowerCase()}`);
}

// ── OTP column migration (idempotent) ─────────────────────────────────────
pool.query(`
  ALTER TABLE users
    ADD COLUMN IF NOT EXISTS otp_code VARCHAR(6),
    ADD COLUMN IF NOT EXISTS otp_expires_at TIMESTAMP,
    ADD COLUMN IF NOT EXISTS mfa_enabled BOOLEAN NOT NULL DEFAULT FALSE;
`).catch((e) => console.warn('OTP migration warning:', e.message));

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

// ── Registration card email ───────────────────────────────────────────────────
// Generates a 365-day QR card token and emails the card to the user.
// Called after registration (auto-approved roles) and after admin approval.
async function sendRegistrationCardEmail(userId, toEmail, name, role) {
  const host = process.env.SMTP_HOST;
  if (!host) {
    console.log(`[REG CARD] Would email card to ${toEmail} for userId=${userId}`);
    return;
  }
  try {
    const QRCode = require('qrcode');
    const nodemailer = require('nodemailer');

    const cardToken = jwt.sign(
      { userId, cardLogin: true },
      process.env.JWT_SECRET,
      { expiresIn: '365d' }
    );
    const scanUrl = `https://geomedico.com/scan-login?token=${cardToken}`;
    const qrDataUrl = await QRCode.toDataURL(scanUrl, { width: 200, margin: 1 });
    const userIdCode = `GEO-${String(userId).padStart(6, '0')}`;
    const ROLE_LABEL = {
      patient: 'Patient', doctor: 'Doctor', hospital: 'Hospital',
      admin: 'Admin', staff: 'Staff', nurse: 'Nurse', lab: 'Lab',
      lab_admin: 'Lab Admin', provider: 'Provider',
    };
    const roleLabel = ROLE_LABEL[role] || role || 'Member';

    const transporter = nodemailer.createTransport({
      host,
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: process.env.SMTP_SECURE === 'true',
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });

    await transporter.sendMail({
      from: process.env.SMTP_FROM || 'noreply@geomedico.com',
      to: toEmail,
      subject: 'GeoMedico — Your Registration Card',
      html: `
        <div style="font-family:sans-serif;max-width:520px;margin:auto;padding:32px;border:1px solid #e0e0e0;border-radius:12px;background:#fff">
          <h2 style="color:#1a1a2e;margin-bottom:4px">Welcome to GeoMedico!</h2>
          <p style="color:#555;margin-top:0">Your account has been activated. Here is your registration card.</p>

          <div style="border:2px solid #6c63ff;border-radius:12px;overflow:hidden;margin:24px 0">
            <div style="background:linear-gradient(135deg,#6c63ff,#3b5bdb);padding:16px 20px;color:#fff">
              <div style="font-size:18px;font-weight:700">GeoMedico Health Card</div>
              <div style="font-size:12px;opacity:0.85">Digital Registration</div>
            </div>
            <div style="padding:20px;display:flex;gap:16px;align-items:flex-start">
              <div style="flex:1">
                <div style="font-size:13px;color:#888;text-transform:uppercase;letter-spacing:0.5px">Name</div>
                <div style="font-size:16px;font-weight:600;color:#1a1a2e;margin-bottom:10px">${name}</div>
                <div style="font-size:13px;color:#888;text-transform:uppercase;letter-spacing:0.5px">Role</div>
                <div style="font-size:14px;color:#6c63ff;font-weight:600;margin-bottom:10px">${roleLabel}</div>
                <div style="font-size:13px;color:#888;text-transform:uppercase;letter-spacing:0.5px">Patient ID</div>
                <div style="font-size:14px;font-family:monospace;color:#1a1a2e;font-weight:600">${userIdCode}</div>
              </div>
              <div style="text-align:center">
                <img src="${qrDataUrl}" width="110" height="110" alt="QR Code" style="display:block;border-radius:8px" />
                <div style="font-size:10px;color:#888;margin-top:4px">Scan to login</div>
              </div>
            </div>
          </div>

          <p style="color:#555;font-size:14px">
            Show this QR code at reception or scan it with your phone camera to log in instantly — no password needed.
          </p>
          <p style="color:#888;font-size:12px;margin-top:24px;border-top:1px solid #eee;padding-top:12px">
            This card is valid for 1 year. If you lose access, contact your facility admin to regenerate it.
          </p>
        </div>`,
    });

    // Track the send in DB (non-blocking if this fails)
    await pool.query(
      `UPDATE users
       SET qr_card_sent_count = COALESCE(qr_card_sent_count, 0) + 1,
           qr_card_last_sent  = NOW()
       WHERE id = $1`,
      [userId]
    );

    console.log(`[REG CARD] Sent to ${toEmail} (userId=${userId})`);
  } catch (e) {
    console.error('[REG CARD] Failed to send registration card email:', e.message);
  }
}

// Register
router.post(
  '/register',
  [
    body('email').isEmail().normalizeEmail({ gmail_remove_dots: false }),
    body('password').isLength({ min: 8 }),
    body('firstName')
      .if((value, { req }) => req.body.role !== 'hospital' && req.body.role !== 'lab')
      .trim()
      .notEmpty(),
    body('lastName')
      .if((value, { req }) => req.body.role !== 'hospital' && req.body.role !== 'lab')
      .trim()
      .notEmpty(),
    body('role').optional().isIn(['patient', 'doctor', 'admin', 'superadmin', 'staff', 'hospital', 'nurse', 'lab', 'lab_admin', 'virtualcare_admin', 'virtualhome_admin', 'driver']),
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

      const autoApproveRoles = ['hospital', 'lab'];
      const user = await UserModel.create({
        email,
        password,
        firstName,
        lastName,
        role,
        phone,
        dateOfBirth,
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

      // Send registration card email (non-blocking)
      const displayName = [firstName, lastName].filter(Boolean).join(' ') || email;
      sendRegistrationCardEmail(user.id, user.email, displayName, user.role).catch(() => {});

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
      const ip = (req.headers['x-forwarded-for'] || req.ip || '').split(',')[0].trim();

      if (!checkLoginRateLimit(ip, email)) {
        return res.status(429).json({ error: 'Too many login attempts. Try again in 15 minutes.' });
      }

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

      // Reset rate limit on successful auth
      resetLoginRateLimit(ip, email);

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

        return res.json({
          mfaRequired: true,
          mfaToken,
          message: 'A 6-digit verification code has been sent to your registered email address.',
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

// ── Admin: generate registration card token for any user ─────────────────────
// Admins can generate a card token for any user to produce registration cards
// from the /admin/users panel. Requires admin role.
router.get('/admin/users/:userId/card-token', authMiddleware, roleMiddleware('admin'), async (req, res, next) => {
  try {
    const parsedId = parseInt(req.params.userId, 10);
    if (!parsedId || isNaN(parsedId)) {
      return res.status(400).json({ error: 'Invalid user ID' });
    }
    const { rows } = await pool.query(
      'SELECT id, email, role, is_active FROM users WHERE id = $1',
      [parsedId]
    );
    if (!rows.length) return res.status(404).json({ error: 'User not found' });
    if (!rows[0].is_active) return res.status(400).json({ error: 'User account is not active' });

    const cardToken = jwt.sign(
      { userId: parsedId, cardLogin: true },
      process.env.JWT_SECRET,
      { expiresIn: '365d' }
    );
    res.json({ cardToken });
  } catch (error) {
    next(error);
  }
});

// ── Registration Card: scan-to-login ─────────────────────────────────────────
// Step 1 — Validate the card token embedded in the QR code.
//   • If the user has a registered email  → generate OTP, email it, return
//     { requiresOtp: true, mfaToken, hint } so the frontend can show OTP entry.
//   • If the user has NO email (e.g. walk-in / ASHA-registered) → issue a full
//     session JWT immediately (passwordless).
router.post('/card-login', async (req, res, next) => {
  try {
    const { cardToken } = req.body;
    if (!cardToken || typeof cardToken !== 'string') {
      return res.status(400).json({ error: 'Card token required' });
    }

    let decoded;
    try {
      decoded = jwt.verify(cardToken, process.env.JWT_SECRET);
    } catch {
      return res.status(401).json({ error: 'QR code has expired or is invalid. Please ask an admin to regenerate your registration card.' });
    }

    if (!decoded.cardLogin || !decoded.userId) {
      return res.status(401).json({ error: 'Invalid card token format' });
    }

    const userRow = await pool.query(
      `SELECT id, email, phone, first_name, last_name, role, is_active,
              approval_status, subscription_tier, avatar
       FROM users WHERE id = $1`,
      [decoded.userId]
    );
    const user = userRow.rows[0];

    if (!user || !user.is_active) {
      return res.status(401).json({ error: 'Account not found or disabled' });
    }
    if (user.approval_status === 'pending') {
      return res.status(403).json({ error: 'Your account is awaiting admin approval' });
    }
    if (user.approval_status === 'rejected') {
      return res.status(403).json({ error: 'Account registration was rejected. Contact support.' });
    }

    publishEvent('auth-events', {
      type: 'USER_CARD_SCAN',
      userId: user.id,
      email: user.email,
      timestamp: new Date().toISOString(),
    }).catch(() => {});

    // ── Case 1: user has email → send OTP, require verification ─────────────
    if (user.email) {
      const otp = generateOtp();
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 min
      await pool.query(
        'UPDATE users SET otp_code=$1, otp_expires_at=$2 WHERE id=$3',
        [otp, expiresAt, user.id]
      );
      await sendOtpEmail(user.email, otp);

      // Short-lived MFA session token (reuses existing verify-otp endpoint)
      const mfaToken = jwt.sign(
        { userId: user.id, mfa: true },
        process.env.JWT_SECRET,
        { expiresIn: '15m' }
      );

      // Mask email for display: a*****@domain.com
      const [local, domain] = user.email.split('@');
      const hint = `${local[0]}${'*'.repeat(Math.max(local.length - 1, 3))}@${domain}`;

      return res.json({ requiresOtp: true, mfaToken, hint });
    }

    // ── Case 2: no email → passwordless direct login ─────────────────────────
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
});

router.sendRegistrationCardEmail = sendRegistrationCardEmail;
module.exports = router;
