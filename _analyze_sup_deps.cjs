const fs = require('fs');
const s = fs.readFileSync('.tmp-aistudio.js', 'utf8');

function sliceBalanced(src, start, bracePos) {
  let depth = 0, inStr = null, escape = false;
  for (let j = bracePos; j < src.length; j++) {
    const c = src[j];
    if (inStr) {
      if (escape) { escape = false; continue; }
      if (c === '\\') { escape = true; continue; }
      if (c === inStr) inStr = null;
      continue;
    }
    if (c === '"' || c === "'" || c === '`') { inStr = c; continue; }
    if (c === '{') depth++;
    else if (c === '}') {
      depth--;
      if (depth === 0) return src.slice(start, j + 1);
    }
  }
  return null;
}

function extractFn(src, name) {
  const start = src.indexOf('function ' + name + '(');
  if (start < 0) return null;
  let pos = start + ('function ' + name).length;
  while (/\s/.test(src[pos])) pos++;
  let depth = 0, inStr = null, escape = false;
  for (; pos < src.length; pos++) {
    const c = src[pos];
    if (inStr) {
      if (escape) { escape = false; continue; }
      if (c === '\\') { escape = true; continue; }
      if (c === inStr) inStr = null;
      continue;
    }
    if (c === '"' || c === "'" || c === '`') { inStr = c; continue; }
    if (c === '(') depth++;
    else if (c === ')') { depth--; if (depth === 0) { pos++; break; } }
  }
  while (/\s/.test(src[pos])) pos++;
  if (src[pos] !== '{') return null;
  return sliceBalanced(src, start, pos);
}

const roots = ['Qy', 'GN', 'Fj', 'Ej', 'xb', 'mj'];
const allCodes = {};
for (const r of roots) {
  allCodes[r] = extractFn(s, r);
  console.log(r, 'len', allCodes[r]?.length);
}

// Find jsx short ids across all
const jsxIds = new Set();
for (const code of Object.values(allCodes)) {
  for (const m of code.matchAll(/\be\.(?:jsx|jsxs)\(([A-Za-z_$][\w$]*)/g)) {
    jsxIds.add(m[1]);
  }
}
console.log('\nAll jsx ids:', [...jsxIds].sort().join(', '));

// Also find bare identifier calls that look like helpers used as values (Cj, Pj, b0, etc)
const initRefs = new Set();
for (const [name, code] of Object.entries(allCodes)) {
  // useState(Xx) or =Xx, or ,Xx)
  for (const m of code.matchAll(/useState\(([A-Za-z_$][\w$]*)\)/g)) initRefs.add(m[1] + ' (useState in ' + name + ')');
  for (const m of code.matchAll(/groups:([A-Za-z_$][\w$]*)/g)) initRefs.add(m[1] + ' (groups)');
}
console.log('\nuseState init refs:', [...initRefs].join('\n'));

// Check which of the jsx ids are also functions
for (const id of [...jsxIds].sort()) {
  if (['div','span','button','input','select','option','table','thead','tbody','tr','th','td','label','form','p','h1','h2','h3','h4','ul','li','img','a','textarea','svg','path','rect','polyline','Fragment'].includes(id)) continue;
  const fn = extractFn(s, id);
  const arrowIdx = s.indexOf(',' + id + '=(') >= 0 || s.indexOf(id + '=({') >= 0 || s.indexOf('\n' + id + '=(') >= 0;
  console.log(id, 'fn?', !!fn, fn ? 'len=' + fn.length : '', 'arrow?', arrowIdx);
}
