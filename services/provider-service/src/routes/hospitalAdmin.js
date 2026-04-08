const express = require('express');
const bcrypt = require('bcryptjs');
const { pool } = require('../config/database');
const ProviderModel = require('../models/Provider');
const DepartmentModel = require('../models/Department');
const DepartmentRolePolicy = require('../models/DepartmentRolePolicy');

const router = express.Router();

router.get('/departments', async (req, res) => {
  try {
    const { hospitalProviderId } = req.query;
    if (!hospitalProviderId) {
      return res.status(400).json({ error: 'hospitalProviderId is required' });
    }
    const departments = await DepartmentModel.getForHospital(hospitalProviderId);
    res.json(departments);
  } catch (err) {
    console.error('Error fetching hospital departments', err);
    res.status(500).json({ error: 'Failed to fetch hospital departments' });
  }
});

router.post('/departments', async (req, res) => {
  try {
    const { hospitalProviderId, departmentId, name, description, phone } = req.body;
    if (!hospitalProviderId) {
      return res.status(400).json({ error: 'hospitalProviderId is required' });
    }
    let targetDepartmentId = departmentId;
    if (!targetDepartmentId) {
      if (!name) {
        return res.status(400).json({ error: 'name is required when creating a department' });
      }
      const department = await DepartmentModel.upsert(name, description, phone);
      targetDepartmentId = department.id;
    }
    await DepartmentModel.linkHospitalDepartment(hospitalProviderId, targetDepartmentId);
    // Seed default role policy assignments for the newly linked department (non-fatal)
    try { await DepartmentRolePolicy.seedDefaults(hospitalProviderId, targetDepartmentId); } catch (e) { console.warn('Role policy seed failed (non-fatal):', e.message); }
    const departments = await DepartmentModel.getForHospital(hospitalProviderId);
    res.status(201).json(departments);
  } catch (err) {
    console.error('Error adding hospital department', err);
    res.status(500).json({ error: 'Failed to add department' });
  }
});

/**
 * PUT /api/hospital-admin/departments/:departmentId
 * Rename the department and/or reset all department_users passwords for it.
 * Body: { hospitalProviderId, name?, newPassword? }
 */
router.put('/departments/:departmentId', async (req, res) => {
  try {
    const { departmentId } = req.params;
    const { hospitalProviderId, name, newPassword } = req.body;
    if (!hospitalProviderId) {
      return res.status(400).json({ error: 'hospitalProviderId is required' });
    }

    // Confirm this hospital actually owns the department
    const linkCheck = await pool.query(
      `SELECT 1 FROM hospital_departments WHERE hospital_provider_id = $1 AND department_id = $2`,
      [hospitalProviderId, departmentId]
    );
    if (!linkCheck.rows[0]) {
      return res.status(403).json({ error: 'Access denied: department not linked to this hospital' });
    }

    // Rename
    if (name && name.trim()) {
      await pool.query(
        `UPDATE departments SET name = $1 WHERE id = $2`,
        [name.trim(), departmentId]
      );
    }

    // Reset password for all department_users in this department
    if (newPassword && newPassword.length >= 6) {
      const hash = await bcrypt.hash(newPassword, 10);
      await pool.query(
        `UPDATE department_users SET password_hash = $1, updated_at = NOW() WHERE department_id = $2`,
        [hash, departmentId]
      );
    }

    const departments = await DepartmentModel.getForHospital(hospitalProviderId);
    res.json({ message: 'Department updated', departments });
  } catch (err) {
    console.error('Error updating department', err);
    res.status(500).json({ error: 'Failed to update department' });
  }
});

router.delete('/departments/:departmentId', async (req, res) => {
  try {
    const { hospitalProviderId } = req.query;
    const { departmentId } = req.params;
    if (!hospitalProviderId) {
      return res.status(400).json({ error: 'hospitalProviderId is required' });
    }
    await DepartmentModel.unlinkHospitalDepartment(hospitalProviderId, departmentId);
    const departments = await DepartmentModel.getForHospital(hospitalProviderId);
    res.json(departments);
  } catch (err) {
    console.error('Error removing hospital department', err);
    res.status(500).json({ error: 'Failed to remove department' });
  }
});

router.get('/providers', async (req, res) => {
  try {
    const { hospitalProviderId } = req.query;
    if (!hospitalProviderId) {
      return res.status(400).json({ error: 'hospitalProviderId is required' });
    }
    const providers = await ProviderModel.list({ hospitalId: hospitalProviderId });
    res.json(providers);
  } catch (err) {
    console.error('Error fetching hospital providers', err);
    res.status(500).json({ error: 'Failed to fetch providers' });
  }
});

router.post('/providers', async (req, res) => {
  try {
    const { hospitalProviderId, name, type, email, phone, departmentId } = req.body;
    if (!hospitalProviderId) {
      return res.status(400).json({ error: 'hospitalProviderId is required' });
    }
    if (!name || !type) {
      return res.status(400).json({ error: 'name and type are required' });
    }
    const provider = await ProviderModel.create({
      name,
      type,
      email,
      phone,
      hospitalId: hospitalProviderId,
      departmentId: departmentId || null,
    });
    res.status(201).json(provider);
  } catch (err) {
    console.error('Error creating hospital provider', err);
    res.status(500).json({ error: 'Failed to create provider' });
  }
});

router.put('/providers/:id', async (req, res) => {
  try {
    const { hospitalProviderId, name, type, email, phone, departmentId } = req.body;
    const { id } = req.params;
    if (!hospitalProviderId) {
      return res.status(400).json({ error: 'hospitalProviderId is required' });
    }
    const updated = await ProviderModel.update(id, {
      name,
      type,
      email,
      phone,
      hospitalId: hospitalProviderId,
      departmentId: departmentId || null,
    });
    if (!updated) {
      return res.status(404).json({ error: 'Provider not found' });
    }
    res.json(updated);
  } catch (err) {
    console.error('Error updating hospital provider', err);
    res.status(500).json({ error: 'Failed to update provider' });
  }
});

router.delete('/providers/:id', async (req, res) => {
  try {
    const { hospitalProviderId } = req.query;
    const { id } = req.params;
    if (!hospitalProviderId) {
      return res.status(400).json({ error: 'hospitalProviderId is required' });
    }
    await ProviderModel.remove(id);
    res.status(204).end();
  } catch (err) {
    console.error('Error deleting hospital provider', err);
    res.status(500).json({ error: 'Failed to delete provider' });
  }
});

// ─── Department User Management ──────────────────────────────────────────────

// GET /api/hospital-admin/departments/:departmentId/users
// List all portal users for this department (admin view — passwords excluded)
router.get('/departments/:departmentId/users', async (req, res) => {
  try {
    const { hospitalProviderId } = req.query;
    const { departmentId } = req.params;
    if (!hospitalProviderId) return res.status(400).json({ error: 'hospitalProviderId is required' });
    const link = await pool.query(
      `SELECT 1 FROM hospital_departments WHERE hospital_provider_id = $1 AND department_id = $2`,
      [hospitalProviderId, departmentId]
    );
    if (!link.rows[0]) return res.status(403).json({ error: 'Access denied' });
    const result = await pool.query(
      `SELECT id, email, name, role, is_active, created_at FROM department_users WHERE department_id = $1 ORDER BY id`,
      [departmentId]
    );
    res.json({ users: result.rows });
  } catch (err) {
    console.error('Error fetching dept users', err);
    res.status(500).json({ error: 'Failed to fetch department users' });
  }
});

// PATCH /api/hospital-admin/departments/:departmentId/users/:userId
// Update a specific dept user's email and/or password
router.patch('/departments/:departmentId/users/:userId', async (req, res) => {
  try {
    const { hospitalProviderId, newEmail, newPassword } = req.body;
    const { departmentId, userId } = req.params;
    if (!hospitalProviderId) return res.status(400).json({ error: 'hospitalProviderId is required' });

    const link = await pool.query(
      `SELECT 1 FROM hospital_departments WHERE hospital_provider_id = $1 AND department_id = $2`,
      [hospitalProviderId, departmentId]
    );
    if (!link.rows[0]) return res.status(403).json({ error: 'Access denied' });

    const userRow = await pool.query(
      `SELECT id FROM department_users WHERE id = $1 AND department_id = $2`,
      [userId, departmentId]
    );
    if (!userRow.rows[0]) return res.status(404).json({ error: 'User not found' });

    if (!newEmail && !newPassword) {
      return res.status(400).json({ error: 'Provide newEmail and/or newPassword.' });
    }
    if (newEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail)) {
      return res.status(400).json({ error: 'Invalid email address.' });
    }
    if (newPassword && newPassword.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }

    // Check email uniqueness within the department
    if (newEmail) {
      const dup = await pool.query(
        `SELECT id FROM department_users WHERE email = $1 AND department_id = $2 AND id <> $3`,
        [newEmail.toLowerCase(), departmentId, userId]
      );
      if (dup.rows[0]) return res.status(409).json({ error: 'That email is already used by another user in this department.' });
    }

    const setClauses = [];
    const values = [];
    let idx = 1;
    if (newEmail)    { setClauses.push(`email = $${idx++}`);         values.push(newEmail.toLowerCase()); }
    if (newPassword) { setClauses.push(`password_hash = $${idx++}`); values.push(await bcrypt.hash(newPassword, 10)); }
    setClauses.push(`updated_at = NOW()`);
    values.push(userId);

    const updated = await pool.query(
      `UPDATE department_users SET ${setClauses.join(', ')} WHERE id = $${idx} RETURNING id, email, name, role, is_active`,
      values
    );
    res.json({ user: updated.rows[0] });
  } catch (err) {
    console.error('Error updating dept user', err);
    res.status(500).json({ error: 'Failed to update department user' });
  }
});

// ─── Role Policy Assignments ─────────────────────────────────────────────────

// GET all 11 role rows for a department
router.get('/departments/:deptId/role-policies', async (req, res) => {
  try {
    const { hospitalProviderId } = req.query;
    const { deptId } = req.params;
    if (!hospitalProviderId) return res.status(400).json({ error: 'hospitalProviderId is required' });
    const policies = await DepartmentRolePolicy.getForDepartment(hospitalProviderId, deptId);
    res.json({ policies });
  } catch (err) {
    console.error('Error fetching role policies', err);
    res.status(500).json({ error: 'Failed to fetch role policies' });
  }
});

// PUT update a single role's permissions
router.put('/departments/:deptId/role-policies/:role', async (req, res) => {
  try {
    const { hospitalProviderId, ...permissions } = req.body;
    const { deptId, role } = req.params;
    if (!hospitalProviderId) return res.status(400).json({ error: 'hospitalProviderId is required' });
    const updated = await DepartmentRolePolicy.upsertRole(
      hospitalProviderId, deptId, decodeURIComponent(role), permissions
    );
    res.json({ policy: updated });
  } catch (err) {
    console.error('Error updating role policy', err);
    res.status(500).json({ error: 'Failed to update role policy' });
  }
});

module.exports = router;
