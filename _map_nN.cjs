const fs = require('fs');
const s = fs.readFileSync('.tmp-aistudio.js', 'utf8');
const nN = fs.readFileSync('_extract_nN.txt', 'utf8');
const aNraw = fs.readFileSync('_extract_aN.txt', 'utf8');

// Pretty aN
const json = aNraw
  .replace(/^aN=/, '')
  .replace(/!0/g, 'true')
  .replace(/!1/g, 'false')
  .replace(/(\d)e(\d+)/g, (_, a, b) => String(Number(a + 'e' + b)));
const data = eval('(' + json + ')');
fs.writeFileSync('_aN_pretty.json', JSON.stringify(data, null, 2), 'utf8');
console.log('entries', data.length);
console.log(JSON.stringify(data[0], null, 2).slice(0, 400));

// Map icons: lucide createLucideIcon("Name") pattern in bundle
// Search for assignments like: wn=xx("BookOpen"
const ids = ['wn', 'Dt', 'Ms', 'tb', 'ns', 'vt', 'Nn', 'Is', 'je', 'Rt', 'zn', 'Ee'];
for (const id of ids) {
  const re = new RegExp('\\b' + id + '=([A-Za-z_$][\\w$]*)\\(\\s*["\']([A-Za-z0-9]+)["\']');
  const m = s.match(re);
  if (m) {
    console.log(id, '=>', m[2]);
    continue;
  }
  // Sometimes: id=createLucideIcon("name", ...
  const re2 = new RegExp('\\b' + id + '=[^,;]{0,60}["\']([A-Za-z][A-Za-z0-9]+)["\']');
  const m2 = s.match(re2);
  if (m2) console.log(id, '~', m2[0].slice(0, 100));
  else {
    // find ,id= or ;id= near lucide section - scan all
    let i = 0,
      hits = 0;
    while ((i = s.indexOf(id + '=', i)) >= 0 && hits < 3) {
      const ctx = s.slice(Math.max(0, i - 5), i + 60);
      if (/[,\s;({]/.test(s[i - 1] || ' ')) {
        console.log(id, 'hit', hits, JSON.stringify(ctx));
        hits++;
      }
      i += id.length + 1;
    }
    if (!hits) console.log(id, 'NONE');
  }
}

// Extract all Arabic/English string pairs from nN for structure understanding
const strings = [...nN.matchAll(/"([^"\\]{4,80})"/g)].map((m) => m[1]);
const unique = [...new Set(strings)];
fs.writeFileSync('_nN_strings.txt', unique.join('\n'), 'utf8');
console.log('unique strings', unique.length);

// Check AnimatePresence / motion aliases
for (const p of ['ut=', 'rt=', 'AnimatePresence', 'motion']) {
  const i = s.indexOf(p === 'ut=' || p === 'rt=' ? ',' + p : p);
  console.log(p, 'at', i, i > 0 ? JSON.stringify(s.slice(i, i + 40)) : '');
}

// Also check Ee usage
const eeIdx = nN.indexOf('Ee');
console.log('Ee in nN contexts:');
let i = 0,
  c = 0;
while ((i = nN.indexOf('Ee', i)) >= 0 && c < 8) {
  console.log(JSON.stringify(nN.slice(Math.max(0, i - 30), i + 50)));
  i += 2;
  c++;
}
