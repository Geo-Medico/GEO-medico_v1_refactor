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
    // Query providers table directly (same DB as user-service).
    // All clinic-type records have been migrated to type='hospital'.
    const result = await pool.query(
      `SELECT p.*, u.avatar
       FROM providers p
       LEFT JOIN users u ON u.email = p.email
       WHERE p.type = 'hospital' AND p.is_active = true
       ORDER BY p.rating DESC NULLS LAST, p.name ASC`
    );
    const providers = result.rows;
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

/** GET /api/geo-admin/doctors — list all doctor providers with hospital name */
router.get('/doctors', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT DISTINCT ON (p.email) p.*,
              u.avatar,
              h.name AS hospital_name,
              d.name AS department_name
       FROM providers p
       LEFT JOIN users       u ON u.email = p.email
       LEFT JOIN providers   h ON h.id = p.hospital_id
       LEFT JOIN departments d ON d.id = p.department_id
       WHERE p.type = 'doctor' AND p.is_active = true
       ORDER BY p.email ASC, p.id ASC`
    );
    res.json({ doctors: result.rows });
  } catch (err) {
    console.error('[GeoAdmin] list doctors error', err);
    res.status(500).json({ error: 'Failed to list doctors' });
  }
});

/** PUT /api/geo-admin/doctors/:id — edit doctor provider details including email */
router.put('/doctors/:id', async (req, res) => {
  const { id } = req.params;
  const {
    name, email, phone, address, city, state,
    specialization, bio, licenseNumber, consultationFee,
    experienceYears, hospitalId, departmentId,
  } = req.body;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Fetch current record
    const cur = await client.query('SELECT * FROM providers WHERE id = $1 AND type = $2', [id, 'doctor']);
    if (!cur.rows.length) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Doctor not found' });
    }
    const current = cur.rows[0];

    // Build SET clause dynamically — only update provided fields
    const sets = [];
    const vals = [];
    let idx = 1;

    const addField = (col, val) => { sets.push(`${col} = $${idx++}`); vals.push(val); };

    if (name             !== undefined) addField('name',              name);
    if (phone            !== undefined) addField('phone',             phone);
    if (address          !== undefined) addField('address',           address);
    if (city             !== undefined) addField('city',              city);
    if (state            !== undefined) addField('state',             state);
    if (specialization   !== undefined) addField('specialization',    specialization);
    if (bio              !== undefined) addField('bio',               bio);
    if (licenseNumber    !== undefined) addField('license_number',    licenseNumber);
    if (consultationFee  !== undefined) addField('consultation_fee',  consultationFee);
    if (experienceYears  !== undefined) addField('experience_years',  experienceYears);
    if (hospitalId       !== undefined) addField('hospital_id',       hospitalId);
    if (departmentId     !== undefined) addField('department_id',     departmentId);

    // Handle email update — also sync users table
    const newEmail = email !== undefined ? email.trim().toLowerCase() : null;
    if (newEmail && newEmail !== current.email) {
      // Ensure no other provider already uses this email
      const conflict = await client.query(
        'SELECT id FROM providers WHERE email = $1 AND id <> $2', [newEmail, id]
      );
      if (conflict.rows.length) {
        await client.query('ROLLBACK');
        return res.status(409).json({ error: 'Email already in use by another provider' });
      }
      addField('email', newEmail);

      // Update users table if a matching user exists
      if (current.email) {
        await client.query(
          'UPDATE users SET email = $1 WHERE email = $2',
          [newEmail, current.email]
        );
      }
    }

    if (!sets.length) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'No fields provided to update' });
    }
    sets.push('updated_at = CURRENT_TIMESTAMP');
    vals.push(id);

    const updated = await client.query(
      `UPDATE providers SET ${sets.join(', ')} WHERE id = $${idx} RETURNING *`,
      vals
    );
    // Keep doctors table in sync
    const docSets = [...sets.filter(s => !s.startsWith('updated_at'))];
    // Build equivalent update for doctors table (same columns exist there)
    const docVals = [...vals.slice(0, vals.length - 1)]; // strip the id param
    const docExisting = await client.query(
      'SELECT id FROM doctors WHERE email = $1 LIMIT 1',
      [newEmail || current.email]
    );
    if (docExisting.rows.length > 0) {
      docVals.push(docExisting.rows[0].id);
      await client.query(
        `UPDATE doctors SET ${docSets.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = $${docVals.length}`,
        docVals
      );
    }

    await client.query('COMMIT');
    res.json({ provider: updated.rows[0] });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('[GeoAdmin] edit doctor error', err);
    res.status(500).json({ error: 'Failed to update doctor' });
  } finally {
    client.release();
  }
});

/** DELETE /api/geo-admin/doctors/:id — soft-delete (deactivate) a doctor */
router.delete('/doctors/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      `UPDATE providers SET is_active = false, updated_at = CURRENT_TIMESTAMP
       WHERE id = $1 AND type = 'doctor' RETURNING id, name`,
      [id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Doctor not found' });
    res.json({ message: 'Doctor deactivated', doctor: result.rows[0] });
  } catch (err) {
    console.error('[GeoAdmin] delete doctor error', err);
    res.status(500).json({ error: 'Failed to deactivate doctor' });
  }
});

// ─── ASHA Didi Workers ──────────────────────────────────────────────────────

/**
 * GET /api/geo-admin/asha-didis
 * Returns all ASHA Didi workers with per-worker patient and home-visit counts.
 */
router.get('/asha-didis', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT u.id, u.name, u.email, u.phone,
              u.role::text   AS role,
              u.district, u.state, u.designation,
              u.is_active, u.last_login_at, u.created_at,
              COUNT(DISTINCT p.id)  AS patient_count,
              COUNT(DISTINCT hv.id) AS home_visits
       FROM asha.users u
       LEFT JOIN asha.patients    p  ON p.asha_didi_id  = u.id
       LEFT JOIN asha.home_visits hv ON hv.asha_didi_id = u.id
       WHERE u.role = 'asha'
       GROUP BY u.id
       ORDER BY u.name`
    );
    res.json({ ashaDidiis: result.rows });
  } catch (err) {
    console.error('[GeoAdmin] asha-didis error', err);
    res.status(500).json({ error: 'Failed to load ASHA Didis' });
  }
});

// ─── Walk-in Patients (ASHA-registered) ─────────────────────────────────────

/**
 * GET /api/geo-admin/walkin-patients
 * Returns patients registered via ASHA app with their GeoMedico user account status.
 */
router.get('/walkin-patients', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT p.patient_id, p.first_name, p.last_name, p.gender, p.age,
              p.date_of_birth, p.phone_number, p.address, p.blood_group,
              p.abha_number, p.created_at, p.user_id,
              u.email        AS login_email,
              (p.user_id IS NOT NULL) AS has_account,
              ap.name        AS asha_patient_name,
              ap.village     AS village,
              ad.name        AS asha_didi_name
       FROM public.patients p
       LEFT JOIN public.users     u  ON u.user_id  = p.user_id
       LEFT JOIN asha.patients    ap ON ap.geomedico_patient_id = p.patient_id
       LEFT JOIN asha.users       ad ON ad.id = ap.asha_didi_id
       WHERE p.is_walkin = true
       ORDER BY p.created_at DESC`
    );
    res.json({ patients: result.rows });
  } catch (err) {
    console.error('[GeoAdmin] walkin-patients error', err);
    res.status(500).json({ error: 'Failed to load walk-in patients' });
  }
});

/**
 * POST /api/geo-admin/walkin-patients/:patientId/create-account
 * Creates (or resets) a GeoMedico login account for a walk-in / ASHA-registered patient.
 * Returns { email, tempPassword } — admin can print the registration card.
 */
router.post('/walkin-patients/:patientId/create-account', async (req, res) => {
  const { patientId } = req.params;
  try {
    // Fetch patient + ASHA name/phone as fallback
    const { rows } = await pool.query(
      `SELECT p.patient_id, p.first_name, p.last_name, p.phone_number,
              p.blood_group, p.gender, p.age, p.user_id,
              ap.name   AS asha_name,
              ap.phone  AS asha_phone,
              ap.village
       FROM public.patients p
       LEFT JOIN asha.patients ap ON ap.geomedico_patient_id = p.patient_id
       WHERE p.patient_id = $1 AND p.is_walkin = true`,
      [patientId]
    );
    if (!rows.length) return res.status(404).json({ error: 'Walk-in patient not found' });
    const p = rows[0];

    // Derive name and phone (prefer public.patients, fall back to asha record)
    const fullName  = [p.first_name, p.last_name].filter(Boolean).join(' ') || p.asha_name || 'Patient';
    const rawPhone  = (p.phone_number || p.asha_phone || '').replace(/\D/g, '');
    const phoneKey  = rawPhone.replace(/^0+/, '') || patientId.replace(/-/g, '').slice(0, 12);
    const email     = `${phoneKey}@patient.geomedico.com`;
    const last4     = phoneKey.slice(-4) || '0000';
    const tempPass  = `GEO@${last4}`;
    const passHash  = await bcrypt.hash(tempPass, 10);

    const nameParts = fullName.trim().split(/\s+/);
    const firstName = nameParts[0];
    const lastName  = nameParts.slice(1).join(' ') || null;

    // Upsert user — if account exists update password, otherwise create
    const { rows: [usr] } = await pool.query(
      `INSERT INTO public.users
         (email, password_hash, first_name, last_name, role,
          phone, approval_status, is_active, is_verified)
       VALUES ($1,$2,$3,$4,'patient',$5,'approved',true,true)
       ON CONFLICT (email) DO UPDATE
         SET password_hash = EXCLUDED.password_hash,
             first_name    = EXCLUDED.first_name,
             last_name     = EXCLUDED.last_name,
             updated_at    = NOW()
       RETURNING user_id`,
      [email, passHash, firstName, lastName, rawPhone || null]
    );

    // Link patient to user
    if (usr?.user_id) {
      await pool.query(
        `UPDATE public.patients SET user_id = $1 WHERE patient_id = $2`,
        [usr.user_id, patientId]
      );
    }

    res.json({
      email,
      tempPassword: tempPass,
      patientName:  fullName,
      village:      p.village || null,
      bloodGroup:   p.blood_group || null,
      gender:       p.gender || null,
      age:          p.age || null,
    });
  } catch (err) {
    console.error('[GeoAdmin] create-account error', err);
    res.status(500).json({ error: 'Failed to create patient account' });
  }
});

module.exports = router;
