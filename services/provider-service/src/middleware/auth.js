const axios = require('axios');

const authMiddleware = async (req, res, next) => {
  try {
    // Allow public read access for provider listings/details
    if (req.method === 'GET') {
      return next();
    }

    const token = req.headers.authorization;
    
    if (!token) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // In production, verify token with user service
    // For now, we'll do basic validation
    if (process.env.USER_SERVICE_URL) {
      try {
        const response = await axios.get(`${process.env.USER_SERVICE_URL}/api/users/verify`, {
          headers: { Authorization: token },
        });
        req.user = response.data.user;
      } catch (error) {
        return res.status(401).json({ error: 'Invalid token' });
      }
    }

    next();
  } catch (error) {
    return res.status(401).json({ error: 'Authentication failed' });
  }
};

module.exports = { authMiddleware };
