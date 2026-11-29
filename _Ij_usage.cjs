const fs = require('fs');
const s = fs.readFileSync('.tmp-aistudio.js', 'utf8');
const i = s.indexOf('const Ij=[');
console.log(s.slice(i, i + 2500));
