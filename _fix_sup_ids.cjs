const fs = require('fs');
const files = [
  'suppliers-v13/components/suppliersStudioShared.tsx',
  'suppliers-v13/components/SupplierDataTab.tsx',
  'suppliers-v13/components/SaleDiscountNoteTab.tsx',
  'suppliers-v13/components/SupplierDiscountNoteTab.tsx',
  'suppliers-v13/components/SupplierPaymentNotesTab.tsx',
  'suppliers-v13/components/SupplierReportsTab.tsx',
];
const ids = ['yg', 'jg', 'Fl', 'j0', 'S0', 'il', 'cb', 'hx', 'Al', 'hr', 'y', 'w'];
for (const f of files) {
  const code = fs.readFileSync(f, 'utf8');
  console.log('\n==', f);
  for (const id of ids) {
    const re = new RegExp(`(?:jsx|jsxs)\\(${id}\\b`);
    const m = code.match(re);
    if (m) {
      const i = code.search(re);
      console.log(id, code.slice(i, i + 100).replace(/\n/g, ' '));
    }
  }
}
