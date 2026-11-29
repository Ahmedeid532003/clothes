const fs = require('fs');
const b = fs.readFileSync('.tmp-studio-B1-reports.js', 'utf8');
const re = /\{id:"([^"]+)",icon:[A-Za-z0-9_]+/g;
let m;
while ((m = re.exec(b))) {
  console.log(m[1]);
}
// also grab full report objects chunk
const start = b.indexOf('titleAr:"تقرير حركه صنف"');
console.log('\nCHUNK:\n', b.slice(start - 80, start + 1800));
