# تقرير شامل مفصل — نظام Ma7alyErp / Kipu (نسخة للصق في ChatGPT)

> **تاريخ التوليد:** 4 ديسمبر 2026  
> **الغرض:** وثيقة واحدة طويلة تفصيلية جداً تُنسخ كاملة إلى ChatGPT (أو أي مستشار تقني) ليفهم المنتج، المكدس، المعمارية، الموديولات، قاعدة البيانات، النشر، الفجوات، والوضع الحالي بدون الرجوع للريبو.  
> **مساحة العمل:** `C:\Users\DELL\OneDrive\Desktop\clothes-main` (OneDrive)  
> **لغة التقرير:** عربي أساسي + أسماء تقنية إنجليزية كما في الكود.

---

## برومبت جاهز — انسخه أولاً ثم الصق التقرير كله بعده

```
أنت CTO ومستشار معماري لنظام ERP SaaS لمحلات الملابس في مصر/MENA.
اقرأ التقرير التفصيلي التالي بالكامل ثم أجب بالعربية بشكل منظم:

1) ملخص فهمك للمنتج في فقرة واحدة.
2) خريطة المعمارية الحالية (FE / API / DB / Deploy) كما فهمتها.
3) قائمة بكل ما هو «يعمل فعلياً مربوط بقاعدة» مقابل «UI فقط / جزئي / غير موجود».
4) أكبر 15 خطراً تقنياً وتشغيلياً مرتبة بالشدة مع أثر تجاري.
5) تعارض المواصفات (Spec) مع التنفيذ (Implementation) بنداً بنداً.
6) توصية نهائية: Keep / Refactor / Replace لكل من:
   - معمارية iframe canvases
   - Turso shared DB
   - Vercel + Fly
   - ملفات UI العملاقة المستنسخة من Studio
7) خطة 30 / 60 / 90 يوم قابلة للتنفيذ.
8) Definition of Done مقترح لكل شاشة ERP.
9) أسئلة يجب أن أسأل المطوّر قبل أي استثمار جديد.
10) إذا طلبت لاحقاً تصميماً أو كوداً أو SQL أو API — اعتبر هذا التقرير هو مصدر الحقيقة ولا تفترض تقنيات غير مذكورة.

كن مباشراً، مرتّباً، بدون كلام عام.
```

---

# الجزء أ — هوية المنتج والرؤية

## أ.1 الأسماء والبراندات

| الاسم | الدور |
|--------|--------|
| **Ma7alyErp** | اسم المنتج / المواصفات / الدومين المستهدف `mahalyerp.com` |
| **Kipu** | اسم واجهة المستخدم الحية في الإنتاج |
| `react-example` | اسم حزمة npm قديم في `package.json` (لم يُحدَّث) |
| `mahalyerp-api` | اسم تطبيق Fly.io للـ Backend |

## أ.2 ماذا يفعل النظام؟

نظام **ERP سحابي لمحلات الملابس** (مصر / الشرق الأوسط وشمال أفريقيا) يغطي:

- إدارة أصناف بمقاس ولون وباركود ومواسم وبراندات
- مشتريات من موردين + أوامر شراء + تنبيهات إعادة طلب
- مبيعات + نقطة بيع POS + تقسيط + حجوزات + عروض أسعار + مرتجعات
- عملاء مع أقساط وضامنين ومتابعة متأخرين وتحصيل
- موردين ومدفوعات وكشوف
- مخازن وتحويلات وجرد وهالك وأصناف مركّبة (عروض باقات)
- حسابات: دليل حسابات، قيود، خزائن، سندات قبض/صرف، مصروفات
- بنوك وشيكات وبطاقات ومحافظ إلكترونية
- موارد بشرية: هيكل، موظفين، حضور، إجازات، مكافآت، خصومات، سلف، رواتب
- تقارير متعددة
- مستهدف مستقبلاً: SaaS Super Admin كامل + تطبيق Android + ربط ضريبة ETA + تصنيع

## أ.3 الطبقات الثلاث المطلوبة في المواصفات (PDF)

المصدر: ملف PDF `H:\AK Tech\Clothes\اخر تطوير وكتابه.pdf` (~63 صفحة) + الملخص `docs/MAHALY-ERP-SPEC.md`

| # | الطبقة | الوصف | حالة التنفيذ الحالية |
|---|--------|--------|----------------------|
| 1 | **SaaS Super Admin** | شركة البرمجة: اشتراكات، خطط، قواعد بيانات مستأجرين، فوترة (فوري/Paymob…)، تجميد، تذاكر دعم | **جزئي جداً** — Django Jazzmin + نماذج SaaS محدودة؛ لا يوجد منتج Super Admin React كامل |
| 2 | **ERP المنشأة (Web)** | النظام التشغيلي للمحل | **موجود بقوة كواجهة** + Backend واسع؛ ربط البيانات متفاوت حسب الموديول |
| 3 | **Android** | ERP موبايل + سوق B2C للمستهلك (موقع جغرافي، أقساط، عمولة منصة) | **غير موجود** |

## أ.4 قواعد منتج غير قابلة للتفاوض (Spec)

1. **عزل المستأجر:** كل شركة = subdomain مثل `company1.mahalyerp.com` + **قاعدة بيانات منفصلة** + يوزرنيم عالمي فريد مثل `user@company`.
2. **فرع ≠ مخزن:** الفرع فقط للبيع/الشراء/POS؛ المخازن للتخزين والتحويل فقط ولا تظهر في شاشات البيع/الشراء.
3. **الموسم (Season):** يمر في الشراء والبيع والتقارير وحد إعادة الطلب (على الموسم المفتوح فقط).
4. **المستخدمون:** عدد السجلات غير محدود؛ الدخول المتزامن محدود بعدد الاشتراك + رسالة عربية واضحة.
5. **أنواع منشأة:** محل فقط / محل+مكتب / محل+مكتب+مصنع.
6. **واجهة:** عربي RTL + إنجليزي LTR؛ سايدبار داكن؛ Accent برتقالي؛ خط Cairo؛ أغلب الشاشات CRUD موحّد.

## أ.5 ملكية التصميم (مهم جداً)

- لينكات **AI Studio** و `ma7aly-erp.ai.studio` و أي `aistudio.google.com` = **ملغاة** كمرجع بصري.
- مصدر الحقيقة البصري = الكود في الريبو + الإنتاج الحي: https://kipu-web-seven.vercel.app
- وثيقة الملكية: `docs/UI-DESIGN-OWNERSHIP.md`
- Accent شائع: `#FF6900` / `#f06424`
- أي تغيير شكل يتم في الكود ثم `npm run deploy:vercel` فقط.

---

# الجزء ب — الروابط والبيئات الحية

| البند | القيمة |
|--------|--------|
| Frontend إنتاج (الرسمي الوحيد) | https://kipu-web-seven.vercel.app |
| API إنتاج | https://mahalyerp-api.fly.dev/api/v1 |
| Health | `GET https://mahalyerp-api.fly.dev/api/v1/health/` → `{"status":"ok","database":"connected"}` |
| OpenAPI Schema | https://mahalyerp-api.fly.dev/api/schema/ |
| Swagger UI | https://mahalyerp-api.fly.dev/api/docs/ |
| Django Admin (Jazzmin) | https://mahalyerp-api.fly.dev/admin/ |
| Cloudflare Pages قديم | `mahalyerp.pages.dev` / `mahalyerp-2vj.pages.dev` — **ملغى للإنتاج** لكن قد يفتحه المستخدم بالخطأ فيظن أن التحديث فشل |
| مسار API من المتصفح على Vercel | `/api/v1` نفس الأصل → proxy/rewrite إلى Fly |

### أوامر النشر الرسمية (قواعد المشروع)

| جزء | الأمر | ملاحظة |
|-----|--------|--------|
| Frontend | `npm run deploy:vercel` | **فقط** — لا تستخدم Cloudflare للإنتاج |
| Backend | `npm run deploy:fly` | Django على Fly |
| Cloudflare | `deploy:cloudflare` | موجود في السكربتات لكن **ملغى** كمسار إنتاج |

سكربتات أخرى موجودة وليست المسار الأساسي: Netlify, Render, VPS pack.

---

# الجزء ج — المكدس التقني الكامل (Inventory)

## ج.1 Frontend

| الطبقة | التقنية / الإصدار |
|--------|-------------------|
| UI Framework | **React 19** + **TypeScript ~5.8** |
| Bundler | **Vite 6** (multi-page / multi-entry) |
| CSS | **Tailwind CSS 4** + `@tailwindcss/vite` + `tw-animate-css` |
| مكوّنات / أدوات UI | lucide-react, `@base-ui/react`, shadcn tooling, `class-variance-authority`, `clsx`, `tailwind-merge` |
| حركة | `framer-motion` / `motion` |
| رسوم بيانية | `recharts` |
| سحب وإفلات | `@dnd-kit/core` + sortable + utilities |
| خطوط | `@fontsource-variable/cairo`, `@fontsource-variable/geist` |
| i18n | مخصص `lib/i18n` — عربي/إنجليزي + RTL/LTR |
| PDF | `html2pdf.js` |
| باركود / QR | `html5-qrcode`, `qrcode.react` |
| Confetti | `canvas-confetti` (تأثيرات) |
| AI SDK | `@google/genai` موجود في dependencies — **غير مطلوب لتشغيل ERP** حسب قواعد المشروع |
| PWA | `manifest.webmanifest` + `public/sw.js` (Service Worker؛ أسماء كاش مثل `kipu-erp-v7`) |
| Dev server | Vite على منفذ **8787** (`npm run dev`) |
| Alias | `@` → جذر المشروع |

### مكتبات Frontend في package.json (قائمة كاملة تقريباً)

**dependencies:** `@base-ui/react`, `@dnd-kit/*`, `@fontsource-variable/cairo`, `@fontsource-variable/geist`, `@google/genai`, `@tailwindcss/vite`, `@vitejs/plugin-react`, `canvas-confetti`, `class-variance-authority`, `clsx`, `dotenv`, `express`, `framer-motion`, `html2pdf.js`, `html5-qrcode`, `lucide-react`, `motion`, `qrcode.react`, `react`, `react-dom`, `recharts`, `shadcn`, `tailwind-merge`, `tw-animate-css`, `vite`

**devDependencies:** types لـ canvas-confetti/express/node/react، `@vercel/node`, `autoprefixer`, `tailwindcss`, `tsx`, `typescript`

## ج.2 Backend

| الطبقة | التقنية |
|--------|---------|
| Framework | **Django 5.x** (`Django>=5.0,<6`) |
| API | **Django REST Framework** 3.15+ |
| Auth | **djangorestframework-simplejwt** + مصادقة مخصّصة `TenantJWTAuthentication` |
| CORS | `django-cors-headers` |
| إعدادات بيئة | `django-environ` |
| Admin UI | **django-jazzmin** |
| OpenAPI | **drf-spectacular** |
| صور | Pillow |
| Static | WhiteNoise |
| خوادم | **Gunicorn** و/أو **Waitress** على Fly |
| Cache | Redis اختياري؛ على Fly غالباً `USE_REDIS=false` → LocMemCache |
| Postgres driver | `psycopg2-binary` (للاستخدام المحلي/البديل) |
| Turso driver | **`django-libsql-backend`** (`ENGINE=django_libsql`) |

### تطبيقات Django

| App | الدور |
|-----|--------|
| `config` | settings, urls جذرية, ASGI/WSGI |
| `core` | health وأساسيات مشتركة |
| `saas` | خطط، مستأجرين، اشتراكات، يوزرنيم عالمي، سجلات دفع (محدود) |
| `tenancy` | عزل المستأجر / middleware / router |
| `erp` | **كل منطق ERP** (نماذج، views، serializers، services) |

### requirements.txt (Backend)

```
Django>=5.0,<6
djangorestframework>=3.15,<4
djangorestframework-simplejwt>=5.3,<6
django-cors-headers>=4.3,<5
django-environ>=0.11,<1
psycopg2-binary>=2.9,<3
django-libsql-backend>=0.1.3,<1
redis>=5.0,<6
django-redis>=5.4,<6
drf-spectacular>=0.27,<1
Pillow>=10.0,<12
django-jazzmin>=3.0,<4
waitress>=3.0,<4
gunicorn>=22.0,<24
whitenoise>=6.6,<7
```

## ج.3 قاعدة البيانات

| البند | القيمة |
|--------|--------|
| إنتاج | **Turso** (libSQL / متوافق SQLite) |
| اتصال | `TURSO_DATABASE_URL` + `TURSO_AUTH_TOKEN` كأسرار Fly |
| وضع الإنتاج الحالي | **`CLOUD_SHARED_DB=true`** → قاعدة **واحدة مشتركة** لـ SaaS + كل المستأجرين منطقياً |
| العزل الفعلي اليوم | على مستوى التطبيق: JWT claims + `X-Tenant-Slug` + scoping في الاستعلامات — **ليس** DB-per-tenant كما في المواصفات |
| محلي بديل | PostgreSQL عبر `DB_*` إن لم يُضبط Turso |
| ORM | Django ORM |
| Migrations ERP | تقريباً **76** ملف (`0001`…`0076`) تحت `backend/erp/migrations/` |
| Migrations SaaS | تقريباً **7** |
| Neon Postgres | كان مساراً قديماً ثم **أُلغي** من الإنتاج — لا تخلطه مع Turso |

وثيقة: `docs/DATABASE.md`

## ج.4 البنية التحتية والنشر

```
المستخدم (متصفح)
  → Vercel: kipu-web-seven.vercel.app
      → ملفات Vite ثابتة (shell + 9 canvases)
      → طلبات /api/* تُحوَّل لنفس المنشأ ثم إلى Fly
          → Fly.io app: mahalyerp-api
              → Django + DRF + Gunicorn
                  → Turso (CLOUD_SHARED_DB=true)
```

إعدادات Fly مهمة تاريخياً:
- `auto_stop_machines = "off"` + `min_machines_running = 1` (تفادي برودة الآلة وأخطاء تُظهر كـ CORS)
- `SKIP_STARTUP_MIGRATE = true` (الهجرات لا تعمل تلقائياً عند كل إقلاع — سبب تاريخي: 504 عند الإقلاع)
- `WEB_CONCURRENCY` / `WEB_THREADS` مضبوطة على Fly

---

# الجزء د — معمارية الواجهة بالتفصيل (أهم جزء تقني)

## د.1 نمط «Shell + Canvas iframe»

التطبيق الرئيسي (`src/App.tsx` + سايدبار) يستضيف الموديولات الكبيرة داخل **iframe** منفصل لكل نطاق. كل canvas هو **entry منفصل في Vite**:

| Canvas | مسار البناء / التصفح |
|--------|----------------------|
| Product / Inventory | `/canvas/product/` |
| Purchases | `/canvas/purchases/` |
| Employees / HR | `/canvas/employees/` |
| Suppliers | `/canvas/suppliers/` |
| Customers | `/canvas/customers/` |
| Sales | `/canvas/sales/` |
| Vouchers | `/canvas/vouchers/` |
| Accounts | `/canvas/accounts/` |
| Reports | `/canvas/reports/` |

معرّفة في `vite.config.ts` تحت `build.rollupOptions.input`.

## د.2 لماذا الـ iframes؟

تاريخياً نُقلت شاشات ضخمة من **Google AI Studio** كمشاريع شبه مستقلة، ثم ضُمِّنت في الـ ERP عبر:

1. **`postMessage`** لمزامنة التبويب/الحالة بين الأب والـ iframe
2. **`mahaly-auth-sync`** لنقل JWT / tenant / branch من الأب إلى الـ iframe
3. **Cache bust query** مثل `?v=product-composite-plus-20261204a` لإجبار تحديث الـ iframe بعد النشر (ثوابت `*_CANVAS_CACHE_BUST` في ملفات الـ host)
4. **Keep-alive:** الإبقاء على iframe مركّباً في DOM حتى بعد مغادرة التبويب حتى لا تُفقد البيانات المحمّلة من Turso في ذاكرة React عند التنقل

## د.3 خريطة الموديول → مجلدات الكود (مصدر الديزاين)

| الموديول | مجلد المحتوى الثقيل | Host في الـ shell |
|----------|---------------------|-------------------|
| Shell / سايدبار / هوم | `src/`, `components/app-sidebar.tsx`, `components/dashboard/` | — |
| HR / موظفين | `employees-v13/` | `components/hr/EmployeesCanvasPage.tsx` |
| منتجات / مخزون | `music1-standalone/` (+ مرايا `components/product/src/`) | `components/product/Music1ProductCanvas.tsx` |
| مشتريات | `purchases-v13/` | `components/purchases/PurchasesCanvasPage.tsx` |
| موردين | `suppliers-v13/` | `components/suppliers/SuppliersCanvasPage.tsx` |
| عملاء | `customers-v13/` | `components/customers/CustomersCanvasPage.tsx` |
| مبيعات | `sales-v13/` | `components/sales/SalesCanvasPage.tsx` |
| سندات | `vouchers-v13/` | `components/vouchers/VouchersCanvasPage.tsx` |
| حسابات | `accounts-v13/` | `components/accounts/AccountsCanvasPage.tsx` |
| تقارير | `reports-v13/` | `components/reports/ReportsCanvasPage.tsx` |
| POS / باركود | `components/pos/` + CSS مثل `src/pos-integrated.css` | داخل الـ shell (ليس canvas منفصل) |
| إعدادات | `components/settings/` | داخل الـ shell |

## د.4 طبقة API في الفرونت

المجلد: `lib/api/` (~35 ملف TypeScript)

| ملف | الغرض التقريبي |
|-----|----------------|
| `client.ts` | عميل HTTP أساسي (JWT, tenant headers, base URL) |
| `auth.ts` | دخول / خروج / refresh / me |
| `profile.ts` | ملف المستخدم |
| `branches.ts` | فروع |
| `inventory.ts` | أصناف، مخزون، تحويلات… |
| `inventory-prefetch.ts` | تحميل مسبق |
| `request-cache.ts` | كاش طلبات |
| `purchases.ts` / `purchaseOrders.ts` / `purchaseReports.ts` / `reorderAlerts.ts` | مشتريات وأوامر وتنبيهات |
| `sales.ts` / `pos.ts` / `sellerReports.ts` | مبيعات وPOS |
| `customers.ts` / `receivables.ts` / `installmentFollowUp.ts` / `consignment.ts` | عملاء وأقساط وأمانات |
| `suppliers.ts` | موردين |
| `employees.ts` / `employee-data.ts` / `employee-groups.ts` / `departments.ts` / `hr-sections.ts` / `job-titles.ts` / `work-shifts.ts` / `hr-payroll.ts` | موارد بشرية |
| `accounting.ts` / `cashVouchers.ts` / `banking.ts` | حسابات وبنوك وسندات |
| `dashboard.ts` | لوحة تحكم |
| `scanOrders.ts` | أوردرات مسح باركود |
| `generalItemMovement.ts` | حركة أصناف |
| `media.ts` | وسائط/صور |
| `errors.ts` | تطبيع أخطاء API |

### جسور Persistence / Bridge (ربط UI ←→ API)

- `employees-v13/lib/*Bridge.ts` (مثل attendance, bonus/deduction, org, shifts, staff)
- `purchases-v13/purchasePersistence.ts`
- `sales-v13/salesPersistence.ts`
- `customers-v13/customerPersistence.ts`
- `suppliers-v13/supplierPersistence.ts`
- `lib/canvas/*Persistence.ts` (منتجات، محاسبة، بنوك، سندات…)

**ملاحظة حرجة:** وجود شاشة جميلة ≠ مربوطة بالكامل. بعض التبويبات ما زالت mock / localStorage / seeds من Studio.

## د.5 مخاطر معمارية الواجهة (يعاني منها المستخدم فعلياً)

1. **كاش مزدوج/ثلاثي:** متصفح + Service Worker + CDN Vercel + قيمة `?v=` قديمة داخل جلسة لم تُحدَّث.
2. فتح رابط **Cloudflare القديم** بالخطأ.
3. كل موديول ≈ تطبيق مستقل → تكرار كود + mocks بجانب API.
4. ملفات وحشية (مثال: `EmployeesTab.tsx` كان ~9900 سطر).
5. ازدواج مصادر للمنتجات: `music1-standalone/` و `components/product/src/`.
6. بعد كل تغيير UI مهم يجب bump لـ `*_CANVAS_CACHE_BUST` ثم deploy Vercel ثم hard refresh.

---

# الجزء هـ — Backend: النماذج (Models) — قائمة شبه كاملة

كل النماذج التالية موجودة تحت `backend/erp/` (ملفات `*_models.py` + `models.py`). هذه هي كيانات الداتابيز الفعلية تقريباً:

### تنظيم / مخزون / كتالوج
`Branch`, `Warehouse`, `BranchWarehouse`, `Season`, `InventorySettings`, `Product`, `ProductVariant`, `StockBalance`, `StockTransfer`, `StockTransferLine`, `StockScrap`, `StockScrapLine`, `StockAddition`, `StockAdditionLine`, `StockDisbursement`, `StockDisbursementLine`, `StockCount`, `StockCountLine`, `CompositeProduct`, `CompositeProductLine`, `BranchOfferPrice`, `OkazionNoticeLine`, `StoreOfferNoticeLine`, `PriceAdjustment`, `ScanOrder`, `ScanOrderLine`, `CatalogCodeModel` (وما يرتبط بأقسام/براندات/تصنيفات/مقاسات/ألوان/وحدات حسب الـ API)

### مشتريات / موردين
`PurchaseInvoice`, `PurchaseInvoiceLine`, `PurchaseOrder`, `PurchaseOrderLine`, `Supplier`, `SupplierType`, `SupplierGroup`, `SupplierCategory`, `SupplierDepartment`, `SupplierPayment`, `SupplierAccountEntry`, `SupplierWeeklyInventoryReport`

### مبيعات / POS / عروض أسعار / حجوزات
`Sale`, `SaleLine`, `SalePayment`, `SaleReturn`, `SaleReturnLine`, `SalesQuotation`, `SalesQuotationLine`, `CustomerReservation`, `CustomerReservationLine`

### عملاء / ذمم / أقساط / أمانات
`Customer`, `CustomerType`, `CustomerGroup`, `CustomerAttachment`, `CustomerActivityLog`, `CustomerFollowUp`, `CustomerReminder`, `ReceivableInvoice`, `ReceivablePayment`, `InstallmentContract`, `InstallmentLine`, `InstallmentPlanTemplate`, `InstallmentFollowUpSavedList`, `ConsignmentBalance`, `ConsignmentMovement`, `ConsignmentMovementLine`, `ConsignmentActivityLog`, `ConsignmentAuditLog`

### حسابات / خزائن / سندات / مصروفات / أصول
`GlAccount`, `JournalEntry`, `JournalLine`, `CostCenter`, `Treasury`, `TreasuryMovement`, `TreasuryAuditLog`, `CashShift`, `ShiftMovement`, `ShiftHandover`, `CashVoucher`, `GeneralExpenseType`, `GeneralExpenseVoucher`, `ExpenseVoucherAttachment`, `FixedAsset`, `DepreciationEntry`, `AccountingSettings`, `Currency`

### بنوك / قنوات دفع
`Bank`, `BankAccount`, `BankAccountMovement`, `Cheque`, `CardNetwork`, `CardMerchantAccount`, `CardTransaction`, `EWalletProvider`, `EWalletAccount`, `EWalletMovement`, `ChannelTransfer`

### موارد بشرية / رواتب
`Department`, `HrSection`, `WorkShift`, `JobTitle`, `EmployeeGroup`, `EmployeeProfile`, `EmployeeAllowance`, `EmployeeAllowanceAssignment`, `EmployeeSalaryIncrease`, `BonusItem`, `EmployeeBonus`, `DeductionItem`, `EmployeeDeduction`, `AllowanceItem`, `LeaveType`, `EmployeeLeave`, `OfficialHoliday`, `AttendancePermitType`, `AttendanceRecord`, `AttendanceImportBatch`, `IdentityDocumentType`, `EmployeeAdvance`, `EmployeeAdvanceInstallment`, `EmployeeCommissionRecord`, `PayrollPeriodLock`, `PayrollStatement`, `PayrollPayment`, `PayrollPaymentType`

### علاقات تشغيلية مهمة (مختصر)

- **StockBalance** فريد على `(warehouse, variant)` — الكمية المادية؛ تتغير بالشراء والاستلام والبيع والتحويل والهالك والجرد.
- **PurchaseInvoice** عند الاستلام → مخزون + قيد محاسبي SYSTEM + قيد كشف مورد.
- **Sale / POS** → يخصم مخزون؛ كاش يدخل خزينة عند توفرها؛ التقسيط يفتح عقد أقساط.
- **CompositeProduct** = صنف مركّب/عرض؛ أسطر `CompositeProductLine` تربط أصناف عادية بكميات؛ عند البيع يخصم مكوّنات.
- **JournalEntry** يُنشأ من مسارات معينة (شراء، مصروف، سند…) — **ليس من كل عملية بيع POS** (فجوة موثّقة في التدقيق).
- عزل المستأجر في الاستعلامات يعتمد على tenant context داخل DB المشتركة.

---

# الجزء و — سطح الـ API (ملخص شامل)

- البادئة العامة: `/api/v1/`
- تقريباً **~300** استدعاء `path(` في `backend/erp/urls.py` وحده
- بالإضافة: `core.urls`, `saas.urls`
- التوثيق التلقائي: `/api/schema/` و `/api/docs/`

### مجموعات المسارات الرئيسية

**Auth**
- `auth/login/`, `auth/logout/`, `auth/refresh/`, `auth/me/`, `auth/profile/`

**Organization**
- `organization/branches/`
- `organization/warehouses/` (+ detail)
- `organization/seasons/` (+ detail)

**Inventory / Catalog (أمثلة واسعة)**
- أقسام، براندات، تصنيفات، مقاسات، ألوان، وحدات، أصناف
- `inventory/products/` + next-barcode + variants sync + detail
- أرصدة مخزون، تحويلات، هالك، إضافات، صرف، جرد، تقييم مخزون
- إعدادات مخزون، داشبورد إدارة
- أوردرات مسح `scan-orders/`
- باركود للطباعة `barcode-labels/`
- تنبيهات إعادة طلب `reorder-alerts/`
- عروض أوكازيون / عروض متجر / تعديلات أسعار (حسب المسارات الممتدة)

**Suppliers**
- أنواع/مجموعات/أقسام/فئات موردين
- CRUD موردين + مدفوعات + تقارير أسبوعية + كشف حساب

**Customers / Installments / Consignment**
- أنواع/مجموعات عملاء + CRM dashboard + متأخرين
- متابعة أقساط (خيارات، قوائم، bulk update، غرامات، تذكيرات، قوائم محفوظة)
- خطط تقسيط + عقود + تحصيل + دمج أقساط
- أمانات/بضاعة عميل (consignment): حركات، موافقة، إلغاء، أرصدة، كشوف، تقارير

**HR**
- صلاحيات schema، أقسام، أقسام فرعية، ورديات، موظفين، حدود، وظائف، مجموعات
- بيانات موظف + صورة + بطاقة + بدلات + زيادات
- بنود مكافآت/خصومات/بدلات + تسجيلات
- أنواع إجازات، أذونات حضور، حضور، استيراد حضور، إجازات، إجازات رسمية
- عمولات، كشف رواتب، كشوف، أنواع صرف، مدفوعات رواتب، سلف

**Purchases**
- فواتير شراء + استلام + إلغاء + مرتجعات
- تقارير حركة أسعار/مشتريات/مرتجعات/أكثر مشتريات
- منتجات للشراء + إنشاء سريع
- أوامر شراء من reorder + استلام أمر

**POS / Sales**
- `pos/context`, products, sales, exchanges, sellers, delivery-orders, customer open docs
- فواتير مبيعات، مرتجعات، فواتير ضريبية، عروض أسعار، حجوزات، أداء بائعين

**Accounting / Cash / Collection**
- أنواع مصروف، دليل حسابات، مراكز تكلفة، خزائن
- سندات نقدية حسب النوع
- تحصيل عملاء (فردي / منشأة)

**Banking**
- بنوك، حسابات، حركات، ترحيل
- شيكات (تنبيهات، دفع، رفض، تسليم…)
- بطاقات، محافظ، تحويلات قنوات، داشبورد طرق الدفع

**Dashboard**
- `dashboard/control-panel/`

**SaaS**
- تقريباً `saas/plans/` وما يرتبط بنماذج المستأجر/الاشتراك (سطح عام محدود مقارنة بالمواصفات)

---

# الجزء ز — الموديولات من زاوية المستخدم (ماذا يفعل النظام عملياً)

## ز.1 المنتجات والمخزون
- أصناف بمتغيرات مقاس×لون وباركود
- براندات، أقسام، مواسم، وحدات، ألوان، مقاسات
- تحويل بين مخازن/فروع (حسب قواعد الفرع≠المخزن في المواصفات)
- جرد فعلي مقابل دفتري + تسوية
- هالك / إضافات / صرف
- **أصناف مركّبة (Composite):** إنشاء عرض/باقة من عدة أصناف عادية بكميات؛ زر **+** بجانب الكمية لإضافة عدة مكوّنات؛ التكلفة تُحسب من مجموع المكوّنات؛ عند البيع يخصم مخزون المكوّنات
- طباعة باركود
- أوردر مسح باركود يُحمَّل لاحقاً في بيع/تحويل/مرتجع/جرد
- تنبيهات إعادة طلب حسب نسبة مبيعات من الوارد (موسم مفتوح)

## ز.2 المشتريات
- فاتورة شراء: مورد + موسم + براند + مصفوفة مقاس/لون
- إنشاء صنف سريع من الفاتورة
- استلام يرحّل للمخزون والحسابات وكشف المورد
- أوامر شراء من تنبيهات reorder + تتبّع
- مرتجعات شراء وتقارير حركة

## ز.3 المبيعات و POS
- POS ملء شاشة: بيع / تبديل / تحصيل (حسب التصميم المنفَّذ)
- بيع باركود
- دفع متعدد على فاتورة
- تقسيط بأنظمة مكودة
- عدة بائعين على فاتورة
- تحويل تلقائي عند نقص رصيد (مستهدف في المواصفات)
- عروض أسعار، حجوزات، دليفري، مرتجعات
- خصم أوكازيون مورد vs عروض عامة (سعر بيع فقط)

## ز.4 العملاء
- ملف عميل، مجموعات، أنواع
- ضامنين / مرفقات / متابعة / تذكيرات
- عقود أقساط + تحصيل + إعادة هيكلة / دمج
- متابعة متأخرين جماعية (SMS/WhatsApp مستهدف)
- أمانات بضاعة عميل (consignment)
- كشف حساب

## ز.5 الموردين
- مجموعات/أقسام/فئات
- مدفوعات (كاش/شيك/أوراق — حسب الشاشات)
- كشف حساب مورد
- جرد أسبوعي PDF (مستهدف/جزئي حسب الربط)

## ز.6 الحسابات والسندات والبنوك
- دليل حسابات وقيود يومية
- خزائن وحركات ورديات وتسليم أمين خزنة
- سندات قبض/صرف
- مصروفات عامة (منفصلة عن دفعات الموردين وعن الرواتب في المواصفات)
- بنوك، شيكات، بطاقات، محافظ إلكترونية

## ز.7 الموارد البشرية
- هيكل: أقسام، أقسام فرعية، ورديات، وظائف، مجموعات
- موظفين + صور + بطاقات
- حضور (يدوي/استيراد) + إجازات + أذونات
- مكافآت وخصومات وبدلات وزيادات
- سلف بالتقسيط على أشهر
- كشوف رواتب / مدفوعات رواتب / عمولات
- ملاحظة: ربط الرواتب بالخزينة/القيود ما زال فيه فجوات حسب تقرير التدقيق

## ز.8 التقارير
- Hub واجهات في `reports-v13`
- تقارير مدمجة داخل موديولات (مشتريات، بائعين، أقساط، أمانات، مخزون…)
- نضج الربط بـ API للـ hub العام: **أضعف نسبياً** من باقي الموديولات

## ز.9 SaaS / Android / ضريبة / تصنيع
- SaaS كامل، Android، ETA tax integration، تصنيع BOM كامل: **غير مكتملة / غير موجودة** كمنتج نهائي رغم وجود بعض البذور في الـ Backend أو المواصفات

---

# الجزء ح — مصفوفة نضج (UI مقابل قاعدة البيانات)

أسطورة: ✅ مربوط غالباً | جزئي | ❌ غير موجود/غير مربوط | UI = شاشات موجودة

| الموديول | UI | DB/API | ملاحظات |
|----------|----|--------|---------|
| هيكل وظيفي / ورديات / موظفين | ✅ | ✅ | Bridges |
| حضور / إجازات | ✅ | ✅ | |
| مكافآت / خصومات | ✅ | ✅ حديثاً | تعديل/حذف المحفوظ قد يكون محدوداً |
| كشوف رواتب / أذون صرف | ✅ | جزئي | يحتاج مراجعة مسار الخزينة/GL |
| المنتجات / المخزون / مركّبات | ✅ | ✅ غالباً | ازدواج شجرة كود music1 vs components/product |
| المشتريات | ✅ | ✅ غالباً | بعض mocks شكلية |
| المبيعات | ✅ | ✅ غالباً | بعض defaults محلية |
| العملاء / أقساط / أمانات | ✅ | ✅ غالباً | |
| الموردين | ✅ | ✅ غالباً | |
| سندات Vouchers | ✅ | جزئي | بعض التبويبات بلا استيراد lib/api كامل |
| الحسابات | ✅ | ✅ غالباً | تداخل مع vouchers |
| التقارير العامة Hub | ✅ | ضعيف | UI hub |
| POS | ✅ | ✅ | داخل shell |
| إعدادات / صلاحيات مستخدمين UI | ✅ | ضعيف | غالباً seeds Studio |
| SaaS Super Admin | ❌/Jazzmin | محدود | |
| Android | ❌ | ❌ | |
| ETA / تصنيع كامل | غير مكتمل | غير مكتمل | |

---

# الجزء ط — تدقيق Backend (نتائج موثّقة)

المصدر: `docs/ENTERPRISE-AUDIT-REPORT.md` (3 ديسمبر 2026) — Backend فقط.

### ما ينجح في التكامل عبر الموديولات (باختبارات)
- استلام شراء → مخزون + قيد + كشف مورد
- بيع POS → خصم مخزون
- مرتجع بيع → إرجاع مخزون
- تحصيل قسط → تحديث `balance_due` + خزينة (بعد hotfix)
- مسارات مصروف/سندات معينة → خزينة/قيود حسب الكود

### فجوات عالية/متوسطة موثّقة
- بيع POS **لا ينشئ قيد إيراد GL** تلقائياً
- مرتجع بيع: فجوات في عكس AR/مورد في بعض المسارات
- دفع مورد: غالباً قيد AP بدون خروج نقدي كامل من الخزينة في بعض المسارات
- Payroll → treasury/GL غير مكتمل (لقطة/كشف أكثر من ترحيل مالي كامل)
- إلغاء فاتورة شراء مستلمة: مسار عكسي محدود
- جرد: undo قد يترك يتاماً لسندات
- الإنتاج على **shared DB** يخالف Spec عزل DB لكل مستأجر

اختبارات: مجموعة integrity/cross-module (مثل `test_integrity_hotfixes` وworkflows) وُثّقت في تقرير التدقيق.

---

# الجزء ي — تخصيصات الملابس من المواصفات (سلوك مطلوب)

هذه سلوكيات يجب أن يفهمها أي مستشار كـ «قواعد بيزنس» حتى لو التنفيذ جزئي:

1. **مصروفات من ثلاث شاشات:** دفعات موردين | مصروفات عامة | رواتب+سلف
2. **فاتورة شراء:** مورد+موسم+براند؛ بحث ذكي؛ مصفوفة مقاس×لون؛ رفض صنف لا يتبع المورد/الموسم؛ إنشاء صنف من الدرج الجانبي
3. **حد طلب:** نسبة من المبيعات من إجمالي الوارد → تنبيه → مطلوب تكرار → أمر شراء → واتساب → تتبّع أوامر
4. **خصم أوكازيون مورد:** يغيّر تكلفة/سعر عرض ويظهر في POS وكشف مورد وباركود
5. **عروض عامة:** تخصم سعر البيع فقط — لا تلمس شراء/كشف مورد
6. **أوردر باركود:** مسح + موظف → إيصال → تحميل في بيع/تحويل/مرتجع/جرد
7. **POS:** fullscreen؛ بيع/تبديل/تحصيل؛ دفع متعدد؛ تقسيط؛ عدة بائعين؛ تحويل تلقائي عند نقص
8. **عملاء:** ضامنين؛ تحصيل وإعادة هيكلة؛ رسائل جماعية للمتأخرين؛ تبديل بضاعة
9. **ورديات/صندوق:** فتح/غلق؛ تسليم لأمين خزنة؛ يومية كاشير
10. **أصناف مركّبة:** باقة من أصناف؛ زر + لإضافة عدة مكوّنات للعرض

---

# الجزء ك — الأمان والعزل

### موجود
- JWT access + refresh
- Tenant authentication/middleware/claims
- CORS بقائمة origins
- إمكانية Deploy gate middleware
- Health endpoint

### مخاطر
- Shared database + اعتماد scoping تطبيقي فقط (أخطر نقطة معمارية مقابل المواصفات)
- نقل التوكن عبر `postMessage` / localStorage بين shell و iframe (نفس الأصل حالياً)
- شاشات صلاحيات UI قد تكون غير مربوطة → «صلاحيات وهمية»
- أسرار Turso/Fly يجب ألا تدخل git
- المشروع تحت **OneDrive** → أقفال ملفات، بطء build، تعارض sync مع `node_modules`

---

# الجزء ل — قرارات تاريخية مهمة (Context)

1. التحويل من Neon Postgres → **Turso** للإنتاج.
2. الإبقاء على Fly للـ API.
3. إلغاء Cloudflare Pages كفرونت إنتاج؛ **Vercel فقط**.
4. إلغاء لينك AI Studio كمرجع بصري؛ **Kipu يملك الديزاين**.
5. استراتيجية ربط تدريجي: شاشة شاشة من mock → Persistence/Bridge → Turso.
6. Canvas keep-alive لتفادي وهم اختفاء البيانات عند تبديل التبويبات.
7. Cache bust يدوي عبر ثوابت `*_CANVAS_CACHE_BUST` بعد تغييرات canvas.
8. `SKIP_STARTUP_MIGRATE=true` على Fly → الهجرات اليدوية مسؤولية تشغيلية.

---

# الجزء م — مشاكل تشغيلية متكررة (للمستشار)

### «اتنشر ومفيش تغيير»
أسباب شائعة موثّقة:
- قيمة `iframe.src?v=` قديمة في جلسة مفتوحة
- Service Worker قديم
- فتح `*.pages.dev` بدل Vercel
- نسيان bump لـ cache bust بعد تعديل داخل canvas

### OneDrive
مسار المشروع تحت OneDrive يزيد فشل أدوات البناء والكتابة.

### هوية مزدوجة للفرونت
مستخدم قد يحتفظ بتبويب Cloudflare قديم.

### Definition of Done غير موحّد
كثيراً يُقال «تم» بعد deploy بدون: فتح الرابط الصحيح + التحقق من `?v=` + حفظ ثم refresh يثبت البقاء في Turso.

---

# الجزء ن — مؤشرات حجم المشروع

| مؤشر | تقدير |
|------|--------|
| Canvas entries | 9 + shell رئيسي |
| مجلدات UI ثقيلة | `*-v13` + `music1-standalone` |
| ملفات `lib/api` | ~35 |
| مسارات path في erp/urls | ~300 |
| نماذج ERP مسمّاة أعلاه | ~120+ كيان |
| ERP migrations | ~76 |
| SaaS migrations | ~7 |
| أكبر ملفات UI | آلاف الأسطر (EmployeesTab مثالاً) |
| اسم npm | `react-example` (قديم) |

---

# الجزء س — ملفات مرجعية داخل الريبو

| الموضوع | المسار |
|---------|--------|
| مواصفات المنتج | `docs/MAHALY-ERP-SPEC.md` + PDF الخارجي |
| ملكية الديزاين | `docs/UI-DESIGN-OWNERSHIP.md` |
| قاعدة البيانات | `docs/DATABASE.md` |
| استشارة سابقة | `docs/SYSTEM-CONSULTATION-REPORT.md` |
| تدقيق Backend | `docs/ENTERPRISE-AUDIT-REPORT.md` |
| نشر Vercel | `docs/DEPLOY-VERCEL.md` |
| نشر Fly | `docs/DEPLOY-FLY.md` |
| قواعد Cursor للمنتج | `.cursor/rules/mahaly-erp-spec.mdc` |
| قواعد النشر دائماً | `.cursor/rules/always-deploy.mdc` |
| Vite entries | `vite.config.ts` |
| Shell | `src/App.tsx` |
| سايدبار | `components/app-sidebar.tsx` |
| API routes | `backend/erp/urls.py` |
| Settings | `backend/config/settings.py` |
| Fly | `fly.toml` |
| Vercel | `vercel.json` |
| Service Worker | `public/sw.js` |
| هذا التقرير | `docs/FULL-SYSTEM-DUMP-FOR-CHATGPT.md` |

---

# الجزء ع — خلاصة فقرة واحدة (للصق السريع)

نظام **Kipu/Ma7alyErp** هو ERP ملابس بواجهة **React 19 + Vite 6 + Tailwind 4** مستضافة على **Vercel** بمعمارية **Shell + 9 iframes canvases** منقولة تاريخياً من AI Studio (والديزاين الآن ملك Kipu)، وBackend **Django 5 + DRF + SimpleJWT** على **Fly.io** متصل بـ **Turso libSQL بوضع قاعدة مشتركة `CLOUD_SHARED_DB=true`** رغم أن المواصفات تفرض DB لكل مستأجر وSaaS subdomain وAndroid؛ سطح API ضخم (~300 مسار ERP) ونماذج واسعة (~120+) تغطي مخزون مقاس/لون، مركّبات، مشتريات، مبيعات/POS، أقساط، أمانات، حسابات، بنوك، HR؛ نضج الربط UI↔DB متفاوت (تقارير/إعدادات/سندات أضعف؛ منتجات/مشتريات/عملاء/POS/HR أقوى نسبياً)؛ فجوات محاسبية موثّقة (POS بلا قيد إيراد، فجوات مدفوعات مورد/رواتب)؛ هشاشة تشغيل بسبب cache bust يدوي وCloudflare قديم وملفات UI عملاقة ومسار OneDrive — المطلوب من أي مستشار: قرارات Keep/Refactor/Replace واضحة + خطة hardening قبل التوسع التجاري.

---

*نهاية التقرير التفصيلي — جاهز للنسخ الكامل إلى ChatGPT.*
