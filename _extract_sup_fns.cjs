const fs = require('fs');
const s = fs.readFileSync('.tmp-aistudio.js', 'utf8');

function findFn(name) {
  const patterns = [
    `function ${name}(`,
    `,${name}=(`,
    ` ${name}=(`,
    `\n${name}=(`,
    `${name}=function(`,
  ];
  for (const p of patterns) {
    const i = s.indexOf(p);
    if (i !== -1) return { pattern: p, index: i };
  }
  // also try ,Name=({ 
  const p2 = `,${name}=({`;
  const i2 = s.indexOf(p2);
  if (i2 !== -1) return { pattern: p2, index: i2 };
  return null;
}

const ids = ['Qy', 'GN', 'Fj', 'Ej', 'xb', 'mj'];
for (const id of ids) {
  const hit = findFn(id);
  console.log(id, hit);
  if (hit) {
    console.log(s.slice(hit.index, hit.index + 200).replace(/\n/g, '\\n'));
    console.log('---');
  }
}

// Also check sizes by finding next top-level-ish function after each
function extractApprox(name, maxLen = 200000) {
  const hit = findFn(name);
  if (!hit) return null;
  let start = hit.index;
  // if starts with comma, skip comma
  if (s[start] === ',') start++;
  // find end: look for next ",Xx=(" or ",Xx=function" pattern after a large chunk - heuristic
  // Better: brace match from first { after =
  const braceStart = s.indexOf('{', start);
  let depth = 0;
  let end = braceStart;
  for (let i = braceStart; i < s.length && i < braceStart + maxLen; i++) {
    const ch = s[i];
    if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (depth === 0) {
        end = i + 1;
        break;
      }
    }
  }
  return { start, end, len: end - start, preview: s.slice(start, Math.min(start + 120, end)) };
}

for (const id of ids) {
  const ex = extractApprox(id);
  console.log('SIZE', id, ex && { len: ex.len, start: ex.start, end: ex.end });
}
