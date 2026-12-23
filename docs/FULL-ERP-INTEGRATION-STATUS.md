# FULL ERP Cross-Module Integration — Status Report

> **Date:** 5 Dec 2026 (Cross-module master-picker audit)  
> **Production FE:** https://kipu-web-seven.vercel.app  
> **Production API:** https://mahalyerp-api.fly.dev/api/v1  
> **Relationship map:** [`docs/ERP-CROSS-MODULE-RELATIONSHIPS.md`](ERP-CROSS-MODULE-RELATIONSHIPS.md)  
> **Prior rounds:** R3–R5 financial/module completion remain valid; this pass focuses on **master-data pickers** (source → UI → FK → reload).

---

## Summary

| Metric | Value |
|--------|-------|
| Relationships mapped | See relationship doc (9 canvases, 12 persistence bridges) |
| Broken → fixed this pass | Suppliers→Purchase Invoice; Sales customers hydrate + save payload; `resolveMasters` invoice-id bug |
| Integration tests added | `erp.tests.test_cross_module_master_pickers` — **5 OK** |
| Claimed 100% complete | **No** — reports Studio tiles, some sales chrome, HR list filtering still partial |

---

## Integration matrix

| Source Module | Destination Module | Data Relationship | API | UI | Save | Reload | Integration Test | Status |
|---------------|--------------------|-------------------|-----|----|------|--------|------------------|--------|
| Suppliers | Purchase Invoices | FK `supplier` UUID | `GET/POST /inventory/suppliers/`, `/purchases/invoices/` | Live searchable select (`apiId`) | UUID via `supplierId` | DTO `supplier_name` | `test_supplier_appears_*`, `test_purchase_invoice_saves_*` | **Fixed** |
| Suppliers | Purchase Returns / Orders / Alerts | Same master list | same + reorder | Props from PurchasesCanvasApp | Persistence bridges | Yes | Prior + returns wiring | **OK / verify FE** |
| Suppliers | Voucher supplier payments | Payment docs | `fetchSuppliers` in tab | Tab self-loads | Paper/AP | Yes | R3 supplier pay | **OK** |
| Customers | Sales Invoices | FK `customer` | `GET /inventory/customers/`, `/sales/invoices/` | Datalist + name resolve | UUID resolve on persist | DTO name | `test_customer_appears_*` | **Fixed (FE hydrate)** |
| Customers | Returns / Quotes / Reservations | Shared customers prop | same | Props passed; deep pickers vary | Partial | Partial | List API OK | **Partial** |
| Products | Purchases / Sales | Variants on lines | `/inventory/products/` | Canvas hydrate | `resolveLines` | Yes | `test_product_and_warehouse_*` | **OK** |
| Warehouses / Branches | Purchases / Stock | FK warehouse/branch | `/organization/warehouses/` | systemMeta + resolve | UUID | Yes | same test | **OK** |
| Employees | Payroll / Disbursals / Sellers | User FK | `/hr/employees/` | Tabs self-load | Bridges | Yes | endpoint reachable (list filter) | **Partial** |
| Accounts / Treasuries / Banks / Wallets | Vouchers / Accounts canvas | GL + banking | `/accounting/*`, `/banking/*` | ApiTabs R5 | Posted movements | Yes | R4/R5 suites | **OK** |
| Seasons / Brands / Groups | Purchase creators | Header masters | systemMeta APIs | Live options | resolveMasters | Yes | Prior purchase meta | **OK** |
| Shipping companies | Purchases shipping + returns | Master list | shipping API | Canvas hydrate | Persistence | Yes | Prior | **OK** |

---

## Root causes fixed

1. **Purchase supplier dropdown empty:** live `suppliers=[]` blocked mock; hydrate used `Promise.all` (one failure wiped all); no error UI; auth race.  
2. **Wrong supplier FK risk:** `resolveMasters` used invoice `apiId` as supplier id.  
3. **Sales customers missing:** SalesCanvasApp never loaded customers; save called `o({})`.  
4. **Stale iframes:** cache-bust bumped for purchases / sales / suppliers.

---

## Files changed (this pass)

| Path | Change |
|------|--------|
| `docs/ERP-CROSS-MODULE-RELATIONSHIPS.md` | **NEW** relationship map |
| `lib/canvas/useMasterHydrate.ts` | **NEW** settled hydrate helper |
| `purchases-v13/PurchasesCanvasApp.tsx` | Independent hydrate + supplier error/retry |
| `purchases-v13/purchasePersistence.ts` | Drop invoice `apiId` from supplier resolve |
| `purchases-v13/components/PurchaseInvoiceCreator.tsx` | Options by `apiId`, no empty→mock trap |
| `components/purchases/PurchasesCanvasPage.tsx` | Shared `postAuthToIframe` + cache bust |
| `sales-v13/SalesCanvasApp.tsx` | Hydrate customers; pass to tabs |
| `sales-v13/components/SalesInvoiceCreator.tsx` | Real save payload + customer datalist |
| `sales-v13/components/NewSalesInvoiceTab.tsx` / `SalesInvoicesTab.tsx` | Pass `customers` |
| `sales-v13/salesPersistence.ts` | Resolve customer by name→UUID |
| `suppliers-v13/SuppliersCanvasApp.tsx` | `whenCanvasAuthReady` |
| `components/sales/SalesCanvasPage.tsx` / `suppliers/SuppliersCanvasPage.tsx` | Cache bust |
| `backend/erp/tests/test_cross_module_master_pickers.py` | **NEW** 5 tests |

---

## Tests

```text
backend/.venv/Scripts/python.exe manage.py test erp.tests.test_cross_module_master_pickers --settings=config.audit_test_settings
→ 5 OK
  supplier list · purchase FK save/reload · customer list · product/warehouse · HR endpoint
```

Prior suites (R3–R5, `test_cross_module_workflows`) remain the financial/stock authority.

---

## Follow-up from sales/HR audit ([Audit sales/customers/products picks](7e31a966-9ab6-4f5a-abc4-cb5747918afe))

| Finding | Action |
|---------|--------|
| Sales `Ko`/`Fc`/`Ac` hardcoded mocks | Replaced with `custProp` + live sellers/branches hydrate |
| Sales `o({})` empty save | Already fixed earlier this pass |
| Purchase `warehouseId = branchId` | Split: branch select → branchId; warehouse resolved from meta / resolveMasters |
| Payroll ApprovedPayrolls mock | Still incomplete (tracked below) |
| Canvas `id`=code vs `apiId` | Purchase/sales pickers prefer `apiId` |

## Still incomplete (honest)

1. Sales returns / quotations / reservations — customers prop passed; deep Studio pickers not fully UUID-normalized.  
2. Reports-v13 secondary tiles still Studio chrome.  
3. HR employees list may omit owner accounts from staff picker (API filter).  
4. Payroll `ApprovedPayrolls` still local mock (staff directory is live).  
5. ExportShareModal contact lists still include demo contacts for WhatsApp share UI.  
6. Full browser E2E of every dropdown not automated — FE verify after deploy (hard refresh).

---

## Deploy

- Frontend: `npm run deploy:vercel` (this pass)  
- Backend: tests only (no production schema change) — Fly deploy not required for FE picker fixes
