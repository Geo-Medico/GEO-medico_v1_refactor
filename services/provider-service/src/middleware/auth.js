const jwt = require('jsonwebtoken');

// Decode and attach req.user from Bearer token (shared JWT_SECRET with user-service)
const decodeToken = (req) => {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : auth;
  if (!token) return null;
  try {
    return jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
  } catch {
    return null;
  }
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
