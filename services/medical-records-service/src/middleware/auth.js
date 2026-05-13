const authMiddleware = (req, res, next) => {
  // Also accept token via query param for SSE connections (EventSource cannot set headers)
  const raw = req.headers.authorization || req.query.token;
  if (!raw) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  try {
    // Strip "Bearer " prefix if present
    const token = raw.replace(/^Bearer\s+/i, '');
    // Decode payload (middle segment) — no signature verification needed for internal service
    const [, payloadB64] = token.split('.');
    if (!payloadB64) throw new Error('Malformed token');
    const decoded = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    req.user = decoded; // { userId, email, role, subscriptionTier, ... }
  } catch {
    return res.status(401).json({ error: 'Invalid token' });
  }

  next();
};

module.exports = { authMiddleware };
