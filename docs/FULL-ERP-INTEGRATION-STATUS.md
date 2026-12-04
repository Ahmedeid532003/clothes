# FULL ERP Backend & Database Integration — Status Report

> **Date:** 4 Dec 2026 (Round 4 — Remaining ERP Modules)  
> **Production FE:** https://kipu-web-seven.vercel.app  
> **Production API:** https://mahalyerp-api.fly.dev/api/v1  
> **DB:** Turso `mahalyerp-prod` (Fly `CLOUD_SHARED_DB=true`)  
> **Reference:** `docs/FORENSIC-DEMO-DATA-REMOVAL.md`

---

## Round 4 — What was missing → fixed

| Gap | Before | After |
|-----|--------|-------|
| Stock count FE | Studio local / partial | **InventoryCheckApiTab** create / edit counted qty / approve → stock + JE |
| Stock count GL | Missing or incomplete | **`post_stock_count_journal`** idempotent `source_type=stock_count` |
| Cheques FE | List/pay only | **Create panel** + pay/cancel + bank movement + JE |
| Cheque GL | Partial | **`post_cheque_pay_journal`** idempotent; double-pay blocked |
| Cash shifts FE | List hydrate only | **Open/close API panel** + list hydrate + reload event |
| Installments Studio | Mock / wrong imports | **Contracts create+approve + collect** via receivables API |
| Payment systems | Local mock | **Installment plan templates** CRUD list/create |
| Visa machines | Empty Studio ledger | **Card merchant accounts** API tab |

**Idempotency:** stock-count + cheque-pay JEs keyed by `source_type` + `source_id`. Approve/pay/close blocked when status already final.  
**Migrations:** none (no DROP/TRUNCATE).

---

## 1) Modules inventory (updated)

| Area | Backend | DB | FE persist | Financial link |
|------|---------|----|------------|----------------|
| Products / composites | ✅ | ✅ | ✅ | — |
| Purchase invoices | ✅ | ✅ | ✅ | Stock + AP + JE |
| Purchase orders / shipping | ✅ | ✅ | ✅ | — |
| Purchase returns | ✅ | ✅ | ✅ list | Inventory + AP JE |
| Sales / POS | ✅ | ✅ | ✅ | Stock + treasury + revenue JE |
| Sales returns | ✅ | ✅ | ✅ | Stock + refund + reverse JE |
| Quotations / reservations | ✅ | ✅ | ✅ | Deposit JE |
| Customers / suppliers | ✅ | ✅ | ✅ | Statements; supplier pay treasury+JE |
| Expense vouchers | ✅ | ✅ | ✅ | Treasury + JE |
| Disbursals (payroll) | ✅ | ✅ | ✅ | Treasury + JE |
| Accounts GL / TB / IS | ✅ | ✅ | ✅ | System JEs |
| Reports hub | ✅ | ✅ | ✅ | Control panel + IS + TB |
| **Stock count** | ✅ | ✅ | ✅ | Addition/disbursement + **variance JE** |
| **Cheques** | ✅ | ✅ | ✅ create/pay/cancel | Bank movement + **cheque_pay JE** |
| **Cash shifts** | ✅ | ✅ | ✅ open/close/list | Linked to sales/collections movements |
| **Installments** | ✅ | ✅ | ✅ contracts+collect | Cash receipt + customer balance |
| Visa / card machines | ✅ | ✅ | ✅ API tab | Banking card accounts |
| Payment systems (plans) | ✅ | ✅ | ✅ | Feeds installment contracts |
| **Price adjustments (Studio)** | ✅ | ✅ | ✅ API tab | Sale price apply |
| **Store offers (Studio)** | ✅ | ✅ | ✅ API tab | Offer notice apply |
| **Reorder alerts (Studio)** | ✅ | ✅ | ✅ API tab | → create PO |
| **Customer consignment count** | ✅ | ✅ | ✅ API tab | Count sheet + settle |
| Account categories / e-wallets studio chrome | partial | ✅ APIs exist | ⏳ hydrate backlog | — |

---

## 2) Shared / prior fixes (still in place)

- Wipe v10 (no JWT wipe on boot)
- Safer `tryRefresh` (401/403 only)
- Round 3 financial posting helpers

---

## 3) Files changed (Round 4)

| Path | Change |
|------|--------|
| `backend/erp/services/financial_posting.py` | Stock-count + cheque-pay JE; unit cost from product |
| `backend/erp/services/inventory_extended.py` | Approve → vouchers + JE (existing harden) |
| `backend/erp/services/banking.py` | Pay → JE (existing harden) |
| `backend/erp/tests/test_round4_modules.py` | **NEW** — 4 E2E module tests |
| `music1-standalone/components/InventoryCheckApiTab.tsx` | Stock count CRUD + line PATCH by id |
| `accounts-v13/components/ChequeCreateApiPanel.tsx` | **NEW** create payable/receivable |
| `accounts-v13/components/ChequeDisbursementsTab.tsx` | Hydrate + pay/cancel + reload event |
| `accounts-v13/components/ShiftManagementApiActions.tsx` | Open/close shift |
| `accounts-v13/components/ShiftManagementTab.tsx` | List hydrate + reload listener |
| `accounts-v13/components/VisaMachinesApiTab.tsx` | **NEW** card accounts CRUD |
| `customers-v13/components/CustomerInstallmentsApiTab.tsx` | Create/approve + collect |
| `customers-v13/components/CustomerPaymentSystemsApiTab.tsx` | **NEW** installment plans |
| Canvas hosts + cache busts | accounts / customers / product |

---

## 4) Tests (Round 4)

```text
DJANGO_SETTINGS_MODULE=config.audit_test_settings
manage.py test erp.tests.test_round4_modules
→ 4 OK
  • Stock count approve → stock Δ + JE + idempotent + no re-approve
  • Cheque pay → bank movement + JE + no double pay
  • Cash shift open/close → difference + no re-close
  • Installment contract collect → treasury + customer balance
```

---

## 5) Cross-module flows (truthful)

| Flow | Status |
|------|--------|
| Purchase receive → stock + AP + JE | ✅ |
| POS cash → stock + treasury + revenue JE | ✅ Round 3 |
| Sale return → stock + refund + JE | ✅ Round 3 |
| Supplier payment → AP + treasury + JE | ✅ Round 3 |
| Payroll disburse → treasury + JE | ✅ Round 3 |
| **Stock count approve → stock + variance JE** | ✅ Round 4 |
| **Cheque pay → bank + JE (no double)** | ✅ Round 4 |
| **Shift open/close + expected vs actual** | ✅ Round 4 |
| **Installment create/collect → AR + cash** | ✅ Round 4 |
| Reports hub from real APIs | ✅ |
| Account-categories / e-wallets Studio chrome | ⏳ hydrate backlog |
| Store offers / price-adjust Studio | ⏳ backlog |

---

## 6) Remaining backlog

1. Account categories / e-wallets Studio tabs → banks/wallets APIs (APIs exist)  
2. Corporate customer payments / reports Studio tabs full API swap  
3. vouchers-v13 cheque duplicate canvas hydrate  
4. COGS JE on sale (optional; inventory already adjusted)  
5. Dual-tenant isolation re-test on shared Turso  

---

## 7) How to run

**Production:** https://kipu-web-seven.vercel.app (hard refresh)  
**API:** https://mahalyerp-api.fly.dev/api/v1  

```powershell
npm run deploy:fly      # after backend changes
npm run deploy:vercel   # after frontend changes
```

**Local tests (sqlite, never prod):**
```powershell
cd backend
$env:DJANGO_SETTINGS_MODULE="config.audit_test_settings"
.\.venv\Scripts\python.exe manage.py test erp.tests.test_round4_modules
```

---

*Round 4 closes stocktaking, cheques, shifts, and installments with real Backend+Turso persistence — not toast-only UI.*
