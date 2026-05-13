const h=require('http');
const req=h.request({hostname:'provider-service',port:3002,path:'/api/providers/12/go-offline',method:'POST',headers:{'Content-Type':'application/json','Content-Length':2}},function(r){console.log('STATUS:'+r.statusCode)});
req.on('error',function(e){console.log('ERR:'+e.message)});
req.setTimeout(8000,function(){console.log('TIMEOUT')});
req.write('{}');
req.end();
