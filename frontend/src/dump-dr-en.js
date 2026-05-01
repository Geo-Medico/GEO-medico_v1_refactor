const fs=require('fs');
const c=fs.readFileSync('i18n.js','utf8');
const enStart = c.indexOf('\r\n  en: {');
const hiStart = c.indexOf('\r\n  hi: {');
const enBlock = c.slice(enStart, hiStart);
const lines = enBlock.split('\n').filter(l => l.trim().startsWith("'dr."));
console.log(lines.map(l=>l.trim()).join('\n'));
