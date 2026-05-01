const fs=require('fs');
const c=fs.readFileSync('frontend/src/i18n.js','utf8');
const order=['en','hi','or','ml','mr','te','ta','kn','bn'];
function bounds(lang){const i=order.indexOf(lang);const s=c.indexOf('\r\n  '+lang+': {');const n=order[i+1];const e=n?c.indexOf('\r\n  '+n+': {'):c.lastIndexOf('\r\n};');return{s,e};}
const{s,e}=bounds('en');
const block=c.slice(s,e);
const lines=block.split('\n').filter(l=>l.includes("'dr."));
lines.forEach(l=>console.log(l.trim().substring(0,160)));
