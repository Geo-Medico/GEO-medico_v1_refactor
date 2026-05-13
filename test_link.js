const body = JSON.stringify({ abhaNumber: '11-1234-5678-9012' });
fetch('http://localhost:3001/api/abha/link-existing/request-otp', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer fake-token' },
  body
}).then(r => r.text().then(t => ({ s: r.status, t }))).then(d => console.log('Status:', d.s, '\nBody:', d.t));
