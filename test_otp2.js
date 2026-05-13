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

async function testFormat(loginId, label) {
  const token = await getToken();
  const res = await fetch(`${ABDM_V3_BASE_URL}/abha/api/v3/profile/login/request/otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}`, 'REQUEST-ID': crypto.randomUUID(), 'TIMESTAMP': new Date().toISOString(), 'X-CM-ID': 'sbx' },
    body: JSON.stringify({ scope: ['abha-login', 'mobile-verify'], loginHint: 'abha-number', loginId, otpSystem: 'abdm' }),
  });
  const text = await res.text();
  console.log(`[${label}] status=${res.status} body=${text}`);
}

(async () => {
  await testFormat('91-1234-5678-9012', 'with-dashes');
  await testFormat('91123456789012', 'without-dashes');
  await testFormat('14234567890123', 'no-dashes-starts-14');
})().catch(e => console.error(e.message));
