const fs=require('fs');
const c=fs.readFileSync('frontend/src/pages/HospitalDashboard.jsx','utf8');
console.log('Lines:', c.split('\n').length);
console.log('Has useTranslation:', c.includes('useTranslation'));
// Find any t( usage
const allT = [];
let re = /t\(/g, m;
while((m=re.exec(c))!==null) allT.push(m.index);
console.log('t( occurrences:', allT.length);
allT.slice(0,3).forEach(i=>console.log('  ctx:', c.slice(i-20,i+60)));

// Check first 100 lines
console.log('\n--- First 50 lines ---');
c.split('\n').slice(0,50).forEach((l,i)=>console.log(i+1,l));
