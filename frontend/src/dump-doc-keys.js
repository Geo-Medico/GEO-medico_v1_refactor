const fs=require('fs');
const c=fs.readFileSync('pages/DoctorPartner.jsx','utf8');
const keys=c.match(/t\('([^']+)'\)/g)||[];
const unique=[...new Set(keys)].sort();
console.log(unique.join('\n'));
console.log('\nTotal:', unique.length);
