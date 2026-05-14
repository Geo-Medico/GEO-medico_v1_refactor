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

// ── Registration card PDF generator ─────────────────────────────────────────
function generateCardPdf({ name, roleLabel, userIdCode, qrBuffer, logoBuffer }) {
  return new Promise((resolve, reject) => {
    try {
      const PDFDocument = require('pdfkit');
      const W = 420, H = 250;
      const doc = new PDFDocument({ size: [W, H], margin: 0, info: { Title: 'GeoMedico Health Card' } });
      const chunks = [];
      doc.on('data', c => chunks.push(c));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      // Purple header band
      doc.rect(0, 0, W, 72).fill('#6c63ff');

      // Logo circle (white circle on the left of header)
      doc.circle(42, 36, 26).fill('#ffffff');
      if (logoBuffer) {
        // Clip logo to the circle area and draw
        doc.save();
        doc.circle(42, 36, 23).clip();
        doc.image(logoBuffer, 19, 13, { width: 46, height: 46, cover: [46, 46] });
        doc.restore();
      }

      // Header text (to the right of logo)
      doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(17)
        .text('GeoMedico Health Card', 80, 16, { lineBreak: false });
      doc.fillColor('#ddddff').font('Helvetica').fontSize(10)
        .text('Digital Registration', 80, 40, { lineBreak: false });

      // White body
      doc.rect(0, 72, W, H - 72).fill('#ffffff');

      // Card border
      doc.rect(1, 1, W - 2, H - 2).lineWidth(2).strokeColor('#6c63ff').stroke();

      // Left column — labels + values
      const lx = 22;
      let y = 86;
      doc.fillColor('#999999').font('Helvetica').fontSize(8)
        .text('NAME', lx, y, { lineBreak: false, characterSpacing: 0.8 });
      y += 13;
      doc.fillColor('#1a1a2e').font('Helvetica-Bold').fontSize(14)
        .text(name, lx, y, { lineBreak: false, width: 245 });
      y += 24;
      doc.fillColor('#999999').font('Helvetica').fontSize(8)
        .text('ROLE', lx, y, { lineBreak: false, characterSpacing: 0.8 });
      y += 13;
      doc.fillColor('#6c63ff').font('Helvetica-Bold').fontSize(12)
        .text(roleLabel, lx, y, { lineBreak: false });
      y += 22;
      doc.fillColor('#999999').font('Helvetica').fontSize(8)
        .text('PATIENT ID', lx, y, { lineBreak: false, characterSpacing: 0.8 });
      y += 13;
      doc.fillColor('#1a1a2e').font('Courier-Bold').fontSize(13)
        .text(userIdCode, lx, y, { lineBreak: false });

      // QR code (right column)
      const qrX = W - 136, qrY = 76;
      doc.image(qrBuffer, qrX, qrY, { width: 112, height: 112 });
      doc.fillColor('#999999').font('Helvetica').fontSize(8)
        .text('Scan to login', qrX, qrY + 116, { width: 112, align: 'center' });

      // Footer bar
      doc.rect(0, H - 22, W, 22).fill('#6c63ff');
      doc.fillColor('rgba(255,255,255,0.8)').font('Helvetica').fontSize(8)
        .text('geomedico.com  |  Medical SaaS Solutions \u2013 Global Reach  |  info@geomedico.com',
          0, H - 15, { width: W, align: 'center', lineBreak: false });

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}

// ── Registration card email ───────────────────────────────────────────────────
// Generates a 365-day QR card token, builds a PDF card, and emails both
// an HTML welcome email with inline QR + logo and a PDF card attachment.
async function sendRegistrationCardEmail(userId, toEmail, name, role) {
  const host = process.env.SMTP_HOST;
  if (!host) {
    console.log(`[REG CARD] Would email card to ${toEmail} for userId=${userId}`);
    return;
  }
  try {
    const QRCode = require('qrcode');
    const nodemailer = require('nodemailer');
    const fs = require('fs');
    const path = require('path');

    const cardToken = jwt.sign(
      { userId, cardLogin: true },
      process.env.JWT_SECRET,
      { expiresIn: '365d' }
    );
    const scanUrl = `https://geomedico.com/scan-login?token=${cardToken}`;

    // QR as PNG buffer for CID embed in HTML and inside PDF
    const qrBuffer = await QRCode.toBuffer(scanUrl, { width: 220, margin: 1 });

    // Logo buffer — read from container asset path (copied during deploy)
    let logoBuffer = null;
    try {
      const logoPath = path.join(__dirname, '..', '..', 'assets', 'logo.png');
      if (fs.existsSync(logoPath)) logoBuffer = fs.readFileSync(logoPath);
    } catch (_) { /* logo optional — won't crash if missing */ }

    const userIdCode = `GEO-${String(userId).padStart(6, '0')}`;
    const ROLE_LABEL = {
      patient: 'Patient', doctor: 'Doctor', hospital: 'Hospital',
      admin: 'Admin', staff: 'Staff', nurse: 'Nurse', lab: 'Lab',
      lab_admin: 'Lab Admin', provider: 'Provider',
    };
    const roleLabel = ROLE_LABEL[role] || role || 'Member';

    // Build PDF card (with logo if available)
    const pdfBuffer = await generateCardPdf({ name, roleLabel, userIdCode, qrBuffer, logoBuffer });

    const transporter = nodemailer.createTransport({
      host,
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: process.env.SMTP_SECURE === 'true',
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });

    // Build attachments list — logo CID only if we have it
    const attachments = [
      {
        filename: `GeoMedico-Card-${userIdCode}.pdf`,
        content: pdfBuffer,
        contentType: 'application/pdf',
      },
      {
        filename: 'qr.png',
        content: qrBuffer,
        cid: 'qrcode@geomedico',
      },
    ];
    if (logoBuffer) {
      attachments.push({ filename: 'logo.png', content: logoBuffer, cid: 'logo@geomedico' });
    }

    const logoImgTag = logoBuffer
      ? `<img src="cid:logo@geomedico" width="44" height="44" alt="GeoMedico" style="display:block;border-radius:50%;object-fit:cover;" />`
      : `<div style="width:44px;height:44px;border-radius:50%;background:#ffffff22;display:inline-block;"></div>`;

    await transporter.sendMail({
      from: process.env.SMTP_FROM || 'noreply@geomedico.com',
      to: toEmail,
      subject: 'Welcome to GeoMedico \u2014 Your Registration Card',
      html: `<!DOCTYPE html>
<html lang="en">
<body style="margin:0;padding:0;background:#f0f4f8;font-family:Arial,Helvetica,sans-serif">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f0f4f8;padding:32px 16px">
<tr><td align="center">
<table width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%">

  <!-- ── Email header / branding ── -->
  <tr>
    <td style="background:#6c63ff;border-radius:12px 12px 0 0;padding:20px 28px">
      <table cellpadding="0" cellspacing="0" width="100%">
        <tr>
          <td style="width:54px;vertical-align:middle">
            <div style="width:54px;height:54px;border-radius:50%;background:#ffffff;overflow:hidden;text-align:center;line-height:54px">
              ${logoImgTag}
            </div>
          </td>
          <td style="padding-left:14px;vertical-align:middle">
            <div style="color:#ffffff;font-size:20px;font-weight:700;line-height:1.2">GeoMedico</div>
            <div style="color:rgba(255,255,255,0.8);font-size:12px">Medical SaaS Solutions &mdash; Global Reach</div>
          </td>
        </tr>
      </table>
    </td>
  </tr>

  <!-- ── Welcome body ── -->
  <tr>
    <td style="background:#ffffff;padding:28px 28px 20px">
      <h2 style="margin:0 0 8px;color:#1a1a2e;font-size:22px">Welcome to GeoMedico, ${name}!</h2>
      <p style="margin:0 0 16px;color:#444444;font-size:15px;line-height:1.6">
        Your account has been <strong>successfully activated</strong>. We&rsquo;re glad to have you on board.<br>
        Your personal health card is attached to this email as a <strong>PDF</strong> &mdash; please save or print it for use at any GeoMedico facility.
      </p>
      <p style="margin:0 0 24px;color:#444444;font-size:14px;line-height:1.6">
        You can also scan the QR code below at any reception desk to log in instantly &mdash; no password needed.
      </p>

      <!-- ── Health Card preview (table layout for email-client compat) ── -->
      <table width="100%" cellpadding="0" cellspacing="0"
        style="border:2px solid #6c63ff;border-radius:10px;overflow:hidden;border-collapse:separate;border-spacing:0;margin-bottom:24px">
        <tr>
          <td colspan="2" style="background:#6c63ff;padding:14px 18px;border-radius:8px 8px 0 0">
            <table cellpadding="0" cellspacing="0">
              <tr>
                <td style="width:40px;vertical-align:middle">
                  <div style="width:40px;height:40px;border-radius:50%;background:#ffffff;overflow:hidden;text-align:center;line-height:40px">
                    ${logoImgTag.replace('width="44" height="44"', 'width="38" height="38"')}
                  </div>
                </td>
                <td style="padding-left:12px;vertical-align:middle">
                  <div style="font-size:17px;font-weight:700;color:#ffffff">GeoMedico Health Card</div>
                  <div style="font-size:11px;color:rgba(255,255,255,0.85)">Digital Registration</div>
                </td>
              </tr>
            </table>
          </td>
        </tr>
        <tr>
          <td style="padding:18px 18px 18px 18px;background:#ffffff;vertical-align:top">
            <div style="font-size:10px;color:#888888;text-transform:uppercase;letter-spacing:1px;margin-bottom:2px">Name</div>
            <div style="font-size:16px;font-weight:700;color:#1a1a2e;margin-bottom:14px">${name}</div>
            <div style="font-size:10px;color:#888888;text-transform:uppercase;letter-spacing:1px;margin-bottom:2px">Role</div>
            <div style="font-size:14px;font-weight:600;color:#6c63ff;margin-bottom:14px">${roleLabel}</div>
            <div style="font-size:10px;color:#888888;text-transform:uppercase;letter-spacing:1px;margin-bottom:2px">Patient ID</div>
            <div style="font-size:14px;font-family:Courier,monospace;font-weight:700;color:#1a1a2e">${userIdCode}</div>
          </td>
          <td style="padding:18px 18px 18px 10px;background:#ffffff;vertical-align:top;text-align:center;width:140px">
            <img src="cid:qrcode@geomedico" width="112" height="112" alt="QR Code"
              style="display:block;border-radius:6px;border:1px solid #eeeeee;margin:0 auto" />
            <div style="font-size:10px;color:#888888;margin-top:6px">Scan to login</div>
          </td>
        </tr>
        <tr>
          <td colspan="2" style="background:#6c63ff;padding:7px 18px;border-radius:0 0 8px 8px;text-align:center">
            <span style="font-size:9px;color:rgba(255,255,255,0.85)">geomedico.com &nbsp;|&nbsp; Medical SaaS Solutions &ndash; Global Reach</span>
          </td>
        </tr>
      </table>

      <!-- ── Tips ── -->
      <table cellpadding="0" cellspacing="0" width="100%"
        style="background:#f8f7ff;border-radius:8px;padding:14px 18px;margin-bottom:20px;border-left:4px solid #6c63ff">
        <tr><td>
          <p style="margin:0 0 6px;color:#444444;font-size:13px;font-weight:700">\u{1F4CB} How to use your card:</p>
          <ul style="margin:0;padding-left:18px;color:#555555;font-size:13px;line-height:1.7">
            <li>Show the <strong>PDF card</strong> (attached) at any GeoMedico reception desk.</li>
            <li>Scan the <strong>QR code</strong> above with any phone camera to log in instantly.</li>
            <li>Your card is valid for <strong>1 year</strong>. You can regenerate it from your profile anytime.</li>
          </ul>
        </td></tr>
      </table>
    </td>
  </tr>

  <!-- ── Footer ── -->
  <tr>
    <td style="background:#f8f7ff;border-radius:0 0 12px 12px;padding:18px 28px;border-top:1px solid #eeeeee">
      <p style="margin:0 0 6px;color:#555555;font-size:13px;line-height:1.6">
        If you have any questions or need help, please contact us at
        <a href="mailto:info@geomedico.com" style="color:#6c63ff;text-decoration:none;font-weight:600">info@geomedico.com</a> &mdash;
        we&rsquo;re here to help.
      </p>
      <p style="margin:0;color:#999999;font-size:11px">
        &copy; ${new Date().getFullYear()} GeoMedico &nbsp;&bull;&nbsp; Medical SaaS Solutions &nbsp;&bull;&nbsp;
        <a href="https://geomedico.com" style="color:#999999">geomedico.com</a>
      </p>
    </td>
  </tr>

</table>
</td></tr>
</table>
</body>
</html>`,
      attachments,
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
