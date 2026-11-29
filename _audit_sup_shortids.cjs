const fs = require('fs');
const path = require('path');
const dir = 'suppliers-v13/components';
const known = new Set([
  'div','span','button','input','select','option','table','thead','tbody','tr','th','td',
  'label','form','p','h1','h2','h3','h4','ul','li','img','a','textarea','svg','path','polyline',
  'Fragment','AnimatePresence','motion','ColumnCustomizerModal','ExportShareModal','ExportDataButton',
  'StudioLabeledSelect','WalletSelect','SupplierListContainer','SupplierViewModal',
  'SupplierPaymentCreateModal','SaleDiscountNoteCanvas','SupplierStatementReport',
  'SupplierStatementParamsPopup','SupplierItemsMovementParamsPopup','SupplierItemsMovementReport',
  'SupplierInventoryScheduleModal','ReportFilterMultiSelect',
  'Building2','Boxes','Tags','Layers','Users','Plus','Search','XIcon','Check','Trash2','Pencil',
  'Minimize2','Maximize2','FileText','Download','Printer','ChevronRight','ChevronLeft','Save',
  'MapPin','MoreHorizontal','Eye','ClipboardList','CreditCard','TrendingUp','FileBarChart2',
  'Calendar','Bell','RotateCcw','Truck','MessageCircle','Phone','Globe','LayoutGrid','Table2',
  'Filter','ChevronUp','ChevronDown','ArrowUpDown','CheckCircle2','User','Landmark','Share2',
  'FileSpreadsheet','Copy','Package','SlidersHorizontal','Banknote','AlertTriangle','Settings',
  'FileDown','Wallet','Percent','Ban','Send','MessageSquare','ShieldCheck','Info',
]);
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.tsx'));
let bad = [];
for (const f of files) {
  const code = fs.readFileSync(path.join(dir, f), 'utf8');
  const hits = [...code.matchAll(/\b(?:jsx|jsxs)\(([A-Za-z_$][\w$]*)/g)].map((m) => m[1]);
  const unk = [...new Set(hits)].filter((x) => !known.has(x) && !x.includes('.') && x.length <= 3);
  if (unk.length) bad.push([f, unk]);
}
console.log(bad.length ? JSON.stringify(bad, null, 2) : 'NO_UNDECLARED_SHORT_IDS');
