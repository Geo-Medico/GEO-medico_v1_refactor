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

async function getCert(token) {
  const res = await fetch(`${ABDM_V3_BASE_URL}/abha/api/v3/profile/public/certificate`, {
    headers: { Authorization: `Bearer ${token}`, 'REQUEST-ID': crypto.randomUUID(), 'TIMESTAMP': new Date().toISOString(), 'X-CM-ID': 'sbx' },
  });
  const d = await res.json();
  return d.publicKey || d.certKey || d.certificate;
}

async function encryptRsa(val, pem) {
  return crypto.publicEncrypt(
    { key: pem, padding: crypto.constants.RSA_PKCS1_OAEP_PADDING, oaepHash: 'sha256' },
    Buffer.from(String(val), 'utf8')
  ).toString('base64');
}

(async () => {
  const token = await getToken();
  const pem = await getCert(token);
  console.log('Cert fetched:', pem ? 'OK' : 'MISSING');

  // Encrypt the ABHA number (without dashes - just the digits)
  const abhaNumber = '91-4278-7858-2891'; // test ABHA number format
  const encryptedAbha = await encryptRsa(abhaNumber, pem);
  console.log('Encrypted ABHA:', encryptedAbha.slice(0, 40) + '...');

  const body = { scope: ['abha-login', 'mobile-verify'], loginHint: 'abha-number', loginId: encryptedAbha, otpSystem: 'abdm' };
  const res = await fetch(`${ABDM_V3_BASE_URL}/abha/api/v3/profile/login/request/otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}`, 'REQUEST-ID': crypto.randomUUID(), 'TIMESTAMP': new Date().toISOString(), 'X-CM-ID': 'sbx' },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  console.log('OTP request status:', res.status);
  console.log('OTP request body:', text);
})().catch(e => console.error('Error:', e.message));
