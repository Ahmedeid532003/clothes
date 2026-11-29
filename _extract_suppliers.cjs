const fs = require('fs');
const s = fs.readFileSync('.tmp-aistudio.js', 'utf8');

const needles = [
  'id:"supplier-categories"',
  'id:"supplier-data"',
  'اشعار خصم اوكازيون',
  'labelAr:"بيانات الموردين"',
  'P==="supplier-categories"',
  'P==="supplier-data"',
  'P==="sale-discount',
  'P==="supplier-discount',
  'P==="supplier-payments"',
  'P==="supplier-reports"',
  'id:"suppliers",label',
  'submenus:[{id:"supplier',
];

for (const n of needles) {
  let i = 0;
  let c = 0;
  while ((i = s.indexOf(n, i)) !== -1 && c < 3) {
    console.log('\n===' + n + '@' + i + '===');
    console.log(s.slice(Math.max(0, i - 150), i + 600));
    i += n.length;
    c++;
  }
}
