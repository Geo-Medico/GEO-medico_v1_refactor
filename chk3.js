const fs=require('fs');
const c=fs.readFileSync('frontend/src/pages/HospitalDashboard.jsx','utf8');
const i1=c.indexOf('Department Portal');
console.log('Dept Portal ctx:', JSON.stringify(c.slice(i1-80,i1+100)));
const i2=c.indexOf("'Bed', 'Patient'");
console.log('Discharge table headers ctx:', JSON.stringify(c.slice(i2-80,i2+160)));
const i3=c.indexOf('Plan Tier');
console.log('Plan Tier ctx:', JSON.stringify(c.slice(i3-80,i3+120)));
