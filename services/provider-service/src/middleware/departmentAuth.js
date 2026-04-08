const jwt = require('jsonwebtoken');

if (!process.env.DEPARTMENT_JWT_SECRET) {
  throw new Error('DEPARTMENT_JWT_SECRET environment variable is required');
}
const JWT_SECRET = process.env.DEPARTMENT_JWT_SECRET;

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
