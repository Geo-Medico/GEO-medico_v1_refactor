var jwt = require('jsonwebtoken');
var http = require('http');
var secret = 'healthcare-jwt-secret-key-10752';
var token = jwt.sign({id:12, role:'doctor'}, secret, {expiresIn:'1h'});
console.log('Token prefix:', token.slice(0,40));

// Test via gateway (localhost:8080 as seen from inside the VM host network)
var opts = {
  hostname: 'api-gateway',
  port: 8080,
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
    console.log('Via api-gateway - Status:', res.statusCode);
    console.log('Body:', body.slice(0, 300));
  });
});
req.on('error', function(e) { console.error('Request error:', e.message); });
req.write('{}');
req.end();
