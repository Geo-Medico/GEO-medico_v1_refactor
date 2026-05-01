var jwt = require('jsonwebtoken');
var http = require('http');
var secret = 'healthcare-jwt-secret-key-10752';
var token = jwt.sign({id:12, role:'doctor'}, secret, {expiresIn:'1h'});
console.log('Token:', token.slice(0,30) + '...');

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
  res.on('end', function() { console.log('Status:', res.statusCode, 'Body:', body); });
});
req.on('error', function(e) { console.error('Error:', e.message); });
req.write('{}');
req.end();
