const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
require('dotenv').config();

const analyticsRoutes = require('./routes/analytics');
const { initDatabase } = require('./config/database');
const { subscribeToEvents } = require('./subscribers/eventSubscriber');
const { errorHandler } = require('./middleware/errorHandler');
const { authMiddleware } = require('./middleware/auth');
const { fhirMiddleware, registerFhirDiagnostics } = require('../../shared/fhirClient');

const app = express();
const PORT = process.env.PORT || 3007;

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(fhirMiddleware);
registerFhirDiagnostics(app);

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'UP', service: 'analytics-service' });
});

app.use('/api/analytics', authMiddleware, analyticsRoutes);
app.use(errorHandler);

initDatabase()
  .then(() => {
    // Start subscribing to events
    subscribeToEvents();
    
    app.listen(PORT, () => {
      console.log(`Analytics Service running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Failed to initialize database:', err);
    process.exit(1);
  });

module.exports = app;
