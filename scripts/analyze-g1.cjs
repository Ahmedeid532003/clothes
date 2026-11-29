const fs = require('fs');
const g = fs.readFileSync('.tmp-studio-g1-offers.js', 'utf8');
const re = /e\.jsx\(([A-Za-z0-9_]+),/g;
let m;
const set = new Set();
while ((m = re.exec(g))) set.add(m[1]);
console.log('jsx in g1:', [...set].sort().join(', '));

const h = fs.readFileSync('.tmp-studio-h1-price.js', 'utf8');
set.clear();
while ((m = re.exec(h))) set.add(m[1]);
console.log('jsx in h1:', [...set].sort().join(', '));

const idx = g.indexOf('onReview');
console.log('\nonReview:', g.slice(idx, idx + 500));

const idx2 = g.indexOf('e.jsx(u1');
console.log('\nu1 call:', g.slice(idx2, idx2 + 400));

const idx3 = g.indexOf('e.jsx(b1');
console.log('\nb1 call:', g.slice(idx3, idx3 + 400));

// Find what opens after bulk review - search for F|| or c&& related canvas
const idx4 = g.indexOf('F&&');
console.log('\nF&&:', g.slice(idx4, idx4 + 300));
const idx5 = g.indexOf('T&&');
console.log('\nT&&:', g.slice(idx5, idx5 + 300));

// Header title strings in h1
for (const n of [
  'تعديل اسعار الاصناف',
  'اداره وتعديل',
  'إنشاء تعديل أسعار جديد',
  'إنشاء تعديل أسعار مجمع',
  'نوع التعديل',
  'تعديل فردي',
  'تعديل مجمع',
]) {
  console.log(n, h.includes(n) || g.includes(n));
}
