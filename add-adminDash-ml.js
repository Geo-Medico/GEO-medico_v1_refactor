// add-adminDash-ml.js  — adds adminDash.* Malayalam keys to i18n.js
const fs = require('fs');
const FILE = './frontend/src/i18n.js';
let content = fs.readFileSync(FILE, 'utf8');

// 130 Malayalam translations for adminDash.*
const ML_KEYS = `
      // ── Admin Dashboard (adminDash.*) ─────────────────────────────────────
      'adminDash.nav.overview': 'അവലോകനം',
      'adminDash.nav.users': 'ഉപയോക്താക്കൾ',
      'adminDash.nav.hospitals': 'ആശുപത്രികൾ',
      'adminDash.nav.doctors': 'ഡോക്ടർമാർ',
      'adminDash.nav.appointments': 'അപ്പോയ്ന്റ്മെന്റുകൾ',
      'adminDash.nav.beds': 'കിടക്കകൾ',
      'adminDash.nav.lab-requests': 'ലാബ് അഭ്യർഥനകൾ',
      'adminDash.nav.demo-requests': 'ഡെമോ അഭ്യർഥനകൾ',
      'adminDash.nav.care-plans': 'ചികിത്സാ പദ്ധതികൾ',
      'adminDash.roles.patient': 'രോഗികൾ',
      'adminDash.roles.doctor': 'ഡോക്ടർമാർ',
      'adminDash.roles.hospital': 'ആശുപത്രികൾ',
      'adminDash.roles.lab': 'ലാബുകൾ',
      'adminDash.roles.nurse': 'നഴ്‌സുമാർ',
      'adminDash.roles.admin': 'അഡ്മിൻ',
      'adminDash.kpi.totalAppointments': 'ആകെ അപ്പോയ്ന്റ്മെന്റുകൾ',
      'adminDash.kpi.appointmentsServed': 'സേവിച്ച അപ്പോയ്ന്റ്മെന്റുകൾ',
      'adminDash.kpi.demoRequests': 'ഡെമോ അഭ്യർഥനകൾ',
      'adminDash.kpi.pendingApprovals': 'തീർപ്പുകൽപ്പിക്കാത്ത അനുമതികൾ',
      'adminDash.sidebar.adminPanel': 'അഡ്മിൻ പാനൽ',
      'adminDash.sidebar.superAdmin': 'സൂപ്പർ അഡ്മിൻ',
      'adminDash.loading': 'ഡാഷ്‌ബോർഡ് ലോഡ് ചെയ്യുന്നു…',
      'adminDash.refreshAll': 'എല്ലാ ഡേറ്റയും പുതുക്കുക',
      'adminDash.userSub.all': 'എല്ലാം',
      'adminDash.userSub.hospitals': 'ആശുപത്രികൾ',
      'adminDash.userSub.doctors': 'ഡോക്ടർമാർ',
      'adminDash.userSub.patients': 'രോഗികൾ',
      'adminDash.userSub.labs': 'ലാബുകൾ',
      'adminDash.overview.apptTrend': 'അപ്പോയ്ന്റ്മെന്റ് ട്രെൻഡ്',
      'adminDash.overview.totalAllTime': 'ആകെ (സർവകാലം)',
      'adminDash.overview.served': 'സേവിച്ചത്',
      'adminDash.overview.userDist': 'ഉപയോക്തൃ വിതരണം',
      'adminDash.overview.totalLabel': 'ആകെ',
      'adminDash.overview.recentActivities': 'സമീപകാല പ്രവർത്തനങ്ങൾ',
      'adminDash.overview.live': 'തത്സമയം',
      'adminDash.overview.noPendingActivity': 'ഒരു തീർപ്പുകൽപ്പിക്കാത്ത പ്രവർത്തനവുമില്ല',
      'adminDash.overview.pendingApprovals': 'തീർപ്പുകൽപ്പിക്കാത്ത അനുമതികൾ',
      'adminDash.overview.seeAllUsers': 'എല്ലാ ഉപയോക്താക്കളും കാണുക →',
      'adminDash.overview.allUpToDate': 'എല്ലാം കാലികമാണ്',
      'adminDash.status.approved': 'അനുമതി ലഭിച്ചത്',
      'adminDash.status.pending': 'തീർപ്പുകൽപ്പിക്കാത്തത്',
      'adminDash.status.rejected': 'നിരസിച്ചത്',
      'adminDash.status.active': 'സജീവം',
      'adminDash.status.inactive': 'നിഷ്ക്രിയം',
      'adminDash.approval.user': 'ഉപയോക്താവ്',
      'adminDash.approval.provider': 'ദാതാവ്',
      'adminDash.col.nameEntity': 'പേര് / സ്ഥാപനം',
      'adminDash.col.name': 'പേര്',
      'adminDash.col.email': 'ഇ-മെയിൽ',
      'adminDash.col.role': 'റോൾ',
      'adminDash.col.status': 'സ്ഥിതി',
      'adminDash.col.actions': 'നടപടികൾ',
      'adminDash.col.type': 'തരം',
      'adminDash.col.date': 'തീയതി',
      'adminDash.col.joined': 'ചേർന്ന തീയതി',
      'adminDash.col.license': 'ലൈസൻസ്',
      'adminDash.col.phone': 'ഫോൺ',
      'adminDash.col.address': 'വിലാസം',
      'adminDash.col.specialization': 'സ്പെഷ്യലൈസേഷൻ',
      'adminDash.col.fee': 'ഫീസ്',
      'adminDash.col.depts': 'വകുപ്പുകൾ',
      'adminDash.col.total': 'ആകെ',
      'adminDash.col.occupied': 'ഉപയോഗത്തിൽ',
      'adminDash.col.available': 'ലഭ്യം',
      'adminDash.col.occupancyPct': 'ഉപയോഗ %',
      'adminDash.col.occupancy': 'ഉപയോഗം',
      'adminDash.col.totalAppts': 'ആകെ അപ്പോ.',
      'adminDash.col.completed': 'പൂർത്തിയായത്',
      'adminDash.col.pending': 'തീർപ്പുകൽപ്പിക്കാത്തത്',
      'adminDash.col.dept': 'വകുപ്പ്',
      'adminDash.col.hospital': 'ആശുപത്രി',
      'adminDash.col.totalBeds': 'ആകെ കിടക്കകൾ',
      'adminDash.users.title': 'ഉപയോക്താക്കൾ ({{count}})',
      'adminDash.users.searchPlaceholder': 'പേര് / ഇ-മെയിൽ തിരയുക…',
      'adminDash.users.noData': 'ഉപയോക്താക്കൾ ഒന്നും കണ്ടെത്തിയില്ല',
      'adminDash.hospitals.title': 'ആശുപത്രികൾ ({{count}})',
      'adminDash.hospitals.noData': 'ആശുപത്രികൾ ഒന്നും കണ്ടെത്തിയില്ല',
      'adminDash.hospitals.backBtn': 'ആശുപത്രികളിലേക്ക് മടങ്ങുക',
      'adminDash.hospitals.loadingDept': 'വകുപ്പ് ഡേറ്റ ലോഡ് ചെയ്യുന്നു…',
      'adminDash.hospitals.noDetail': 'ഈ ആശുപത്രിക്ക് വകുപ്പ് ഡേറ്റ ലഭ്യമല്ല.',
      'adminDash.hospitals.deptSummary': 'വകുപ്പ് സംഗ്രഹം',
      'adminDash.dept.beds': 'കിടക്കകൾ',
      'adminDash.dept.appts': 'അപ്പോയ്ന്റ്മെന്റുകൾ',
      'adminDash.dept.occupied': 'ഉപയോഗത്തിൽ',
      'adminDash.dept.available': 'ലഭ്യം',
      'adminDash.dept.total': 'ആകെ',
      'adminDash.dept.completed': 'പൂർത്തിയായത്',
      'adminDash.dept.pending': 'തീർപ്പുകൽപ്പിക്കാത്തത്',
      'adminDash.doctors.title': 'ഡോക്ടർമാർ ({{count}})',
      'adminDash.doctors.noData': 'ഡോക്ടർമാർ ഒന്നും കണ്ടെത്തിയില്ല',
      'adminDash.appt.totalAllTime': 'ആകെ (സർവകാലം)',
      'adminDash.appt.servedCompleted': 'സേവിച്ചത് / പൂർത്തിയായത്',
      'adminDash.appt.inDataset': 'ഡേറ്റാസെറ്റിൽ',
      'adminDash.appt.trend': 'അപ്പോയ്ന്റ്മെന്റ് ട്രെൻഡ്',
      'adminDash.chart.daily': 'ദൈനംദിനം',
      'adminDash.chart.weekly': 'ആഴ്ചതോറും',
      'adminDash.chart.monthly': 'മാസം തോറും',
      'adminDash.chart.yearly': 'വർഷം തോറും',
      'adminDash.chart.noData': 'ഈ കാലയളവിൽ ഡേറ്റ ഇല്ല',
      'adminDash.chart.totalUsers': 'ആകെ ഉപയോക്താക്കൾ',
      'adminDash.beds.departments': 'വകുപ്പുകൾ',
      'adminDash.beds.totalBeds': 'ആകെ കിടക്കകൾ',
      'adminDash.beds.occupied': 'ഉപയോഗത്തിൽ',
      'adminDash.beds.available': 'ലഭ്യം',
      'adminDash.beds.occupancy': 'പ്ലാറ്റ്‌ഫോം-വ്യാപക ഉപയോഗം',
      'adminDash.beds.breakdown': 'ആശുപത്രി-തിരിച്ചുള്ള വിശദാംശം',
      'adminDash.beds.trend': 'കിടക്ക ഉപയോഗ ട്രെൻഡ്',
      'adminDash.beds.noData': 'പ്രവേശന ഡേറ്റ ഇല്ല',
      'adminDash.labReqs.total': 'ആകെ അഭ്യർഥനകൾ',
      'adminDash.labReqs.pending': 'തീർപ്പുകൽപ്പിക്കാത്തത്',
      'adminDash.labReqs.accepted': 'അംഗീകരിച്ചത്',
      'adminDash.labReqs.subTotal': 'സർവകാലം',
      'adminDash.labReqs.subPending': 'ലാബ് കാത്തിരിക്കുന്നു',
      'adminDash.labReqs.subAccepted': 'ലാബ് അംഗീകരിച്ചു',
      'adminDash.demoReqs.title': 'ഡെമോ അഭ്യർഥനകൾ ({{count}})',
      'adminDash.demoReqs.noData': 'ഡെമോ അഭ്യർഥനകൾ ഒന്നുമില്ല',
      'adminDash.demoReqs.col.org': 'സ്ഥാപനം',
      'adminDash.demoReqs.col.msg': 'സന്ദേശം',
      'adminDash.demoReqs.statusNew': 'പുതിയത്',
      'adminDash.demoReqs.statusContacted': 'ബന്ധപ്പെട്ടു',
      'adminDash.demoReqs.statusScheduled': 'ഷെഡ്യൂൾ ചെയ്തു',
      'adminDash.demoReqs.statusClosed': 'അടച്ചു',
      'adminDash.edit.hospital': 'ആശുപത്രി എഡിറ്റ് ചെയ്യുക — {{name}}',
      'adminDash.edit.doctor': 'ഡോക്ടർ എഡിറ്റ് ചെയ്യുക — {{name}}',
      'adminDash.resetPw.title': 'പാസ്‌വേഡ് റീസെറ്റ് ചെയ്യുക — {{name}}',
      'adminDash.resetPw.minChars': 'കുറഞ്ഞത് 8 അക്ഷരങ്ങൾ',
      'adminDash.resetPw.label': 'പുതിയ പാസ്‌വേഡ്',
      'adminDash.activity.newRegistration': 'പുതിയ {{role}} രജിസ്‌ട്രേഷൻ',
      'adminDash.activity.providerRequest': 'ദാതാവ് അഭ്യർഥന ({{type}})',
      'adminDash.btn.refresh': 'പുതുക്കുക',`;

// Find the ml block boundaries
const mlStart = content.indexOf('\r\n  ml: {');
const mrStart = content.indexOf('\r\n  mr: {');
const mlBlock = content.slice(mlStart, mrStart);

// Find close marker in ml block
let cm = '\r\n    },\r\n  },';
let ci = mlBlock.lastIndexOf(cm);
if (ci < 0) {
  cm = '\r\n\r\n    },\r\n\r\n  },';
  ci = mlBlock.lastIndexOf(cm);
}
if (ci < 0) { console.error('No close marker found for ml'); process.exit(1); }

// Check if adminDash keys already exist
if (mlBlock.includes("'adminDash.nav.overview'")) {
  console.log('adminDash keys already exist in ml block — nothing to do');
  process.exit(0);
}

// Insert before close marker (with CRLF)
const newBlock = mlBlock.slice(0, ci) + '\r\n' + ML_KEYS.replace(/\n/g, '\r\n') + mlBlock.slice(ci);
content = content.slice(0, mlStart) + newBlock + content.slice(mrStart);

fs.writeFileSync(FILE, content, 'utf8');
console.log('Done — adminDash Malayalam keys inserted');

// Verify
const verify = fs.readFileSync(FILE, 'utf8');
const mlV = verify.slice(verify.indexOf('\r\n  ml: {'), verify.indexOf('\r\n  mr: {'));
const count = [...mlV.matchAll(/'adminDash\.[^']+'/g)].length / 2; // each appears twice (key: value)
const keys = [...mlV.matchAll(/'(adminDash\.[^']+)':/g)].length;
console.log('adminDash keys in ml now:', keys);
