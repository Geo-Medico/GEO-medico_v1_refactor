/**
 * ABHA (Ayushman Bharat Health Account) Routes
 *
 * V1 routes (mobile OTP — ABHA linking/verification):
 *   POST /api/abha/generate-otp    — send OTP to patient mobile
 *   POST /api/abha/verify-otp      — verify OTP and create/fetch ABHA
 *   POST /api/abha/link            — link existing ABHA to a patient record
 *   GET  /api/abha/search          — search by 14-digit ABHA number
 *
 * V3 routes (Aadhaar OTP — ABHA creation, M1 certification):
 *   POST /api/abha/aadhaar/request-otp       — CRT_ABHA_103/104: Aadhaar OTP
 *   POST /api/abha/aadhaar/resend-otp        — CRT_ABHA_105: resend OTP
 *   POST /api/abha/aadhaar/enrol             — CRT_ABHA_106: verify + create ABHA
 *   POST /api/abha/aadhaar/check-mobile-otp  — CRT_ABHA_114/115: mobile verify OTP
 *   POST /api/abha/aadhaar/verify-mobile-otp — CRT_ABHA_108: verify mobile OTP
 *   GET  /api/abha/card                      — CRT_ABHA_112: ABHA card PNG
 *   GET  /api/abha/status                    — current ABHA link status
 *
 * Credentials (from .env):
 *   ABDM_CLIENT_ID      — NHA sandbox/prod client ID
 *   ABDM_CLIENT_SECRET  — NHA sandbox/prod client secret
 *   ABDM_BASE_URL       — V1 base, defaults to sandbox
 *   ABDM_GATEWAY_URL    — gateway for access token
 *   ABDM_V3_BASE_URL    — V3 base, defaults to sandbox
 */

const crypto = require('crypto');
const express = require('express');
const { body, query, validationResult } = require('express-validator');
const { authMiddleware } = require('../middleware/auth');
const PatientModel = require('../models/Patient');
const { pool } = require('../config/database');

const router = express.Router();

// ── Config ────────────────────────────────────────────────────────────────────
const ABDM_BASE_URL    = process.env.ABDM_BASE_URL    || 'https://healthidsbx.abdm.gov.in';
const ABDM_V3_BASE_URL = process.env.ABDM_V3_BASE_URL || 'https://abhasbx.abdm.gov.in';
const ABDM_GATEWAY_URL = process.env.ABDM_GATEWAY_URL || 'https://dev.abdm.gov.in/api/hiecm/gateway/v3/sessions';
const CLIENT_ID        = process.env.ABDM_CLIENT_ID;
const CLIENT_SECRET    = process.env.ABDM_CLIENT_SECRET;

// ── Access token (cached, refreshes on expiry) ────────────────────────────────
let _tokenCache = { token: null, expiresAt: 0 };

async function getAccessToken() {
  if (_tokenCache.token && Date.now() < _tokenCache.expiresAt - 30000) {
    return _tokenCache.token;
  }
  if (!CLIENT_ID || !CLIENT_SECRET) {
    throw new Error('ABDM_CLIENT_ID and ABDM_CLIENT_SECRET must be set in environment');
  }
  const res = await fetch(ABDM_GATEWAY_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'REQUEST-ID': crypto.randomUUID(),
      'TIMESTAMP': new Date().toISOString(),
      'X-CM-ID': 'sbx',
    },
    body: JSON.stringify({ clientId: CLIENT_ID, clientSecret: CLIENT_SECRET, grantType: 'client_credentials' }),
  });
  if (!res.ok) {
    const text = await res.text();
    const err = new Error(`NHA token fetch failed: ${res.status} ${text}`);
    // WSO2 gateway SUSPENDED / NHA infrastructure outage — treat as service unavailable
    if (res.status >= 500 || text.includes('SUSPENDED') || text.includes('303001')) {
      err.isNhaDown = true;
    }
    throw err;
  }
  const data = await res.json();
  _tokenCache = {
    token: data.accessToken,
    expiresAt: Date.now() + (data.expiresIn || 1800) * 1000,
  };
  return _tokenCache.token;
}

const NHA_FETCH_TIMEOUT_MS = 12000;

function nhaFetchOptions(extra = {}) {
  return { signal: AbortSignal.timeout(NHA_FETCH_TIMEOUT_MS), ...extra };
}

function isNetworkError(err) {
  return (
    err.isNhaDown === true ||
    err.name === 'AbortError' ||
    err.name === 'TimeoutError' ||
    (err.cause && (
      err.cause.code === 'UND_ERR_CONNECT_TIMEOUT' ||
      err.cause.code === 'ECONNREFUSED' ||
      err.cause.code === 'ENOTFOUND'
    ))
  );
}

async function nhaPost(path, body) {
  const token = await getAccessToken();
  const res = await fetch(`${ABDM_BASE_URL}${path}`, nhaFetchOptions({
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      'X-CM-ID': 'sbx',
    },
    body: JSON.stringify(body),
  }));
  const data = await res.json();
  if (!res.ok) throw Object.assign(new Error(data.message || 'NHA API error'), { status: res.status, nhaData: data });
  return data;
}

async function nhaGet(path) {
  const token = await getAccessToken();
  const res = await fetch(`${ABDM_BASE_URL}${path}`, nhaFetchOptions({
    headers: { Authorization: `Bearer ${token}`, 'X-CM-ID': 'sbx' },
  }));
  const data = await res.json();
  if (!res.ok) throw Object.assign(new Error(data.message || 'NHA API error'), { status: res.status, nhaData: data });
  return data;
}

// ── Rate limit tracking (in-process, per IP) ──────────────────────────────────
// For production use Redis; this is sufficient for M1 certification
const otpAttempts = new Map(); // ip -> { count, resetAt }
const OTP_LIMIT = 5;
const OTP_WINDOW_MS = 10 * 60 * 1000; // 10 minutes

function checkOtpRateLimit(ip) {
  const now = Date.now();
  const entry = otpAttempts.get(ip);
  if (!entry || now > entry.resetAt) {
    otpAttempts.set(ip, { count: 1, resetAt: now + OTP_WINDOW_MS });
    return true;
  }
  if (entry.count >= OTP_LIMIT) return false;
  entry.count++;
  return true;
}

// ── Helper: save ABHA to DB ───────────────────────────────────────────────────
// profile (optional) — raw NHA ABHAProfile / enrolProfile object.
// Profile fields are only written when the incoming value is non-empty AND
// differs from what is already stored (IS DISTINCT FROM), so existing data
// is never overwritten with identical or empty values.
async function saveAbhaToPatient(patientUserId, { healthIdNumber, healthId, txnId, profile }) {
  // Normalise profile fields from NHA response
  let firstName = null, lastName = null, dobNorm = null, genderNorm = null,
      mobile = null, email = null, patientAddress = null;

  if (profile) {
    // Name: prefer explicit firstName/lastName, fall back to splitting combined name
    firstName = profile.firstName || null;
    lastName  = profile.lastName  || null;
    if (!firstName && profile.name) {
      const parts = profile.name.trim().split(/\s+/);
      firstName = parts[0] || null;
      lastName  = parts.slice(1).join(' ') || null;
    }

    // DOB: handle ISO (YYYY-MM-DD), NHA DD-MM-YYYY, and separate year/month/day fields.
    // NHA V3 enrollment typically returns yearOfBirth + monthOfBirth + dayOfBirth,
    // NOT a combined dob string, so we must assemble them.
    if (profile.dob) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(profile.dob)) {
        dobNorm = profile.dob;                               // already ISO
      } else if (/^\d{2}-\d{2}-\d{4}$/.test(profile.dob)) {
        const [d, m, y] = profile.dob.split('-');
        dobNorm = `${y}-${m}-${d}`;                         // DD-MM-YYYY → YYYY-MM-DD
      }
    }
    if (!dobNorm && profile.yearOfBirth) {
      const y = String(profile.yearOfBirth).padStart(4, '0');
      const m = String(profile.monthOfBirth || '01').padStart(2, '0');
      const d = String(profile.dayOfBirth   || '01').padStart(2, '0');
      if (/^\d{4}$/.test(y)) dobNorm = `${y}-${m}-${d}`;
    }

    // Gender: map M/F/O → Male/Female/Other (DB stores full word)
    const GENDER_MAP = { M: 'Male', F: 'Female', O: 'Other', male: 'Male', female: 'Female', other: 'Other' };
    genderNorm = profile.gender
      ? (GENDER_MAP[profile.gender] || GENDER_MAP[profile.gender.toLowerCase()] || profile.gender)
      : null;

    // Mobile: strip to last 10 digits
    const rawMobile = (profile.mobile || '').replace(/\D/g, '').slice(-10);
    mobile = rawMobile.length === 10 ? rawMobile : null;

    email = profile.email || null;

    // Address: full string, or assemble from district/state/pin if only parts returned
    patientAddress = profile.address ||
      [profile.districtName, profile.stateName, profile.pinCode].filter(Boolean).join(', ') ||
      null;
  }

  console.log(`[abha] saveAbhaToPatient userId=${patientUserId} abhaNumber=${healthIdNumber} profile fields:`, {
    firstName, lastName, dobNorm, genderNorm, mobile: mobile ? '***' : null, patientAddress,
  });

  // ── 1. Update patients table ─────────────────────────────────────────────
  await pool.query(
    `UPDATE patients
     SET abha_number    = $1,
         abha_address   = $2,
         abha_verified  = true,
         abha_linked_at = CURRENT_TIMESTAMP,
         abha_txn_id    = COALESCE($3, abha_txn_id),
         -- Profile fields: only overwrite when NHA supplies a non-empty value that
         -- differs from what is stored. IS DISTINCT FROM handles NULL correctly.
         first_name     = CASE WHEN $5  IS NOT NULL AND $5  <> '' AND first_name    IS DISTINCT FROM $5        THEN $5        ELSE first_name    END,
         last_name      = CASE WHEN $6  IS NOT NULL AND $6  <> '' AND last_name     IS DISTINCT FROM $6        THEN $6        ELSE last_name     END,
         date_of_birth  = CASE WHEN $7  IS NOT NULL               AND date_of_birth IS DISTINCT FROM $7::date THEN $7::date  ELSE date_of_birth END,
         gender         = CASE WHEN $8  IS NOT NULL AND $8  <> '' AND gender        IS DISTINCT FROM $8        THEN $8        ELSE gender        END,
         phone_number   = CASE WHEN $9  IS NOT NULL AND $9  <> '' AND phone_number  IS DISTINCT FROM $9        THEN $9        ELSE phone_number  END,
         email          = CASE WHEN $10 IS NOT NULL AND $10 <> '' AND email         IS DISTINCT FROM $10       THEN $10       ELSE email         END,
         address        = CASE WHEN $11 IS NOT NULL AND $11 <> '' AND address       IS DISTINCT FROM $11       THEN $11       ELSE address       END,
         updated_at     = CURRENT_TIMESTAMP
     WHERE user_id = (
       SELECT user_id FROM users WHERE id = $4 LIMIT 1
     )`,
    [healthIdNumber || null, healthId || null, txnId || null, patientUserId,
     firstName, lastName, dobNorm, genderNorm, mobile, email, patientAddress]
  );

  // ── 2. ALSO update users table ────────────────────────────────────────────
  // serializeProfile falls back to users.first_name / users.date_of_birth etc.
  // when patients columns are NULL. Syncing both tables ensures page-refresh
  // always shows the ABHA-derived data regardless of which column is read.
  await pool.query(
    `UPDATE users
     SET first_name    = CASE WHEN $2 IS NOT NULL AND $2 <> '' AND first_name    IS DISTINCT FROM $2       THEN $2       ELSE first_name    END,
         last_name     = CASE WHEN $3 IS NOT NULL AND $3 <> '' AND last_name     IS DISTINCT FROM $3       THEN $3       ELSE last_name     END,
         date_of_birth = CASE WHEN $4 IS NOT NULL              AND date_of_birth IS DISTINCT FROM $4::date THEN $4::date ELSE date_of_birth END,
         phone         = CASE WHEN $5 IS NOT NULL AND $5 <> '' AND phone         IS DISTINCT FROM $5       THEN $5       ELSE phone         END,
         address       = CASE WHEN $6 IS NOT NULL AND $6 <> '' AND address       IS DISTINCT FROM $6       THEN $6       ELSE address       END,
         updated_at    = CURRENT_TIMESTAMP
     WHERE id = $1`,
    [patientUserId, firstName, lastName, dobNorm, mobile, patientAddress]
  );
}

// ── POST /api/abha/generate-otp ───────────────────────────────────────────────
// Sends OTP to patient's mobile via NHA. Returns txnId (store in frontend session).
router.post(
  '/generate-otp',
  authMiddleware,
  [body('mobile').matches(/^[6-9]\d{9}$/).withMessage('Valid 10-digit Indian mobile required')],
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const ip = req.ip || req.headers['x-forwarded-for'] || 'unknown';
    if (!checkOtpRateLimit(ip)) {
      return res.status(429).json({ error: 'Too many OTP requests. Try again in 10 minutes.' });
    }

    try {
      const data = await nhaPost('/api/v1/registration/mobile/generateOtp', {
        mobile: req.body.mobile,
      });
      // Return only txnId — never log or expose mobile in response
      res.json({ txnId: data.txnId, message: 'OTP sent to mobile' });
    } catch (err) {
      if (isNetworkError(err)) {
        return res.status(503).json({ error: 'ABHA service is temporarily unavailable. Please try again later.' });
      }
      next(err);
    }
  }
);

// ── POST /api/abha/verify-otp ─────────────────────────────────────────────────
// Verifies OTP with NHA. On success, creates/links ABHA and saves to patient record.
router.post(
  '/verify-otp',
  authMiddleware,
  [
    body('txnId').notEmpty().withMessage('txnId required'),
    body('otp').matches(/^\d{6}$/).withMessage('6-digit OTP required'),
  ],
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const ip = req.ip || req.headers['x-forwarded-for'] || 'unknown';
    if (!checkOtpRateLimit(ip)) {
      return res.status(429).json({ error: 'Too many OTP attempts. Try again in 10 minutes.' });
    }

    try {
      const data = await nhaPost('/api/v1/registration/mobile/verifyOtp', {
        txnId: req.body.txnId,
        otp: req.body.otp,
      });

      // data.mobileLinkedHid is an array of ABHA accounts linked to that mobile
      const accounts = data.mobileLinkedHid || [];
      if (!accounts.length) {
        // No existing ABHA — NHA will have created one
        return res.json({ created: true, txnId: data.txnId, accounts: [] });
      }

      // Auto-link if exactly one account, otherwise let frontend let user choose
      if (accounts.length === 1) {
        const abha = accounts[0];
        await saveAbhaToPatient(req.user.userId, {
          healthIdNumber: abha.healthIdNumber,
          healthId: abha.healthId,
          txnId: data.txnId,
        });
        return res.json({ linked: true, abhaNumber: abha.healthIdNumber, abhaAddress: abha.healthId });
      }

      res.json({ multipleAccounts: true, accounts: accounts.map((a) => ({
        healthIdNumber: a.healthIdNumber,
        healthId: a.healthId,
        name: a.name,
      })), txnId: data.txnId });
    } catch (err) {
      if (isNetworkError(err)) {
        return res.status(503).json({ error: 'ABHA service is temporarily unavailable. Please try again later.' });
      }
      next(err);
    }
  }
);

// ── POST /api/abha/link ───────────────────────────────────────────────────────
// Link a chosen ABHA account to the authenticated patient (after multipleAccounts flow)
router.post(
  '/link',
  authMiddleware,
  [
    body('healthIdNumber').matches(/^\d{2}-\d{4}-\d{4}-\d{4}$/).withMessage('Invalid ABHA number format'),
    body('healthId').optional().isString(),
    body('txnId').notEmpty(),
  ],
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    try {
      await saveAbhaToPatient(req.user.userId, {
        healthIdNumber: req.body.healthIdNumber,
        healthId: req.body.healthId || null,
        txnId: req.body.txnId,
      });
      res.json({ linked: true, abhaNumber: req.body.healthIdNumber });
    } catch (err) {
      next(err);
    }
  }
);

// ── POST /api/abha/link-existing/request-otp ─────────────────────────────────
// V3: Initiate OTP-based login for an existing ABHA number.
// NHA sends OTP to the mobile registered against that ABHA.
router.post(
  '/link-existing/request-otp',
  authMiddleware,
  [body('abhaNumber').matches(/^\d{2}-\d{4}-\d{4}-\d{4}$/).withMessage('Invalid ABHA number format (XX-XXXX-XXXX-XXXX)')],
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const ip = req.ip || req.headers['x-forwarded-for'] || 'unknown';
    if (!checkOtpRateLimit(ip)) {
      return res.status(429).json({ error: 'Too many OTP requests. Try again in 10 minutes.' });
    }

    try {
      const encryptedAbhaNumber = await encryptOtpRsa(req.body.abhaNumber);
      const data = await nhaPostV3('/abha/api/v3/profile/login/request/otp', {
        scope: ['abha-login', 'mobile-verify'],
        loginHint: 'abha-number',
        loginId: encryptedAbhaNumber,
        otpSystem: 'abdm',
      });
      res.json({ txnId: data.txnId, message: 'OTP sent to mobile registered with this ABHA' });
    } catch (err) {
      if (isNetworkError(err)) {
        return res.status(503).json({ error: 'ABHA service temporarily unavailable. Please try again later.' });
      }
      if (err.status === 404) {
        return res.status(404).json({ error: 'ABHA number not found. Please check and retry.' });
      }
      if (err.status === 400) {
        // NHA returns 400 with "LoginId is invalid" when ABHA number is not registered
        const isNotFound = err.nhaData?.loginId || err.message?.toLowerCase().includes('loginid');
        if (isNotFound) {
          return res.status(404).json({ error: 'ABHA number not found. Please check the number and retry.' });
        }
        return res.status(400).json({ error: err.message || 'Invalid request to ABHA service.' });
      }
      next(err);
    }
  }
);

// ── POST /api/abha/link-existing/verify-otp ──────────────────────────────────
// V3: Verify OTP for ABHA login, fetch profile, and link to patient account.
router.post(
  '/link-existing/verify-otp',
  authMiddleware,
  [
    body('txnId').notEmpty().withMessage('txnId required'),
    body('otp').matches(/^\d{6}$/).withMessage('6-digit OTP required'),
  ],
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const ip = req.ip || req.headers['x-forwarded-for'] || 'unknown';
    if (!checkOtpRateLimit(ip)) {
      return res.status(429).json({ error: 'Too many OTP attempts. Try again in 10 minutes.' });
    }

    try {
      const encryptedOtp = await encryptOtpRsa(req.body.otp);
      const data = await nhaPostV3('/abha/api/v3/profile/login/verify', {
        scope: ['abha-login', 'mobile-verify'],
        authData: {
          authMethods: ['otp'],
          otp: { txnId: req.body.txnId, otpValue: encryptedOtp },
        },
      });

      const profile = data.ABHAProfile || data;
      const abhaNumber = profile.ABHANumber || profile.abhaNumber || profile.healthIdNumber;
      const abhaAddress = profile.ABHAAddress || profile.abhaAddress || profile.healthId;

      await saveAbhaToPatient(req.user.userId, {
        healthIdNumber: abhaNumber,
        healthId: abhaAddress,
        txnId: req.body.txnId,
        // Use ABHAProfile if present; fall back to root data (NHA sometimes returns
        // profile fields at root level for the login/verify response)
        profile: data.ABHAProfile || data,
      });

      if (data.tokens) storeAbhaXToken(req.user.userId, data.tokens);
      const xTokenAfterLogin = getAbhaXToken(req.user.userId);
      // Await profile sync so DB is fully updated before client refreshes page
      if (xTokenAfterLogin) await fetchAndSyncAbhaProfile(req.user.userId, xTokenAfterLogin);

      res.json({
        linked: true,
        abhaNumber,
        abhaAddress,
        name: profile.name || profile.fullName,
      });
    } catch (err) {
      if (isNetworkError(err)) {
        return res.status(503).json({ error: 'ABHA service temporarily unavailable. Please try again later.' });
      }
      next(err);
    }
  }
);

// ── GET /api/abha/search (deprecated — V1 endpoint decommissioned by NHA) ────
// Kept for backward compat but redirects client to use link-existing/request-otp
router.get('/search', authMiddleware, (req, res) => {
  res.status(410).json({
    error: 'This endpoint has been replaced. Use POST /api/abha/link-existing/request-otp to verify an existing ABHA number.',
    code: 'ENDPOINT_REPLACED',
  });
});

// ── GET /api/abha/status ──────────────────────────────────────────────────────
// Returns ABHA link status for the authenticated patient
router.get('/status', authMiddleware, async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT p.abha_number, p.abha_address, p.abha_verified, p.abha_linked_at
       FROM patients p
       JOIN users u ON u.user_id = p.user_id
       WHERE u.id = $1`,
      [req.user.userId]
    );
    const row = result.rows[0];
    if (!row) return res.json({ linked: false });
    res.json({
      linked: !!row.abha_number,
      verified: row.abha_verified || false,
      abhaNumber: row.abha_number || null,
      abhaAddress: row.abha_address || null,
      linkedAt: row.abha_linked_at || null,
    });
  } catch (err) {
    next(err);
  }
});

// ═══════════════════════════════════════════════════════════════════════════════
// V3 AADHAAR OTP FLOW  (M1 Certification — CRT_ABHA_101-115)
// ═══════════════════════════════════════════════════════════════════════════════

// ── V3 API helpers ────────────────────────────────────────────────────────────

// NHA public key cache (needed to RSA-encrypt OTP for V3 APIs)
let _nhaPubKeyCache = { pem: null, fetchedAt: 0 };

async function getNhaCertPem() {
  const ONE_DAY = 24 * 60 * 60 * 1000;
  if (_nhaPubKeyCache.pem && Date.now() - _nhaPubKeyCache.fetchedAt < ONE_DAY) {
    return _nhaPubKeyCache.pem;
  }
  const token = await getAccessToken();
  const res = await fetch(`${ABDM_V3_BASE_URL}/abha/api/v3/profile/public/certificate`, {
    signal: AbortSignal.timeout(NHA_FETCH_TIMEOUT_MS),
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
      'REQUEST-ID': crypto.randomUUID(),
      TIMESTAMP: new Date().toISOString(),
      'X-CM-ID': 'sbx',
    },
  });
  if (!res.ok) throw new Error(`Failed to fetch NHA certificate: ${res.status}`);
  const data = await res.json();
  // NHA returns the key in different fields across API versions
  const rawKey = data.publicKey || data.certKey || data.certificate;
  if (!rawKey) throw new Error('NHA certificate response missing publicKey field');
  // If bare base64 (not PEM), wrap in SPKI headers so Node crypto can use it
  const pem = rawKey.startsWith('-----')
    ? rawKey
    : `-----BEGIN PUBLIC KEY-----\n${rawKey}\n-----END PUBLIC KEY-----`;
  _nhaPubKeyCache = { pem, fetchedAt: Date.now() };
  return pem;
}

// RSA-OAEP + SHA-1 encrypt OTP/Aadhaar with NHA's public key (NHA requires OAEPWithSHA-1AndMGF1Padding)
async function encryptOtpRsa(otp) {
  const pem = await getNhaCertPem();
  const encrypted = crypto.publicEncrypt(
    { key: pem, padding: crypto.constants.RSA_PKCS1_OAEP_PADDING, oaepHash: 'sha1' },
    Buffer.from(String(otp), 'utf8')
  );
  return encrypted.toString('base64');
}

async function nhaPostV3(path, bodyObj, extraHeaders = {}) {
  const token = await getAccessToken();
  const res = await fetch(`${ABDM_V3_BASE_URL}${path}`, nhaFetchOptions({
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      'REQUEST-ID': crypto.randomUUID(),
      TIMESTAMP: new Date().toISOString(),
      'X-CM-ID': 'sbx',
      ...extraHeaders,
    },
    body: JSON.stringify(bodyObj),
  }));
  const data = await res.json();
  if (!res.ok) {
    // NHA V3 errors come in two patterns:
    // 1. { message: "..." } or { details: [{message:"..."}] }
    // 2. Field-level: { loginId: "LoginId is invalid" }, { loginHint: "..." }, etc.
    const msg = data.message || data.details?.[0]?.message
      || data.loginId || data.loginHint || data.otpSystem
      || data.authMethods || data.txnId || data.otpValue || data.mobile
      || JSON.stringify(data);
    throw Object.assign(new Error(msg), { status: res.status, nhaData: data });
  }
  return data;
}

async function nhaGetV3Raw(path, extraHeaders = {}) {
  const token = await getAccessToken();
  const res = await fetch(`${ABDM_V3_BASE_URL}${path}`, nhaFetchOptions({
    headers: {
      Authorization: `Bearer ${token}`,
      'REQUEST-ID': crypto.randomUUID(),
      TIMESTAMP: new Date().toISOString(),
      'X-CM-ID': 'sbx',
      ...extraHeaders,
    },
  }));
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw Object.assign(new Error(data.message || 'NHA V3 API error'), { status: res.status, nhaData: data });
  }
  return res; // caller handles binary vs json
}

// Short-lived in-memory store for ABHA x-token (30 min TTL, keyed by userId)
// Also persisted to DB so the card can be re-downloaded after re-login.
const _abhaTokenStore = new Map();

function storeAbhaXToken(userId, tokens) {
  if (!tokens?.token) return;
  // 23-hour in-memory TTL (NHA tokens are valid ~24h)
  const expiresAt = Date.now() + 23 * 60 * 60 * 1000;
  _abhaTokenStore.set(String(userId), { token: tokens.token, expiresAt });
  // Persist to DB (fire-and-forget; failure must not block enrollment)
  pool.query(
    `UPDATE patients SET abha_x_token = $1, abha_x_token_expiry = $2 WHERE user_id = $3`,
    [tokens.token, new Date(expiresAt), userId]
  ).catch((e) => console.error('[ABHA] Failed to persist x-token to DB:', e.message));
}

function getAbhaXToken(userId) {
  const entry = _abhaTokenStore.get(String(userId));
  if (entry && Date.now() <= entry.expiresAt) return entry.token;
  if (entry) _abhaTokenStore.delete(String(userId));
  return null; // caller must fall back to DB async if needed
}

// Async version — checks memory first, then DB
async function getAbhaXTokenAsync(userId) {
  const mem = getAbhaXToken(userId);
  if (mem) return mem;
  try {
    const { rows } = await pool.query(
      `SELECT abha_x_token, abha_x_token_expiry FROM patients WHERE user_id = $1`,
      [userId]
    );
    const row = rows[0];
    if (!row?.abha_x_token) return null;
    if (row.abha_x_token_expiry && new Date(row.abha_x_token_expiry) < new Date()) return null;
    // Warm memory cache
    _abhaTokenStore.set(String(userId), {
      token: row.abha_x_token,
      expiresAt: row.abha_x_token_expiry ? new Date(row.abha_x_token_expiry).getTime() : Date.now() + 60 * 60 * 1000,
    });
    return row.abha_x_token;
  } catch (e) {
    console.error('[ABHA] DB x-token lookup failed:', e.message);
    return null;
  }
}

// ── Fetch full ABHA profile from NHA and persist to patients table ────────────
// Called after any successful enrollment/linking when we hold an x-token.
// NHA's /profile/account returns the authoritative profile (name, DOB, gender,
// mobile, email) which we save only when different from what is already stored.
async function fetchAndSyncAbhaProfile(userId, xToken) {
  if (!xToken) return;
  try {
    const token = await getAccessToken();
    const res = await fetch(`${ABDM_V3_BASE_URL}/abha/api/v3/profile/account`, nhaFetchOptions({
      headers: {
        Authorization: `Bearer ${token}`,
        'X-Token': `Bearer ${xToken}`,
        'REQUEST-ID': crypto.randomUUID(),
        TIMESTAMP: new Date().toISOString(),
        'X-CM-ID': 'sbx',
        Accept: 'application/json',
      },
    }));
    if (!res.ok) {
      console.warn(`[abha] fetchAndSyncAbhaProfile: NHA /profile/account returned ${res.status} for userId=${userId}`);
      return;
    }
    const data = await res.json();
    console.log(`[abha] fetchAndSyncAbhaProfile: NHA response for userId=${userId}:`, JSON.stringify(data).slice(0, 400));
    // NHA returns profile either in root or inside ABHAProfile key
    const profile = data.ABHAProfile || data;
    const abhaNumber = profile.ABHANumber || profile.abhaNumber || null;
    const abhaAddress = profile.ABHAAddress || profile.phrAddress?.[0] || profile.abhaAddress || null;
    await saveAbhaToPatient(userId, {
      healthIdNumber: abhaNumber,
      healthId: abhaAddress,
      txnId: null,
      profile,
    });
  } catch (err) {
    console.warn('[abha] fetchAndSyncAbhaProfile failed:', err.message);
  }
}

// ── POST /api/abha/aadhaar/request-otp ───────────────────────────────────────
// CRT_ABHA_103/104: Collect Aadhaar, send OTP to Aadhaar-linked mobile via NHA V3
router.post(
  '/aadhaar/request-otp',
  authMiddleware,
  [body('aadhaar').matches(/^\d{12}$/).withMessage('Aadhaar must be exactly 12 digits')],
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const ip = req.ip || req.headers['x-forwarded-for'] || 'unknown';
    if (!checkOtpRateLimit(ip)) {
      return res.status(429).json({ error: 'Too many OTP requests. Try again in 10 minutes.' });
    }

    try {
      const encryptedAadhaar = await encryptOtpRsa(req.body.aadhaar);
      const data = await nhaPostV3('/abha/api/v3/enrollment/request/otp', {
        txnId: '',
        scope: ['abha-enrol'],
        loginHint: 'aadhaar',
        loginId: encryptedAadhaar,
        otpSystem: 'aadhaar',
      });
      res.json({ txnId: data.txnId, message: 'OTP sent to Aadhaar-registered mobile' });
    } catch (err) {
      if (isNetworkError(err)) return res.status(503).json({ error: 'ABHA service temporarily unavailable.' });
      if (err.status === 400) {
        // NHA returns {loginId:"Invalid LoginId"} when Aadhaar is not found in ABDM
        // In sandbox this means the number is not a registered sandbox test Aadhaar
        const isInvalidId = err.nhaData?.loginId;
        if (isInvalidId) {
          return res.status(400).json({ error: 'Aadhaar not found in ABHA system. Please verify the number and try again.' });
        }
        return res.status(400).json({ error: err.message || 'Invalid request to ABHA service.' });
      }
      next(err);
    }
  }
);

// ── POST /api/abha/aadhaar/resend-otp ────────────────────────────────────────
// CRT_ABHA_105: Resend Aadhaar OTP (re-triggers the same NHA request-otp)
router.post(
  '/aadhaar/resend-otp',
  authMiddleware,
  [
    body('aadhaar').matches(/^\d{12}$/).withMessage('Aadhaar must be exactly 12 digits'),
    body('txnId').notEmpty().withMessage('txnId required'),
  ],
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const ip = req.ip || req.headers['x-forwarded-for'] || 'unknown';
    if (!checkOtpRateLimit(ip)) {
      return res.status(429).json({ error: 'Too many OTP requests. Try again in 10 minutes.' });
    }

    try {
      const encryptedAadhaar = await encryptOtpRsa(req.body.aadhaar);
      const data = await nhaPostV3('/abha/api/v3/enrollment/request/otp', {
        txnId: req.body.txnId,
        scope: ['abha-enrol'],
        loginHint: 'aadhaar',
        loginId: encryptedAadhaar,
        otpSystem: 'aadhaar',
      });
      res.json({ txnId: data.txnId, message: 'OTP resent to Aadhaar-registered mobile' });
    } catch (err) {
      if (isNetworkError(err)) return res.status(503).json({ error: 'ABHA service temporarily unavailable.' });
      if (err.status === 400) {
        const isInvalidId = err.nhaData?.loginId;
        if (isInvalidId) {
          return res.status(400).json({ error: 'Aadhaar not found in ABHA system. Please verify the number and try again.' });
        }
        return res.status(400).json({ error: err.message || 'Invalid request to ABHA service.' });
      }
      next(err);
    }
  }
);

// ── POST /api/abha/aadhaar/enrol ─────────────────────────────────────────────
// CRT_ABHA_106: Verify Aadhaar OTP and create/retrieve ABHA via NHA V3
router.post(
  '/aadhaar/enrol',
  authMiddleware,
  [
    body('txnId').notEmpty().withMessage('txnId required'),
    body('otp').matches(/^\d{6}$/).withMessage('6-digit OTP required'),
  ],
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const ip = req.ip || req.headers['x-forwarded-for'] || 'unknown';
    if (!checkOtpRateLimit(ip)) {
      return res.status(429).json({ error: 'Too many OTP attempts. Try again in 10 minutes.' });
    }

    try {
      // Fetch patient's communication mobile from DB to pass to NHA (required field)
      // users.id is SERIAL integer; patients.user_id is UUID → join via users.user_id
      const patRow = await pool.query(
        `SELECT p.phone_number FROM patients p
         JOIN users u ON p.user_id = u.user_id
         WHERE u.id = $1 LIMIT 1`,
        [req.user.userId]
      );
      const commMobile = (patRow.rows[0]?.phone_number || '').replace(/\D/g, '').slice(-10);

      const encryptedOtp = await encryptOtpRsa(req.body.otp);
      const otpObj = {
        txnId: req.body.txnId,
        otpValue: encryptedOtp,
      };
      // NHA requires mobile (10-digit Indian number) for ABHA communication
      if (commMobile.length === 10) otpObj.mobile = commMobile;

      const data = await nhaPostV3('/abha/api/v3/enrollment/enrol/byAadhaar', {
        authData: { authMethods: ['otp'], otp: otpObj },
        consent: { code: 'abha-enrollment', version: '1.4' },
      });

      // CRT_ABHA_107/114: Mobile verification needed if mobile ≠ Aadhaar-linked mobile
      if (data.mobileVerificationRequired) {
        return res.json({
          mobileVerificationRequired: true,
          txnId: data.txnId,
          mobile: data.mobile || null,
        });
      }

      // NHA V3 returns enrolProfile (not ABHAProfile) for byAadhaar
      const profile = data.ABHAProfile || data.enrolProfile || {};
      const abhaNumber = profile.ABHANumber || profile.enrolmentNumber || null;
      const abhaAddress = profile.ABHAAddress || (profile.phrAddress?.[0]) || null;

      await saveAbhaToPatient(req.user.userId, {
        healthIdNumber: abhaNumber,
        healthId: abhaAddress,
        txnId: data.txnId,
        profile,
      });

      if (data.tokens) storeAbhaXToken(req.user.userId, data.tokens);
      const xTokenAfterEnrol = getAbhaXToken(req.user.userId);
      // Await profile sync so DB is fully updated before client refreshes page
      if (xTokenAfterEnrol) await fetchAndSyncAbhaProfile(req.user.userId, xTokenAfterEnrol);

      res.json({
        linked: true,
        isNew: data.isNew !== false,
        abhaNumber,
        abhaAddress,
        name: profile.name || `${profile.firstName || ''} ${profile.lastName || ''}`.trim(),
        txnId: data.txnId,
      });
    } catch (err) {
      if (isNetworkError(err)) return res.status(503).json({ error: 'ABHA service temporarily unavailable.' });
      if (err.status === 400) {
        return res.status(400).json({ error: err.message || 'OTP verification failed. Please retry.' });
      }
      next(err);
    }
  }
);

// ── POST /api/abha/aadhaar/check-mobile-otp ──────────────────────────────────
// CRT_ABHA_114/115: Request OTP for communication mobile (when different from Aadhaar mobile)
router.post(
  '/aadhaar/check-mobile-otp',
  authMiddleware,
  [
    body('txnId').notEmpty().withMessage('txnId required'),
    body('mobile').matches(/^[6-9]\d{9}$/).withMessage('Valid 10-digit Indian mobile required'),
  ],
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const ip = req.ip || req.headers['x-forwarded-for'] || 'unknown';
    if (!checkOtpRateLimit(ip)) {
      return res.status(429).json({ error: 'Too many OTP requests. Try again in 10 minutes.' });
    }

    try {
      const data = await nhaPostV3('/abha/api/v3/enrollment/request/otp', {
        scope: ['abha-enrol', 'mobile-verify'],
        loginHint: 'mobile',
        loginId: req.body.mobile,
        txnId: req.body.txnId,
        otpSystem: 'abdm',
      });
      res.json({ txnId: data.txnId, message: 'OTP sent to communication mobile' });
    } catch (err) {
      if (isNetworkError(err)) return res.status(503).json({ error: 'ABHA service temporarily unavailable.' });
      next(err);
    }
  }
);

// ── POST /api/abha/aadhaar/verify-mobile-otp ─────────────────────────────────
// CRT_ABHA_108: Verify communication mobile OTP and complete ABHA enrollment
router.post(
  '/aadhaar/verify-mobile-otp',
  authMiddleware,
  [
    body('txnId').notEmpty().withMessage('txnId required'),
    body('otp').matches(/^\d{6}$/).withMessage('6-digit OTP required'),
  ],
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const ip = req.ip || req.headers['x-forwarded-for'] || 'unknown';
    if (!checkOtpRateLimit(ip)) {
      return res.status(429).json({ error: 'Too many OTP attempts. Try again in 10 minutes.' });
    }

    try {
      const encryptedOtp = await encryptOtpRsa(req.body.otp);
      // NHA V3 uses the same enrol/byAadhaar endpoint for mobile OTP verification
      // The txnId from the mobile-OTP step ties it to the prior Aadhaar enrollment
      const data = await nhaPostV3('/abha/api/v3/enrollment/enrol/byAadhaar', {
        authData: {
          authMethods: ['otp'],
          otp: {
            timeStamp: new Date().toISOString().slice(0, 19),
            txnId: req.body.txnId,
            otpValue: encryptedOtp,
          },
        },
        consent: { code: 'abha-enrollment', version: '1.4' },
      });

      const profile = data.ABHAProfile || {};
      await saveAbhaToPatient(req.user.userId, {
        healthIdNumber: profile.ABHANumber,
        healthId: profile.ABHAAddress,
        txnId: data.txnId,
        profile,
      });

      if (data.tokens) storeAbhaXToken(req.user.userId, data.tokens);
      const xTokenAfterMobile = getAbhaXToken(req.user.userId);
      // Await profile sync so DB is fully updated before client refreshes page
      if (xTokenAfterMobile) await fetchAndSyncAbhaProfile(req.user.userId, xTokenAfterMobile);

      res.json({
        linked: true,
        isNew: data.isNew !== false,
        abhaNumber: profile.ABHANumber,
        abhaAddress: profile.ABHAAddress,
        name: profile.name,
      });
    } catch (err) {
      if (isNetworkError(err)) return res.status(503).json({ error: 'ABHA service temporarily unavailable.' });
      next(err);
    }
  }
);

// ── GET /api/abha/card/status ─────────────────────────────────────────────────
// Returns whether the user has a stored ABHA x-token (and thus can fetch their card).
// Used by the frontend to show/hide the Download ABHA Card button.
router.get('/card/status', authMiddleware, async (req, res) => {
  try {
    const xToken = await getAbhaXTokenAsync(req.user.userId);
    const { rows } = await pool.query(
      `SELECT abha_number, abha_address, abha_verified, abha_x_token_expiry FROM patients WHERE user_id = $1`,
      [req.user.userId]
    );
    const row = rows[0] || {};
    res.json({
      hasCard: !!xToken,
      abhaNumber: row.abha_number || null,
      abhaAddress: row.abha_address || null,
      abhaVerified: row.abha_verified || false,
      tokenExpiry: row.abha_x_token_expiry || null,
    });
  } catch (e) {
    res.json({ hasCard: false, abhaNumber: null, abhaAddress: null, abhaVerified: false });
  }
});

// ── GET /api/abha/card ────────────────────────────────────────────────────────
// CRT_ABHA_112: Fetch ABHA card as base64 PNG.
// Uses in-memory token first; falls back to DB-persisted token so card
// can be re-downloaded after re-login (not just in the enrollment session).
router.get('/card', authMiddleware, async (req, res, next) => {
  try {
    const xToken = await getAbhaXTokenAsync(req.user.userId);
    if (!xToken) {
      return res.status(404).json({
        error: 'ABHA card not available. Please complete Aadhaar-based ABHA linking to access your card.',
      });
    }
    const response = await nhaGetV3Raw('/abha/api/v3/profile/account/abha-card', {
      'X-Token': `Bearer ${xToken}`,
      Accept: 'image/png',
    });
    const buffer = Buffer.from(await response.arrayBuffer());
    res.json({ card: `data:image/png;base64,${buffer.toString('base64')}` });
  } catch (err) {
    if (isNetworkError(err)) return res.status(503).json({ error: 'ABHA service temporarily unavailable.' });
    next(err);
  }
});

module.exports = router;
