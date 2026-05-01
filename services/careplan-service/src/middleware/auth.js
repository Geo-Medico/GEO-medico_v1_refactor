const jwt = require('jsonwebtoken');

const authMiddleware = (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ error: 'Authentication required' });
    try {
      req.user = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
      req.user = jwt.verify(token, process.env.DEPARTMENT_JWT_SECRET || 'dept-secret');
    }
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
};

const roleMiddleware = (...allowedRoles) => (req, res, next) => {
  if (req.user?.role === 'superadmin') return next();
  if (!req.user || !allowedRoles.includes(req.user.role))
    return res.status(403).json({ error: 'Access denied' });
  next();
};

module.exports = { authMiddleware, roleMiddleware };
