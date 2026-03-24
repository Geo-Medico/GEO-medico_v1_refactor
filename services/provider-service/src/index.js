const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
require('dotenv').config();

const providerRoutes = require('./routes/providers');
const { initDatabase } = require('./config/database');
const { errorHandler } = require('./middleware/errorHandler');
const { authMiddleware } = require('./middleware/auth');
const { fhirMiddleware, registerFhirDiagnostics } = require('../../shared/fhirClient');
const departmentRoutes = require('./routes/departments');
const hospitalAdminRoutes = require('./routes/hospitalAdmin');
const departmentAuthRoutes = require('./routes/departmentAuth');
const departmentDashboardRoutes = require('./routes/departmentDashboard');
const bedsRoutes = require('./routes/beds');

const app = express();
const PORT = process.env.PORT || 3002;

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(fhirMiddleware);
registerFhirDiagnostics(app);

// Health check
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'UP', service: 'provider-service' });
});

// Routes
app.use('/api/providers', authMiddleware, providerRoutes);
app.use('/api/departments', departmentRoutes);
app.use('/api/hospital-admin', authMiddleware, hospitalAdminRoutes);
app.use('/api/department-auth', departmentAuthRoutes);
app.use('/api/department-dashboard', departmentDashboardRoutes);
app.use('/api/beds', bedsRoutes);

// Error handling
app.use(errorHandler);

// Initialize database and start server
initDatabase()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Provider Service running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Failed to initialize database:', err);
    process.exit(1);
  });

module.exports = app;
