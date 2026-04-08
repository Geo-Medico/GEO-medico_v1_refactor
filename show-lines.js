var ls=require('fs').readFileSync('c:/Myproject/geo_medmain/frontend/src/i18n.js','utf8').split('\n');
for(var i=1017;i<=1026;i++)console.log(i,JSON.stringify(ls[i]));
console.log('---')
for(var i=1988;i<=1997;i++)console.log(i,JSON.stringify(ls[i]));