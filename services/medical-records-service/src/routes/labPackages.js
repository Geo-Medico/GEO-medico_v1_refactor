// ─────────────────────────────────────────────────────────────────────────────
// Lab Combo Packages — named bundles of tests offered by a lab
// ─────────────────────────────────────────────────────────────────────────────
const express = require('express');
const { pool } = require('../config/database');

const router = express.Router();

// ── GET /api/lab-packages — list packages ────────────────────────────────────
router.get('/', async (req, res, next) => {
  try {
    const { labProviderId, featuredOnly } = req.query;
    const conds = ['lcp.is_active = TRUE']; const params = []; let i = 1;

    if (labProviderId) {
      // Fetch global (null) packages + this lab's own packages
      conds.push(`(lcp.lab_provider_id = $${i++} OR lcp.lab_provider_id IS NULL)`);
      params.push(parseInt(labProviderId));
    }
    if (featuredOnly === 'true') conds.push('lcp.is_featured = TRUE');

    const result = await pool.query(`
      SELECT lcp.*,
        lp.name AS lab_name,
        COALESCE(
          json_agg(
            json_build_object('id', tm.id, 'name', tm.name, 'code', tm.code, 'category', tm.category, 'cost', tm.cost)
            ORDER BY lcpt.sort_order
          ) FILTER (WHERE tm.id IS NOT NULL),
          '[]'::json
        ) AS tests,
        COALESCE(SUM(tm.cost) FILTER (WHERE tm.id IS NOT NULL), 0) AS computed_total
      FROM lab_combo_packages lcp
      LEFT JOIN providers lp         ON lp.id  = lcp.lab_provider_id
      LEFT JOIN lab_combo_package_tests lcpt ON lcpt.package_id  = lcp.id
      LEFT JOIN lab_test_master tm   ON tm.id  = lcpt.test_master_id
      WHERE ${conds.join(' AND ')}
      GROUP BY lcp.id, lp.name
      ORDER BY lcp.is_featured DESC, lcp.name
    `, params);

    res.json({ packages: result.rows });
  } catch (err) { next(err); }
});

// ── POST /api/lab-packages — create a package ────────────────────────────────
router.post('/', async (req, res, next) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { labProviderId, name, description, price, badgeText, isFeatured, testIds } = req.body;
    if (!name?.trim()) return res.status(400).json({ error: 'name is required' });
    if (!Array.isArray(testIds) || testIds.length === 0) return res.status(400).json({ error: 'testIds must be a non-empty array' });

    const pkgRes = await client.query(
      `INSERT INTO lab_combo_packages (lab_provider_id, name, description, price, badge_text, is_featured)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [labProviderId ? parseInt(labProviderId) : null, name.trim(), description || null,
       price ? parseFloat(price) : null, badgeText || null, isFeatured || false]
    );
    const pkg = pkgRes.rows[0];

    for (let idx = 0; idx < testIds.length; idx++) {
      await client.query(
        'INSERT INTO lab_combo_package_tests (package_id, test_master_id, sort_order) VALUES ($1,$2,$3)',
        [pkg.id, parseInt(testIds[idx]), idx]
      );
    }

    // If no price supplied, auto-compute from test costs
    if (!price) {
      const costRes = await client.query(
        'SELECT COALESCE(SUM(cost), 0) AS total FROM lab_test_master WHERE id = ANY($1::int[])',
        [testIds.map((id) => parseInt(id))]
      );
      const computedPrice = parseFloat(costRes.rows[0].total);
      if (computedPrice > 0) {
        await client.query('UPDATE lab_combo_packages SET price = $1 WHERE id = $2', [computedPrice, pkg.id]);
        pkg.price = computedPrice;
      }
    }

    await client.query('COMMIT');
    res.status(201).json(pkg);
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally { client.release(); }
});

// ── PUT /api/lab-packages/:id — update package ───────────────────────────────
router.put('/:id', async (req, res, next) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { name, description, price, badgeText, isFeatured, isActive, testIds } = req.body;

    const result = await client.query(
      `UPDATE lab_combo_packages
       SET name        = COALESCE($1, name),
           description = COALESCE($2, description),
           price       = COALESCE($3, price),
           badge_text  = COALESCE($4, badge_text),
           is_featured = COALESCE($5, is_featured),
           is_active   = COALESCE($6, is_active),
           updated_at  = NOW()
       WHERE id = $7 RETURNING *`,
      [name, description, price ?? null, badgeText, isFeatured, isActive, req.params.id]
    );
    if (!result.rows[0]) { await client.query('ROLLBACK'); return res.status(404).json({ error: 'Package not found' }); }

    // Replace test list if provided
    if (Array.isArray(testIds) && testIds.length > 0) {
      await client.query('DELETE FROM lab_combo_package_tests WHERE package_id = $1', [req.params.id]);
      for (let idx = 0; idx < testIds.length; idx++) {
        await client.query(
          'INSERT INTO lab_combo_package_tests (package_id, test_master_id, sort_order) VALUES ($1,$2,$3)',
          [req.params.id, parseInt(testIds[idx]), idx]
        );
      }
    }

    await client.query('COMMIT');
    res.json(result.rows[0]);
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally { client.release(); }
});

module.exports = router;
