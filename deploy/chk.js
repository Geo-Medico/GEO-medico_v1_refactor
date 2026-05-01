const {pool}=require('./src/config/database');
pool.query("SELECT column_name FROM information_schema.columns WHERE table_name='lab_combo_package_tests' ORDER BY ordinal_position")
  .then(r=>{console.log('COLS:',r.rows.map(x=>x.column_name).join(',')); process.exit(0);})
  .catch(e=>{console.error('ERR:',e.message); process.exit(1);});
