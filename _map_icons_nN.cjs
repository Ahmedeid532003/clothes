const fs = require('fs');
const s = fs.readFileSync('.tmp-aistudio.js', 'utf8');
const ids = ['wn', 'Dt', 'Ms', 'tb', 'ns', 'vt', 'Nn', 'Is', 'je', 'Rt', 'zn', 'Ee', 'ut', 'rt'];

// Lucide icons in AI Studio are often: const Icon = createLucideIcon("name", [...])
// After minify: XX=Yt("IconName",[...]) then aliased
// Also sometimes exported as: BookOpen as wn from re-export

// Strategy: find all createLucideIcon("Name") or similar "PascalCase" string followed by path arrays
// Then find which short id points to that icon factory result via assignment chains.

// Collect icon name definitions: Something("IconName"
const iconDefs = new Map(); // name -> position
const re = /([A-Za-z_$][\w$]*)\(\s*["']([A-Z][a-zA-Z0-9]+)["']/g;
let m;
while ((m = re.exec(s))) {
  const name = m[2];
  // lucide icon names are PascalCase without spaces
  if (name.length < 2 || name.length > 40) continue;
  if (!iconDefs.has(name)) iconDefs.set(name, []);
  iconDefs.get(name).push({ factory: m[1], pos: m.index, full: m[0] });
}
console.log('PascalCase factory calls sample:', [...iconDefs.keys()].slice(0, 40).join(', '));
console.log('total names', iconDefs.size);

// For each id, find declaration by scanning for patterns like:
// ,wn=Ab or wn=Ab, where Ab was assigned createLucideIcon("X"
for (const id of ids) {
  // Find all `id=` that look like binding to a single identifier
  const bindRe = new RegExp('(?:^|[,;\\n( ])' + id + '=([A-Za-z_$][\\w$]*)', 'g');
  const binds = [];
  let bm;
  while ((bm = bindRe.exec(s)) && binds.length < 15) {
    binds.push({ alias: bm[1], pos: bm.index, ctx: s.slice(bm.index, bm.index + 40) });
  }
  console.log('\n===', id, 'binds', binds.length);
  for (const b of binds.slice(0, 8)) {
    // Look backwards from alias definition for icon name
    // Search: alias=Factory("Name"
    const aliasDef = new RegExp(
      '(?:^|[,;\\n ])' + b.alias + '=([A-Za-z_$][\\w$]*)\\(\\s*["\']([A-Z][a-zA-Z0-9]+)["\']',
    );
    const ad = s.match(aliasDef);
    if (ad) {
      console.log(' ', id, '->', b.alias, '->', ad[2]);
      continue;
    }
    // Maybe alias itself is the factory call result stored earlier - search Factory("Name"...alias nearby
    // Search nearby 500 chars before first use of alias= create
    const idx = s.indexOf(b.alias + '=');
    if (idx >= 0) {
      const window = s.slice(Math.max(0, idx - 20), idx + 80);
      const nameM = window.match(/["']([A-Z][a-zA-Z0-9]+)["']/);
      console.log(' ', JSON.stringify(window.slice(0, 90)), nameM ? nameM[1] : '');
    }
  }
}

// Direct approach: in vendor, icons are `export{X as wn}` - search "as wn" won't work in bundle
// Search for known journal-related icon names near our ids by building reverse map from
// createLucideIcon results assigned to letters, then those letters assigned to our ids.

// Dump lucide-related chunk: find "BookOpen"
for (const name of [
  'BookOpen',
  'Plus',
  'Search',
  'Printer',
  'Trash2',
  'Pen',
  'Pencil',
  'Edit2',
  'X',
  'Check',
  'Filter',
  'Eye',
  'FileText',
  'CircleCheck',
  'CheckCircle2',
  'ChevronDown',
  'Save',
  'Undo2',
]) {
  const i = s.indexOf('"' + name + '"');
  const j = s.indexOf("'" + name + "'");
  const pos = i >= 0 ? i : j;
  if (pos >= 0) {
    console.log(name, 'at', pos, JSON.stringify(s.slice(pos - 30, pos + name.length + 40)));
  } else {
    console.log(name, 'MISSING');
  }
}
