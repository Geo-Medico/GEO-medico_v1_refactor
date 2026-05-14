const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
require('dotenv').config();

const providerRoutes = require('./routes/providers');
const hprRoutes = require('./routes/hpr');
const { initDatabase, pool } = require('./config/database');
const { connectMongo } = require('./config/mongo');
const deptSpecAgent = require('./agents/deptSpecializationAgent');
const { errorHandler } = require('./middleware/errorHandler');
const { authMiddleware } = require('./middleware/auth');
const { fhirMiddleware, registerFhirDiagnostics } = require('../../shared/fhirClient');
const departmentRoutes = require('./routes/departments');
const hospitalAdminRoutes = require('./routes/hospitalAdmin');
const departmentAuthRoutes = require('./routes/departmentAuth');
const departmentDashboardRoutes = require('./routes/departmentDashboard');
const bedsRoutes = require('./routes/beds');
const hospitalBillingRoutes = require('./routes/hospitalBilling');
const { scheduleDailySnapshots, ensureIndexes } = require('./jobs/bedSnapshot');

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
app.use('/api/hpr', authMiddleware, hprRoutes);
app.use('/api/departments', departmentRoutes);
app.use('/api/hospital-admin', authMiddleware, hospitalAdminRoutes);
app.use('/api/department-auth', departmentAuthRoutes);
app.use('/api/department-dashboard', departmentDashboardRoutes);
app.use('/api/beds', bedsRoutes);
app.use('/api/hospital-billing', authMiddleware, hospitalBillingRoutes);
// dept-billing sub-routes use departmentAuth internally per-endpoint
app.use('/api/dept-billing', hospitalBillingRoutes);

// Error handling
app.use(errorHandler);

// Initialize database and start server
initDatabase()
  .then(async () => {
    // Connect to MongoDB (non-fatal if unavailable)
    try {
      await connectMongo();
      await ensureIndexes();
      scheduleDailySnapshots();
    } catch (err) {
      console.warn('[provider-service] MongoDB unavailable, bed snapshots disabled:', err.message);
    }
    app.listen(PORT, () => {
      console.log(`Provider Service running on port ${PORT}`);
    });
    // Start department-specialization auto-assignment agent
    deptSpecAgent.start(pool);
  })
  .catch((err) => {
    console.error('Failed to initialize database:', err);
    process.exit(1);
  });

module.exports = app;
