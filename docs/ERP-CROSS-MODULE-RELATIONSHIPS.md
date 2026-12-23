# Ma7alyErp — Cross-Module Relationships

> Generated from code (canvases, persistence bridges, `lib/api`, Django FKs).  
> Companion status matrix: `docs/FULL-ERP-INTEGRATION-STATUS.md`.

## Architecture

```
App.tsx keep-alive *CanvasPage
  → canvas/*/index.html iframe + mahaly-auth-sync
  → *-v13/*CanvasApp hydrate
  → *Persistence / ApiBridge
  → lib/api → /api/v1 → Django + Turso
```

## Canvas hosts

| Canvas | Entry | Host page | Auth event | Submenus |
|--------|-------|-----------|------------|----------|
| purchases | `purchases-v13/PurchasesCanvasApp.tsx` | `PurchasesCanvasPage` | `mahaly-purchases-auth-ready` | invoices, returns, alerts, orders, shipping, reports |
| suppliers | `suppliers-v13/SuppliersCanvasApp.tsx` | `SuppliersCanvasPage` | `mahaly-suppliers-auth-ready` | categories, data, discount notes, payments, reports |
| customers | `customers-v13/CustomersCanvasApp.tsx` | `CustomersCanvasPage` | StudioCanvasHost | categories, individual/corporate data, payments, installments, inventory, reports |
| sales | `sales-v13/SalesCanvasApp.tsx` | `SalesCanvasPage` | `mahaly-sales-auth-ready` | orders, fast order, new invoice, invoices, returns, quotes, reservations, POS, tax, reports |
| vouchers | `vouchers-v13/VouchersCanvasApp.tsx` | `VouchersCanvasPage` | StudioCanvasHost | disbursals, supplier payments, cheques, expenses, owner/bank, installments, customer payments |
| accounts | `accounts-v13/AccountsCanvasApp.tsx` | `AccountsCanvasPage` | StudioCanvasHost | categories, banks, visa, payment methods, expenses, CoA, JE, GL, TB, IS, shifts, reports |
| employees | `employees-v13/EmployeesCanvasApp.tsx` | `EmployeesCanvasPage` | custom | job structure, shifts, employees, attendance, leaves, bonuses, deductions, payroll |
| reports | `reports-v13/ReportsCanvasApp.tsx` | `ReportsCanvasPage` | custom | hub + module report tiles |
| product | `canvas/product` Music1 | `Music1ProductCanvas` | custom | products, composites, stock docs, offers, barcode |

`MontagatCanvasPage` exists under inventory but is **not** routed from `App.tsx`.

Nav maps: `components/*/ *CanvasNav.ts` + `lib/navigation.ts`.

## Persistence bridges

| File | Masters / docs loaded | API roots |
|------|----------------------|-----------|
| `suppliers-v13/supplierPersistence.ts` | suppliers, types, groups | `/inventory/suppliers/`, meta |
| `lib/canvas/supplierCategoriesPersistence.ts` | types, groups, departments | `/inventory/supplier-*` |
| `customers-v13/customerPersistence.ts` | customers, types, groups | `/inventory/customers/` |
| `lib/canvas/customerCategoriesPersistence.ts` | types, groups, city/region/lawyer | lookups |
| `purchases-v13/purchasePersistence.ts` | invoices, returns, orders, shipping; resolve suppliers/products/seasons/warehouses/branches on save | `/purchases/*`, `/inventory/*`, `/organization/*` |
| `sales-v13/salesPersistence.ts` | sales invoices, products; shift/branch on save | `/sales/invoices/`, `/inventory/products/` |
| `lib/canvas/productPersistence.ts` | products, composites | `/inventory/products/` |
| `lib/canvas/catalogPersistence.ts` | sections, brands, sizes, colors, stock docs | `/inventory/*` |
| `lib/canvas/accountingPersistence.ts` | CoA, journals, expense vouchers, supplier notes | `/accounting/*` |
| `lib/canvas/cashVoucherPersistence.ts` | cash vouchers + treasuries/banks | `/accounting/cash-vouchers/` |
| `lib/canvas/bankAccountPersistence.ts` | bank accounts | `/banking/accounts/` |
| `lib/canvas/eWalletPersistence.ts` | e-wallets | `/banking/wallets/` |
| `employees-v13/lib/*ApiBridge.ts` | HR entities | `/hr/*` |

## Source → consumers (master data)

| Source module | Must appear in | API list | Primary consumers |
|---------------|----------------|----------|-------------------|
| **Suppliers** | Purchase invoices/orders/returns, supplier payments, statements, discount notes, reorder alerts | `GET /inventory/suppliers/` | purchases-v13 creators, vouchers supplier pay, accounts notes |
| **Customers** | Sales invoices/orders/returns/quotes/reservations, installments, customer payments, statements, corporate inventory | `GET /inventory/customers/` | sales-v13, customers-v13, vouchers collection |
| **Products / variants** | Purchases, sales, POS, inventory, returns, stocktaking, price adjust, offers | `GET /inventory/products/` | all commercial canvases + product canvas |
| **Warehouses / branches** | Purchases, sales, transfers, stock docs, returns | `/organization/warehouses/`, branches | purchase/sales persist resolve, catalog stock |
| **Seasons** | Purchases, sales filters, reorder | seasons API | purchaseSystemMeta, inventory |
| **Employees** | Payroll, advances, shifts, disbursals, attendance, sales sellers | `/hr/employees/` | employees-v13, vouchers, sales-order-fast |
| **Accounts / treasuries / banks / wallets / visa** | Expense vouchers, payments, shifts, POS tender | `/accounting/*`, `/banking/*` | accounts-v13, vouchers-v13 |

## Critical FK field names

| UI / canvas | Persist payload | Django / API |
|-------------|-----------------|--------------|
| `supplierId` / `supplierApiId` / label name | `supplier: <uuid>` | `PurchaseInvoice.supplier` |
| `customerId` / `customerApiId` / name | `customer: <uuid>` | `Sale.customer` |
| `variantId` / `productId` | `variant: <uuid>` | line FKs |
| `warehouseId` / branch name | `warehouse`, `branch` | invoice + stock |
| `seasonId` / season name | `season` | purchase/sale season |

**Rule:** dropdown `value` should be UUID (`apiId`); label is display name. Never send invoice/`apiId` of the document as a master FK.

## Dropdown audit checklist (per picker)

1. Expected entity  
2. Source module  
3. List API  
4. Auth / tenant  
5. FE client + mapping (`Dto → canvas`)  
6. Empty vs loading vs error  
7. Active-only filter  
8. Search works  
9. Saves real UUID  
10. Reload shows same entity  

## Known break patterns

1. `Array.isArray(r) ? r : mock` with `r=[]` → empty UI (purchases suppliers).  
2. `Promise.all` hydrate — one failure empties all masters.  
3. Auth race before iframe JWT sync.  
4. Name-keyed select + duplicate names.  
5. `resolveMasters` using document `apiId` as supplier id.  
6. Sales canvas not hydrating customers.  
7. Stale iframe cache-bust query params.

## Out of scope orphans

- Reports secondary Studio tiles (hub live).  
- `MontagatCanvasPage` unwired.  
- Optional COGS JE on sale.
