// add-ml-dr-keys.js — Add Malayalam dr.* keys to i18n.js
// Run: node add-ml-dr-keys.js  (from c:\Myproject\geo_medmain)
const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, 'frontend', 'src', 'i18n.js');
let content = fs.readFileSync(filePath, 'utf8');

const mlDrKeys = {
  'dr.hero.tag': 'ഡോക്ടർമാർക്കും പ്രാക്ടീഷണർമാർക്കും',
  'dr.hero.title': 'നിങ്ങളുടെ പ്രാക്ടീസ്, പൂർണ്ണ ഡിജിറ്റൽ',
  'dr.hero.sub': 'അപ്പോയ്ന്റ്മെന്റ് നിയന്ത്രിക്കൂ, ഡിജിറ്റൽ പ്രിസ്ക്രിപ്ഷൻ എഴുതൂ, ലാബ് ടെസ്റ്റ് ഓർഡർ ചെയ്യൂ, ഫലങ്ങൾ അവലോകനം ചെയ്യൂ — ആധുനിക ഡോക്ടർമാർക്കായി നിർമ്മിച്ച ഒരൊറ്റ ഡാഷ്ബോർഡിൽ നിന്ന്.',
  'dr.hero.cta': 'ഡിജിറ്റലായി പ്രാക്ടീസ് ആരംഭിക്കൂ',
  'dr.hero.signin': 'സൈൻ ഇൻ',
  'dr.hero.stat0': 'രോഗി കൺസൾട്ടേഷൻ നോട്ടുകൾ',
  'dr.hero.stat1': 'കടലാസ് രഹിത പ്രിസ്ക്രിപ്ഷനുകൾ',
  'dr.hero.stat2': 'ലാബ് ഫല ഡെലിവറി',
  'dr.hero.stat3': 'കടലാസ് നഷ്ടപ്പെട്ട രേഖകൾ ഇല്ല',
  'dr.workflow.title': 'നിങ്ങളുടെ ക്ലിനിക്കൽ ദിനം എങ്ങനെ ഇരിക്കും',
  'dr.workflow.sub': 'രാവിലെ റൗണ്ടുകൾ മുതൽ വൈകുന്നേരത്തെ നോട്ടുകൾ വരെ — ഓരോ ഘട്ടവും കാര്യക്ഷമം.',
  'dr.step0.label': 'രോഗി എത്തി, നിയോഗിക്കപ്പെട്ടു',
  'dr.step0.desc': 'ആശുപത്രി അല്ലെങ്കിൽ ക്ലിനിക് ഫ്രണ്ട്-ഡെസ്ക് രോഗിയെ രജിസ്റ്റർ ചെയ്ത് നിങ്ങളുടെ ക്യൂവിലേക്ക് നിയോഗിക്കുന്നു. പ്രധാന പരാതിയും മുൻ സന്ദർശന സംഗ്രഹവും സഹിതം റിയൽ-ടൈം അറിയിപ്പ് ലഭിക്കും.',
  'dr.step1.label': 'കൺസൾട്ട് ചെയ്ക, പ്രിസ്ക്രൈബ് ചെയ്ക, റഫർ ചെയ്ക',
  'dr.step1.desc': 'ഡോസേജ്, ദൈർഘ്യം, റീഫിൽ നിർദ്ദേശങ്ങൾ സഹിതം ഘടനാപരമായ ഡിജിറ്റൽ പ്രിസ്ക്രിപ്ഷൻ എഴുതൂ. കൺസൾട്ടേഷൻ നടക്കുമ്പോൾ തന്നെ ലാബ് ടെസ്റ്റ് അല്ലെങ്കിൽ ഇമേജിംഗ് ഓർഡർ ചെയ്യൂ.',
  'dr.step2.label': 'ലാബ് ഫലങ്ങൾ നിങ്ങളുടെ ഡാഷ്ബോർഡിൽ എത്തുന്നു',
  'dr.step2.desc': 'GEO-ബന്ധിത ലാബുകളിൽ നിന്നുള്ള ഫലങ്ങൾ റേഞ്ചിന് പുറത്തുള്ള മൂല്യങ്ങൾക്ക് ഫ്ലാഗോടെ സ്വയം രോഗിയുടെ റെക്കോർഡിൽ ദൃശ്യമാകും. അവലോകനം ചെയ്ക, കുറിക്കുക, ഒരു ക്ലിക്കിൽ ഷെയർ ചെയ്ക.',
  'dr.step3.label': 'നോട്ടുകൾ, അനലിറ്റിക്‌സ്, ഫോളോ-അപ്പുകൾ',
  'dr.step3.desc': 'ICD-10 കോഡുകൾ സഹിതം കൺസൾട്ടേഷൻ നോട്ടുകൾ പൂർത്തിയാക്കൂ, ഫോളോ-അപ്പ് അപ്പോയ്ന്റ്മെന്റ് ഷെഡ്യൂൾ ചെയ്യൂ, അനലിറ്റിക്‌സ് ഡാഷ്ബോർഡ് വഴി രോഗി ഫലങ്ങളുടെ ട്രെൻഡ് ട്രാക്ക് ചെയ്യൂ.',
  'dr.day.title': 'ഒരു സാധാരണ ക്ലിനിക്കൽ ദിനം',
  'dr.day.s1.action': 'രാവിലെ റൗണ്ട് അറിയിപ്പുകൾ',
  'dr.day.s1.detail': '14 രോഗികൾ ക്യൂവിൽ — 3 അടിയന്തര ഫ്ലാഗുകൾ',
  'dr.day.s2.action': 'ആദ്യ കൺസൾട്ടേഷൻ പൂർത്തിയായി',
  'dr.day.s2.detail': 'ഡിജിറ്റൽ പ്രിസ്ക്രിപ്ഷൻ ഇഷ്യൂ ചെയ്തു & ലാബ് ഓർഡർ ചെയ്തു',
  'dr.day.s3.action': 'ലാബ് ഫലങ്ങൾ ലഭിച്ചു',
  'dr.day.s3.detail': '2 ഫലങ്ങൾ ഫ്ലാഗ് ചെയ്തു — ആപ്പിൽ അവലോകനം ചെയ്ത് കുറിച്ചു',
  'dr.day.s4.action': 'വീഡിയോ കൺസൾട്ട് സെഷൻ',
  'dr.day.s4.detail': 'റിമോട്ട് രോഗി ഫോളോ-അപ്പ്, നോട്ടുകൾ സ്വയം സേവ് ചെയ്തു',
  'dr.day.s5.action': 'ദിവസ-അവസാന സംഗ്രഹം',
  'dr.day.s5.detail': 'അനലിറ്റിക്‌സ് ഡാഷ്ബോർഡ് — ഇന്ന് 18 രോഗികൾ',
  'dr.features.title': 'ഡോക്ടർമാർ യഥാർഥത്തിൽ ജോലി ചെയ്യുന്ന വിധത്തിൽ നിർമ്മിച്ചത്',
  'dr.features.sub': 'ഓരോ ഫീച്ചറും ക്ലിനിക്കൽ വർക്ക്ഫ്ലോകൾ കേന്ദ്രീകരിച്ച് ഡിസൈൻ ചെയ്തിരിക്കുന്നു — ഭരണ പരമായതല്ല.',
  'dr.feat0.title': 'സ്മാർട്ട് അപ്പോയ്ന്റ്മെന്റ് ക്യൂ',
  'dr.feat0.desc': 'ഇന്നത്തെ രോഗികളെ പ്രധാന പരാതി, കാത്തിരിപ്പ് സമയം, മുൻ സന്ദർശന എണ്ണം എന്നിവ സഹിതം ഒറ്റ നോട്ടത്തിൽ കാണൂ. ബുക്ക് ചെയ്ത സ്ലോട്ടുകൾക്കൊപ്പം വാക്ക്-ഇൻ നിയന്ത്രിക്കൂ.',
  'dr.feat1.title': 'ഡിജിറ്റൽ പ്രിസ്ക്രിപ്ഷനുകൾ',
  'dr.feat1.desc': 'ICD-10 അല്ലെങ്കിൽ പേര് ഉപയോഗിച്ച് മരുന്ന് തിരയൂ, ഡോസേജ് ദൈർഘ്യം ക്രമീകരിക്കൂ, രോഗിക്ക് ഉടൻ ഫോണിൽ ആക്‌സസ്സ് ചെയ്യാൻ കഴിയുന്ന പ്രിസ്ക്രിപ്ഷൻ ഇഷ്യൂ ചെയ്യൂ.',
  'dr.feat2.title': 'ലാബ് ഓർഡറുകൾ & ഫലങ്ങൾ',
  'dr.feat2.desc': 'നിങ്ങളുടെ ഡാഷ്ബോർഡിൽ നിന്ന് ഏതു ഡയഗ്നോസ്റ്റിക് ടെസ്റ്റും ഓർഡർ ചെയ്യൂ. പങ്കാളി ലാബുകളിൽ നിന്നുള്ള ഫലങ്ങൾ തയ്യാറാകുമ്പോൾ നിങ്ങൾക്കും രോഗിക്കും ഒരേ സമയം അയക്കുന്നു.',
  'dr.feat3.title': 'AI-സഹായിത ക്ലിനിക്കൽ നോട്ടുകൾ',
  'dr.feat3.desc': 'SOAP നോട്ടുകൾ ഡിക്‌റ്റേറ്റ് ചെയ്യൂ അല്ലെങ്കിൽ ടൈപ്പ് ചെയ്യൂ. AI ICD-10 കോഡ് നിർദ്ദേശിക്കും, ഡ്രഗ് ഇന്ററാക്ഷൻ ഫ്ലാഗ് ചെയ്യും, മുൻ സന്ദർശന പാറ്റേൺ സംഗ്രഹിക്കും — ദിവസം 30 മിനിറ്റ് ലാഭിക്കൂ.',
  'dr.feat4.title': 'രോഗി ഹിസ്റ്ററി ടൈംലൈൻ',
  'dr.feat4.desc': 'ഓരോ രോഗിക്കും ഓരോ സന്ദർശനം, പ്രിസ്ക്രിപ്ഷൻ, ലാബ് ഫലം, ഇമേജിംഗ് റിപ്പോർട്ട് — ക്രമാനുഗത കാഴ്ച. എപ്പോഴും കൃത്യം, ഒരിക്കലും നഷ്ടപ്പെടില്ല.',
  'dr.feat5.title': 'ടെലിമെഡിസിൻ / വീഡിയോ കൺസൾട്ട്',
  'dr.feat5.desc': 'രോഗിയുടെ റെക്കോർഡിൽ നിന്ന് HIPAA-അനുസൃത വീഡിയോ കോൾ ആരംഭിക്കൂ. രോഗികൾ ഒരു ടാപ്പിൽ ചേരുന്നു, ആപ്പ് ഡൗൺലോഡ് ആവശ്യമില്ല.',
  'dr.ecosystem.title': 'നിങ്ങളുടെ കണക്റ്റഡ് ക്ലിനിക്കൽ നെറ്റ്‌വർക്ക്',
  'dr.ecosystem.sub': 'GEO എല്ലാ ഓഹരിദാരെയും ബന്ധിപ്പിക്കുന്നതിനാൽ ഡാറ്റ നിങ്ങളിലേക്ക് ഒഴുകുന്നു — തിരിച്ചല്ല.',
  'dr.ecosystem.sends': 'ഡാറ്റ അയക്കുന്നു',
  'dr.ecosystem.yourDashboard': 'ഡോക്ടർ ഡാഷ്ബോർഡ്',
  'dr.ecosystem.delivers': 'ഡെലിവർ ചെയ്യുന്നു',
  'dr.eco0': 'രോഗികൾ',
  'dr.eco1': 'ആശുപത്രികളും ക്ലിനിക്കുകളും',
  'dr.eco2': 'ലാബുകളും ഡയഗ്നോസ്റ്റിക്സും',
  'dr.ecosystem.dest0': 'പ്രിസ്ക്രിപ്ഷൻ → രോഗി',
  'dr.ecosystem.dest1': 'ഓർഡർ → ലാബ് പാർട്ണർ',
  'dr.trusted': 'ഇന്ത്യ മുഴുവൻ ഡോക്ടർമാർ വിശ്വസിക്കുന്നു',
  'dr.form.title': 'GEO-ൽ ഡോക്ടറായി ചേരൂ',
  'dr.form.sub': 'നിലവിലെ അക്കൗണ്ടിൽ സൈൻ ഇൻ ചെയ്യൂ അല്ലെങ്കിൽ പുതിയ പ്രാക്ടീഷണറായി രജിസ്റ്റർ ചെയ്യൂ.',
  'dr.form.tabSignin': 'സൈൻ ഇൻ',
  'dr.form.tabRegister': 'രജിസ്റ്റർ',
  'dr.form.email': 'ഇമെയിൽ വിലാസം',
  'dr.form.password': 'പാസ്‌വേഡ്',
  'dr.form.passwordHint': 'കുറഞ്ഞത് 8 അക്ഷരങ്ങൾ',
  'dr.form.confirm': 'പാസ്‌വേഡ് സ്ഥിരീകരിക്കൂ',
  'dr.form.firstName': 'പേരിൻ്റെ ആദ്യഭാഗം',
  'dr.form.lastName': 'പേരിൻ്റെ അവസാനഭാഗം',
  'dr.form.phone': 'ഫോൺ നമ്പർ',
  'dr.form.specialization': 'സ്പെഷ്യലൈസേഷൻ',
  'dr.form.license': 'മെഡിക്കൽ ലൈസൻസ് / രജിസ്ട്രേഷൻ നമ്പർ',
  'dr.form.hospital': 'ആശുപത്രി അഫിലിയേഷൻ (ഐച്ഛികം)',
  'dr.form.signinBtn': 'സൈൻ ഇൻ',
  'dr.form.noAccount': 'അക്കൗണ്ട് ഇല്ലേ?',
  'dr.form.registerLink': 'ഇവിടെ രജിസ്റ്റർ ചെയ്യൂ',
  'dr.form.submit': 'ഡോക്ടർ അക്കൗണ്ട് ഉണ്ടാക്കൂ',
  'dr.form.alreadyReg': 'ഇതിനകം രജിസ്റ്റർ ചെയ്തിട്ടുണ്ടോ?',
  'dr.form.signinLink': 'ഇവിടെ സൈൻ ഇൻ ചെയ്യൂ',
  'dr.form.success.title': 'അപേക്ഷ സമർപ്പിച്ചു!',
  'dr.form.success.sub': 'നിങ്ങളുടെ ഡോക്ടർ അക്കൗണ്ട് അവലോകനത്തിലാണ്. യോഗ്യതകൾ പരിശോധിച്ച് അക്കൗണ്ട് സജീവമാക്കിക്കഴിഞ്ഞാൽ ഇമെയിൽ ലഭിക്കും.',
  'dr.form.backHome': 'ഹോമിലേക്ക് മടങ്ങൂ',
};

const order = ['en','hi','or','ml','mr','te','ta','kn','bn'];

function insertIntoBlock(lang, newLines) {
  const i = order.indexOf(lang);
  const start = content.indexOf(`\r\n  ${lang}: {`);
  const nextLang = order[i + 1];
  const end = nextLang ? content.indexOf(`\r\n  ${nextLang}: {`) : content.lastIndexOf('\r\n};');
  let block = content.slice(start, end);
  let cm = '\r\n\r\n    },\r\n\r\n  },';
  let ci = block.lastIndexOf(cm);
  if (ci < 0) { cm = '\r\n    },\r\n  },'; ci = block.lastIndexOf(cm); }
  if (ci < 0) { console.error('No close marker found for', lang); process.exit(1); }
  block = block.slice(0, ci) + '\r\n\r\n' + newLines + block.slice(ci);
  content = content.slice(0, start) + block + content.slice(end);
}

const mlKeyLines = Object.entries(mlDrKeys)
  .map(([k, v]) => `      '${k}': '${v}',`)
  .join('\r\n');

insertIntoBlock('ml', `      // ── Doctor Partner page ──────────────────────────────────────────────\r\n${mlKeyLines}`);

fs.writeFileSync(filePath, content, 'utf8');

// Verify
const c2 = fs.readFileSync(filePath, 'utf8');
const mlStart = c2.indexOf('\r\n  ml: {');
const mrStart = c2.indexOf('\r\n  mr: {');
const mlBlock = c2.slice(mlStart, mrStart);
const count = (mlBlock.match(/'dr\./g) || []).length;
console.log('ml dr.* count:', count, '(expected 78)');
