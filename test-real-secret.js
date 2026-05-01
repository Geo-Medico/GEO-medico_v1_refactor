// Test go-online with the REAL user-service JWT secret
var jwt = require('jsonwebtoken');
var http = require('http');

// This is what user-service actually signs with
var secret = 'your-secret-key-change-in-production';
var token = jwt.sign({ id: 12, role: 'doctor' }, secret, { expiresIn: '1h' });
console.log('Token (user-service secret):', token.slice(0, 30) + '...');

var opts = {
  hostname: 'localhost',
  port: 3002,
  path: '/api/providers/12/go-online',
  method: 'POST',
  headers: {
    'Authorization': 'Bearer ' + token,
    'Content-Type': 'application/json',
    'Content-Length': 2
  }
};

var req = http.request(opts, function(res) {
  var body = '';
  res.on('data', function(d) { body += d; });
  res.on('end', function() {
    console.log('Status:', res.statusCode);
    console.log('Body:', body.slice(0, 200));
  });
});
req.on('error', function(e) { console.error('Error:', e.message); });
req.write('{}');
req.end();
