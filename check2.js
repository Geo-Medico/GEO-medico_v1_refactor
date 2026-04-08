var fs = require('fs');
var code = fs.readFileSync('c:/Myproject/geo_medmain/frontend/src/i18n.js', 'utf8');
var lines = code.split('\n');
// Find structurally anomalous lines in resources section
var issues = [];
for (var i = 34; i < 2929; i++) {
  var l = lines[i];
  if (l === undefined) continue;
  var t = l.replace(/\r$/, '').trim();
  if (t === '' || t.startsWith('//')) continue;
  var isKeyVal = /^'[^']+'\s*:/.test(t);
  var isDouble = /^"[^"]+"\s*:/.test(t);  
  var isBrace = /^[{}]/.test(t) || t === '},' || t === '}' || t.endsWith(': {') || t.endsWith(': {,');
  if (!isKeyVal && !isDouble && !isBrace) {
    issues.push(i + ': ' + t.substring(0, 70));
  }
}
if (issues.length > 0) {
  issues.slice(0, 20).forEach(function(x) { console.log(x); });
} else {
  console.log('No structural issues');
}
