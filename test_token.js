const body = JSON.stringify({
  clientId: process.env.ABDM_CLIENT_ID,
  clientSecret: process.env.ABDM_CLIENT_SECRET,
  grantType: 'client_credentials'
});
console.log('Sending to V3 sessions:', process.env.ABDM_GATEWAY_URL || 'https://dev.abdm.gov.in/api/hiecm/gateway/v3/sessions');
console.log('clientId:', process.env.ABDM_CLIENT_ID);
fetch(process.env.ABDM_GATEWAY_URL || 'https://dev.abdm.gov.in/api/hiecm/gateway/v3/sessions', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body
}).then(r => {
  console.log('Status:', r.status);
  return r.text();
}).then(t => console.log('Response:', t))
  .catch(e => console.error('Error:', e.message));
