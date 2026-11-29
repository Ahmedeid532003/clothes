const fs = require('fs');
const b = fs.readFileSync('.tmp-studio-B1-reports.js', 'utf8');
// Find the reports array
const idx = b.indexOf('titleAr:');
console.log('first titleAr', idx);
// Dump a large chunk around report definitions
const needle = 'titleAr:"تقرير';
let i = 0;
let c = 0;
while ((i = b.indexOf('titleAr:', i)) !== -1 && c < 20) {
  console.log(b.slice(i, i + 220));
  console.log('---');
  i += 8;
  c++;
}
