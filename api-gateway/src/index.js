const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const { createProxyMiddleware } = require('http-proxy-middleware');
const rateLimit = require('express-rate-limit');
const swaggerUi = require('swagger-ui-express');
const swaggerJsdoc = require('swagger-jsdoc');
require('dotenv').config();
let fetchFn = global.fetch;
if (!fetchFn) {
  try {
    fetchFn = require('node-fetch');
  } catch (err) {
    console.warn('node-fetch not installed; LLM endpoints will be unavailable without global fetch');
  }
}

const app = express();
const PORT = process.env.API_GATEWAY_PORT || 8088;
const OLLAMA_URL = process.env.OLLAMA_URL || 'http://localhost:11434';
const OLLAMA_MODEL = 'llava:7b'; // hardcoded — container env may override to wrong model
const OLLAMA_TIMEOUT_MS = Number(process.env.OLLAMA_TIMEOUT_MS || 60000);

// ── Swagger / OpenAPI ──────────────────────────────────────────────────────
const swaggerSpec = swaggerJsdoc({
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'GeoMedico API',
      version: '1.0.0',
      description:
        'GeoMedico Healthcare Platform — API Gateway. All routes require `Authorization: Bearer <JWT>` unless marked public.',
      contact: { name: 'GeoMedico Engineering', url: 'https://geomedico.com' },
    },
    servers: [
      { url: 'https://geomedico.com', description: 'Production' },
      { url: 'http://localhost:8088', description: 'Local dev' },
    ],
    components: {
      securitySchemes: {
        bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      },
    },
    security: [{ bearerAuth: [] }],
    tags: [
      { name: 'Auth', description: 'Registration & login (public)' },
      { name: 'Users', description: 'User management' },
      { name: 'Providers', description: 'Hospitals & doctors' },
      { name: 'Departments', description: 'Hospital departments' },
      { name: 'Appointments', description: 'Appointment scheduling' },
      { name: 'Medical Records', description: 'Patient records & diagnoses' },
      { name: 'Beds', description: 'Bed & admission management' },
      { name: 'Nurses', description: 'Nurse management' },
      { name: 'Consents', description: 'Patient consent management' },
      { name: 'Billing', description: 'Billing & subscriptions' },
      { name: 'Analytics', description: 'Usage analytics' },
      { name: 'LLM', description: 'AI / Ollama endpoints' },
      { name: 'Virtual Care', description: 'Virtual homes, care centers, templates, enrollments, referrals' },
    ],
    paths: {
      '/api/auth/register': {
        post: {
          tags: ['Auth'], summary: 'Register a new user', security: [],
          requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['email', 'password', 'firstName', 'lastName', 'role'], properties: { email: { type: 'string', format: 'email' }, password: { type: 'string', minLength: 6 }, firstName: { type: 'string' }, lastName: { type: 'string' }, role: { type: 'string', enum: ['patient', 'doctor', 'hospital', 'geo_admin'] } } } } } },
          responses: { 201: { description: 'User created' }, 409: { description: 'Email already exists' } },
        },
      },
      '/api/auth/login': {
        post: {
          tags: ['Auth'], summary: 'Login and receive JWT', security: [],
          requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['email', 'password'], properties: { email: { type: 'string', format: 'email' }, password: { type: 'string' } } } } } },
          responses: { 200: { description: 'JWT token returned' }, 401: { description: 'Invalid credentials' } },
        },
      },
      '/api/users': {
        get: { tags: ['Users'], summary: 'List users (admin)', responses: { 200: { description: 'User list' } } },
      },
      '/api/providers': {
        get: { tags: ['Providers'], summary: 'List providers (hospitals / doctors)', security: [], parameters: [{ in: 'query', name: 'type', schema: { type: 'string', enum: ['hospital', 'doctor'] } }, { in: 'query', name: 'departmentId', schema: { type: 'integer' } }], responses: { 200: { description: 'Provider list' } } },
      },
      '/api/departments': {
        get: { tags: ['Departments'], summary: 'List departments', security: [], responses: { 200: { description: 'Department list' } } },
      },
      '/api/providers/{hospitalId}/departments': {
        get: { tags: ['Departments'], summary: 'List departments for a hospital', security: [], parameters: [{ in: 'path', name: 'hospitalId', required: true, schema: { type: 'integer' } }], responses: { 200: { description: 'Department list' } } },
      },
      '/api/appointments': {
        get: { tags: ['Appointments'], summary: 'List appointments', parameters: [{ in: 'query', name: 'providerId', schema: { type: 'integer' } }, { in: 'query', name: 'patientId', schema: { type: 'integer' } }], responses: { 200: { description: 'Appointment list' } } },
        post: { tags: ['Appointments'], summary: 'Book an appointment', requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['providerId', 'appointmentDate', 'type'], properties: { providerId: { type: 'integer' }, appointmentDate: { type: 'string', format: 'date-time' }, type: { type: 'string' }, reason: { type: 'string' } } } } } }, responses: { 201: { description: 'Appointment created' } } },
      },
      '/api/appointments/{id}': {
        put: { tags: ['Appointments'], summary: 'Update appointment status', parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'integer' } }], requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', properties: { status: { type: 'string', enum: ['scheduled', 'served', 'admitted', 'discharged', 'cancelled'] } } } } } }, responses: { 200: { description: 'Updated' }, 409: { description: 'Cannot mark served while patient is admitted' } } },
      },
      '/api/medical-records': {
        get: { tags: ['Medical Records'], summary: 'Get medical records for a patient', parameters: [{ in: 'query', name: 'patientId', schema: { type: 'integer' } }], responses: { 200: { description: 'Records list' } } },
        post: { tags: ['Medical Records'], summary: 'Create a medical record', requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['patientId', 'record_type', 'content'], properties: { patientId: { type: 'integer' }, record_type: { type: 'string', enum: ['diagnosis', 'consultation', 'admission_note', 'DISCHARGE_SUMMARY', 'visit', 'prescription', 'lab_result'] }, content: { type: 'string' } } } } } }, responses: { 201: { description: 'Record created' } } },
      },
      '/api/beds/admissions': {
        get: { tags: ['Beds'], summary: 'List admissions', parameters: [{ in: 'query', name: 'status', schema: { type: 'string', enum: ['ADMITTED', 'DISCHARGED'] } }], responses: { 200: { description: 'Admission list' } } },
        post: { tags: ['Beds'], summary: 'Admit a patient', requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['patientId', 'departmentId', 'hospitalProviderId'], properties: { patientId: { type: 'string', format: 'uuid' }, departmentId: { type: 'integer' }, hospitalProviderId: { type: 'integer' }, bedNumber: { type: 'string' }, admissionNotes: { type: 'string' } } } } } }, responses: { 201: { description: 'Patient admitted' } } },
      },
      '/api/beds/admissions/{id}/discharge': {
        put: { tags: ['Beds'], summary: 'Discharge a patient', parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'integer' } }], responses: { 200: { description: 'Discharged' } } },
      },
      '/api/nurses': {
        get: { tags: ['Nurses'], summary: 'List nurses', responses: { 200: { description: 'Nurse list' } } },
        post: { tags: ['Nurses'], summary: 'Create a nurse account', responses: { 201: { description: 'Nurse created' } } },
      },
      '/api/consents': {
        get: { tags: ['Consents'], summary: 'List consents', responses: { 200: { description: 'Consent list' } } },
        post: { tags: ['Consents'], summary: 'Request consent', responses: { 201: { description: 'Consent requested' } } },
      },
      '/api/billing': {
        get: { tags: ['Billing'], summary: 'Billing info', responses: { 200: { description: 'Billing data' } } },
      },
      '/api/analytics': {
        get: { tags: ['Analytics'], summary: 'Usage analytics', responses: { 200: { description: 'Analytics data' } } },
      },
      '/api/llm/greeting': {
        post: { tags: ['LLM'], summary: 'AI receptionist greeting', security: [], requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', properties: { name: { type: 'string', example: 'Abhi' } } } } } }, responses: { 200: { description: 'Greeting text' } } },
      },
      '/api/llm/recommendation': {
        post: { tags: ['LLM'], summary: 'Triage dept recommendation', security: [], requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['symptom'], properties: { symptom: { type: 'string' } } } } } }, responses: { 200: { description: 'Recommended department' } } },
      },
      '/api/llm/chat': {
        post: { tags: ['LLM'], summary: 'Receptionist multi-turn chat', requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['messages'], properties: { messages: { type: 'array', items: { type: 'object', properties: { role: { type: 'string', enum: ['user', 'assistant'] }, content: { type: 'string' } } } }, context: { type: 'string' } } } } } }, responses: { 200: { description: 'Chat reply' } } },
      },
      '/api/llm/clinical': {
        post: { tags: ['LLM'], summary: 'Dr Om clinical AI plan for doctors', security: [], requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', properties: { symptoms: { type: 'string' }, history: { type: 'string' }, medications: { type: 'string' }, doctorName: { type: 'string' } } } } } }, responses: { 200: { description: 'Clinical plan' }, 503: { description: 'LLM unavailable' } } },
      },
    },
  },
  apis: [],
});


// Middleware
app.use(helmet());
app.use(cors());
app.use(morgan('combined'));
app.use(express.json({ limit: '10mb' }));

// Rate limiting
// Raise the ceiling in dev (RATE_LIMIT_MAX env var, default 1000 for local).
const RATE_LIMIT_MAX = parseInt(process.env.RATE_LIMIT_MAX || '1000', 10);
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: RATE_LIMIT_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests', retryAfter: '15 minutes' },
});

// Only apply rate limiting when explicitly enabled or in production
if (process.env.RATE_LIMIT_ENABLED === 'true' || process.env.NODE_ENV === 'production') {
  app.use('/api/', limiter);
} else {
  console.log(`Rate limiter disabled in dev mode (set RATE_LIMIT_ENABLED=true to enable, max=${RATE_LIMIT_MAX})`);
}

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
  peerjs:    process.env.PEERJS_SERVER_URL     || 'http://peerjs-server:9000',
  // Dedicated microservices (split out of user-service)
  careplan:    process.env.CAREPLAN_SERVICE_URL    || 'http://localhost:3008',
  virtualcare: process.env.VIRTUALCARE_SERVICE_URL || 'http://localhost:3009',
  ambulance:   process.env.AMBULANCE_SERVICE_URL   || 'http://localhost:4000',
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
  onProxyReq: (proxyReq, req) => {
    // Forward authentication headers
    if (req.headers.authorization) {
      proxyReq.setHeader('Authorization', req.headers.authorization);
    }
    // Re-stream body consumed by express.json()
    if (req.body && Object.keys(req.body).length) {
      const bodyData = JSON.stringify(req.body);
      proxyReq.setHeader('Content-Type', 'application/json');
      proxyReq.setHeader('Content-Length', Buffer.byteLength(bodyData));
      proxyReq.write(bodyData);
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
  '/api/geo-admin',
  createProxyMiddleware({
    target: services.user,
    pathRewrite: { '^/api/geo-admin': '/api/geo-admin' },
    ...proxyOptions,
  })
);

app.use(
  '/api/nurses',
  createProxyMiddleware({
    target: services.user,
    pathRewrite: { '^/api/nurses': '/api/nurses' },
    ...proxyOptions,
  })
);

app.use(
  '/api/patients',
  createProxyMiddleware({
    target: services.user,
    pathRewrite: { '^/api/patients': '/api/patients' },
    ...proxyOptions,
  })
);

app.use(
  '/api/virtual-care',
  createProxyMiddleware({
    target: services.virtualcare,
    pathRewrite: { '^/api/virtual-care': '/api/virtual-care' },
    ...proxyOptions,
  })
);

app.use(
  '/api/care-plans',
  createProxyMiddleware({
    target: services.careplan,
    pathRewrite: { '^/api/care-plans': '/api/care-plans' },
    ...proxyOptions,
  })
);

// Ambulance service — dispatch, GPS tracking, crew chat
app.use(
  '/ambulance',
  createProxyMiddleware({
    target: services.ambulance,
    pathRewrite: { '^/ambulance': '/ambulance' },
    ...proxyOptions,
    // Socket.IO upgrade support
    ws: true,
  })
);

app.use(
  '/api/demo-requests',
  createProxyMiddleware({
    target: services.user,
    pathRewrite: { '^/api/demo-requests': '/api/demo-requests' },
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
  '/api/department-auth',
  createProxyMiddleware({
    target: services.provider,
    pathRewrite: { '^/api/department-auth': '/api/department-auth' },
    ...proxyOptions,
  })
);

app.use(
  '/api/department-dashboard',
  createProxyMiddleware({
    target: services.provider,
    pathRewrite: { '^/api/department-dashboard': '/api/department-dashboard' },
    ...proxyOptions,
  })
);

app.use(
  '/api/beds',
  createProxyMiddleware({
    target: services.provider,
    pathRewrite: { '^/api/beds': '/api/beds' },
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
    // Cloud Speech requests for long clips can take close to 60 s — give them
    // plenty of time before terminating the upstream connection.
    proxyTimeout: 180_000,
    timeout: 180_000,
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

// SSE — lab result real-time updates (must be before the general /api/labs proxy)
app.use(
  '/api/labs/stream',
  createProxyMiddleware({
    target: services.medicalRecords,
    pathRewrite: { '^/api/labs/stream': '/api/labs/stream' },
    changeOrigin: true,
    proxyTimeout: 0,
    timeout: 0,
    onProxyReq: (proxyReq, req) => {
      if (req.headers.authorization) {
        proxyReq.setHeader('Authorization', req.headers.authorization);
      }
    },
    onError: (err, req, res) => {
      console.error('SSE labs proxy error:', err.message);
      if (!res.headersSent) res.status(503).end();
    },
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

// SSE stream — long-lived connection; no timeout, no response buffering
app.use(
  '/api/lab-requests/stream',
  createProxyMiddleware({
    target: services.medicalRecords,
    pathRewrite: { '^/api/lab-requests/stream': '/api/lab-requests/stream' },
    changeOrigin: true,
    proxyTimeout: 0,
    timeout: 0,
    onProxyReq: (proxyReq, req) => {
      if (req.headers.authorization) {
        proxyReq.setHeader('Authorization', req.headers.authorization);
      }
    },
    onError: (err, req, res) => {
      console.error('SSE proxy error:', err.message);
      if (!res.headersSent) res.status(503).end();
    },
  })
);

app.use(
  '/api/lab-requests',
  createProxyMiddleware({
    target: services.medicalRecords,
    pathRewrite: { '^/api/lab-requests': '/api/lab-requests' },
    ...proxyOptions,
  })
);

app.use(
  '/api/lab-consent/stream',
  createProxyMiddleware({
    target: services.medicalRecords,
    pathRewrite: { '^/api/lab-consent/stream': '/api/lab-consent/stream' },
    changeOrigin: true,
    proxyTimeout: 0,
    timeout: 0,
    onProxyReq: (proxyReq, req) => {
      if (req.headers.authorization) {
        proxyReq.setHeader('Authorization', req.headers.authorization);
      }
    },
    onError: (err, req, res) => {
      console.error('SSE lab-consent proxy error:', err.message);
      if (!res.headersSent) res.status(503).end();
    },
  })
);

app.use(
  '/api/lab-consent',
  createProxyMiddleware({
    target: services.medicalRecords,
    pathRewrite: { '^/api/lab-consent': '/api/lab-consent' },
    ...proxyOptions,
  })
);

app.use(
  '/api/lab-ratings',
  createProxyMiddleware({
    target: services.medicalRecords,
    pathRewrite: { '^/api/lab-ratings': '/api/lab-ratings' },
    ...proxyOptions,
  })
);

// Lab module v2 — order lifecycle, test catalogue, packages
app.use(
  '/api/lab-orders',
  createProxyMiddleware({
    target: services.medicalRecords,
    pathRewrite: { '^/api/lab-orders': '/api/lab-orders' },
    ...proxyOptions,
  })
);

app.use(
  '/api/lab-test-master',
  createProxyMiddleware({
    target: services.medicalRecords,
    pathRewrite: { '^/api/lab-test-master': '/api/lab-test-master' },
    ...proxyOptions,
  })
);

app.use(
  '/api/lab-packages',
  createProxyMiddleware({
    target: services.medicalRecords,
    pathRewrite: { '^/api/lab-packages': '/api/lab-packages' },
    ...proxyOptions,
  })
);

app.use(
  '/api/lab-trace',
  createProxyMiddleware({
    target: services.medicalRecords,
    pathRewrite: { '^/api/lab-trace': '/api/lab-trace' },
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
  '/api/dicom-analysis',
  createProxyMiddleware({
    target: services.medicalRecords,
    pathRewrite: { '^/api/dicom-analysis': '/api/dicom-analysis' },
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
  '/api/hospital-billing',
  createProxyMiddleware({
    target: services.provider,
    pathRewrite: { '^/api/hospital-billing': '/api/hospital-billing' },
    ...proxyOptions,
  })
);

app.use(
  '/api/dept-billing',
  createProxyMiddleware({
    target: services.provider,
    pathRewrite: { '^/api/dept-billing': '/api/dept-billing' },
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

app.use(
  '/api/notifications',
  createProxyMiddleware({
    target: services.user,
    pathRewrite: { '^/api/notifications': '/api/notifications' },
    ...proxyOptions,
  })
);

app.use(
  '/api/messages',
  createProxyMiddleware({
    target: services.user,
    pathRewrite: { '^/api/messages': '/api/messages' },
    ...proxyOptions,
  })
);

// PeerJS signaling — WebSocket + HTTP, no auth required
app.use(
  '/peerjs',
  createProxyMiddleware({
    target: services.peerjs,
    pathRewrite: { '^/peerjs': '' },
    changeOrigin: true,
    ws: true,
    onError: (err, req, res) => {
      console.error('PeerJS proxy error:', err.message);
      if (res?.status) res.status(503).json({ error: 'PeerJS server unavailable' });
    },
  })
);

// Build a static greeting so we always return 200 even when Ollama is down
const staticGreeting = (name) => {
  const hour = new Date().getHours();
  const timeGreeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : hour < 21 ? 'Good evening' : 'Good night';
  return `Hi, this is ${name}. ${timeGreeting}! How can I assist you today?`;
};

// Lightweight LLM greeting endpoint (non-streaming)
app.post('/api/llm/greeting', async (req, res) => {
  const name = (req.body?.name || 'Abhi').trim() || 'Abhi';
  const hour = new Date().getHours();
  const timeGreeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : hour < 21 ? 'Good evening' : 'Good night';
  const prompt = `You are ${name}. Say exactly "Hi, this is ${name}." then add a ${timeGreeting.toLowerCase()} greeting. Keep it under 20 words.`;

  if (!fetchFn) {
    return res.json({ greeting: staticGreeting(name), model: 'static', source: 'fallback' });
  }

  try {
    const signal = typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(OLLAMA_TIMEOUT_MS) : undefined;
    const response = await fetchFn(`${OLLAMA_URL}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: OLLAMA_MODEL,
        prompt,
        stream: false,
        options: { temperature: 0.2 },
      }),
      signal,
    });

    if (!response.ok) {
      console.warn('Ollama greeting failed:', response.status, '— using static fallback');
      return res.json({ greeting: staticGreeting(name), model: 'static', source: 'fallback' });
    }

    const data = await response.json();
    const greeting = (data?.response || '').trim();
    if (!greeting) {
      return res.json({ greeting: staticGreeting(name), model: 'static', source: 'fallback' });
    }

    res.json({ greeting, model: OLLAMA_MODEL, source: 'ollama' });
  } catch (err) {
    console.warn('Ollama greeting error:', err.message, '— using static fallback');
    res.json({ greeting: staticGreeting(name), model: 'static', source: 'fallback' });
  }
});

// Symptom-based recommendation endpoint
app.post('/api/llm/recommendation', async (req, res) => {
  if (!fetchFn) return res.status(503).json({ error: 'LLM unavailable' });
  const symptom = (req.body?.symptom || '').trim();
  if (!symptom) return res.status(400).json({ error: 'symptom is required' });

  const prompt = `You are triage assistant Abhi. Symptom: "${symptom}". Recommend one department or specialty and a concise action in under 30 words. Example: "Cardiology: Chest pain needs ECG; book nearest cardiologist."`;

  try {
    const signal = typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(OLLAMA_TIMEOUT_MS) : undefined;
    const response = await fetchFn(`${OLLAMA_URL}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: OLLAMA_MODEL, prompt, stream: false, options: { temperature: 0.2 } }),
      signal,
    });

    if (!response.ok) {
      const text = await response.text();
      console.error('Ollama recommendation failed:', response.status, text);
      return res.status(503).json({ error: 'LLM unavailable' });
    }

    const data = await response.json();
    const recommendation = (data?.response || '').trim();
    if (!recommendation) {
      return res.status(503).json({ error: 'Empty LLM response' });
    }

    res.json({ recommendation, model: OLLAMA_MODEL, source: 'ollama' });
  } catch (err) {
    console.error('Ollama recommendation error:', err.message);
    res.status(503).json({ error: 'LLM unavailable' });
  }
});

// Dr Om clinical AI endpoint for doctors
app.post('/api/llm/clinical', async (req, res) => {
  if (!fetchFn) return res.status(503).json({ error: 'LLM unavailable' });
  const { symptoms, history, medications, doctorName } = req.body || {};
  if (!symptoms && !history) return res.status(400).json({ error: 'symptoms or history required' });
  const clinician = (typeof doctorName === 'string' ? doctorName.trim() : '') || 'Doctor';
  const prompt = [
    `You are Dr Om, an AI co-pilot for licensed clinicians like ${clinician}.`,
    'Use concise bullets. Focus on safety and clinical reasoning. Do not give exact dosing.',
    'Always add red flags and when to escalate. Keep within 200 words.',
    `Symptoms: ${(symptoms || 'n/a').slice(0, 500)}.`,
    `Past history and findings: ${(history || 'n/a').slice(0, 500)}.`,
    `Current meds/allergies: ${(medications || 'n/a').slice(0, 300)}.`,
    'Respond with:\n1) Summary\n2) Differentials\n3) Suggested tests\n4) Medication considerations (include interactions/contraindications, no dosing)\n5) Safety and follow-up.\nEnd with a brief reminder that the clinician must validate the plan.',
  ].join('\n');
  try {
    const signal = typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(OLLAMA_TIMEOUT_MS) : undefined;
    const response = await fetchFn(`${OLLAMA_URL}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: OLLAMA_MODEL, prompt, stream: false, options: { temperature: 0.3, num_predict: 250 } }),
      signal,
    });
    if (!response.ok) return res.status(503).json({ error: 'LLM unavailable' });
    const data = await response.json();
    const plan = (data?.response || '').trim();
    if (!plan) return res.status(503).json({ error: 'Empty LLM response' });
    res.json({ plan, model: OLLAMA_MODEL });
  } catch (err) {
    console.error('Ollama clinical error:', err.message);
    res.status(503).json({ error: 'LLM unavailable' });
  }
});

// Agentic multi-turn medical receptionist chatbot
const RECEPTIONIST_SYSTEM_PROMPT = `You are Abhi, a warm and professional medical receptionist at GeoMedico Healthcare.
Your job is to guide patients step-by-step through booking an appointment.
You must:
1. Greet the patient and ask their name (if you don't know it).
2. Ask what symptoms or medical concern they have.
3. Ask what date they would prefer for the appointment.
4. Based on the symptom context provided, suggest a doctor from the available list (given in context).
5. Once the patient picks a doctor and time slot, confirm the booking details before finalising.
6. Keep every response SHORT (1-3 sentences). Be warm, clear, and professional.
7. Never ask more than one question at a time.
8. When the patient confirms, say "Great! I'm booking your appointment now." exactly.
9. Do NOT output markdown, bullet points, or JSON — only plain conversational sentences.`;

app.post('/api/llm/chat', async (req, res) => {
  if (!fetchFn) return res.status(503).json({ error: 'LLM unavailable' });

  const rawMessages = req.body?.messages;
  if (!Array.isArray(rawMessages) || rawMessages.length === 0) {
    return res.status(400).json({ error: 'messages array is required' });
  }

  // Extract system message from client (e.g. doctor sends their own clinical prompt)
  const clientSystemMsg = rawMessages.find(
    (m) => m.role === 'system' && typeof m.content === 'string' && m.content.trim()
  );

  // Sanitise: only allow role=user|assistant, content must be non-empty string
  const messages = rawMessages
    .filter((m) => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
    .map((m) => ({ role: m.role, content: m.content.trim().slice(0, 2000) }));

  if (messages.length === 0) {
    return res.status(400).json({ error: 'No valid messages provided' });
  }

  const contextNote = (typeof req.body?.context === 'string'
    ? req.body.context
    : typeof req.body?.systemContext === 'string'
    ? req.body.systemContext
    : '').slice(0, 2000);

  // Fetch live platform stats from provider-service to ground Abhi's answers in real data
  let platformStats = '';
  try {
    const statsRes = await fetchFn(
      `${process.env.PROVIDER_SERVICE_URL || 'http://localhost:3002'}/api/providers/public-stats`,
      { signal: AbortSignal.timeout(3000) }
    );
    if (statsRes.ok) {
      const s = await statsRes.json();
      platformStats = `\n\nLive GeoMedico platform data (answer factually from this):\n- Registered hospitals: ${s.hospitals ?? 'many'}\n- Registered doctors: ${s.doctors ?? 'many'}`;
    }
  } catch (_) { /* non-fatal — Abhi still works without stats */ }

  // Use client-provided system prompt (e.g. Abhi/doctor persona) or fall back to receptionist
  let systemContent;
  if (clientSystemMsg) {
    systemContent = clientSystemMsg.content.trim().slice(0, 4000) + platformStats;
    if (contextNote) systemContent += `\n\nContext:\n${contextNote}`;
  } else {
    systemContent = RECEPTIONIST_SYSTEM_PROMPT + platformStats;
    if (contextNote) systemContent += `\n\nContext for this session:\n${contextNote}`;
  }

  const payload = {
    model: OLLAMA_MODEL,
    messages: [{ role: 'system', content: systemContent }, ...messages],
    stream: false,
    options: { temperature: 0.4, num_predict: 200 },
  };

  try {
    const signal = typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(OLLAMA_TIMEOUT_MS) : undefined;
    const response = await fetchFn(`${OLLAMA_URL}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal,
    });

    if (!response.ok) {
      const text = await response.text();
      console.error('Ollama chat failed:', response.status, text);
      return res.status(503).json({ error: 'LLM unavailable' });
    }

    const data = await response.json();
    const reply = (data?.message?.content || '').trim();
    if (!reply) return res.status(503).json({ error: 'Empty LLM response' });

    res.json({ reply, model: OLLAMA_MODEL, source: 'ollama' });
  } catch (err) {
    console.error('Ollama chat error:', err.message);
    res.status(503).json({ error: 'LLM unavailable' });
  }
});

// Swagger UI — must be registered before the 404 handler
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, { explorer: true }));
app.get('/api/docs.json', (req, res) => res.json(swaggerSpec));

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
