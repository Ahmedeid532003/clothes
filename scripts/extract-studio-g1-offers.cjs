const fs = require('fs');
const s = fs.readFileSync('.tmp-aistudio.js', 'utf8');

// Find g1= function (Product Offers)
function findComponent(name) {
  const patterns = [
    new RegExp(`${name}=\\(\\{`),
    new RegExp(`function ${name}\\(`),
    new RegExp(`const ${name}=\\(`),
    new RegExp(`${name}=s\\.memo\\(`),
  ];
  for (const p of patterns) {
    const m = p.exec(s);
    if (m) return m.index;
  }
  // fallback: `${name}=({`
  const idx = s.indexOf(`${name}=({`);
  return idx;
}

for (const name of ['g1', 'h1', 'B1', 'N1', 'x1', 'o1', 'c1', 'M1']) {
  const i = findComponent(name);
  console.log(name, 'at', i);
  if (i >= 0) console.log(s.slice(i, i + 120).replace(/\n/g, ' '));
}

// Better: search for distinctive Product Offers Arabic strings
const needles = [
  'عروض على المنتجات',
  'Product Offers',
  'انشاء عرض جديد',
  'إنشاء عرض',
  'عرض خاص',
  'نسبة الخصم',
  'تاريخ بداية العرض',
  'product offers',
  'Clearance',
  'اوكازيون',
];
for (const n of needles) {
  let idx = 0, c = 0;
  while ((idx = s.indexOf(n, idx)) !== -1 && c < 5) {
    console.log('\nNEEDLE', n, '@', idx);
    console.log(s.slice(Math.max(0, idx - 60), idx + 200).replace(/\n/g, ' ').slice(0, 280));
    idx += n.length;
    c++;
  }
}

// Find g1 by usage context: setActiveSubTab and product-offers return uses g1
const usage = s.indexOf('a==="product-offers")return e.jsx(g1,');
console.log('\nusage', usage);

// Search backwards for g1=({
let searchFrom = usage;
const g1Def = s.lastIndexOf('g1=({', searchFrom);
const g1Def2 = s.lastIndexOf('g1=function', searchFrom);
const g1Def3 = s.lastIndexOf('function g1(', searchFrom);
console.log('g1 defs', g1Def, g1Def2, g1Def3);

// Maybe it's assigned as g1=Qt or similar late binding. Search all "g1="
let idx = 0, c = 0;
while ((idx = s.indexOf('g1=', idx)) !== -1 && c < 20) {
  const snip = s.slice(idx, idx + 80).replace(/\n/g, ' ');
  if (!snip.startsWith('g1==') && !snip.includes('g1===')) {
    console.log('g1= @', idx, snip);
    c++;
  }
  idx += 3;
}
