const jwt = require('jsonwebtoken');

const jwtSecret = () =>
  process.env.AMBULANCE_JWT_SECRET || process.env.JWT_SECRET || 'ambulance-jwt-secret';

const authMiddleware = (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ error: 'Authentication required' });
    req.staff = jwt.verify(token, jwtSecret());
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
};

const roleMiddleware = (...allowedRoles) => (req, res, next) => {
  if (!req.staff || !allowedRoles.includes(req.staff.role)) {
    return res.status(403).json({ error: 'Access denied' });
  }
  next();
};

module.exports = { authMiddleware, roleMiddleware };
