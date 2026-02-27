const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const { createProxyMiddleware } = require('http-proxy-middleware');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const app = express();
const PORT = process.env.API_GATEWAY_PORT || 8088;

// Middleware
app.use(helmet());
app.use(cors());
app.use(morgan('combined'));
app.use(express.json({ limit: '10mb' }));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.',
});

app.use('/api/', limiter);

// Health check
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'UP', service: 'api-gateway' });
});

// Resolve service targets with sane defaults
const services = {
  auth: process.env.USER_SERVICE_URL || 'http://localhost:3001',
  user: process.env.USER_SERVICE_URL || 'http://localhost:3001',
  provider: process.env.PROVIDER_SERVICE_URL || 'http://localhost:3002',
  appointment: process.env.APPOINTMENT_SERVICE_URL || 'http://localhost:3003',
  medicalRecords: process.env.MEDICAL_RECORDS_SERVICE_URL || 'http://localhost:3004',
  consent: process.env.CONSENT_SERVICE_URL || 'http://localhost:3005',
  billing: process.env.BILLING_SERVICE_URL || 'http://localhost:3006',
  analytics: process.env.ANALYTICS_SERVICE_URL || 'http://localhost:3007',
};

// Proxy configuration
const proxyOptions = {
  changeOrigin: true,
  onError: (err, req, res) => {
    console.error('Proxy error:', err);
    res.status(503).json({
      error: 'Service temporarily unavailable',
      message: 'The requested service is not responding. Please try again later.',
    });
  },
  onProxyReq: (proxyReq, req, res) => {
    // Forward authentication headers
    if (req.headers.authorization) {
      proxyReq.setHeader('Authorization', req.headers.authorization);
    }
  },
};

// Service routes
app.use(
  '/api/auth',
  createProxyMiddleware({
    target: services.auth,
    pathRewrite: { '^/api/auth': '/api/auth' },
    ...proxyOptions,
  })
);

app.use(
  '/api/users',
  createProxyMiddleware({
    target: services.user,
    pathRewrite: { '^/api/users': '/api/users' },
    ...proxyOptions,
  })
);

app.use(
  '/api/providers',
  createProxyMiddleware({
    target: services.provider,
    pathRewrite: { '^/api/providers': '/api/providers' },
    ...proxyOptions,
  })
);

app.use(
  '/api/hospital-admin',
  createProxyMiddleware({
    target: services.provider,
    pathRewrite: { '^/api/hospital-admin': '/api/hospital-admin' },
    ...proxyOptions,
  })
);

app.use(
  '/api/departments',
  createProxyMiddleware({
    target: services.provider,
    pathRewrite: { '^/api/departments': '/api/departments' },
    ...proxyOptions,
  })
);

app.use(
  '/api/appointments',
  createProxyMiddleware({
    target: services.appointment,
    pathRewrite: { '^/api/appointments': '/api/appointments' },
    ...proxyOptions,
  })
);

app.use(
  '/api/voice-symptoms',
  createProxyMiddleware({
    target: services.appointment,
    pathRewrite: { '^/api/voice-symptoms': '/api/voice-symptoms' },
    ...proxyOptions,
  })
);

app.use(
  '/api/medical-records',
  createProxyMiddleware({
    target: services.medicalRecords,
    pathRewrite: { '^/api/medical-records': '/api/records' },
    ...proxyOptions,
  })
);

// Medical records sub-resources
app.use(
  '/api/prescriptions',
  createProxyMiddleware({
    target: services.medicalRecords,
    pathRewrite: { '^/api/prescriptions': '/api/prescriptions' },
    ...proxyOptions,
  })
);

app.use(
  '/api/labs',
  createProxyMiddleware({
    target: services.medicalRecords,
    pathRewrite: { '^/api/labs': '/api/labs' },
    ...proxyOptions,
  })
);

app.use(
  '/api/vitals',
  createProxyMiddleware({
    target: services.medicalRecords,
    pathRewrite: { '^/api/vitals': '/api/vitals' },
    ...proxyOptions,
  })
);

app.use(
  '/api/consents',
  createProxyMiddleware({
    target: services.consent,
    pathRewrite: { '^/api/consents': '/api/consents' },
    ...proxyOptions,
  })
);

app.use(
  '/api/billing',
  createProxyMiddleware({
    target: services.billing,
    pathRewrite: { '^/api/billing': '/api/billing' },
    ...proxyOptions,
  })
);

app.use(
  '/api/subscriptions',
  createProxyMiddleware({
    target: services.billing,
    pathRewrite: { '^/api/subscriptions': '/api/subscriptions' },
    ...proxyOptions,
  })
);

app.use(
  '/api/analytics',
  createProxyMiddleware({
    target: services.analytics,
    pathRewrite: { '^/api/analytics': '/api/analytics' },
    ...proxyOptions,
  })
);

// Lightweight API library endpoint
app.get('/api/docs', (req, res) => {
  res.json({
    name: 'Healthcare Platform API Gateway',
    baseUrl: '/api',
    auth: {
      login: { method: 'POST', path: '/api/auth/login' },
      register: { method: 'POST', path: '/api/auth/register' },
    },
    services: {
      users: { base: '/api/users' },
      providers: { base: '/api/providers' },
      appointments: { base: '/api/appointments' },
      medicalRecords: {
        base: '/api/medical-records',
        createRecord: { method: 'POST', path: '/api/medical-records/records' },
      },
      consents: { base: '/api/consents' },
      billing: { base: '/api/billing' },
      analytics: { base: '/api/analytics' },
    },
    notes: [
      'All endpoints expect Authorization: Bearer <JWT> when protected.',
      'Base URL defaults to http://localhost:8088 unless overridden by API_GATEWAY_PORT.',
    ],
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    error: 'Not Found',
    message: 'The requested endpoint does not exist',
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('Gateway error:', err);
  res.status(err.status || 500).json({
    error: 'Internal Server Error',
    message: err.message || 'An unexpected error occurred',
  });
});

app.listen(PORT, () => {
  console.log(`API Gateway running on port ${PORT}`);
  console.log('Service endpoints:');
  console.log(`  User Service: ${services.user}`);
  console.log(`  Provider Service: ${services.provider}`);
  console.log(`  Appointment Service: ${services.appointment}`);
  console.log(`  Medical Records Service: ${services.medicalRecords}`);
  console.log(`  Consent Service: ${services.consent}`);
  console.log(`  Billing Service: ${services.billing}`);
  console.log(`  Analytics Service: ${services.analytics}`);
});

module.exports = app;
