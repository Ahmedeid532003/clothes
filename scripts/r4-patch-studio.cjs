const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');

// --- Cheque filteredCheques ---
{
  const p = path.join(root, 'accounts-v13/components/ChequeDisbursementsTab.tsx');
  let t = fs.readFileSync(p, 'utf8');
  const old = `  const filteredCheques = useMemo(() => {
    const q = chequeSearch.toLowerCase().trim();
    if (!q) return AVAILABLE_CHEQUES;
    return AVAILABLE_CHEQUES.filter(
      (c) =>
        c.chequeNo.includes(q) ||
        c.supplierName.toLowerCase().includes(q) ||
        c.bank.toLowerCase().includes(q) ||
        c.account.toLowerCase().includes(q),
    );
  }, [chequeSearch]);`;
  const neu = `  const filteredCheques = useMemo(() => {
    const q = chequeSearch.toLowerCase().trim();
    if (!q) return availableCheques;
    return availableCheques.filter(
      (c) =>
        c.chequeNo.includes(q) ||
        c.supplierName.toLowerCase().includes(q) ||
        c.bank.toLowerCase().includes(q) ||
        c.account.toLowerCase().includes(q),
    );
  }, [chequeSearch, availableCheques]);`;
  if (!t.includes(old)) {
    if (t.includes('availableCheques.filter')) console.log('cheque already patched');
    else throw new Error('cheque filter pattern missing');
  } else {
    fs.writeFileSync(p, t.replace(old, neu));
    console.log('cheque filter ok');
  }
}

// --- ShiftManagementTab hydrate ---
{
  const p = path.join(root, 'accounts-v13/components/ShiftManagementTab.tsx');
  let t = fs.readFileSync(p, 'utf8');
  if (!t.includes("from '@/lib/api/accounting'")) {
    t = t.replace(
      "from 'lucide-react';",
      "from 'lucide-react';\nimport { cashShiftsApi } from '@/lib/api/accounting';",
    );
  }
  if (t.includes('cashShiftsApi.list()')) {
    console.log('shift already hydrated');
  } else {
    const exportIdx = t.indexOf('export function ShiftManagementTab');
    if (exportIdx < 0) throw new Error('ShiftManagementTab export missing');
    let ret = t.indexOf('return jsxs(', exportIdx);
    if (ret < 0) ret = t.indexOf('return (', exportIdx);
    if (ret < 0) throw new Error('ShiftManagementTab return missing');
    const effect = `React.useEffect(()=>{let cancelled=false;(async()=>{try{if(!localStorage.getItem("access_token"))return;const rows=await cashShiftsApi.list();if(cancelled)return;r((Array.isArray(rows)?rows:[]).map(s=>({id:s.id,startDate:(s.opened_at||"").slice(0,10)||"",endDate:(s.closed_at||"").slice(0,10)||"",openingBalance:Number(s.opening_balance||0),bookBalance:Number(s.expected_balance||0),actualBalance:s.actual_balance==null?0:Number(s.actual_balance),difference:Number(s.difference||0),employee:s.employee_name||"",branch:s.branch_name||"",status:s.status,treasury:s.treasury_name||"",code:s.code})));}catch(err){console.error(err);}})();return()=>{cancelled=true};},[]);`;
    t = t.slice(0, ret) + effect + t.slice(ret);
    fs.writeFileSync(p, t);
    console.log('shift hydrate ok');
  }
}
