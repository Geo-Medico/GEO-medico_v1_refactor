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
  console.log('Token status:', res.status, 'has token:', !!d.accessToken);
  return d.accessToken;
}

async function encryptRsa(val) {
  const token = await getToken();
  const certRes = await fetch(`${ABDM_V3_BASE_URL}/abha/api/v3/profile/public/certificate`, {
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/json', 'REQUEST-ID': crypto.randomUUID(), 'TIMESTAMP': new Date().toISOString(), 'X-CM-ID': 'sbx' },
  });
  const certText = await certRes.text();
  console.log('Cert status:', certRes.status, 'body:', certText.slice(0, 200));
  const certData = JSON.parse(certText);
  const rawKey = certData.publicKey || certData.certKey || certData.certificate;
  if (!rawKey) { console.error('All cert fields:', Object.keys(certData)); return; }

  const pem = rawKey.startsWith('-----') ? rawKey : `-----BEGIN PUBLIC KEY-----\n${rawKey}\n-----END PUBLIC KEY-----`;
  const encrypted = crypto.publicEncrypt(
    { key: pem, padding: crypto.constants.RSA_PKCS1_OAEP_PADDING, oaepHash: 'sha256' },
    Buffer.from(String(val), 'utf8')
  ).toString('base64');
  console.log('Encrypted OK:', encrypted.slice(0, 40) + '...');
  return encrypted;
}

(async () => {
  const enc = await encryptRsa('91-4278-7858-2891');
  if (!enc) return;

  const token = await getToken();
  const res = await fetch(`${ABDM_V3_BASE_URL}/abha/api/v3/profile/login/request/otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}`, 'REQUEST-ID': crypto.randomUUID(), 'TIMESTAMP': new Date().toISOString(), 'X-CM-ID': 'sbx' },
    body: JSON.stringify({ scope: ['abha-login', 'mobile-verify'], loginHint: 'abha-number', loginId: enc, otpSystem: 'abdm' }),
  });
  console.log('OTP status:', res.status, 'body:', await res.text());
})().catch(e => console.error('Error:', e.message));
