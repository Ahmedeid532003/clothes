const fs = require('fs');
const s = fs.readFileSync('.tmp-aistudio.js', 'utf8');

function sliceBalanced(src, start, bracePos) {
  let depth = 0,
    inStr = null,
    escape = false;
  for (let j = bracePos; j < src.length; j++) {
    const c = src[j];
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
  let depth = 0,
    inStr = null,
    escape = false;
  for (; pos < src.length; pos++) {
    const c = src[pos];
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
        pos++;
        break;
      }
    }
  }
  while (/\s/.test(src[pos])) pos++;
  if (src[pos] !== '{') return null;
  return sliceBalanced(src, start, pos);
}

function extractArrow(src, name) {
  const variants = [',' + name + '=({', '\n' + name + '=({', name + '=({'];
  let idx = -1;
  let v = '';
  for (const x of variants) {
    idx = src.indexOf(x);
    if (idx >= 0) {
      v = x;
      break;
    }
  }
  if (idx < 0) return null;
  const start = v.startsWith(',') ? idx + 1 : idx;
  const arrow = src.indexOf('=>', start);
  let pos = arrow + 2;
  while (/\s/.test(src[pos])) pos++;
  if (src[pos] === '{') return sliceBalanced(src, start, pos);
  return null;
}

function extractArray(src, name) {
  const needle = name + '=[';
  const i = src.indexOf(needle);
  if (i < 0) return null;
  let depth = 0,
    inStr = null,
    escape = false;
  for (let j = i + needle.length - 1; j < src.length; j++) {
    const c = src[j];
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
      if (depth === 0) return src.slice(i, j + 1);
    }
  }
  return null;
}

fs.mkdirSync('.tmp-sup-studio', { recursive: true });

const helpers = {
  E0: 'fn',
  I0: 'fn',
  Li: 'fn',
  Ns: 'fn',
  kj: 'fn',
  pj: 'fn',
  qN: 'fn',
  xj: 'fn',
  Rb: 'arrow',
  Sm: 'arrow',
  VN: 'arrow',
  Er: 'arrow',
  hs: 'arrow',
  er: 'arrow',
  Cj: 'array',
  Pj: 'array',
  b0: 'array',
  tj: 'array',
};

for (const [id, kind] of Object.entries(helpers)) {
  let code = null;
  if (kind === 'fn') code = extractFn(s, id);
  else if (kind === 'arrow') code = extractArrow(s, id);
  else code = extractArray(s, id);
  if (!code) {
    console.log('FAIL', id);
    continue;
  }
  fs.writeFileSync('.tmp-sup-studio/' + id + '.js', code);
  console.log('ok', id, code.length);
}

// icon usage
const files = fs.readdirSync('.tmp-sup-studio').filter((f) => f.endsWith('.js'));
const all = files.map((f) => fs.readFileSync('.tmp-sup-studio/' + f, 'utf8')).join('\n');
const ids = [
  'gc',
  'kg',
  'Qu',
  'cr',
  'pa',
  'wn',
  'na',
  '$t',
  'Is',
  'Rt',
  'Yn',
  'xa',
  'Pl',
  'jg',
];
for (const id of ids) {
  const needle = 'e.jsx(' + id;
  const needle2 = 'e.jsxs(' + id;
  let i = all.indexOf(needle);
  if (i < 0) i = all.indexOf(needle2);
  console.log('ICON', id, i >= 0 ? all.slice(i, i + 90).replace(/\n/g, ' ') : 'NONE');
}
