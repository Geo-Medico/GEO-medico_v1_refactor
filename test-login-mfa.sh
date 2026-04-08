#!/bin/bash
node -e "
const http = require('http');
const body = JSON.stringify({email:'2025bidip@gmail.com',password:'Admin@2025'});
const req = http.request({hostname:'localhost',port:3001,path:'/api/auth/login',method:'POST',headers:{'Content-Type':'application/json','Content-Length':Buffer.byteLength(body)}}, res => {
  let d=''; res.on('data',c=>d+=c); res.on('end',()=>{
    const r=JSON.parse(d);
    console.log('STATUS:', res.statusCode);
    console.log('mfaRequired:', r.mfaRequired);
    console.log('hasToken:', !!r.token);
    console.log('role:', r.user && r.user.role);
  });
});
req.write(body); req.end();
"
