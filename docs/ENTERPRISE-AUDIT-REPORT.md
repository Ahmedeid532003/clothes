# ENTERPRISE BACKEND & DATABASE AUDIT REPORT — Ma7alyErp / Kipu

| Field | Value |
|-------|--------|
| Date | 2026-12-03 |
| Scope | Backend + Database only (Frontend untouched) |
| Auditor role | Principal Software Architect / Enterprise Backend Auditor |
| Codebase | `backend/` (Django 5 + DRF + Turso/libSQL on Fly) |
| Test settings | `config.test_settings` (`CLOUD_SHARED_DB=True`) |
| Live API | `https://mahalyerp-api.fly.dev/api/v1` |

---

## 1. System Architecture Map

```mermaid
flowchart TB
  subgraph clients [Clients]
    FE[Kipu Vercel FE]
  end
  subgraph api [Fly mahalyerp-api]
    DRF[Django DRF /api/v1]
    SVC[erp.services.*]
    ORM[Django ORM]
  end
  subgraph data [Data]
    TURSO[(Turso libSQL CLOUD_SHARED_DB)]
  end
  FE -->|JWT X-Tenant-Slug| DRF
  DRF --> SVC
  SVC --> ORM
  ORM --> TURSO
```

**Routing:** `TenantRouter` + `erp_alias()` → under production `CLOUD_SHARED_DB=true`, ERP and SaaS share one physical DB (`default`). Spec still asks for per-tenant DB; production isolation is application-scoped.

---

## 2. Complete Module Inventory

| Domain | Models (approx) | Primary services | API prefix |
|--------|-----------------|------------------|------------|
| Org / Auth | User, Branch, Warehouse, Season, Department | views auth, org | `auth/`, `organization/` |
| Catalog / Inventory | Product*, Stock*, ScanOrder, offers | `catalog`, `stock`, `inventory_extended` | `inventory/` |
| Purchases | PurchaseInvoice, PurchaseOrder | `purchases`, `purchase_orders` | `purchases/` |
| Sales / POS | Sale*, SaleReturn*, Quotation, Reservation | `pos`, `sales` | `pos/`, `sales/` |
| Customers / AR | Customer*, Receivable*, Installment* | `customers`, `receivables`, `customer_collections` | `inventory/customers/`, receivables URLs |
| Suppliers / AP | Supplier*, SupplierPayment, AccountEntry | `suppliers`, `supplier_account` | `inventory/suppliers/` |
| Consignment | ConsignmentMovement*, Balance | consignment services | consignment URLs |
| Accounting | GlAccount, Journal*, Treasury*, Expense* | `accounting*`, `cash_vouchers` | `accounting/` |
| Banking | Bank*, Cheque, Card*, EWallet*, ChannelTransfer | `banking`, `banking_channels` | `banking/` |
| HR / Payroll | Employee*, Attendance*, Bonus/Deduction, Payroll* | `hr`, `hr_payroll` | `hr/` |
| SaaS | Plan, Tenant, Subscription, GlobalUsername, PaymentRecord | saas views | `saas/` |

**Migrations:** `erp` 0001–0076 (~76); `saas` 0001–0007 (~7).

---

## 3. Database Relationship Map (high level)

- **StockBalance** `(warehouse, variant)` unique — materialized qty; movements via purchase receive, POS sale, transfer, scrap, count.
- **Sale** → lines → variants; payments; optional customer / cash_shift; optional installment contract.
- **PurchaseInvoice** → lines → stock + SYSTEM **JournalEntry** + **SupplierAccountEntry**.
- **Customer.balance_due** denormalized vs InstallmentLine / ReceivableInvoice.
- **SupplierAccountEntry** ledger vs SupplierPayment / PurchaseInvoice.
- **JournalEntry** linked optionally from purchases, expenses, cash vouchers — **not** from every POS sale.
- **CashVoucher** stores treasury/bank movement IDs as UUIDs (loose coupling).

---

## 4. Module Dependency Matrix

| Writer ↓ / Reader → | Stock | AR Customer | AP Supplier | Treasury | GL Journal | Shift |
|---------------------|-------|-------------|-------------|----------|------------|-------|
| POS sale | W | W (installment) | W (cost entry) | W (cash) | — | W |
| Sale return | W | gap (non-cash) | gap | W (cash refund) | — | W |
| Purchase receive | W | — | W | gap (cash buy) | W | — |
| Supplier payment approve | — | — | W | gap | gap | — |
| Installment collect | — | W* | — | W (cash) | — | W |
| Expense voucher post | — | — | — | W | W | W |
| Cash voucher | — | — | — | W | W | — |
| Stock transfer/scrap | W | — | — | — | — | — |
| Payroll payment | — | — | — | gap | gap | — |

\*After hotfix: `collect_installment_payment` updates `balance_due`.

---

## 5. API Coverage

OpenAPI: `/api/schema/`, `/api/docs/`.  
ERP routes concentrated in `backend/erp/urls.py` (inventory, HR, purchases, POS, sales, accounting, banking, receivables).  
Auth: SimpleJWT + `TenantJWTAuthentication`.

---

## 6. Cross-Module Integration Results

| Workflow | Result | Evidence |
|----------|--------|----------|
| Purchase receive → stock + JE + supplier AP | **Pass** (test) | `test_cross_module_workflows`, `test_enterprise_workflows` |
| POS sale → stock decrement | **Pass** (test) | cross-module / enterprise tests |
| POS sale → revenue GL | **Fail / not implemented** | No JE in `pos.create_sale` |
| POS cash → treasury | **Pass path + fail-loud** | Hotfix: raise if no cash treasury |
| Sale return → stock restore | **Pass** (test) | cross-module |
| Sale return → AR / supplier reverse | **Fail / gap** | Code audit |
| Installment collect → balance_due + treasury | **Pass after fix** | `test_integrity_hotfixes` |
| Dual installment APIs consistency | **Improved** | collections + receivables now both touch `balance_due` |
| Expense types vs vouchers DB alias | **Fixed** | `accounting._using()` → `erp_alias()` |
| Supplier payment → cash out | **Fail / gap** | AP credit only |
| Payroll → treasury/GL | **Fail / gap** | Snapshot only |

---

## 7. Business Workflow Verification

- Purchase: Draft → Receive (posted effects); cancel of RECEIVED blocked (no reverse path) — **Medium residual**.
- Sale: Completed via POS; return restores stock; installment path via contract.
- Journals: Manual post; posted void disallowed.
- Stock count: Approve adjusts; undo may leave voucher orphans — **Medium**.
- Cheque: Pay posts bank movement (enterprise test OK).

---

## 8. Database Integrity Results

| Check | Status |
|-------|--------|
| FK graph / unique constraints on core masters | Present (codes, stock balance unique, attendance unique, etc.) |
| Dual sources of truth (balances denormalized) | **Risk** — Customer/Supplier/StockBalance counters |
| CLOUD_SHARED_DB vs per-tenant DB spec | **Architectural gap** (prod shared) |
| Orphan / cascade uncontrolled | No destructive prod migration run; not fully scanned on live Turso |
| Live Turso reconciliation of balances | **Blocked** this session (no prod destructive query / no automated live reconcile job run) |

---

## 9. Financial Reconciliation Results

| Check | Status |
|-------|--------|
| Purchase JE balanced | Covered by tests |
| Trial balance / FS vs ops | **Not independently recomputed on production** |
| POS operational cash vs GL cash | **Known divergence** (treasury ops without sale JE) |
| Installment overpay treasury inflation | **Fixed** (apply allocated only) |

---

## 10. Concurrency & Transaction Results

- Most money/stock services use `@transaction.atomic(using=erp_alias())`.
- Stock adjust uses `select_for_update` inside parent atomics.
- Concurrent login tested (`test_concurrent_login`) — cache failure soft-continues.
- Full race suite (double-sell same qty under load) **not** executed beyond unit isolation.

---

## 11. Security Audit Results (backend)

| Item | Status |
|------|--------|
| JWT + tenant claims | Present |
| TenantMiddleware | Present |
| Shared DB row isolation | Relies on app filters — **High residual risk** vs spec |
| Authz on every write | Not exhaustively proven per endpoint |
| Frontend postMessage JWT | Out of scope (FE) — noted only |

---

## 12. Defects Discovered

| ID | Sev | Title |
|----|-----|-------|
| D1 | Critical | `accounting.py` hardcoded `"tenant"` under `CLOUD_SHARED_DB` vs `erp_alias()` |
| D2 | High | Silent skip when cash treasury missing (sale/return/collection) |
| D3 | High | `collect_installment_payment` did not update `customer.balance_due`; overpay posted full cash |
| D4 | High | POS sales lack revenue/COGS JournalEntry |
| D5 | High | Treasury movements often without GL |
| D6 | High | Supplier cash payment: AP only, no cash/bank/JE |
| D7 | High | Purchase cash: JE cash GL without TreasuryMovement |
| D8 | High | Sale return non-cash: no AR/installment adjustment |
| D9 | Medium | No supplier cost reversal on sale return |
| D10 | Medium | Cannot cancel received purchase |
| D11 | Medium | Stock count undo leaves vouchers |
| D12 | Medium | POS card PENDING until settle |
| D13 | Medium | Payroll/advance without treasury/GL |
| D14 | Low | Quotation/reservation no stock hold |
| D15 | Arch | Spec multi-DB vs `CLOUD_SHARED_DB=true` |

---

## 13. Defects Fixed (this engagement)

| ID | Fix | Files |
|----|-----|-------|
| D1 | `_using()` → `erp_alias()` | `backend/erp/services/accounting.py` |
| D2 | Raise `ValidationError` if no cash treasury after ensure | `pos.py`, `sales.py`, `customer_collections.py`, `receivables.py` |
| D3 | Update `balance_due`/`total_collected`; treasury/shift use **allocated** amount only | `backend/erp/services/receivables.py` |
| Test | Regression suite | `backend/erp/tests/test_integrity_hotfixes.py` |
| Docs | test_settings comment | `backend/config/test_settings.py` |

**No Frontend / Design / Schema destructive migrations.**

---

## 14. Tests Executed

Command:

```text
DJANGO_SETTINGS_MODULE=config.test_settings
backend/.venv/Scripts/python.exe manage.py test \
  erp.tests.test_integrity_hotfixes \
  erp.tests.test_cross_module_workflows \
  erp.tests.test_expense_types \
  erp.tests.test_enterprise_workflows \
  erp.tests.test_tenant_basics \
  erp.tests.test_concurrent_login \
  erp.tests.test_accounting_reports_empty
```

**Result: 44 tests OK** (2026-12-03).

`erp.tests.test_data_integrity_audit` previously gated on sqlite; guard updated to block Turso only — full suite with that module had intermittent Postgres `connection already closed` errors in this environment; **not counted as pass**.

---

## 15. Failed or Blocked Tests

| Item | Status |
|------|--------|
| Live Turso stock/AR/AP/treasury independent reconcile | **Blocked** (no production write; no automated reconcile harness against Fly in this run) |
| Full concurrent double-sale stress | **Not run** |
| Complete OpenAPI contract fuzz | **Not run** |
| `test_data_integrity_audit` full green in this env | **Unreliable / blocked** (connection closed) |

---

## 16. Remaining Risks

1. **Dual-ledger incompleteness (D4–D8, D13):** Operational modules can succeed while GL/treasury/AP are incomplete — treat as product accounting policy + engineering backlog, not “silent success” for enterprise close.
2. **Shared DB tenancy (D15):** Spec violation until per-tenant DB or proven row-level tenant_id.
3. **Denormalized balances:** Need scheduled reconciliation jobs (stock vs movements; customer `balance_due` vs open installments).
4. **SKIP_STARTUP_MIGRATE on Fly:** Operational discipline required for migrations.
5. **Acceptance criteria “Zero Critical or High”:** Critical D1 fixed; High silent-money and installment drift fixed; **architectural High D4–D8, D13 remain open** — cannot honestly claim Zero High without implementing full posting engine (large change, needs product sign-off).

---

## Per-Module Status Card

| Module | Backend | DB | API | Integration | Data integrity | Test evidence |
|--------|---------|----|----|-------------|----------------|---------------|
| Org/Auth | OK | OK | OK | OK | OK | concurrent_login, tenant_basics |
| Inventory/Stock | OK | OK | OK | Partial (no JE) | Risk denorm | cross_module |
| Purchases | OK | OK | OK | Strong + cash treasury gap | Medium | cross_module, enterprise |
| POS/Sales | OK | OK | OK | Stock OK; GL/AR gaps | High residual | cross_module |
| Customers/AR | OK | OK | OK | Improved after D3 | Medium | integrity_hotfixes, enterprise |
| Suppliers/AP | OK | OK | OK | Payment cash gap | High residual | code audit |
| Accounting/GL | OK | OK | OK | Partial posting coverage | Medium | expense_types, enterprise |
| Banking | OK | OK | OK | Partial vs GL | Medium | enterprise cheque |
| HR/Payroll | OK | OK | OK | Weak money link | High residual | code audit |
| SaaS | OK | OK | Limited | N/A ERP | Shared-DB risk | — |

---

## Final Acceptance vs Criteria

| Criterion | Met? |
|-----------|------|
| Modules understood & reviewed | **Yes** (static + tests) |
| DB relationships reviewed | **Yes** (code); live orphan scan **No** |
| API contracts compatible (no FE break) | **Yes** (fail-loud errors only) |
| All workflows fully linked | **No** — documented gaps |
| Mutual effects correct | **Partial** |
| No known unhandled integrity issues | **No** — residual High listed |
| No unhandled txn/concurrency issues | **Partial** |
| Ops/report/balance match | **Not proven on prod** |
| No Critical/High unhandled | **Critical cleared; High residual remain** |
| Tests run with evidence | **Yes (44 OK)** |
| No FE/Design change | **Yes** |

**Verdict:** Backend integrity **improved** (Critical alias + money fail-loud + installment AR). System is **not** yet enterprise-close-ready for dual-ledger / supplier cash / payroll cash. Next engineering sprint should implement an explicit **Posting Policy** (which docs post JE/treasury) and reconciliation jobs — without Frontend redesign.

---

*Report path: `docs/ENTERPRISE-AUDIT-REPORT.md`*
