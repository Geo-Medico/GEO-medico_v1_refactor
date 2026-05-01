const jwt = require('jsonwebtoken');

// Decode and attach req.user from Bearer token.
// Tries JWT_SECRET (main user tokens), DEPARTMENT_JWT_SECRET (department portal tokens),
// and known fallbacks so the service works even if an env var is left empty.
const FALLBACK_SECRETS = [
  'your-secret-key-change-in-production', // matches user-service JWT_SECRET
  'healthcare-jwt-secret-key-10752',       // legacy fallback
];

const decodeToken = (req) => {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : auth;
  if (!token) return null;

  // Collect all non-empty secrets (env vars may be blank if compose .env is missing)
  const secrets = [
    process.env.JWT_SECRET,
    process.env.DEPARTMENT_JWT_SECRET,
    ...FALLBACK_SECRETS,
  ].filter(Boolean);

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
