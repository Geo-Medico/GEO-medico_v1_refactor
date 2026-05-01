const express = require('express');
const jwt = require('jsonwebtoken');
const DepartmentUserModel = require('../models/DepartmentUser');

const router = express.Router();
const JWT_SECRET = process.env.DEPARTMENT_JWT_SECRET || 'dept-secret';

router.post('/register', async (req, res) => {
  try {
    const { departmentId, email, password, name } = req.body;
    if (!departmentId || !email || !password) {
      return res.status(400).json({ error: 'departmentId, email, and password are required' });
    }
    const existing = await DepartmentUserModel.findByEmailAndDept(email, departmentId);
    if (existing) {
      return res.status(409).json({ error: 'Email already registered for this department' });
    }
    const user = await DepartmentUserModel.create({ departmentId, email, password, name });
    const token = jwt.sign({ departmentId, userId: user.id, role: user.role }, JWT_SECRET, { expiresIn: '12h' });
    res.status(201).json({ token, user: { id: user.id, departmentId: user.department_id, email: user.email, name: user.name, role: user.role } });
  } catch (err) {
    console.error('Department register failed', err);
    res.status(500).json({ error: 'Registration failed' });
  }
});

const toSlug = (name) => (name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

router.post('/login', async (req, res) => {
  try {
    const { departmentId, email, password, departmentSlug } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'email and password are required' });
    }

    // 1. Try exact department_id match first (DepartmentAccess.jsx dropdown flow)
    let user = departmentId ? await DepartmentUserModel.findByEmailAndDept(email, departmentId) : null;

    // 2. Fallback: if slug provided (DepartmentLogin.jsx URL flow) AND no explicit departmentId
    //    was given, search across all of this email's department accounts and pick the one
    //    whose dept name slug matches.
    //    IMPORTANT: do NOT fallback when departmentId was explicitly provided — a slug-matched
    //    dept may be a completely different department (stale duplicate slug) and would issue
    //    a JWT with the wrong departmentId silently.
    if (!user && departmentSlug && !departmentId) {
      const allForEmail = await DepartmentUserModel.findAllByEmail(email);
      user = allForEmail.find((u) => toSlug(u.dept_name) === departmentSlug) || null;
    }

    if (!user) {
      return res.status(401).json({ error: `No account found for ${email} in this department. Please register first via the Department Access page.` });
    }
    const ok = await DepartmentUserModel.validatePassword(user, password);
    if (!ok) {
      return res.status(401).json({ error: 'Incorrect password.' });
    }
    const resolvedDeptId = user.department_id;
    const token = jwt.sign({ departmentId: resolvedDeptId, userId: user.id, role: user.role }, JWT_SECRET, { expiresIn: '12h' });
    res.json({ token, user: { id: user.id, departmentId: resolvedDeptId, email: user.email, name: user.name, role: user.role } });
  } catch (err) {
    console.error('Department login failed', err);
    res.status(500).json({ error: 'Login failed' });
  }
});

router.get('/me', (req, res) => {
  try {
    const auth = req.headers.authorization || '';
    const token = auth.replace(/Bearer\s+/i, '');
    if (!token) return res.status(401).json({ error: 'Unauthorized' });
    const payload = jwt.verify(token, JWT_SECRET);
    res.json({ user: payload });
  } catch (err) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
});

module.exports = router;
