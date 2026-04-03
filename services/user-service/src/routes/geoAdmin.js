/**
 * GEOMEDICO Root-Admin API Routes
 * All endpoints require role === 'admin' (the single GEOMEDICO super-admin).
 * These routes live in user-service because they primarily query users/patients,
 * but also call the provider-service via HTTP for hospital/doctor provider records.
 */

const express = require('express');
const bcrypt = require('bcryptjs');
const UserModel = require('../models/User');
const { pool } = require('../config/database');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');

const router = express.Router();

// All routes require auth + admin role
router.use(authMiddleware, roleMiddleware('admin'));

const PROVIDER_BASE = process.env.PROVIDER_SERVICE_URL || 'http://provider-service:3002';

/**
 * Minimal HTTP helper using Node's built-in fetch (Node 18+/22).
 * Returns { data, status } — throws on non-2xx with { status, message }.
 */
async function providerFetch(method, path, authHeader, body, params) {
  let url = `${PROVIDER_BASE}/api${path}`;
  if (params) {
    const qs = new URLSearchParams(params).toString();
    if (qs) url += `?${qs}`;
  }
  const opts = {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(authHeader ? { Authorization: authHeader } : {}),
    },
    signal: AbortSignal.timeout(8000),
  };
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(url, opts);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data?.error || `Provider service returned ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return data;
}

// ─── Platform Stats ──────────────────────────────────────────────────────────

/**
 * GET /api/geo-admin/stats
 * Returns platform-wide counts: hospitals, doctors, patients, appointments by type.
 */
router.get('/stats', async (req, res) => {
  try {
    const [hospitals, doctors, patients] = await Promise.all([
      UserModel.list({ role: 'hospital' }),
      UserModel.list({ role: 'doctor' }),
      UserModel.list({ role: 'patient' }),
    ]);

    // Demo requests count (from local DB)
    let demoRequestsCount = 0;
    try {
      const demoRes = await pool.query('SELECT COUNT(*) FROM demo_requests');
      demoRequestsCount = parseInt(demoRes.rows[0].count, 10);
    } catch (_) { /* table may not exist yet on old DBs */ }

    // Provider counts (hospitals + doctors registered as providers)
    let providerHospitals = 0;
    let providerDoctors = 0;
    let totalAppointments = 0;
    let appointmentsServed = 0;

    try {
      const auth = req.headers.authorization;
      const [hospData, docData] = await Promise.all([
        providerFetch('GET', '/providers', auth, null, { type: 'hospital' }),
        providerFetch('GET', '/providers', auth, null, { type: 'doctor' }),
      ]);
      providerHospitals = hospData?.providers?.length ?? hospData?.count ?? 0;
      providerDoctors   = docData?.providers?.length  ?? docData?.count  ?? 0;

      // Sum appointments directly from the shared database
      try {
        const [totalRes, servedRes] = await Promise.all([
          pool.query('SELECT COUNT(*) AS cnt FROM appointments'),
          pool.query("SELECT COUNT(*) AS cnt FROM appointments WHERE status IN ('served', 'completed')"),
        ]);
        totalAppointments  = parseInt(totalRes.rows[0].cnt, 10);
        appointmentsServed = parseInt(servedRes.rows[0].cnt, 10);
      } catch (_) { /* appointments table not accessible */ }
    } catch (_) { /* provider service offline — use user counts */ }

    res.json({
      hospitalsOnboarded: providerHospitals || hospitals.length,
      doctorsOnboarded:   providerDoctors  || doctors.length,
      patientsServed:     patients.length,
      totalAppointments,
      appointmentsServed,
      demoRequestsCount,
    });
  } catch (err) {
    console.error('[GeoAdmin] stats error', err);
    res.status(500).json({ error: 'Failed to load stats' });
  }
});

// ─── Hospital Management ─────────────────────────────────────────────────────

/** GET /api/geo-admin/hospitals — list all hospital providers */
router.get('/hospitals', async (req, res) => {
  try {
    const data = await providerFetch('GET', '/providers', req.headers.authorization, null, { type: 'hospital' });
    const providers = data?.providers || (Array.isArray(data) ? data : []);
    // Also fetch user accounts for hospitals so we can show email
    const userList = await UserModel.list({ role: 'hospital' });
    res.json({ hospitals: providers, userAccounts: userList });
  } catch (err) {
    console.error('[GeoAdmin] list hospitals error', err);
    res.status(500).json({ error: 'Failed to list hospitals' });
  }
});

/** PUT /api/geo-admin/hospitals/:id — edit hospital provider details */
router.put('/hospitals/:id', async (req, res) => {
  try {
    const { id } = req.params;
    // Allowed editable fields for hospital
    const { name, address, city, state, phone, licenseNumber, registrationNumber, bio, services } = req.body;
    const payload = {};
    if (name !== undefined) payload.name = name;
    if (address !== undefined) payload.address = address;
    if (city !== undefined) payload.city = city;
    if (state !== undefined) payload.state = state;
    if (phone !== undefined) payload.phone = phone;
    if (licenseNumber !== undefined) payload.licenseNumber = licenseNumber;
    if (registrationNumber !== undefined) payload.registrationNumber = registrationNumber;
    if (bio !== undefined) payload.bio = bio;
    if (services !== undefined) payload.services = services;

    const data = await providerFetch('PUT', `/providers/${id}`, req.headers.authorization, payload);
    res.json({ provider: data });
  } catch (err) {
    console.error('[GeoAdmin] edit hospital error', err);
    res.status(err.status || 500).json({ error: 'Failed to update hospital' });
  }
});

/** POST /api/geo-admin/hospitals/:userId/reset-password — reset hospital admin password */
router.post('/hospitals/:userId/reset-password', async (req, res) => {
  try {
    const { userId } = req.params;
    const { newPassword } = req.body;
    if (!newPassword || newPassword.length < 8) {
      return res.status(400).json({ error: 'New password must be at least 8 characters' });
    }
    const passwordHash = await bcrypt.hash(newPassword, 10);
    const user = await UserModel.update(userId, { password_hash: passwordHash });
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json({ message: 'Password reset successfully' });
  } catch (err) {
    console.error('[GeoAdmin] reset hospital password error', err);
    res.status(500).json({ error: 'Failed to reset password' });
  }
});

// ─── Doctor Management ───────────────────────────────────────────────────────

/** GET /api/geo-admin/doctors — list all doctor providers */
router.get('/doctors', async (req, res) => {
  try {
    const data = await providerFetch('GET', '/providers', req.headers.authorization, null, { type: 'doctor' });
    const providers = data?.providers || (Array.isArray(data) ? data : []);
    res.json({ doctors: providers });
  } catch (err) {
    console.error('[GeoAdmin] list doctors error', err);
    res.status(500).json({ error: 'Failed to list doctors' });
  }
});

/** PUT /api/geo-admin/doctors/:id — edit doctor provider details */
router.put('/doctors/:id', async (req, res) => {
  try {
    const { id } = req.params;
    // Allowed editable fields for doctor
    const { name, licenseNumber, consultationFee, address, city, state, phone, specialization, bio } = req.body;
    const payload = {};
    if (name !== undefined) payload.name = name;
    if (licenseNumber !== undefined) payload.licenseNumber = licenseNumber;
    if (consultationFee !== undefined) payload.consultationFee = consultationFee;
    if (address !== undefined) payload.address = address;
    if (city !== undefined) payload.city = city;
    if (state !== undefined) payload.state = state;
    if (phone !== undefined) payload.phone = phone;
    if (specialization !== undefined) payload.specialization = specialization;
    if (bio !== undefined) payload.bio = bio;

    const data = await providerFetch('PUT', `/providers/${id}`, req.headers.authorization, payload);
    res.json({ provider: data });
  } catch (err) {
    console.error('[GeoAdmin] edit doctor error', err);
    res.status(err.status || 500).json({ error: 'Failed to update doctor' });
  }
});

module.exports = router;
