const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const { createProxyMiddleware } = require('http-proxy-middleware');
const rateLimit = require('express-rate-limit');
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
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'gemma:2b';
const OLLAMA_TIMEOUT_MS = Number(process.env.OLLAMA_TIMEOUT_MS || 60000);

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

  // Sanitise: only allow role=user|assistant, content must be non-empty string
  const messages = rawMessages
    .filter((m) => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
    .map((m) => ({ role: m.role, content: m.content.trim().slice(0, 2000) }));

  if (messages.length === 0) {
    return res.status(400).json({ error: 'No valid messages provided' });
  }

  const contextNote = (typeof req.body?.context === 'string' ? req.body.context : '').slice(0, 1000);
  const systemContent = contextNote
    ? `${RECEPTIONIST_SYSTEM_PROMPT}\n\nContext for this session:\n${contextNote}`
    : RECEPTIONIST_SYSTEM_PROMPT;

  const payload = {
    model: OLLAMA_MODEL,
    messages: [{ role: 'system', content: systemContent }, ...messages],
    stream: false,
    options: { temperature: 0.4, num_predict: 120 },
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
