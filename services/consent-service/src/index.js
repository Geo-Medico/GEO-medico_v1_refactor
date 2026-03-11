const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
require('dotenv').config();

const consentRoutes = require('./routes/consents');
const { initDatabase } = require('./config/database');
const { errorHandler } = require('./middleware/errorHandler');
const { authMiddleware } = require('./middleware/auth');
const { fhirMiddleware, registerFhirDiagnostics } = require('../../shared/fhirClient');

const app = express();
const PORT = process.env.PORT || 3005;

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(fhirMiddleware);
registerFhirDiagnostics(app);

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'UP', service: 'consent-service' });
});

app.use('/api/consents', authMiddleware, consentRoutes);
app.use(errorHandler);

initDatabase()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Consent Service running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Failed to initialize database:', err);
    process.exit(1);
  });

module.exports = app;
