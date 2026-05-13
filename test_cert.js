const crypto = require('crypto');
const ABDM_V3_BASE_URL = process.env.ABDM_V3_BASE_URL || 'https://abhasbx.abdm.gov.in';
const ABDM_GATEWAY_URL = process.env.ABDM_GATEWAY_URL || 'https://dev.abdm.gov.in/api/hiecm/gateway/v3/sessions';

async function getToken() {
  const res = await fetch(ABDM_GATEWAY_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'REQUEST-ID': crypto.randomUUID(), 'TIMESTAMP': new Date().toISOString(), 'X-CM-ID': 'sbx' },
    body: JSON.stringify({ clientId: process.env.ABDM_CLIENT_ID, clientSecret: process.env.ABDM_CLIENT_SECRET, grantType: 'client_credentials' }),
  });
  const d = await res.json();
  return d.accessToken;
}

(async () => {
  const token = await getToken();
  const res = await fetch(`${ABDM_V3_BASE_URL}/abha/api/v3/profile/public/certificate`, {
    headers: { Authorization: `Bearer ${token}`, 'REQUEST-ID': crypto.randomUUID(), 'TIMESTAMP': new Date().toISOString(), 'X-CM-ID': 'sbx' },
  });
  console.log('Cert status:', res.status);
  const text = await res.text();
  console.log('Cert response:', text.slice(0, 500));
})().catch(e => console.error('Error:', e.message));
