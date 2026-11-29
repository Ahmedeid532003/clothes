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
  if (start < 0) throw new Error('missing fn ' + name);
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
  if (src[pos] !== '{') throw new Error('body ' + name + ' at ' + pos);
  return sliceBalanced(src, start, pos);
}

const map = {
  Qy: 'SupplierCategoriesTab',
  GN: 'SupplierDataTab',
  Fj: 'SaleDiscountNoteTab',
  Ej: 'SupplierDiscountNoteTab',
  xb: 'SupplierPaymentNotesTab',
  mj: 'SupplierReportsTab',
};

fs.mkdirSync('.tmp-sup-studio', { recursive: true });

for (const [id, name] of Object.entries(map)) {
  const code = extractFn(s, id);
  fs.writeFileSync(`.tmp-sup-studio/${id}_${name}.js`, code);
  // Extract distinctive className / Arabic markers for comparison
  const titles = [...code.matchAll(/labelAr:"([^"]+)"/g)].map((m) => m[1]).slice(0, 20);
  const titles2 = [...code.matchAll(/titleAr:"([^"]+)"/g)].map((m) => m[1]).slice(0, 20);
  const arLiterals = [...code.matchAll(/"([\u0600-\u06FF][^"]{2,40})"/g)].map((m) => m[1]);
  const uniqAr = [...new Set(arLiterals)].slice(0, 40);
  const classHits = [...code.matchAll(/className:"([^"]{20,80})"/g)].map((m) => m[1]).slice(0, 15);
  console.log('\n====', id, name, 'len=', code.length);
  console.log('titleAr:', titles2);
  console.log('labelAr:', titles);
  console.log('ar sample:', uniqAr.slice(0, 25).join(' | '));
  console.log('classes:', classHits.slice(0, 8).join('\n  '));
  // short-id refs that look like component calls e.jxx(Xx
  const refs = [...new Set([...code.matchAll(/e\.jsx\(([A-Za-z][A-Za-z0-9]{0,3}),/g)].map((m) => m[1]))];
  const refs2 = [...new Set([...code.matchAll(/e\.jsxs\(([A-Za-z][A-Za-z0-9]{0,3}),/g)].map((m) => m[1]))];
  console.log('jsx short ids:', [...new Set([...refs, ...refs2])].filter((x) => x !== 'e' && x !== 's').join(', '));
}
