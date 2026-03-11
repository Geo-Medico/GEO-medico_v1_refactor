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
    const existing = await DepartmentUserModel.findByEmail(email);
    if (existing) {
      return res.status(409).json({ error: 'Email already registered' });
    }
    const user = await DepartmentUserModel.create({ departmentId, email, password, name });
    const token = jwt.sign({ departmentId, userId: user.id, role: user.role }, JWT_SECRET, { expiresIn: '12h' });
    res.status(201).json({ token, user: { id: user.id, departmentId: user.department_id, email: user.email, name: user.name, role: user.role } });
  } catch (err) {
    console.error('Department register failed', err);
    res.status(500).json({ error: 'Registration failed' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { departmentId, email, password } = req.body;
    if (!departmentId || !email || !password) {
      return res.status(400).json({ error: 'departmentId, email, and password are required' });
    }
    const user = await DepartmentUserModel.findByEmail(email);
    if (!user) {
      return res.status(401).json({ error: `No account found for ${email}. Please register first via the Department Access page.` });
    }
    if (String(user.department_id) !== String(departmentId)) {
      return res.status(401).json({ error: `This account is not registered for Department ID ${departmentId}.` });
    }
    const ok = await DepartmentUserModel.validatePassword(user, password);
    if (!ok) {
      return res.status(401).json({ error: 'Incorrect password.' });
    }
    const token = jwt.sign({ departmentId, userId: user.id, role: user.role }, JWT_SECRET, { expiresIn: '12h' });
    res.json({ token, user: { id: user.id, departmentId: user.department_id, email: user.email, name: user.name, role: user.role } });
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
