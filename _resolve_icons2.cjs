const fs = require('fs');
const vendor = fs.readFileSync('.tmp-studio-vendor.js', 'utf8');

// Find how icons are defined - sample around known Search (S as Ee)
const samples = ['const S=', 'S=B(', 'function S(', 'S=/*', 'S=e.', 'S=n.'];
for (const n of samples) {
  const i = vendor.indexOf(n);
  console.log(n, i, i >= 0 ? vendor.slice(i, i + 120).replace(/\n/g, ' ') : '');
}

// Also try lucide createIcon pattern with name nearby
const m = vendor.match(/Search[^;]{0,40}|createLucideIcon\("search"/);
console.log('search hit', m && m[0]);

// Look for exports at end of vendor
const exp = vendor.lastIndexOf('export{');
console.log('export at', exp);
if (exp > 0) console.log(vendor.slice(exp, exp + 2000));
