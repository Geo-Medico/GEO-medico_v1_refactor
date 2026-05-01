const {pool}=require('./src/config/database');
pool.query(
  "UPDATE labs SET status='in_progress', collected_at=NOW(), updated_at=NOW() WHERE lab_order_id=15 AND status='ordered'"
).then(r=>{console.log('collected_at OK, rows:'+r.rowCount); return pool.query(
  "UPDATE labs SET status='completed', reviewed_at=NOW(), updated_at=NOW() WHERE lab_order_id=15"
);}).then(r=>{console.log('reviewed_at OK, rows:'+r.rowCount); process.exit(0);}
).catch(e=>{console.error('ERROR:'+e.message); process.exit(1);});
