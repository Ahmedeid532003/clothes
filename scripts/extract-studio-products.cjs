const fs = require('fs');
const s = fs.readFileSync('.tmp-aistudio.js', 'utf8');

const markers = [
  'Product Classifications',
  'تصنيفات المنتجات',
  'product-categories',
  'أصناف مركبة',
  'صنف مجمع',
  'اذون تحويل اصناف',
  'اذون صرف',
  'اذون اضافه',
  'اذون اهلاك',
  'تعديل اسعار البيع',
  'جرد اصناف',
  'طباعة باركود',
  'تقارير المنتجات',
  'وحدات الأصناف',
  'Item Units',
];

for (const m of markers) {
  const i = s.indexOf(m);
  console.log('\n===', m, 'idx', i, '===');
  if (i >= 0) {
    const slice = s.slice(Math.max(0, i - 250), i + 600).replace(/\n/g, ' ');
    console.log(slice.slice(0, 850));
  }
}

// Find function ProductsTab or similar by looking for activeSubTab === "composite-items"
const needle = 'activeSubTab==="composite-items"';
const needle2 = 'activeSubTab==="product-categories"';
const needle3 = '==="composite-items"';
for (const n of [needle, needle2, needle3, 'composite-items' + '")', 'id:"composite-items"']) {
  let idx = 0, c = 0;
  while ((idx = s.indexOf(n, idx)) !== -1 && c < 3) {
    console.log('\nFOUND', JSON.stringify(n), 'at', idx);
    console.log(s.slice(idx - 100, idx + 200).replace(/\n/g, ' '));
    idx += n.length;
    c++;
  }
}
