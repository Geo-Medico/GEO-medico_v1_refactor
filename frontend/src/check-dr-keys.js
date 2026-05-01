const fs=require('fs');
const c=fs.readFileSync('i18n.js','utf8');
// Check each language block for dr.* keys
const langs = ['en','hi','or','ml','mr','te','ta','kn','bn'];
for (const lang of langs) {
  const start = c.indexOf(`\r\n  ${lang}: {`);
  const nextLang = langs[langs.indexOf(lang)+1];
  const end = nextLang ? c.indexOf(`\r\n  ${nextLang}: {`) : c.indexOf('\r\n};');
  const block = c.slice(start, end);
  const drKeys = (block.match(/'dr\.[^']+'/g)||[]);
  console.log(`${lang}: ${drKeys.length} dr.* keys`);
}
// Also dump the English dr.* values
const enStart = c.indexOf('\r\n  en: {');
const hiStart = c.indexOf('\r\n  hi: {');
const enBlock = c.slice(enStart, hiStart);
const lines = enBlock.split('\n').filter(l => l.trim().startsWith("'dr."));
console.log('\nEnglish dr.* sample:');
lines.slice(0,10).forEach(l => console.log(l.trim()));
