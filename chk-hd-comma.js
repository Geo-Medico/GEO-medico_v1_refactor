const fs=require('fs');
const c=fs.readFileSync('frontend/src/i18n.js','utf8');
const lines=c.split('\n');
const hits=[];
lines.forEach((l,i)=>{if(l.includes('// ── Hospital Dashboard (hd.*)')){hits.push(i+1);}});
console.log('hd.* comment lines (1-based):',hits);
hits.forEach(ln=>{
  console.log('---');
  console.log('line',ln-2,':',JSON.stringify(lines[ln-3]));
  console.log('line',ln-1,':',JSON.stringify(lines[ln-2]));
  console.log('line',ln,  ':',JSON.stringify(lines[ln-1]));
});
