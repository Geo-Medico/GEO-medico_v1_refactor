var fs = require('fs');
var code = fs.readFileSync('c:/Myproject/geo_medmain/frontend/src/i18n.js', 'utf8');
var lines = code.split('\n');

var depth = 0;
var inResources = false;
var depthHistory = [];

for (var i = 30; i < lines.length; i++) {
  var l = lines[i];
  if (l === undefined) continue;
  var t = l.replace(/\r$/, '').trim();
  
  if (t.startsWith('const resources')) inResources = true;
  if (!inResources) continue;
  if (t.startsWith('//')) continue;
  
  var noStr = t.replace(/"(?:[^"\\]|\\.)*"/g, '""').replace(/'(?:[^'\\]|\\.)*'/g, "''");
  
  var prevDepth = depth;
  for (var c = 0; c < noStr.length; c++) {
    if (noStr[c] === '{') depth++;
    else if (noStr[c] === '}') depth--;
  }
  
  // Log when depth changes
  if (prevDepth !== depth) {
    depthHistory.push({ line: i, prevDepth: prevDepth, newDepth: depth, content: t.substring(0, 60) });
  }
  
  if (t === '};' && i > 35) break;
}

console.log('Final depth:', depth);
console.log('\nAll depth changes:');
depthHistory.forEach(function(h) {
  console.log('L' + h.line + ' ' + h.prevDepth + '->' + h.newDepth + ' : ' + h.content);
});
