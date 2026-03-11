const { GoogleAuth } = require('google-auth-library');
const config = require('./config');

const auth = new GoogleAuth({ scopes: ['https://www.googleapis.com/auth/cloud-platform'] });
const fetchImpl = (...args) => {
  if (typeof fetch === 'function') {
    return fetch(...args);
  }
  return import('node-fetch').then(({ default: fetchFn }) => fetchFn(...args));
};

async function authorizedFetch(url, options = {}) {
  const client = await auth.getClient();
  const token = await client.getAccessToken();
  const headers = Object.assign({}, options.headers, {
    Authorization: `Bearer ${token.token || token}`,
    'Content-Type': 'application/fhir+json'
  });
  return fetchImpl(url, { ...options, headers });
}

async function upsertResource(resourceType, resourceId, resourceBody) {
  const targetUrl = `${config.fhirBaseUrl}/${resourceType}/${resourceId}`;
  const response = await authorizedFetch(targetUrl, {
    method: 'PUT',
    body: JSON.stringify(resourceBody)
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`FHIR ${resourceType}/${resourceId} request failed: ${response.status} ${text}`);
  }

  return response.json();
}

module.exports = {
  upsertResource
};
