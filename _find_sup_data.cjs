const fs = require('fs');
const s = fs.readFileSync('.tmp-aistudio.js', 'utf8');
const markers = [
  'مؤسسة النساجون',
  'مكتب الروان للملابس',
  'id:"sup-1"',
  'name:"مكتب الروان',
];
for (const m of markers) {
  let i = 0;
  let c = 0;
  while ((i = s.indexOf(m, i)) !== -1 && c < 2) {
    console.log('---', m, '@', i);
    console.log(s.slice(Math.max(0, i - 100), i + 250));
    i += m.length;
    c++;
  }
}
