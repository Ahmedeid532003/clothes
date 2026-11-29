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

function extractArrow(src, name, hint) {
  const needle = hint || name + '=';
  let idx = src.indexOf(needle);
  if (idx < 0) {
    // try ,name=
    idx = src.indexOf(',' + name + '=');
    if (idx < 0) return null;
    idx += 1;
  }
  const eq = src.indexOf('=', idx);
  let pos = eq + 1;
  while (/\s/.test(src[pos])) pos++;
  // may be ({...})=>{ or (t)=> or function
  if (src.startsWith('function', pos)) return extractFn(src.slice(0), name); // fallback
  // find =>
  const arrow = src.indexOf('=>', pos);
  if (arrow < 0) return null;
  pos = arrow + 2;
  while (/\s/.test(src[pos])) pos++;
  if (src[pos] === '{') return sliceBalanced(src, idx, pos);
  // expression body - find end at comma/paren with balance of ()
  if (src.startsWith('e.jsx', pos) || src.startsWith('e.jsxs', pos) || src[pos] === '(') {
    const paren = src.indexOf('(', pos);
    let depth = 0, inStr = null, escape = false;
    for (let j = paren; j < src.length; j++) {
      const c = src[j];
      if (inStr) {
        if (escape) { escape = false; continue; }
        if (c === '\\') { escape = true; continue; }
        if (c === inStr) inStr = null;
        continue;
      }
      if (c === '"' || c === "'" || c === '`') { inStr = c; continue; }
      if (c === '(') depth++;
      else if (c === ')') {
        depth--;
        if (depth === 0) return src.slice(idx, j + 1);
      }
    }
  }
  return null;
}

const ids = ['E0','I0','Li','Ns','kj','pj','qN','xj','Cj','Pj','b0','Er','Rb','Sm','VN','er','hs','gc'];
for (const id of ids) {
  let code = extractFn(s, id);
  let kind = 'fn';
  if (!code) {
    code = extractArrow(s, id);
    kind = 'arrow';
  }
  if (!code) {
    // array assign
    const i = s.indexOf(id + '=[');
    if (i >= 0) {
      let depth = 0, inStr = null, escape = false;
      for (let j = i + id.length + 1; j < s.length; j++) {
        const c = s[j];
        if (inStr) {
          if (escape) { escape = false; continue; }
          if (c === '\\') { escape = true; continue; }
          if (c === inStr) inStr = null;
          continue;
        }
        if (c === '"' || c === "'" || c === '`') { inStr = c; continue; }
        if (c === '[') depth++;
        else if (c === ']') {
          depth--;
          if (depth === 0) {
            code = s.slice(i, j + 1);
            kind = 'array';
            break;
          }
        }
      }
    }
  }
  if (!code) {
    console.log(id, 'NOT FOUND');
    continue;
  }
  const ar = [...new Set([...code.matchAll(/"([\u0600-\u06FF][^"]{2,40})"/g)].map(m => m[1]))].slice(0, 8);
  console.log('\n', id, kind, 'len', code.length);
  console.log('  preview:', code.slice(0, 120).replace(/\n/g, ' '));
  console.log('  ar:', ar.join(' | '));
}

// Also check import map at top of aistudio for icon aliases
const importLine = s.slice(0, 2500);
console.log('\n=== imports sample ===');
console.log(importLine.slice(0, 1500));
