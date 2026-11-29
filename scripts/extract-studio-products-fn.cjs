const fs = require('fs');
const s = fs.readFileSync('.tmp-aistudio.js', 'utf8');

// Locate ProductsTab-like function: starts near composite-items branch
const anchor = 'if(a==="composite-items")return e.jsx(o1,';
const aIdx = s.indexOf(anchor);
console.log('anchor', aIdx);

// Walk backwards to find function ProductsTab or const Xx=({
let start = aIdx;
for (let i = aIdx; i > aIdx - 50000 && i > 0; i--) {
  // look for function signature patterns near inventory products
  if (s.slice(i, i + 80).includes('function') && s.slice(i, i + 200).includes('activeSubTab') === false) {
    // keep searching
  }
}

// Find preceding function declaration by searching for "product-categories" render nearby
const catReturn = s.lastIndexOf('product-categories', aIdx);
console.log('last product-categories before anchor', catReturn);

// Extract full inventory ProductsTab by finding function that contains both
// "وحدات الأصناف" and "composite-items" return
const unitsIdx = s.indexOf('وحدات الأصناف');
console.log('unitsIdx', unitsIdx);

// Find function start: look for "=({lang" or "function " before unitsIdx within ProductsTab region
// The products tab seems to start around line region ~2650000 based on composite check

// Dump the routing section
console.log('\n--- routing section ---');
console.log(s.slice(aIdx - 800, aIdx + 1200));

// Extract product-offers handling
const offers = [];
let idx = 0;
while ((idx = s.indexOf('product-offers', idx)) !== -1) {
  offers.push(idx);
  idx += 14;
}
console.log('\nproduct-offers occurrences:', offers.length);
offers.slice(0, 15).forEach((i) => {
  console.log('\n@', i, s.slice(i - 80, i + 180).replace(/\n/g, ' '));
});

// Compare category cards in Studio: count "Maximize" near units section
const catSection = s.slice(2767000, 2800000);
const cardTitles = [
  'الأقسام',
  'المجموعات',
  'العلامات التجارية',
  'البند',
  'المقاسات',
  'الألوان',
  'وحدات الأصناف',
];
for (const t of cardTitles) {
  console.log('card', t, 'count in cat section', (catSection.match(new RegExp(t, 'g')) || []).length);
}

// Extract Studio ProductReports section titles
const reportsNeedle = 'تقارير الاصناف';
const rIdx = s.indexOf(reportsNeedle);
console.log('\nreports idx', rIdx);
if (rIdx > 0) console.log(s.slice(rIdx - 100, rIdx + 2000).replace(/\n/g, ' ').slice(0, 1500));

// Find barcode label spelling in submenu
const sub = s.slice(5260900, 5262000);
console.log('\n--- full inventory submenu ---');
console.log(sub);
