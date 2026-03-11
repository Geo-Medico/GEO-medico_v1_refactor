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

async function fetchResource(resourceName) {
  const cleanName = resourceName.replace(/\/_history\/.+$/, '');
  const url = `https://healthcare.googleapis.com/v1/${cleanName}`;
  const response = await authorizedFetch(url, { method: 'GET' });
  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Failed to fetch ${cleanName}: ${response.status} ${text}`);
  }
  return response.json();
}

module.exports = {
  fetchResource
};
