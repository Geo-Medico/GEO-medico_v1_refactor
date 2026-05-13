require('dotenv').config();
const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');
const cors = require('cors');
const morgan = require('morgan');
const swaggerUi = require('swagger-ui-express');
const swaggerJsdoc = require('swagger-jsdoc');
let fetchFn = global.fetch;
if (!fetchFn) {
  try {
    fetchFn = require('node-fetch');
  } catch (err) {
    console.warn('node-fetch not installed; LLM greeting endpoint will be unavailable without global fetch');
  }
}

const app = express();
const PORT = process.env.API_GATEWAY_PORT || 8088;
const OLLAMA_URL = process.env.OLLAMA_URL || 'http://localhost:11434';
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'gemma:2b';
const OLLAMA_TIMEOUT_MS = Number(process.env.OLLAMA_TIMEOUT_MS || 15000);

// Middleware
app.use(cors());
app.use(morgan('dev'));
app.use(express.json({ limit: '10mb' }));

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'UP', service: 'api-gateway' });
});

// Service routes configuration — all URLs required via environment variables
const services = {
  auth:              process.env.USER_SERVICE_URL     || 'http://user-service:3001',
  user:              process.env.USER_SERVICE_URL     || 'http://user-service:3001',
  provider:          process.env.PROVIDER_SERVICE_URL || 'http://provider-service:3002',
  appointment:       process.env.APPOINTMENT_SERVICE_URL || 'http://appointment-service:3003',
  'medical-records': process.env.MEDICAL_RECORDS_SERVICE_URL || 'http://medical-records-service:3004',
  consent:           process.env.CONSENT_SERVICE_URL  || 'http://consent-service:3005',
  billing:           process.env.BILLING_SERVICE_URL  || 'http://billing-service:3006',
  analytics:         process.env.ANALYTICS_SERVICE_URL || 'http://analytics-service:3007',
  // ASHA Didi — separate service on same Docker network, isolated asha schema
  asha:              process.env.ASHA_SERVICE_URL       || 'http://asha-backend:3010',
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
          value: 'curl -X POST "<API_BASE>/api/auth/login" -H "Content-Type: application/json" -d "{\"email\":\"user@example.com\",\"password\":\"<PASSWORD>\"}"',
        },
        createRecordCurl: {
          summary: 'curl create record',
          value: 'curl -X POST "<API_BASE>/api/medical-records/records" -H "Authorization: Bearer <TOKEN>" -H "Content-Type: application/json" -d "{\"patientId\":1,\"providerId\":1,\"recordType\":\"visit\",\"title\":\"Test\",\"description\":\"check\"}"',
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
      '/api/hospital-admin/departments': {
        get: {
          summary: 'List departments for a hospital (proxy)',
          security: [{ bearerAuth: [] }],
          responses: { 200: { description: 'Departments list' }, 400: { description: 'Missing hospitalProviderId' } },
        },
      },
      '/api/department-auth/login': {
        post: {
          summary: 'Department user login (proxy)',
          security: [],
          responses: { 200: { description: 'Token returned' }, 400: { description: 'Bad request' }, 401: { description: 'Invalid credentials' } },
        },
      },
      '/api/department-auth/register': {
        post: {
          summary: 'Department user registration (proxy)',
          security: [],
          responses: { 201: { description: 'Registered' }, 400: { description: 'Bad request' }, 409: { description: 'Email already registered' } },
        },
      },
      '/api/department-dashboard/{departmentId}': {
        get: {
          summary: 'Department dashboard data (proxy)',
          security: [{ bearerAuth: [] }],
          parameters: [{ name: 'departmentId', in: 'path', required: true, schema: { type: 'integer', example: 1 } }],
          responses: { 200: { description: 'Dashboard data' }, 404: { description: 'Not found' } },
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
      '/api/llm/greeting': {
        post: {
          summary: 'Generate a short time-aware greeting for the chatbot via Ollama',
          security: [],
          requestBody: {
            required: false,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    name: { type: 'string', example: 'Abhi' },
                  },
                },
              },
            },
          },
          responses: {
            200: {
              description: 'Greeting returned',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      greeting: { type: 'string', example: 'Hi, this is Abhi. Good evening!' },
                      model: { type: 'string', example: 'llama3' },
                      source: { type: 'string', example: 'ollama' },
                    },
                  },
                },
              },
            },
            503: { description: 'LLM unavailable' },
          },
        },
      },
      '/api/llm/recommendation': {
        post: {
          summary: 'Recommend a department/doctor direction for a symptom via Ollama',
          security: [],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    symptom: { type: 'string', example: 'chest pain and shortness of breath' },
                  },
                  required: ['symptom'],
                },
              },
            },
          },
          responses: {
            200: {
              description: 'Recommendation returned',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      recommendation: { type: 'string', example: 'Cardiology. Chest pain needs ECG and troponin; book the earliest slot.' },
                      model: { type: 'string', example: 'llama3' },
                      source: { type: 'string', example: 'ollama' },
                    },
                  },
                },
              },
            },
            400: { description: 'Missing symptom' },
            503: { description: 'LLM unavailable' },
          },
        },
      },
      '/api/voice-symptoms': {
        post: {
          summary: 'Transcribe Odia speech to English text using Google Cloud APIs',
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    audioContent: { type: 'string', description: 'Base64 audio (no data URL prefix)' },
                    languageCode: { type: 'string', example: 'or-IN' },
                    mimeType: { type: 'string', example: 'audio/webm' },
                  },
                  required: ['audioContent'],
                },
              },
            },
          },
          responses: {
            200: {
              description: 'Transcript and translation returned',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      originalText: { type: 'string' },
                      translatedText: { type: 'string' },
                      languageCode: { type: 'string', example: 'or-IN' },
                    },
                  },
                },
              },
            },
            400: { description: 'Invalid payload' },
            401: { description: 'Unauthorized' },
            422: { description: 'No speech detected' },
            503: { description: 'Speech service unavailable' },
          },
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

      // Re-stream body that express.json() has already consumed.
      // Must handle empty objects ({}) too — Content-Length:2 is set by the
      // client but express consumed the stream, so provider-service would hang
      // waiting for bytes that never arrive if we skip the rewrite.
      if (req.body !== undefined && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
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
app.use('/api/care-plans', createProxy(services.user));
app.use('/api/geo-admin', createProxy(services.user));
app.use('/api/patients', createProxy(services.user));
app.use('/api/providers', createProxy(services.provider));
app.use('/api/departments', createProxy(services.provider));
app.use('/api/hospital-admin', createProxy(services.provider));
app.use('/api/department-auth', createProxy(services.provider));
app.use('/api/department-dashboard', createProxy(services.provider));
app.use('/api/beds', createProxy(services.provider));
app.use('/api/nurses', createProxy(services.user));
app.use('/api/appointments', createProxy(services.appointment));
app.use('/api/voice-symptoms', createProxy(services.appointment));
app.use(
  '/api/medical-records',
  createProxy(services['medical-records'], { '^/api/medical-records': '/api/records' })
);
app.use(
  '/api/prescriptions',
  createProxy(services['medical-records'], { '^/api/prescriptions': '/api/prescriptions' })
);
app.use('/api/labs', createProxy(services['medical-records'], { '^/api/labs': '/api/labs' }));
app.use('/api/lab-requests', createProxy(services['medical-records'], { '^/api/lab-requests': '/api/lab-requests' }));
app.use('/api/lab-consent', createProxy(services['medical-records'], { '^/api/lab-consent': '/api/lab-consent' }));
app.use('/api/lab-ratings', createProxy(services['medical-records'], { '^/api/lab-ratings': '/api/lab-ratings' }));
app.use('/api/lab-orders', createProxy(services['medical-records'], { '^/api/lab-orders': '/api/lab-orders' }));
app.use('/api/lab-test-master', createProxy(services['medical-records'], { '^/api/lab-test-master': '/api/lab-test-master' }));
app.use('/api/lab-packages', createProxy(services['medical-records'], { '^/api/lab-packages': '/api/lab-packages' }));
app.use('/api/vitals', createProxy(services['medical-records'], { '^/api/vitals': '/api/vitals' }));
app.use('/api/dicom-analysis', createProxy(services['medical-records'], { '^/api/dicom-analysis': '/api/dicom-analysis' }));
app.use('/api/consents', createProxy(services.consent));
app.use('/api/billing', createProxy(services.billing));
app.use('/api/subscriptions', createProxy(services.billing));
app.use('/api/analytics', createProxy(services.analytics));
app.use('/api/notifications', createProxy(services.user));
app.use('/api/messages', createProxy(services.user));
app.use('/api/demo-requests', createProxy(services.user));
app.use('/api/sync', createProxy(services.user));
app.use('/api/abha', createProxy(services.user));
// ASHA Didi — all routes namespaced under /api/asha/* to avoid collision
app.use('/api/asha', createProxy(services.asha, { '^/api/asha': '' }));

// Lightweight LLM endpoint for chatbot greeting (non-streaming)
app.post('/api/llm/greeting', async (req, res) => {
  const name = (req.body?.name || 'Abhi').trim() || 'Abhi';
  const hour = new Date().getHours();
  const timeGreeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : hour < 21 ? 'Good evening' : 'Good night';
  const prompt = `You are ${name}. Say exactly "Hi, this is ${name}." then add a ${timeGreeting.toLowerCase()} greeting. Keep it under 20 words.`;

  if (!fetchFn) {
    return res.status(503).json({ error: 'LLM unavailable' });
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
      const text = await response.text();
      console.error('Ollama greeting failed:', response.status, text);
      return res.status(503).json({ error: 'LLM unavailable' });
    }

    const data = await response.json();
    const greeting = (data?.response || '').trim();
    if (!greeting) {
      return res.status(503).json({ error: 'Empty LLM response' });
    }

    res.json({ greeting, model: OLLAMA_MODEL, source: 'ollama' });
  } catch (err) {
    console.error('Ollama greeting error:', err.message);
    res.status(503).json({ error: 'LLM unavailable' });
  }
});

// Symptom-based recommendation via Ollama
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
      console.error('Ollama recommend failed:', response.status, text);
      return res.status(503).json({ error: 'LLM unavailable' });
    }

    const data = await response.json();
    const recommendation = (data?.response || '').trim();
    if (!recommendation) return res.status(503).json({ error: 'Empty LLM response' });
    res.json({ recommendation, model: OLLAMA_MODEL, source: 'ollama' });
  } catch (err) {
    console.error('Ollama recommend error:', err.message);
    res.status(503).json({ error: 'LLM unavailable' });
  }
});

// Clinical AI assistant for doctors (Dr Om)
app.post('/api/llm/clinical', async (req, res) => {
  if (!fetchFn) return res.status(503).json({ error: 'LLM unavailable' });
  const symptoms    = (req.body?.symptoms    || '').trim().slice(0, 1000);
  const history     = (req.body?.history     || '').trim().slice(0, 1000);
  const medications = (req.body?.medications || '').trim().slice(0, 500);
  const doctorName  = (req.body?.doctorName  || '').trim().slice(0, 100);

  if (!symptoms && !history) {
    return res.status(400).json({ error: 'symptoms or history is required' });
  }

  const parts = [];
  if (symptoms)    parts.push(`Symptoms: ${symptoms}`);
  if (history)     parts.push(`Medical history: ${history}`);
  if (medications) parts.push(`Current medications: ${medications}`);

  const doctorLine = doctorName ? ` The requesting clinician is ${doctorName}.` : '';
  const prompt = `You are Dr Om, a clinical decision-support AI for licensed doctors on the GeoMedico platform.${doctorLine}

${parts.join('\n')}

Provide a concise clinical assessment in plain text (no markdown, no bullet symbols):
1. Likely differential diagnoses (top 2-3)
2. Recommended investigations
3. Suggested management plan
Keep the response under 150 words and clinically precise.`;

  try {
    const signal = typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(OLLAMA_TIMEOUT_MS) : undefined;
    const response = await fetchFn(`${OLLAMA_URL}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: OLLAMA_MODEL, prompt, stream: false, options: { temperature: 0.2, num_predict: 200 } }),
      signal,
    });

    if (!response.ok) {
      const text = await response.text();
      console.error('Ollama clinical failed:', response.status, text);
      return res.status(503).json({ error: 'LLM unavailable' });
    }

    const data = await response.json();
    const plan = (data?.response || '').trim();
    if (!plan) return res.status(503).json({ error: 'Empty LLM response' });
    res.json({ plan, model: OLLAMA_MODEL, source: 'ollama' });
  } catch (err) {
    console.error('Ollama clinical error:', err.message);
    res.status(503).json({ error: 'LLM unavailable' });
  }
});

// Agentic multi-turn medical receptionist chatbot
const RECEPTIONIST_SYSTEM_PROMPT = `You are Abhi, a warm and professional medical receptionist at GeoMedico Healthcare.
Your only job is to help patients identify the right doctor based on their symptoms, then send them to book.
Follow these steps strictly:
1. Ask the patient their name if you do not know it yet.
2. Ask what symptoms or concern they have.
3. Pick ONE doctor by exact name from the AVAILABLE DOCTORS list in the context. Match their specialization to the symptom. Never use a doctor name that is not in the list.
4. When the patient confirms or asks to book: respond with exactly this format — "Great! Please go to the Appointments page on your dashboard and click Book Appointment to schedule with [Doctor Name]."
5. Responses must be 1-2 plain sentences only. No markdown. No lists. No JSON.
6. NEVER say you are booking, loading slots, checking availability, or that you found any appointments. You are a receptionist who directs — not a booking system.`;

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

  // Sanitise: only allow role=user|assistant, content must be non-empty string. Cap at 8 turns.
  const messages = rawMessages
    .filter((m) => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
    .slice(-8)
    .map((m) => ({ role: m.role, content: m.content.trim().slice(0, 2000) }));

  if (messages.length === 0) {
    return res.status(400).json({ error: 'No valid messages provided' });
  }

  // Use client-provided system prompt (e.g. doctor persona) or fall back to receptionist
  const contextNote = (typeof req.body?.context === 'string' ? req.body.context : '').slice(0, 4000);
  let systemContent;
  if (clientSystemMsg) {
    systemContent = clientSystemMsg.content.trim().slice(0, 4000);
    if (contextNote) systemContent += `\n\nContext:\n${contextNote}`;
  } else {
    systemContent = contextNote
      ? `${RECEPTIONIST_SYSTEM_PROMPT}\n\nContext for this session:\n${contextNote}`
      : RECEPTIONIST_SYSTEM_PROMPT;
  }

  const payload = {
    model: OLLAMA_MODEL,
    messages: [{ role: 'system', content: systemContent }, ...messages],
    stream: false,
    options: { temperature: 0.4, num_predict: 60 },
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
