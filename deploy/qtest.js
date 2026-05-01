const {pool}=require('./src/config/database');
const sql = `SELECT lcp.*, lp.name AS lab_name FROM lab_combo_packages lcp LEFT JOIN providers lp ON lp.id=lcp.lab_provider_id LEFT JOIN lab_combo_package_tests lcpt ON lcpt.package_id=lcp.id LEFT JOIN lab_test_master tm ON tm.id=lcpt.test_master_id WHERE lcp.is_active=TRUE GROUP BY lcp.id,lp.name`;
pool.query(sql).then(r=>{console.log("OK rows:"+r.rowCount); process.exit(0);}).catch(e=>{console.error("ERROR:"+e.message); process.exit(1);});
