#!/usr/bin/env python3
"""
Master patch script for ID Card + QR Login feature.
Patches:
  1. user-service/package.json – add qrcode dependency
  2. user-service/src/routes/auth.js – DB migration, generateUserIdCode, QR login endpoints, assign code on register
  3. user-service/src/routes/users.js – GET /users/:id/id-card endpoint
"""

import json, subprocess, sys

USVC = '/opt/healthcare/services/user-service'

# ── 1. Add qrcode to package.json ────────────────────────────────────────────
pkg_path = f'{USVC}/package.json'
with open(pkg_path) as f:
    pkg = json.load(f)

if 'qrcode' not in pkg.get('dependencies', {}):
    pkg.setdefault('dependencies', {})['qrcode'] = '^1.5.3'
    with open(pkg_path, 'w') as f:
        json.dump(pkg, f, indent=2)
    print('OK: added qrcode to package.json')
    # Install inside the container
    r = subprocess.run(
        ['sudo', 'docker', 'exec', 'healthcare-user-service-1',
         'sh', '-c', 'cd /app && npm install qrcode --save --legacy-peer-deps'],
        capture_output=True, text=True
    )
    print('npm install qrcode:', r.stdout[-300:], r.stderr[-200:] if r.stderr else '')
else:
    print('OK: qrcode already in package.json')

# ── 2. Patch auth.js ─────────────────────────────────────────────────────────
auth_path = f'{USVC}/src/routes/auth.js'
with open(auth_path) as f:
    auth = f.read()

# 2a. DB migration block – add after existing OTP migration
old_mig = """pool.query(`
  ALTER TABLE users
    ADD COLUMN IF NOT EXISTS otp_code VARCHAR(6),
    ADD COLUMN IF NOT EXISTS otp_expires_at TIMESTAMP,
    ADD COLUMN IF NOT EXISTS mfa_enabled BOOLEAN NOT NULL DEFAULT FALSE;
`).catch((e) => console.warn('OTP migration warning:', e.message));"""

new_mig = """pool.query(`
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
}"""

if old_mig in auth:
    auth = auth.replace(old_mig, new_mig, 1)
    print('OK: auth.js – DB migration + generateUserIdCode')
else:
    print('MISS: auth.js DB migration block')

# 2b. Assign user_id_code + qr_token right after user is created in /register
# Insert after patient profile bootstrap block, before publishEvent
old_reg = """      // Publish event (non-blocking)
      publishEvent('auth-events', {"""
new_reg = """      // Assign user_id_code + qr_token (idempotent)
      try {
        const _code = generateUserIdCode(normalizedRole, user.id, user.created_at);
        const _qt   = require('crypto').randomBytes(32).toString('hex');
        await pool.query(
          `UPDATE users SET user_id_code=$1, qr_token=$2 WHERE id=$3 AND user_id_code IS NULL`,
          [_code, _qt, user.id]
        );
      } catch (_) {}

      // Publish event (non-blocking)
      publishEvent('auth-events', {"""

if old_reg in auth:
    auth = auth.replace(old_reg, new_reg, 1)
    print('OK: auth.js – assign code on register')
else:
    print('MISS: auth.js register inject')

# 2c. QR login endpoints – append before module.exports
qr_endpoints = """
// ── QR Code Login ────────────────────────────────────────────────────────────
// POST /auth/qr-request  – look up user by qr_token, send OTP email
router.post('/qr-request', [body('qrToken').notEmpty()], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { qrToken } = req.body;
    const { rows } = await pool.query(
      `SELECT id, email, first_name, last_name, is_active FROM users WHERE qr_token = $1`,
      [qrToken]
    );
    if (!rows.length) return res.status(404).json({ error: 'Invalid or expired QR code.' });
    const user = rows[0];
    if (!user.is_active) return res.status(403).json({ error: 'Account is inactive.' });

    const otp = generateOtp();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
    await pool.query(`UPDATE users SET otp_code=$1, otp_expires_at=$2 WHERE id=$3`, [otp, expiresAt, user.id]);
    await sendOtpEmail(user.email, otp);

    const mfaToken = jwt.sign({ userId: user.id, mfa: true }, process.env.JWT_SECRET, { expiresIn: '10m' });
    const masked = user.email.replace(/(.{2})(.*)(@.*)/, (_, a, b, c) => a + '*'.repeat(b.length) + c);
    res.json({ message: `OTP sent to ${masked}`, mfaToken, maskedEmail: masked });
  } catch (error) { next(error); }
});

module.exports = router;
"""

# Remove existing module.exports and append qr endpoint + new module.exports
if '\nmodule.exports = router;' in auth:
    auth = auth.replace('\nmodule.exports = router;', qr_endpoints, 1)
    print('OK: auth.js – QR login endpoint added')
else:
    print('MISS: auth.js module.exports not found')

with open(auth_path, 'w') as f:
    f.write(auth)

# ── 3. Patch users.js – add GET /users/:id/id-card ───────────────────────────
users_path = f'{USVC}/src/routes/users.js'
with open(users_path) as f:
    users = f.read()

id_card_endpoint = """
// GET /api/users/:id/id-card – return registration card data with QR code image
router.get('/:id/id-card', authMiddleware, async (req, res, next) => {
  try {
    const targetId = parseInt(req.params.id);
    const requesterId = req.user.userId;
    const requesterRole = req.user.role;

    if (requesterId !== targetId && requesterRole !== 'admin') {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const { rows } = await pool.query(
      `SELECT id, first_name, last_name, role, email, created_at, user_id_code, qr_token FROM users WHERE id = $1`,
      [targetId]
    );
    if (!rows.length) return res.status(404).json({ error: 'User not found' });
    const user = rows[0];

    // Ensure user_id_code and qr_token exist (lazy generate)
    if (!user.user_id_code || !user.qr_token) {
      const roleCodes = { patient:'PT', doctor:'DR', hospital:'HS', admin:'AD', staff:'ST', nurse:'NS', lab:'LB', lab_admin:'LA' };
      const year = new Date(user.created_at || Date.now()).getFullYear();
      const code = 'GE' + String(year - 2000).padStart(3,'0') + (roleCodes[user.role]||'XX') + String(user.id).padStart(6,'0');
      const token = require('crypto').randomBytes(32).toString('hex');
      await pool.query(
        `UPDATE users SET user_id_code=COALESCE(user_id_code,$1), qr_token=COALESCE(qr_token,$2) WHERE id=$3`,
        [code, token, user.id]
      );
      user.user_id_code = user.user_id_code || code;
      user.qr_token     = user.qr_token     || token;
    }

    const baseUrl = process.env.PUBLIC_URL || 'https://geomedico.com';
    const qrUrl   = `${baseUrl}/qr-login?t=${user.qr_token}`;
    const QRCode  = require('qrcode');
    const qrDataUrl = await QRCode.toDataURL(qrUrl, { width: 220, margin: 2, color: { dark: '#1a1a2e', light: '#ffffff' } });

    res.json({
      userIdCode: user.user_id_code,
      name: `${user.first_name || ''} ${user.last_name || ''}`.trim().toUpperCase(),
      role: user.role,
      email: user.email,
      regDate: user.created_at,
      qrDataUrl,
      qrUrl,
    });
  } catch (error) { next(error); }
});

module.exports = router;
"""

if '\nmodule.exports = router;' in users:
    users = users.replace('\nmodule.exports = router;', id_card_endpoint, 1)
    print('OK: users.js – id-card endpoint added')
else:
    print('MISS: users.js module.exports not found')

with open(users_path, 'w') as f:
    f.write(users)

print('\nBackend patches done.')
