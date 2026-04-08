var fs = require('fs');
var code = fs.readFileSync('c:/Myproject/geo_medmain/frontend/src/i18n.js', 'utf8');
var lines = code.split('\n');

var depth = 0;
var resourceStart = -1;
var opens = [];
var anomalies = [];

for (var i = 30; i < lines.length; i++) {
  var l = lines[i];
  if (l === undefined) continue;
  var t = l.replace(/\r$/, '').trim();
  
  if (t.startsWith('const resources') && resourceStart === -1) {
    resourceStart = i;
  }
  if (resourceStart === -1) continue;
  if (t.startsWith('//')) continue;
  
  // Remove string literals to avoid counting braces inside strings
  var noStr = t;
  noStr = noStr.replace(/"(?:[^"\\]|\\.)*"/g, '""');
  noStr = noStr.replace(/'(?:[^'\\]|\\.)*'/g, "''");
  
  var prevDepth = depth;
  for (var c = 0; c < noStr.length; c++) {
    if (noStr[c] === '{') {
      depth++;
      opens.push({ line: i, depth: depth, content: t.substring(0, 60) });
    } else if (noStr[c] === '}') {
      depth--;
      var lastOpen = opens.pop();
    }
  }
  
  // Track anomalous depths (should be 1, 2, or 3 during resources processing)
  if (depth > 3 || (depth === 3 && !t.includes('translation:'))) {
    anomalies.push({ line: i, depth: depth, prevDepth: prevDepth, content: t.substring(0, 70) });
  }
  
  if (t === '};' && i > resourceStart + 10) {
    break;
  }
}

console.log('Final depth:', depth);
console.log('Open braces remaining (last 5):');
opens.slice(-5).forEach(function(o) { console.log('Line', o.line, 'depth', o.depth, ':', o.content); });
console.log('\nAnomalies (depth > 3):');
anomalies.slice(0, 20).forEach(function(a) { console.log('Line', a.line, 'depth', a.depth, ':', a.content); });
