const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
require('dotenv').config();

const billingRoutes = require('./routes/billing');
const subscriptionRoutes = require('./routes/subscriptions');
const { initDatabase } = require('./config/database');
const { errorHandler } = require('./middleware/errorHandler');
const { authMiddleware } = require('./middleware/auth');
const { fhirMiddleware, registerFhirDiagnostics } = require('../../shared/fhirClient');

const app = express();
const PORT = process.env.PORT || 3006;

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(fhirMiddleware);
registerFhirDiagnostics(app);

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'UP', service: 'billing-service' });
});

app.use('/api/billing', authMiddleware, billingRoutes);
app.use('/api/subscriptions', authMiddleware, subscriptionRoutes);
app.use(errorHandler);

initDatabase()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Billing Service running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Failed to initialize database:', err);
    process.exit(1);
  });

module.exports = app;
