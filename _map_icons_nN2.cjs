const fs = require('fs');
const s = fs.readFileSync('.tmp-aistudio.js', 'utf8');

// lucide-react uses kebab-case in createLucideIcon("book-open", ...)
const kebab = [...s.matchAll(/["']([a-z]+(?:-[a-z0-9]+)*)["']/g)]
  .map((m) => m[1])
  .filter((x) => /^(book|plus|search|printer|trash|pen|pencil|edit|check|filter|eye|file|circle|chevron|save|undo|arrow|refresh|send|x$|wallet|banknote|coins|scale|layers|hash|repeat)/.test(x));
console.log('kebab candidates', [...new Set(kebab)].slice(0, 80));

// Find createLucideIcon or similar factory with kebab
const factoryHits = [...s.matchAll(/([A-Za-z_$][\w$]*)\(\s*["']([a-z]+(?:-[a-z0-9]+)*)["']\s*,/g)];
const iconFactories = factoryHits.filter((m) =>
  /book|plus|search|print|trash|pen|check|chevron|arrow|refresh|send|wallet|bank|coin|scale|layer|hash|repeat|filter|eye|file|circle|save|undo|x-/.test(
    m[2],
  ),
);
console.log('factory hits', iconFactories.length);
const byName = new Map();
for (const m of iconFactories) {
  if (!byName.has(m[2])) byName.set(m[2], { factory: m[1], pos: m.index, ctx: s.slice(m.index - 15, m.index + 60) });
}
for (const [name, info] of [...byName.entries()].slice(0, 60)) {
  console.log(name, '@', info.pos, JSON.stringify(info.ctx));
}

// Now for each icon id, find what variable it aliases by looking at import interop
// In Rollup: l as wn, or wn: l
const ids = ['wn', 'Dt', 'Ms', 'tb', 'ns', 'vt', 'Nn', 'Is', 'je', 'Rt', 'zn', 'Ee'];

// Search module init: often `wn=A,Dt=B` where A was createLucideIcon result
// Find the line-ish region where many icons are assigned together
for (const id of ids) {
  // look for pattern like: wn=something short
  const re = new RegExp('[,{ ]' + id + '=([A-Za-z_$][\\w$]{0,3})(?=[,;}])', 'g');
  let m,
    n = 0;
  while ((m = re.exec(s)) && n < 5) {
    const alias = m[1];
    // find alias = factory("kebab"
    const are = new RegExp('[,; ]' + alias + '=([A-Za-z_$][\\w$]*)\\(\\s*["\']([a-z0-9-]+)["\']');
    const am = s.match(are);
    console.log(id, '=>', alias, am ? am[2] : '?', JSON.stringify(s.slice(m.index, m.index + 30)));
    n++;
  }
}
