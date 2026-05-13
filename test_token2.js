const crypto = require('crypto');
const body = JSON.stringify({
  clientId: process.env.ABDM_CLIENT_ID,
  clientSecret: process.env.ABDM_CLIENT_SECRET,
  grantType: 'client_credentials'
});
console.log('clientId:', process.env.ABDM_CLIENT_ID);
fetch('https://dev.abdm.gov.in/api/hiecm/gateway/v3/sessions', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'REQUEST-ID': crypto.randomUUID(),
    'TIMESTAMP': new Date().toISOString(),
    'X-CM-ID': 'sbx'
  },
  body
}).then(r => r.text().then(t => ({ s: r.status, t })))
  .then(d => console.log('Status:', d.s, '\nBody:', d.t))
  .catch(e => console.error('Error:', e.message));
