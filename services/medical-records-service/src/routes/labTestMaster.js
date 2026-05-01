// ─────────────────────────────────────────────────────────────────────────────
// Lab Test Master — catalogue of all available tests with reference ranges
// ─────────────────────────────────────────────────────────────────────────────
const express = require('express');
const { pool } = require('../config/database');

const router = express.Router();

// ── GET /api/lab-test-master — full catalogue ────────────────────────────────
router.get('/', async (req, res, next) => {
  try {
    const { category, requiresPrescription, search, activeOnly = 'true' } = req.query;
    const conds = []; const params = []; let i = 1;

    if (activeOnly === 'true') conds.push('is_active = TRUE');
    if (category) { conds.push(`category = $${i++}`); params.push(category); }
    if (requiresPrescription !== undefined) {
      conds.push(`requires_prescription = $${i++}`);
      params.push(requiresPrescription === 'true');
    }
    if (search) {
      conds.push(`(LOWER(name) LIKE $${i} OR LOWER(code) LIKE $${i})`);
      params.push(`%${search.toLowerCase()}%`); i++;
    }

    const where = conds.length ? `WHERE ${conds.join(' AND ')}` : '';
    const result = await pool.query(
      `SELECT * FROM lab_test_master ${where} ORDER BY category NULLS LAST, name`,
      params
    );

    // Also send distinct categories for filter dropdowns
    const cats = await pool.query(
      `SELECT DISTINCT category FROM lab_test_master WHERE is_active = TRUE AND category IS NOT NULL ORDER BY category`
    );

    res.json({ tests: result.rows, categories: cats.rows.map(r => r.category) });
  } catch (err) { next(err); }
});

// ── POST /api/lab-test-master — add test to catalogue ───────────────────────
router.post('/', async (req, res, next) => {
  try {
    const { name, code, category, requiresPrescription, defaultUnit, defaultRangeLow, defaultRangeHigh, defaultRefText, turnaroundHours, cost, typeFields } = req.body;
    if (!name?.trim() || !code?.trim()) return res.status(400).json({ error: 'name and code are required' });

    const result = await pool.query(
      `INSERT INTO lab_test_master
         (name, code, category, requires_prescription, default_unit, default_range_low,
          default_range_high, default_ref_text, turnaround_hours, cost, type_fields)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
      [name.trim(), code.trim().toUpperCase(), category || null, requiresPrescription !== false,
       defaultUnit || null, defaultRangeLow ?? null, defaultRangeHigh ?? null,
       defaultRefText || null, turnaroundHours || 24,
       cost != null && cost !== '' ? parseFloat(cost) : null,
       typeFields && typeof typeFields === 'object' ? JSON.stringify(typeFields) : '{}']
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'Test code already exists' });
    next(err);
  }
});

// ── PUT /api/lab-test-master/:id — update test ───────────────────────────────
router.put('/:id', async (req, res, next) => {
  try {
    const { name, category, requiresPrescription, defaultUnit, defaultRangeLow, defaultRangeHigh, defaultRefText, turnaroundHours, isActive, cost, typeFields } = req.body;
    const result = await pool.query(
      `UPDATE lab_test_master
       SET name             = COALESCE($1, name),
           category         = COALESCE($2, category),
           requires_prescription = COALESCE($3, requires_prescription),
           default_unit     = COALESCE($4, default_unit),
           default_range_low  = COALESCE($5, default_range_low),
           default_range_high = COALESCE($6, default_range_high),
           default_ref_text = COALESCE($7, default_ref_text),
           turnaround_hours = COALESCE($8, turnaround_hours),
           is_active        = COALESCE($9, is_active),
           cost             = $10,
           type_fields      = COALESCE($11, type_fields),
           updated_at       = NOW()
       WHERE id = $12 RETURNING *`,
      [name, category, requiresPrescription, defaultUnit, defaultRangeLow ?? null, defaultRangeHigh ?? null,
       defaultRefText, turnaroundHours, isActive,
       cost != null && cost !== '' ? parseFloat(cost) : null,
       typeFields && typeof typeFields === 'object' ? JSON.stringify(typeFields) : null,
       req.params.id]
    );
    if (!result.rows[0]) return res.status(404).json({ error: 'Test not found' });
    res.json(result.rows[0]);
  } catch (err) { next(err); }
});

module.exports = router;
