const fs = require('fs');

function arMarkers(code) {
  return [...new Set([...code.matchAll(/"([\u0600-\u06FF][^"]{2,60})"/g)].map((m) => m[1]))].sort();
}
function classMarkers(code) {
  return [...new Set([...code.matchAll(/className[=:]["'`]([^"'`]{15,100})["'`]/g)].map((m) => m[1]))].sort();
}

const studioFiles = {
  categories: '.tmp-sup-studio/Qy_SupplierCategoriesTab.js',
  data: '.tmp-sup-studio/GN_SupplierDataTab.js',
  sale: '.tmp-sup-studio/Fj_SaleDiscountNoteTab.js',
  discount: '.tmp-sup-studio/Ej_SupplierDiscountNoteTab.js',
  payments: '.tmp-sup-studio/xb_SupplierPaymentNotesTab.js',
  reports: '.tmp-sup-studio/mj_SupplierReportsTab.js',
};

const localFiles = {
  categories: 'suppliers-v13/components/SupplierCategoriesTab.tsx',
  data: [
    'suppliers-v13/components/SupplierDataTab.tsx',
    'suppliers-v13/components/SupplierListContainer.tsx',
  ],
  sale: [
    'suppliers-v13/components/SaleDiscountNoteTab.tsx',
    'suppliers-v13/components/SaleDiscountNoteContainer.tsx',
    'suppliers-v13/components/SaleDiscountNoteCanvas.tsx',
  ],
  discount: [
    'suppliers-v13/components/SupplierDiscountNoteTab.tsx',
    'suppliers-v13/components/SupplierDiscountNoteContainer.tsx',
  ],
  payments: [
    'suppliers-v13/components/SupplierPaymentNotesTab.tsx',
    'suppliers-v13/components/SupplierPaymentNotesContainer.tsx',
  ],
  reports: [
    'suppliers-v13/components/SupplierReportsTab.tsx',
    'suppliers-v13/components/SupplierStatementReport.tsx',
    'suppliers-v13/components/SupplierItemsMovementReport.tsx',
  ],
};

function readAll(paths) {
  const arr = Array.isArray(paths) ? paths : [paths];
  return arr.map((p) => fs.readFileSync(p, 'utf8')).join('\n');
}

for (const key of Object.keys(studioFiles)) {
  const studio = fs.readFileSync(studioFiles[key], 'utf8');
  const local = readAll(localFiles[key]);
  const sAr = arMarkers(studio);
  const lAr = new Set(arMarkers(local));
  const missingAr = sAr.filter((x) => !lAr.has(x) && !lAr.has(x.replace(/ة/g, 'ه')));
  // also check loose contains
  const missingLoose = missingAr.filter((x) => !local.includes(x));
  console.log('\n====', key);
  console.log('studio ar count', sAr.length, 'missing in local', missingLoose.length);
  console.log(missingLoose.slice(0, 40).join('\n'));

  // distinctive class strings
  const sCl = classMarkers(studio);
  const missingCl = sCl.filter((c) => !local.includes(c)).slice(0, 20);
  console.log('missing classes sample:', missingCl.slice(0, 12).join('\n  '));
}
