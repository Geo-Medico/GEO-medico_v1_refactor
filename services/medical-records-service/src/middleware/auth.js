const authMiddleware = (req, res, next) => {
  // Also accept token via query param for SSE connections (EventSource cannot set headers)
  const token = req.headers.authorization || req.query.token;
  if (!token) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  next();
};

module.exports = { authMiddleware };
