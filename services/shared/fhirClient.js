const { GoogleAuth } = require('google-auth-library');

const SCOPES = ['https://www.googleapis.com/auth/cloud-platform'];
const auth = new GoogleAuth({ scopes: SCOPES });

function normalizeResourcePath(resourcePath = '') {
  const trimmed = resourcePath.trim().replace(/^\/+/, '');
  return trimmed;
}

function requireBaseUrl() {
  const baseUrl = process.env.FHIR_BASE_URL;
  if (!baseUrl) {
    throw new Error('Missing FHIR_BASE_URL environment variable.');
  }
  return baseUrl.replace(/\/+$/, '');
}

async function buildAuthHeader() {
  const client = await auth.getClient();
  const accessToken = await client.getAccessToken();
  const token = typeof accessToken === 'string' ? accessToken : accessToken?.token;
  if (!token) {
    throw new Error('Unable to acquire Google Cloud access token.');
  }
  return `Bearer ${token}`;
}

async function fhirRequest({
  method = 'GET',
  resourcePath = '',
  body,
  searchParams,
  signal
} = {}) {
  const baseUrl = requireBaseUrl();
  const url = new URL(`${baseUrl}/${normalizeResourcePath(resourcePath)}`);

  if (searchParams) {
    const params = new URLSearchParams(searchParams);
    params.forEach((value, key) => {
      url.searchParams.set(key, value);
    });
  }

  if (typeof fetch !== 'function') {
    throw new Error('Global fetch API is not available. Use Node.js 18+ or polyfill fetch.');
  }
  const authorization = await buildAuthHeader();
  const hasBody = typeof body !== 'undefined' && body !== null;

  const response = await fetch(url, {
    method,
    headers: {
      Authorization: authorization,
      'Content-Type': 'application/fhir+json',
      Accept: 'application/fhir+json'
    },
    body: hasBody ? JSON.stringify(body) : undefined,
    signal
  });

  const payload = await response.text();
  if (!response.ok) {
    const error = new Error(`FHIR request failed with status ${response.status}`);
    error.responseBody = payload;
    error.status = response.status;
    throw error;
  }

  if (!payload) {
    return null;
  }

  try {
    return JSON.parse(payload);
  } catch (err) {
    const parseError = new Error('Failed to parse FHIR response JSON.');
    parseError.cause = err;
    parseError.responseBody = payload;
    throw parseError;
  }
}

function fhirMiddleware(req, _res, next) {
  req.fhirRequest = fhirRequest;
  next();
}

function registerFhirDiagnostics(app, basePath = '/fhir') {
  if (!app || typeof app.get !== 'function') {
    throw new Error('registerFhirDiagnostics expects an Express app instance.');
  }

  app.get(`${basePath}/metadata`, async (req, res, next) => {
    try {
      const metadata = await req.fhirRequest({ resourcePath: 'metadata' });
      res.json(metadata);
    } catch (err) {
      next(err);
    }
  });

  app.get(`${basePath}/:resourceType/:id`, async (req, res, next) => {
    try {
      const { resourceType, id } = req.params;
      const resource = await req.fhirRequest({ resourcePath: `${resourceType}/${id}` });
      res.json(resource);
    } catch (err) {
      next(err);
    }
  });
}

module.exports = {
  fhirRequest,
  fhirMiddleware,
  registerFhirDiagnostics
};
