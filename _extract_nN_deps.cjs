const fs = require('fs');
const s = fs.readFileSync('.tmp-aistudio.js', 'utf8');
const nN = fs.readFileSync('_extract_nN.txt', 'utf8');

function extractArrayAssign(name) {
  const needle = name + '=[';
  // find occurrence before nN
  const nNstart = s.indexOf('function nN({');
  let start = s.lastIndexOf(needle, nNstart);
  if (start < 0) start = s.indexOf(needle);
  if (start < 0) return null;
  let i = start + needle.length - 1;
  let depth = 0,
    inStr = null,
    escape = false;
  for (; i < s.length; i++) {
    const c = s[i];
    if (inStr) {
      if (escape) {
        escape = false;
        continue;
      }
      if (c === '\\') {
        escape = true;
        continue;
      }
      if (c === inStr) inStr = null;
      continue;
    }
    if (c === '"' || c === "'" || c === '`') {
      inStr = c;
      continue;
    }
    if (c === '[') depth++;
    else if (c === ']') {
      depth--;
      if (depth === 0) {
        i++;
        break;
      }
    }
  }
  return s.slice(start, i);
}

for (const name of ['fb', 'fm', 'aN']) {
  const raw = extractArrayAssign(name);
  if (!raw) {
    console.log(name, 'NOT FOUND');
    continue;
  }
  fs.writeFileSync('_extract_' + name + '.txt', raw, 'utf8');
  try {
    const json = raw
      .replace(new RegExp('^' + name + '='), '')
      .replace(/!0/g, 'true')
      .replace(/!1/g, 'false')
      .replace(/(\d)e(\d+)/g, (_, a, b) => String(Number(a + 'e' + b)));
    const data = eval('(' + json + ')');
    fs.writeFileSync('_' + name + '_pretty.json', JSON.stringify(data, null, 2), 'utf8');
    console.log(name, 'ok', Array.isArray(data) ? data.length : typeof data, JSON.stringify(data).slice(0, 200));
  } catch (e) {
    console.log(name, 'parse fail', e.message, raw.slice(0, 200));
  }
}

// Find icon imports - they might be from a module like: import{BookOpen as wn,...}
// In bundled form: often at start of chunk. Search createLucideIcon differently.
// Look in vendor file if exists
const vendorCandidates = fs.readdirSync('.').filter((f) => /vendor|lucide|\.tmp-/.test(f));
console.log('candidates', vendorCandidates);

// Analyze icon usage contexts in nN more carefully
const iconIds = ['wn', 'Dt', 'Ms', 'tb', 'ns', 'vt', 'Nn', 'Is', 'je', 'Rt', 'zn', 'Ee'];
for (const id of iconIds) {
  let i = 0,
    c = 0;
  console.log('\n##', id);
  while ((i = nN.indexOf('e.jsx(' + id + ',', i)) >= 0 && c < 6) {
    console.log(nN.slice(i, i + 120).replace(/\n/g, ' '));
    i += 5;
    c++;
  }
}

// Also look for className next to KPI icons
const kpi = nN.match(/e\.jsx\((Ms|tb|wn|Dt),\{[^}]+\}[^,]{0,5},[^)]{0,80}/g);
console.log('\nKPI-ish', kpi);

// Extract more of the function logic - print key handler sections
const markers = [
  'يرجى إدخال بيان القيد',
  'Cannot post unbalanced',
  'se.useState',
  'function N(',
  'const N=',
  'N=(',
  'const C=',
  'C=(',
  'const Y=',
  'Y=$',
  'const z=',
  'z=$',
  'const q=',
  'const S=',
  'const E=',
];
for (const mk of markers) {
  const i = nN.indexOf(mk);
  if (i >= 0) console.log('\nMARKER', mk, '\n', nN.slice(Math.max(0, i - 80), i + 200));
}
