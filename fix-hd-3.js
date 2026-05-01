const fs=require('fs');
const path=require('path');
const filePath=path.join(__dirname,'frontend','src','pages','HospitalDashboard.jsx');
let c=fs.readFileSync(filePath,'utf8');
const hasCRLF=c.includes('\r\n');
if(hasCRLF) c=c.replace(/\r\n/g,'\n');
let n=0;
function rep(from,to,d){
  if(!c.includes(from)){console.warn('NOT FOUND:',d);return;}
  c=c.replace(from,to);n++;console.log('ok',d);
}
// 1. DeptLogin chip - double quotes, 8-space indent
rep(
  `        <Chip label="Department Portal" size="small"`,
  `        <Chip label={t('hd.deptLogin.chip')} size="small"`,
  'DeptLogin chip'
);
// 2. Discharge table headers - correct indentation from file
rep(
  `                                    {['Bed', 'Patient', 'Department', 'Admitted', 'Discharged', 'LOS', 'Diagnosis', 'Discharged By'].map((h) => (`,
  `                                    {[t('hd.beds.colBed'), t('hd.table.patient'), t('hd.table.department'), t('hd.beds.colAdmitted'), t('hd.beds.colDischarged'), t('hd.beds.colLOS'), t('hd.beds.colDiagnosis'), t('hd.beds.colDischargedBy')].map((h) => (`,
  'Discharge table headers'
);
// 3. Plan Tier - double quotes, correct indentation
rep(
  `                          <TextField select label="Plan Tier" size="small" fullWidth`,
  `                          <TextField select label={t('hd.billing.planTier')} size="small" fullWidth`,
  'Plan Tier label'
);
if(hasCRLF) c=c.replace(/\n/g,'\r\n');
fs.writeFileSync(filePath,c,'utf8');
console.log('Done.',n,'fixes');
