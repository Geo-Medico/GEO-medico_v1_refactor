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

async function getCertPem(token) {
  const certRes = await fetch(`${ABDM_V3_BASE_URL}/abha/api/v3/profile/public/certificate`, {
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/json', 'REQUEST-ID': crypto.randomUUID(), 'TIMESTAMP': new Date().toISOString(), 'X-CM-ID': 'sbx' },
  });
  const d = await certRes.json();
  const raw = d.publicKey || d.certKey || d.certificate;
  return raw.startsWith('-----') ? raw : `-----BEGIN PUBLIC KEY-----\n${raw}\n-----END PUBLIC KEY-----`;
}

async function encryptRsa(val, pem) {
  return crypto.publicEncrypt(
    { key: pem, padding: crypto.constants.RSA_PKCS1_OAEP_PADDING, oaepHash: 'sha256' },
    Buffer.from(String(val), 'utf8')
  ).toString('base64');
}

async function testOtp(abhaPlaintext, label, token, pem) {
  const encrypted = await encryptRsa(abhaPlaintext, pem);
  const res = await fetch(`${ABDM_V3_BASE_URL}/abha/api/v3/profile/login/request/otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}`, 'REQUEST-ID': crypto.randomUUID(), 'TIMESTAMP': new Date().toISOString(), 'X-CM-ID': 'sbx' },
    body: JSON.stringify({ scope: ['abha-login', 'mobile-verify'], loginHint: 'abha-number', loginId: encrypted, otpSystem: 'abdm' }),
  });
  console.log(`[${label}] ${res.status}: ${await res.text()}`);
}

(async () => {
  const token = await getToken();
  const pem = await getCertPem(token);
  // Test both formats - with dashes and without
  await testOtp('91-4278-7858-2891', 'with-dashes', token, pem);
  await testOtp('91427878582891', 'without-dashes', token, pem);
  // NHA sandbox test ABHA numbers (commonly used)
  await testOtp('91-4321-8765-4321', 'sandbox-test-1', token, pem);
})().catch(e => console.error('Error:', e.message));
