const fs = require('fs');
const vendor = fs.readFileSync('.tmp-studio-vendor.js', 'utf8');
const main = fs.readFileSync('.tmp-aistudio.js', 'utf8');

// Parse import aliases from main: {X as Y, ...} from"./vendor-..."
const importMatch = main.match(/^import\{([^}]+)\}from"\.\/vendor/);
if (!importMatch) {
  console.log('no import');
  process.exit(1);
}
const parts = importMatch[1].split(',');
const aliasToExport = {};
for (const p of parts) {
  const m = p.match(/^(.+?)\s+as\s+(.+)$/);
  if (m) aliasToExport[m[2].trim()] = m[1].trim();
  else aliasToExport[p.trim()] = p.trim();
}

// In vendor, icons are typically: const XX=B("icon-name",...)
const exportToName = {};
for (const m of vendor.matchAll(/(?:const|let|var)\s+([A-Za-z0-9_$]+)=B\("([^"]+)"/g)) {
  exportToName[m[1]] = m[2];
}

const want = [
  'gc',
  'kg',
  'Qu',
  'cr',
  'pa',
  'wn',
  'na',
  '$t',
  'Ar',
  'br',
  'Tr',
  'Fr',
  'Mi',
  'wr',
  'ha',
  'us',
  'dd',
  'Es',
  'Us',
  'Di',
  'ja',
  'ws',
  'os',
  'is',
  'Is',
  'Rt',
  'Ee',
  'je',
  'Dt',
  'Ts',
  'ds',
  'ns',
  'Yt',
  'Gt',
  'ya',
  'ls',
  'as',
  'vt',
  'Lr',
  'Ks',
  'Rs',
  'Ms',
  'ts',
  'ms',
  'Pl',
  'xn',
];
for (const a of want) {
  const exp = aliasToExport[a];
  const name = exp ? exportToName[exp] : null;
  console.log(a, '-> export', exp, '-> lucide', name || '?');
}
