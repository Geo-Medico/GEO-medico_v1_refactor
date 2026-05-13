// Test nhaPostV3 directly (bypasses authMiddleware)
const crypto = require('crypto');

const ABDM_V3_BASE_URL = process.env.ABDM_V3_BASE_URL || 'https://abhasbx.abdm.gov.in';
const ABDM_GATEWAY_URL = process.env.ABDM_GATEWAY_URL || 'https://dev.abdm.gov.in/api/hiecm/gateway/v3/sessions';
const CLIENT_ID = process.env.ABDM_CLIENT_ID;
const CLIENT_SECRET = process.env.ABDM_CLIENT_SECRET;

async function getToken() {
  const res = await fetch(ABDM_GATEWAY_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'REQUEST-ID': crypto.randomUUID(),
      'TIMESTAMP': new Date().toISOString(),
      'X-CM-ID': 'sbx',
    },
    body: JSON.stringify({ clientId: CLIENT_ID, clientSecret: CLIENT_SECRET, grantType: 'client_credentials' }),
  });
  const d = await res.json();
  console.log('Token status:', res.status);
  return d.accessToken;
}

async function testOtp() {
  const token = await getToken();
  const body = {
    scope: ['abha-login', 'mobile-verify'],
    loginHint: 'abha-number',
    loginId: '91-1234-5678-9012', // test ABHA number (will likely be "not found" which is fine)
    otpSystem: 'abdm',
  };
  console.log('Calling /abha/api/v3/profile/login/request/otp with body:', JSON.stringify(body));
  const res = await fetch(`${ABDM_V3_BASE_URL}/abha/api/v3/profile/login/request/otp`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
      'REQUEST-ID': crypto.randomUUID(),
      'TIMESTAMP': new Date().toISOString(),
      'X-CM-ID': 'sbx',
    },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  console.log('NHA OTP status:', res.status);
  console.log('NHA OTP body:', text);
}

testOtp().catch(e => console.error('Error:', e.message));
