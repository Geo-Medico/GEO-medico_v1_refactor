const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
require('dotenv').config();

const userRoutes = require('./routes/users');
const authRoutes = require('./routes/auth');
const patientRoutes = require('./routes/patients');
const geoAdminRoutes = require('./routes/geoAdmin');
const nurseRoutes         = require('./routes/nurses');
const virtualCareRoutes   = require('./routes/virtualCare');
const carePlansRoutes     = require('./routes/carePlans');
const demoRequestsRoutes  = require('./routes/demoRequests');
const notificationsRoutes = require('./routes/notifications');
const messagesRoutes      = require('./routes/messages');
const syncAgentRoutes     = require('./routes/syncAgent');
const abhaRoutes          = require('./routes/abha');
const { initDatabase } = require('./config/database');
const { connectMongo } = require('./config/mongo');
const { errorHandler } = require('./middleware/errorHandler');
const { fhirMiddleware, registerFhirDiagnostics } = require('../../shared/fhirClient');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(fhirMiddleware);
registerFhirDiagnostics(app);

// Root endpoint
app.get('/', (req, res) => {
  res.status(200).json({ 
    service: 'User Service',
    version: '1.0.0',
    status: 'running',
    endpoints: {
      health: 'GET /health',
      auth: {
        register: 'POST /api/auth/register',
        login: 'POST /api/auth/login'
      },
      users: 'GET /api/users'
    }
  });
});

// Health check
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'UP', service: 'user-service' });
});

// Routes
app.use('/api/users', userRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/patients', patientRoutes);
app.use('/api/geo-admin', geoAdminRoutes);
app.use('/api/nurses',        nurseRoutes);
app.use('/api/virtual-care',  virtualCareRoutes);
app.use('/api/care-plans',    carePlansRoutes);
app.use('/api/demo-requests', demoRequestsRoutes);
app.use('/api/notifications', notificationsRoutes);
app.use('/api/messages',      messagesRoutes);
app.use('/api/sync',          syncAgentRoutes);
app.use('/api/abha',          abhaRoutes);

// Error handling
app.use(errorHandler);

// Initialize databases and start server
Promise.all([initDatabase(), connectMongo()])
  .then(() => {
    app.listen(PORT, () => {
      console.log(`User Service running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Failed to initialize database:', err);
    process.exit(1);
  });

module.exports = app;
