const http = require('http');
const d = JSON.stringify({patientId:5, doctorId:12, labIds:[180]});
const req = http.request({
  hostname:'localhost', port:3004,
  path:'/api/lab-consent', method:'POST',
  headers:{'Content-Type':'application/json','Content-Length':d.length}
}, res => {
  let b=''; res.on('data',c=>b+=c);
  res.on('end',()=>{ console.log('STATUS:', res.statusCode); console.log('BODY:', b); });
});
req.write(d); req.end();
