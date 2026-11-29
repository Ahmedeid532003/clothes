const fs = require('fs');
const s = fs.readFileSync('.tmp-aistudio.js', 'utf8');

function extractArray(name) {
  const needle = name + '=[';
  const start = s.indexOf(needle);
  if (start < 0) return null;
  let i = start + needle.length - 1; // '['
  let depth = 0;
  let inStr = null;
  let escape = false;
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

function extractFn(name) {
  const needle = `function ${name}(`;
  const start = s.indexOf(needle);
  if (start < 0) return null;
  let i = start + needle.length - 1;
  let depth = 0;
  let inStr = null;
  let escape = false;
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
    if (c === '(') depth++;
    else if (c === ')') {
      depth--;
      if (depth === 0) {
        i++;
        break;
      }
    }
  }
  while (i < s.length && /\s/.test(s[i])) i++;
  depth = 0;
  inStr = null;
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
    if (c === '/' && s[i + 1] === '/') {
      while (i < s.length && s[i] !== '\n') i++;
      continue;
    }
    if (c === '/' && s[i + 1] === '*') {
      i += 2;
      while (i < s.length && !(s[i] === '*' && s[i + 1] === '/')) i++;
      i++;
      continue;
    }
    if (c === '{') depth++;
    else if (c === '}') {
      depth--;
      if (depth === 0) {
        i++;
        break;
      }
    }
  }
  return s.slice(start, i);
}

const aN = extractArray('aN');
fs.writeFileSync('_extract_aN.txt', aN);
console.log('aN len', aN.length);

const nN = extractFn('nN');
fs.writeFileSync('_extract_nN.txt', nN);
console.log('nN len', nN.length);

// Collect icon/component identifiers used in nN: e.jsx(XX, or e.jsxs(XX,
const icons = new Set();
const re = /e\.jsx[s]?\(([A-Za-z_$][\w$]*),/g;
let m;
while ((m = re.exec(nN))) {
  const id = m[1];
  if (!['e', 's', 'Fragment'].includes(id) && id.length <= 4) icons.add(id);
}
console.log('short ids in jsx:', [...icons].sort().join(', '));

// Also motion.div etc
const motionRe = /[a-zA-Z_$][\w$]*\.(div|span|button|tr|td)/g;
const motions = new Set();
while ((m = motionRe.exec(nN))) motions.add(m[0]);
console.log('member.div etc sample:', [...motions].slice(0, 30).join(', '));

// Find AnimatePresence / motion
for (const p of ['AnimatePresence', 'motion.', 'ee.div', 'ie.div', 'ce.div', 'de.div', 'me.div', 'pe.div', 'he.div']) {
  if (nN.includes(p)) console.log('found', p);
}

// Look for icon definitions - lucide creates like const ns = ...
// Search near start of file for lucide mappings of used icons
const used = [...icons];
for (const id of used) {
  // find "id=" pattern that looks like lucide - often `ns=ee` or similar near createLucideIcon
  const idx = s.lastIndexOf(`function ${id}(`, nN.indexOf ? s.indexOf(nN.slice(0, 40)) : 0);
  // Better: search definition `const ns=` or `,ns=` before first use - hard
  // Look for createLucideIcon assignments: often minified as XX=Y(Z)
}

// Print unique e.jsx(Ident,{size: patterns - lucide icons take size
const lucideRe = /e\.jsx[s]?\(([A-Za-z_$][\w$]*),\{[^}]{0,80}size:/g;
const lucides = new Set();
while ((m = lucideRe.exec(nN))) lucides.add(m[1]);
console.log('lucide-like (size prop):', [...lucides].sort().join(', '));

// Dump all lucide usages with surrounding for manual mapping
let out = '';
const lucideRe2 = /e\.jsx[s]?\(([A-Za-z_$][\w$]*),\{([^}]{0,120})\}/g;
const seen = new Map();
while ((m = lucideRe2.exec(nN))) {
  const id = m[1];
  if (['e', 's'].includes(id)) continue;
  if (!seen.has(id)) {
    seen.set(id, m[0].slice(0, 150));
  }
}
for (const [id, sample] of seen) {
  out += id + ' => ' + sample + '\n';
}
fs.writeFileSync('_extract_nN_ids.txt', out);
console.log('wrote ids', seen.size);
