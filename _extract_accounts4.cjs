const fs = require('fs');
const s = fs.readFileSync('.tmp-aistudio.js', 'utf8');

const pats = [
  '==="expenses"',
  '==="expense-types',
  '==="visa-machines',
  '==="sales-payment',
  'jsx(Xy',
  'jsx(Qb',
  'jsx(tN',
  'jsx(Zy',
  'createElement(Xy',
  'Xy,{lang',
  'Qb,{lang',
  'tN,{lang',
];

for (const p of pats) {
  let i = 0,
    n = 0;
  while ((i = s.indexOf(p, i)) >= 0 && n < 6) {
    console.log(p, '@', i, JSON.stringify(s.slice(Math.max(0, i - 60), i + 100)).slice(0, 200));
    i += p.length;
    n++;
  }
}

// Look at our AccountsCanvasApp routing for expenses id
console.log('\n--- switch zone near Xy usage ---');
const x = s.indexOf('e.jsx(Xy');
console.log('e.jsx(Xy', x);
if (x > 0) console.log(s.slice(x - 500, x + 800));

const x2 = s.indexOf('jsx(Xy,{');
console.log('jsx(Xy,{', x2);
if (x2 > 0) console.log(s.slice(x2 - 400, x2 + 600));
