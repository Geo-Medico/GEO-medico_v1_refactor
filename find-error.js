var fs = require('fs');
var code = fs.readFileSync('c:/Myproject/geo_medmain/frontend/src/i18n.js', 'utf8');
var lines = code.split('\n');

console.log('Total lines:', lines.length);

// Look for stray semicolons inside the resources object (lines 30-2933)
var issues = [];
for (var i = 30; i < 2933; i++) {
  var l = lines[i];
  if (!l) continue;
  var trimmed = l.trim();
  if (trimmed.startsWith('//')) continue;
  if (trimmed === '' || trimmed === '\r') continue;
  // Remove double-quoted strings
  var noStr = l.replace(/"[^"]*"/g, 'X');
  // Remove single-quoted strings (simple approach, may miss escaped quotes)
  noStr = noStr.replace(/'[^']*'/g, 'Y');
  if (noStr.includes(';')) {
    issues.push(i + ': ' + l.substring(0, 80));
  }
}

if (issues.length > 0) {
  console.log('Stray semicolons found:');
  issues.forEach(function(x) { console.log(x); });
} else {
  console.log('No stray semicolons found');
}

// Also check for lines that might have mismatched structure
// Look for lines that are NOT key-value pairs, NOT {, NOT }, NOT blank, NOT comment
var structural = [];
for (var i = 34; i < 2933; i++) {
  var l = lines[i];
  if (!l) continue;
  var t = l.trim().replace(/\r$/, '');
  if (t === '' || t.startsWith('//') || t === '{' || t === '}' || t === '},' || 
      t.startsWith("'") || t.startsWith('"') || t.startsWith('resources') || 
      t === 'translation: {' || t.startsWith('en:') || t.startsWith('hi:') || t.startsWith('or:')) {
    continue;
  }
  structural.push(i + ': ' + t.substring(0, 70));
}
if (structural.length > 0) {
  console.log('\nUnexpected structural lines:');
  structural.slice(0, 20).forEach(function(x) { console.log(x); });
}
