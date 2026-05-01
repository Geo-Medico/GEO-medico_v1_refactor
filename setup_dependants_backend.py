#!/usr/bin/env python3
"""Create patient_dependants table and add dependants routes to user-service patients.js"""
import subprocess, os

# ─── 1. Create DB table ───────────────────────────────────────────────────────
SQL = """
CREATE TABLE IF NOT EXISTS patient_dependants (
  id            SERIAL PRIMARY KEY,
  patient_id    INTEGER NOT NULL,
  name          VARCHAR(120) NOT NULL,
  relationship  VARCHAR(60)  NOT NULL,
  date_of_birth DATE,
  gender        VARCHAR(20),
  blood_group   VARCHAR(10),
  phone         VARCHAR(30),
  email         VARCHAR(120),
  notes         TEXT,
  created_at    TIMESTAMP DEFAULT NOW(),
  updated_at    TIMESTAMP DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_dep_patient ON patient_dependants(patient_id);
"""
result = subprocess.run(
    ['sudo', 'docker', 'exec', '-i', 'healthcare-postgres-1',
     'psql', '-U', 'healthcare', '-d', 'healthcaredb'],
    input=SQL, capture_output=True, text=True
)
if result.returncode == 0:
    print('OK: patient_dependants table created')
else:
    print('DB error:', result.stderr[:300])

# ─── 2. Add routes to patients.js ────────────────────────────────────────────
PATIENTS_FILE = '/opt/healthcare/services/user-service/src/routes/patients.js'
with open(PATIENTS_FILE, 'r') as f:
    src = f.read()

# Find end of file to append routes before module.exports
DEPENDANTS_ROUTES = r"""
// ── Patient Dependants (Family Members) ──────────────────────────────────────
// GET  /api/patients/:patientId/dependants
router.get('/:patientId/dependants', authMiddleware, async (req, res) => {
  const { patientId } = req.params;
  try {
    const pool = require('../config/database').pool;
    const { rows } = await pool.query(
      'SELECT * FROM patient_dependants WHERE patient_id = $1 ORDER BY id',
      [patientId]
    );
    res.json({ dependants: rows });
  } catch (err) {
    console.error('[Dependants GET]', err.message);
    res.status(500).json({ error: 'Failed to fetch dependants' });
  }
});

// POST /api/patients/:patientId/dependants
router.post('/:patientId/dependants', authMiddleware, async (req, res) => {
  const { patientId } = req.params;
  const { name, relationship, date_of_birth, gender, blood_group, phone, email, notes } = req.body;
  if (!name || !relationship) return res.status(400).json({ error: 'name and relationship are required' });
  try {
    const pool = require('../config/database').pool;
    const { rows } = await pool.query(
      `INSERT INTO patient_dependants (patient_id, name, relationship, date_of_birth, gender, blood_group, phone, email, notes)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
      [patientId, name, relationship, date_of_birth || null, gender || null, blood_group || null, phone || null, email || null, notes || null]
    );
    res.status(201).json({ dependant: rows[0] });
  } catch (err) {
    console.error('[Dependants POST]', err.message);
    res.status(500).json({ error: 'Failed to add dependant' });
  }
});

// PUT /api/patients/:patientId/dependants/:id
router.put('/:patientId/dependants/:id', authMiddleware, async (req, res) => {
  const { patientId, id } = req.params;
  const { name, relationship, date_of_birth, gender, blood_group, phone, email, notes } = req.body;
  try {
    const pool = require('../config/database').pool;
    const { rows } = await pool.query(
      `UPDATE patient_dependants
       SET name=$1, relationship=$2, date_of_birth=$3, gender=$4, blood_group=$5, phone=$6, email=$7, notes=$8, updated_at=NOW()
       WHERE id=$9 AND patient_id=$10 RETURNING *`,
      [name, relationship, date_of_birth || null, gender || null, blood_group || null, phone || null, email || null, notes || null, id, patientId]
    );
    if (!rows.length) return res.status(404).json({ error: 'Dependant not found' });
    res.json({ dependant: rows[0] });
  } catch (err) {
    console.error('[Dependants PUT]', err.message);
    res.status(500).json({ error: 'Failed to update dependant' });
  }
});

// DELETE /api/patients/:patientId/dependants/:id
router.delete('/:patientId/dependants/:id', authMiddleware, async (req, res) => {
  const { patientId, id } = req.params;
  try {
    const pool = require('../config/database').pool;
    await pool.query('DELETE FROM patient_dependants WHERE id=$1 AND patient_id=$2', [id, patientId]);
    res.json({ success: true });
  } catch (err) {
    console.error('[Dependants DELETE]', err.message);
    res.status(500).json({ error: 'Failed to delete dependant' });
  }
});
"""

if '/:patientId/dependants' in src:
    print('SKIP: dependants routes already present')
else:
    # Insert before module.exports
    if 'module.exports' in src:
        src = src.replace('module.exports', DEPENDANTS_ROUTES + '\nmodule.exports')
    else:
        src += DEPENDANTS_ROUTES
    with open(PATIENTS_FILE, 'w') as f:
        f.write(src)
    print('OK: dependants routes added to patients.js')

print('Done.')
