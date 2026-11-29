const fs = require('fs');
const s = fs.readFileSync('.tmp-aistudio.js', 'utf8');
const start = s.indexOf('const Ij=[');
let depth = 0,
  inStr = null,
  escape = false;
for (let j = start + 'const Ij='.length; j < s.length; j++) {
  const c = s[j];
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
      console.log(s.slice(start, j + 1));
      break;
    }
  }
}
