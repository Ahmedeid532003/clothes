const fs = require('fs');
const s = fs.readFileSync('.tmp-aistudio.js', 'utf8');

function extractFunction(name, outPath) {
  const start = s.indexOf(`function ${name}(`);
  if (start < 0) {
    console.error('not found', name);
    return null;
  }
  // Find end of parameter list: matching parens from first (
  let i = s.indexOf('(', start);
  let pdepth = 0;
  let paramsEnd = -1;
  for (; i < s.length; i++) {
    if (s[i] === '(') pdepth++;
    else if (s[i] === ')') {
      pdepth--;
      if (pdepth === 0) {
        paramsEnd = i + 1;
        break;
      }
    }
  }
  // Skip whitespace then expect {
  let bodyStart = paramsEnd;
  while (bodyStart < s.length && /\s/.test(s[bodyStart])) bodyStart++;
  if (s[bodyStart] !== '{') {
    // arrow or assignment?
    console.error(name, 'no body brace at', bodyStart, s.slice(paramsEnd, paramsEnd + 40));
    return null;
  }
  let depth = 0;
  let end = -1;
  for (i = bodyStart; i < s.length; i++) {
    if (s[i] === '{') depth++;
    else if (s[i] === '}') {
      depth--;
      if (depth === 0) {
        end = i + 1;
        break;
      }
    }
  }
  if (end < 0) {
    console.error('no end', name);
    return null;
  }
  const body = s.slice(start, end);
  fs.writeFileSync(outPath, body);
  console.log(name, 'bytes', body.length, 'lines~', body.split('\n').length, '->', outPath);
  return { start, end };
}

extractFunction('g1', '.tmp-studio-g1-offers.js');
extractFunction('h1', '.tmp-studio-h1-price.js');
extractFunction('B1', '.tmp-studio-B1-reports.js');
extractFunction('u1', '.tmp-studio-u1-offer-create.js');
extractFunction('b1', '.tmp-studio-b1-bulk-offer.js');
extractFunction('x1', '.tmp-studio-x1-barcode.js');
extractFunction('N1', '.tmp-studio-N1-inventory.js');
