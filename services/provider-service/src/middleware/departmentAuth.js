const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.DEPARTMENT_JWT_SECRET || 'dept-secret';

const departmentAuth = (req, res, next) => {
  try {
    const auth = req.headers.authorization || '';
    const token = auth.replace(/Bearer\s+/i, '');
    if (!token) return res.status(401).json({ error: 'Unauthorized' });
    const payload = jwt.verify(token, JWT_SECRET);
    req.departmentAuth = payload;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
};

module.exports = { departmentAuth };
