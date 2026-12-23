# تقرير جنائي — فشل الحفظ/القراءة بعد إزالة Demo Data

> **تاريخ التحقيق:** 4 ديسمبر 2026  
> **نطاق:** إثبات السبب الجذري قبل أي إصلاح واسع  
> **قاعدة:** لم يُحذف شيء من بيانات الإنتاج أثناء التحقيق

---

## 1) ماذا حدث مع إزالة Demo Data؟

لا يوجد commit واحد باسم «remove demo data» في Git History الكافي. التغييرات **غير مُرتَّبة كـ commit**، موجودة في working tree، مدعومة بأدلة ملفات:

### أدلة السكربتات (نوفمبر 2026)
| سكربت | الدور |
|--------|--------|
| `scripts/empty-canvas-mocks.mjs` | تفريغ `initialProducts` / `initialCompositeItems` / exports seed في mockData |
| `scripts/empty-remaining-canvas.mjs` | تفريغ `DEFAULT_*` داخل التبويبات + EmployeesTab |
| `scripts/empty-inline-seeds.mjs` | تفريغ arrays مضمّنة في تقارير Studio |
| `scripts/empty-studio-mocks.mjs` | تفريغ ثوابت داخل vouchers/accounts/purchases/suppliers |
| `scripts/purge-mocks-pass2…5.cjs` | تفريغ متبقٍ بالبحث عن باركودات/أسماء عربية |

### Diff المثبت (مقابل HEAD)
9 ملفات mock/initial فقط: **−2883 سطر بيانات تجريبية**، الإبقاء على أنواع TypeScript وتصدير مصفوفات فارغة `[]`.

مثال مثبت:
```diff
- export const initialProducts: Product[] = [ { id: 'P001', ... }, ... ];
+ export const initialProducts: Product[] = [];
```

### ما لم يحدث
- **لم تُحذف** ملفات Persistence Bridges — العكس: معظمها **ملفات جديدة غير متتبعة** (`??`) أُضيفت لربط Turso.
- **لم تُمسح** جداول Turso الإنتاجية أثناء عملية التفريغ (أثبت لاحقاً بعدّ الصفوف).

### أثر جانبي خطير مضاف في نفس الحقبة
`src/main.tsx` — كتلة `mahaly_empty_data_wipe_v9`:
- عند أول زيارة لعلم النسخة: تمسح مفاتيح كثيرة بما فيها التوكنات.
- **في كل إقلاع لاحق:** ما زالت تمسح أي `localStorage` يطابق prefixes واسعة (`sales_`, `purchases_`, `product_`, `employees_`, `barcode_`, …) أو يحتوي `mock|studio|seed|cache|mahaly`.
- هذا يدمّر أي «حفظ محلي» كان يُستخدم كبديل للداتابيز، ويمسح تفضيلات مثل إعدادات الباركود.

---

## 2) الملفات المتأثرة (ملخص)

### تفريغ بيانات فقط (مقصود)
- `music1-standalone/mockData.ts`, `components/product/src/mockData.ts`
- `purchases-v13/mockData.ts`, `suppliers-v13/mockData.ts`, `sales-v13/mockData.ts`
- `accounts-v13/mockData.ts`, `vouchers-v13/mockData.ts`
- `customers-v13/initialCustomers.ts`, `suppliers-v13/initialSuppliers.ts`
- عشرات ملفات التبويبات حيث `DEFAULT_* = []`

### منطق حفظ/تحميل (أُضيف أو عُدّل — لم يُحذف كجسور)
- `lib/canvas/*Persistence.ts` (جديد)
- `*-v13/*Persistence.ts`, `employees-v13/lib/*Bridge.ts` (جديد)
- `lib/api/client.ts` (تحسين URL + تنظيف توكن عند فشل refresh)
- `src/main.tsx` (wipe عدواني)

### Backend
- لا دليل على حذف Models/Serializers بسبب تفريغ الـ demo.
- Health: `database: connected`
- Fly متصل بـ **`mahalyerp-prod`** (hostname فقط — بلا توكنات)

---

## 3) هل حُذف Persistence Logic أو تغيّر مسار API؟

| السؤال | الجواب بالدليل |
|--------|----------------|
| هل حُذف منطق الحفظ مع الـ demo؟ | **لا** — السكربتات فرّغت arrays بيانات. الجسور أُضيفت لاحقاً/بالتوازي. |
| هل تغيّر API client؟ | **نعم بشكل محدود** — `buildApiUrl` يحافظ على trailing slash؛ عند فشل refresh يُستدعى `clearAuthTokens()`؛ fallback tenant `'demo'` عند غياب slug. |
| هل كل الشاشات كانت أصلاً مربوطة بـ Turso؟ | **لا** — كثير منها كان يعرض/يعدّل mock فقط؛ بعد التفريغ ظهر الفراغ وكأن «الداتابيز اتكسرت». |

---

## 4) أين المشكلة؟ Frontend / Backend / Database؟

**الطبقات:**

1. **Frontend — السبب الرئيسي (مثبت)**  
   - إخفاء وهم البيانات التجريبية.  
   - تبويبات كثيرة ما زالت تحفظ في `useState` فقط.  
   - wipe واسع على localStorage كل إقلاع.  

2. **Backend — سليم للمسارات المفحوصة**  
   - endpoints موجودة (بما فيها `inventory/composite-products/`).  

3. **Database Turso — سليمة وليست «فاشلة»**  
   - DB الإنتاج: `mahalyerp-prod` (~145 جدول).  
   - عدّ صفوف (قراءة فقط): products=3, customers=3, suppliers=3, purchases=1, sales=0, employees=4, composites=0.  
   - قواعد أخرى موجودة: `mahalyerp` (بدون جداول ERP حقيقية), `mahalyerp-app` (0 جداول) — **ليست** ما يستخدمه Fly.

**الخلاصة:** ليست «Database Failure». هي **فشل إدراك + فجوات Persistence بعد إزالة الـ seed المحلي**.

---

## 5) لماذا بعض الأقسام تحفظ وبعضها لا؟

تدقيق آلي على ملفات `*Tab.tsx` / `*Panel.tsx`:

- **مع استدعاء API/Persistence:** ~25 تبويب (منتجات أساسية، فواتير شراء/بيع، عملاء، موردين، أجزاء حسابات/سندات، EmployeesTab…).
- **بدون أي API persist:** ~43 تبويب (أصناف مركّبة، شركات شحن، أوامر شراء، أوردرات بيع، تقارير كثيرة، Disbursals، …).

### مسار يعمل (مثال: فاتورة شراء)
`PurchaseInvoicesTab` → `persistCanvasPurchaseInvoice` → `lib/api/purchases` → Django → `erp_purchaseinvoice` على Turso  
الدليل: استدعاء فعلي في الملف + صف واحد في الجدول.

### مسار «يحفظ» ظاهرياً ثم يختفي (مثال: أصناف مركّبة)
`CompositeItemsTab.handleAddComposite` → `setCompositeItems(...)` فقط → Toast نجاح  
**لا** استدعاء `createCompositeProduct` رغم وجود API جاهز في `lib/api/inventory.ts` وجدول `erp_compositeproduct` (0 صفوف).  
بعد Refresh: `initialCompositeItems = []` + لا hydrate → قائمة فارغة.

### مسار يحمّل من API لكن القائمة تبدو فارغة إن فشل التوكن
`PurchasesCanvasApp.hydrate`: `if (!access_token) return;` ثم `catch` يطبع فقط.  
بدون توكن/بعد wipe قديم: شاشة فارغة صامتة.

---

## 6) هل API Client يختلف بين Canvas؟

- كل الـ canvases تستورد من `@/lib/api/client` عبر bridges أو استيراد مباشر.
- مزامنة JWT موحّدة عبر `mahaly-auth-sync` + `lib/canvas/canvasBoot.ts` + `iframeAuth.ts`.
- **لا** يوجد عميل API منفصل لكل canvas.
- الخطر التشغيلي: سباق إقلاع iframe قبل وصول التوكن → hydrate يخرج مبكراً (يُعاد عند حدث `mahaly-*-auth-ready` في الموديولات المربوطة).

---

## 7) Migrations و Turso؟

| فحص | نتيجة |
|------|--------|
| Health API | `ok` / `connected` |
| Fly `CLOUD_SHARED_DB` | `true` |
| Host الفعلي | `mahalyerp-prod-*.turso.io` |
| وجود `erp_product` | نعم |
| بيانات حقيقية | نعم (أعداد أعلاه) |
| حذف بيانات بسبب سكربتات الـ mock | **لا دليل** |

---

## 8) الأدلة على السبب الجذري (Root Cause)

**السبب الجذري المركّب:**

1. **إزالة Demo Data كشفت** أن عدداً كبيراً من الشاشات لم تكن تحفظ في Turso أصلاً — كانت تعرض seed محلي.  
2. **لا يوجد عطب في قاعدة الإنتاج** يفسّر اختفاء كل شيء.  
3. **Wipe localStorage الواسع كل boot** يكسر أي اعتماد متبقٍ على تخزين محلي ويساهم في جلسات فارغة.  
4. **فجوات wiring** صريحة (مثل Composite رغم جاهزية API).

ليس السبب: «Turso انهدم» أو «اتمسحت المايجريشنز».

---

## 9) الإصلاح المحدود المطلوب (بدون إعادة بناء)

1. **تضييق wipe في `src/main.tsx`:** بعد أول تنظيف، لا تمسح prefixes تشغيلية كل إقلاع؛ اترك فقط مفاتيح mock صريحة. لا تُعد إدخال demo.  
2. **ربط الأصناف المركّبة** بـ `fetch/create/update/deleteCompositeProduct` + hydrate في `ProductManagementModule` (نسختا music1 و components/product).  
3. **الإبقاء على المصفوفات الفارغة** كـ Empty State طبيعي.  
4. **عدم** إعادة seed تجريبي.  
5. لاحقاً (خارج الطوارئ): توصيل باقي الـ 43 تبويب تدريجياً أو إظهار رسالة «غير مربوط بالخادم بعد» بدل Toast نجاح كاذب.

---

## 10) مقارنة سريعة

| القسم | قبل إزالة Demo | بعد الإزالة | الحقيقة |
|--------|----------------|-------------|---------|
| منتجات (ProductsTab) | seed + لاحقاً API | فارغ ثم hydrate API | مربوط — يعمل إن وُجد توكن |
| أصناف مركّبة | seed محلي | فارغ دائماً بعد refresh | **State فقط — غير مربوط** |
| فواتير شراء | seed/DEFAULT + persist | فارغ ثم API | مربوط |
| شركات شحن | DEFAULT mock | فارغ + state | **غير مربوط** |
| Turso products | — | 3 صفوف | DB حية |
