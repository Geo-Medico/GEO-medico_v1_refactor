const jwt = require('jsonwebtoken');

// Decode and attach req.user from Bearer token.
// Tries both JWT_SECRET (main user tokens) and DEPARTMENT_JWT_SECRET (department portal tokens)
// so that department staff can call bed/discharge endpoints directly.
const decodeToken = (req) => {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : auth;
  if (!token) return null;
  if (!process.env.JWT_SECRET || !process.env.DEPARTMENT_JWT_SECRET) {
    return null;
  }
  const secrets = [
    process.env.JWT_SECRET,
    process.env.DEPARTMENT_JWT_SECRET,
  ];
  for (const secret of secrets) {
    try {
      return jwt.verify(token, secret);
    } catch (_) {}
  }
  return null;
};

const authMiddleware = (req, res, next) => {
  // Allow public GET access for provider/department listings
  if (req.method === 'GET') {
    // Still try to decode so downstream can use req.user if present
    req.user = decodeToken(req) || null;
    return next();
  }

  const user = decodeToken(req);
  if (!user) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  req.user = user;
  next();
};

module.exports = { authMiddleware };
