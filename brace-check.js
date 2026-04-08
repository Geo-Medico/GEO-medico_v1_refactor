var fs = require('fs');
var code = fs.readFileSync('c:/Myproject/geo_medmain/frontend/src/i18n.js', 'utf8');
var lines = code.split('\n');

// Count braces in the resources section (lines 30 to 2933+)
var depth = 0;
var resourceStart = -1;
var resourceEnd = -1;
var extraClose = [];
var stackHistory = [];

for (var i = 30; i < lines.length; i++) {
  var l = lines[i];
  if (l === undefined) continue;
  var t = l.replace(/\r$/, '').trim();
  
  // Track resources= start
  if (t.startsWith('const resources') && resourceStart === -1) {
    resourceStart = i;
  }
  
  if (resourceStart === -1) continue;
  
  // Skip comment lines
  if (t.startsWith('//')) continue;
  
  // Remove string content to avoid counting braces inside strings
  var noStr = t.replace(/"(?:[^"\\]|\\.)*"/g, '""').replace(/'(?:[^'\\]|\\.)*'/g, "''");
  
  var opens = (noStr.match(/\{/g) || []).length;
  var closes = (noStr.match(/\}/g) || []).length;
  
  depth += opens - closes;
  
  if (depth < 0) {
    extraClose.push({ line: i, content: t.substring(0, 70), depth: depth });
  }
  
  if (depth === 0 && resourceStart !== -1 && resourceEnd === -1 && i > resourceStart) {
    resourceEnd = i;
    console.log('Resources object ends at line:', i, '(content:', t.substring(0, 40), ')');
    break;
  }
  
  // Log every time depth goes to 0 within the block
  if (depth === 0 && i > resourceStart) {
    stackHistory.push({ line: i, content: t.substring(0, 40) });
  }
}

console.log('Final depth at end of resources:', depth);
if (extraClose.length > 0) {
  console.log('Extra closes found:');
  extraClose.forEach(function(x) { console.log(x.line, x.depth, x.content); });
}
if (stackHistory.length > 0) {
  console.log('Depth=0 events after resources start:');
  stackHistory.slice(0, 10).forEach(function(x) { console.log(x.line, x.content); });
}
