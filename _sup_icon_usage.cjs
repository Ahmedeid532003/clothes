const fs = require('fs');
const files = [
  'Qy_SupplierCategoriesTab',
  'GN_SupplierDataTab',
  'Fj_SaleDiscountNoteTab',
  'Ej_SupplierDiscountNoteTab',
  'xb_SupplierPaymentNotesTab',
  'mj_SupplierReportsTab',
];
const all = files.map((f) => fs.readFileSync('.tmp-sup-studio/' + f + '.js', 'utf8')).join('\n');
const ids = [
  'gc', 'er', 'kg', 'Qu', 'cr', 'pa', 'wn', 'na', '$t', 'Ar', 'br', 'Tr', 'Fr',
  'Mi', 'wr', 'ha', 'us', 'xj', 'pj', 'E0', 'I0', 'qN', 'Rb', 'Sm', 'VN', 'hs',
  'Ns', 'Li', 'kj', 'Er', 'rt', 'ut',
];
for (const id of ids) {
  const needle = 'e.jsx(' + id;
  const needle2 = 'e.jsxs(' + id;
  let i = all.indexOf(needle);
  if (i < 0) i = all.indexOf(needle2);
  console.log(id, i >= 0 ? all.slice(i, i + 100).replace(/\n/g, ' ') : 'NONE');
}
