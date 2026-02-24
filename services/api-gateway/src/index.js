require('dotenv').config();
const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');
const cors = require('cors');
const morgan = require('morgan');
const swaggerUi = require('swagger-ui-express');
const swaggerJsdoc = require('swagger-jsdoc');

const app = express();
const PORT = process.env.API_GATEWAY_PORT || 8088;

// Middleware
app.use(cors());
app.use(morgan('dev'));
app.use(express.json());

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'UP', service: 'api-gateway' });
});

// Service routes configuration
const services = {
  auth: 'http://localhost:3001',
  user: 'http://localhost:3001',
  provider: 'http://localhost:3002',
  appointment: 'http://localhost:3003',
  'medical-records': 'http://localhost:3004',
  consent: 'http://localhost:3005',
  billing: 'http://localhost:3006',
  analytics: 'http://localhost:3007',
};

// Swagger / OpenAPI setup
const swaggerSpec = swaggerJsdoc({
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Healthcare Platform API Gateway',
      version: '1.0.0',
      description: 'Gateway endpoints proxied to backend services.',
    },
    servers: [
      {
        url: `http://localhost:${PORT}`,
        description: 'Local gateway',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Authorize with JWT obtained from /api/auth/login',
        },
      },
      examples: {
        authLoginCurl: {
          summary: 'curl login',
          value: 'curl -X POST "http://localhost:8088/api/auth/login" -H "Content-Type: application/json" -d "{\"email\":\"user@example.com\",\"password\":\"secret\"}"',
        },
        createRecordCurl: {
          summary: 'curl create record',
          value: 'curl -X POST "http://localhost:8088/api/medical-records/records" -H "Authorization: Bearer <TOKEN>" -H "Content-Type: application/json" -d "{\"patientId\":1,\"providerId\":1,\"recordType\":\"visit\",\"title\":\"Test\",\"description\":\"check\"}"',
        },
      },
    },
    security: [{ bearerAuth: [] }],
    paths: {
      '/health': {
        get: {
          summary: 'Gateway health check',
          responses: {
            200: { description: 'Gateway is up' },
          },
        },
      },
      '/api/auth/login': {
        post: {
          summary: 'Authenticate user and get JWT',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    email: { type: 'string', example: 'user@example.com' },
                    password: { type: 'string', example: 'secret' },
                  },
                  required: ['email', 'password'],
                },
              },
            },
          },
          responses: {
            200: {
              description: 'JWT returned on success',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: { token: { type: 'string' } },
                  },
                },
              },
            },
            401: { description: 'Invalid credentials' },
          },
          description: 'Example curl: see components.examples.authLoginCurl',
        },
      },
      '/api/providers': {
        get: {
          summary: 'List providers',
          security: [],
          responses: {
            200: { description: 'Provider list' },
          },
        },
      },
      '/api/appointments': {
        get: {
          summary: 'List appointments',
          security: [{ bearerAuth: [] }],
          responses: {
            200: { description: 'Appointments list' },
            401: { description: 'Unauthorized' },
          },
        },
      },
      '/api/medical-records/records': {
        post: {
          summary: 'Create medical record',
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    patientId: { type: 'integer', example: 1 },
                    providerId: { type: 'integer', example: 1 },
                    recordType: { type: 'string', example: 'visit' },
                    title: { type: 'string', example: 'Annual Checkup' },
                    description: { type: 'string', example: 'Vitals and notes' },
                  },
                  required: ['patientId', 'providerId', 'recordType', 'title', 'description'],
                },
                examples: {
                  curl: { $ref: '#/components/examples/createRecordCurl' },
                },
              },
            },
          },
          responses: {
            201: { description: 'Record created' },
            401: { description: 'Unauthorized' },
            503: { description: 'Service unavailable' },
          },
        },
      },
      '/api/billing': {
        get: {
          summary: 'Billing service proxy',
          security: [{ bearerAuth: [] }],
          responses: { 200: { description: 'Billing proxy' }, 401: { description: 'Unauthorized' } },
        },
      },
    },
  },
  apis: [],
});

// Create proxy middleware with error handling
const createProxy = (target, pathRewrite = {}) => {
  return createProxyMiddleware({
    target,
    changeOrigin: true,
    pathRewrite,
    onError: (err, req, res) => {
      console.error(`Proxy error for ${target}:`, err.message);
      res.status(503).json({
        error: 'Service temporarily unavailable',
        message: 'The requested service is not responding. Please try again later.',
      });
    },
    onProxyReq: (proxyReq, req) => {
      console.log(`Proxying ${req.method} ${req.path} -> ${target}${req.path}`);

      // Forward JSON bodies when express.json() has already parsed them
      if (req.body && Object.keys(req.body).length) {
        const bodyData = JSON.stringify(req.body);
        proxyReq.setHeader('Content-Type', 'application/json');
        proxyReq.setHeader('Content-Length', Buffer.byteLength(bodyData));
        proxyReq.write(bodyData);
      }
    },
  });
};

// Setup routes for each service
app.use('/api/auth', createProxy(services.auth));
app.use('/api/users', createProxy(services.user));
app.use('/api/providers', createProxy(services.provider));
app.use('/api/departments', createProxy(services.provider));
app.use('/api/appointments', createProxy(services.appointment));
app.use(
  '/api/medical-records',
  createProxy(services['medical-records'], { '^/api/medical-records': '/api/records' })
);
app.use(
  '/api/prescriptions',
  createProxy(services['medical-records'], { '^/api/prescriptions': '/api/prescriptions' })
);
app.use('/api/labs', createProxy(services['medical-records'], { '^/api/labs': '/api/labs' }));
app.use('/api/vitals', createProxy(services['medical-records'], { '^/api/vitals': '/api/vitals' }));
app.use('/api/consents', createProxy(services.consent));
app.use('/api/billing', createProxy(services.billing));
app.use('/api/analytics', createProxy(services.analytics));

// Swagger UI
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, { explorer: true }));

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    name: 'Healthcare Platform API Gateway',
    version: '1.0.0',
    services: Object.keys(services),
    endpoints: [
      'GET  /health',
      'POST /api/auth/register',
      'POST /api/auth/login',
      'GET  /api/providers',
      'GET  /api/departments',
      'GET  /api/appointments',
      'GET  /api/medical-records',
      'GET  /api/consents',
      'GET  /api/billing',
      'GET  /api/analytics',
    ],
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Gateway error:', err);
  res.status(500).json({
    error: 'Internal server error',
    message: err.message,
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`API Gateway running on port ${PORT}`);
  console.log('\nConfigured service routes:');
  Object.entries(services).forEach(([name, url]) => {
    console.log(`  ${name.padEnd(15)} -> ${url}`);
  });
});
