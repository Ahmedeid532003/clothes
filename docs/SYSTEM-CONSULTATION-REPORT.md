# تقرير استشارة تقنية شامل — نظام Ma7alyErp / Kipu

> **تاريخ التقرير:** 3 ديسمبر 2026  
> **الغرض:** نسخة جاهزة للصق في ChatGPT (أو أي مستشار تقني) لطلب تشخيص وخطة إصلاح استراتيجية.  
> **مصدر الحقيقة للمنتج (سلوك):** مواصفات PDF + `docs/MAHALY-ERP-SPEC.md`  
> **مصدر الحقيقة للواجهة (ديزاين):** كود Kipu + https://kipu-web-seven.vercel.app — انظر `docs/UI-DESIGN-OWNERSHIP.md`  
> **لينك AI Studio / ma7aly-erp.ai.studio:** **ملغى** كمرجع تطوير أو مطابقة بصرية (ديسمبر 2026).  
> **مساحة العمل:** `C:\Users\DELL\OneDrive\Desktop\clothes-main` (مجلد OneDrive)

---

## 0) برومبت جاهز للصق في ChatGPT

انسخ ما بين السطرين ثم ألصق التقرير كاملاً بعده:

```
أنت مستشار تقني CTO لنظام ERP SaaS لملابس (مصر/MENA). اقرأ التقرير التالي بعناية ثم أعطني:

1) تشخيص صادق: أين النظام قوي وأين خطر فعلياً (مرتب حسب الشدة).
2) هل معمارية iframe canvases + Turso shared DB + Fly + Vercel مناسبة لهذا المنتج أم تحتاج إعادة تصميم؟
3) خطة إصلاح على 30 / 60 / 90 يوم (أولويات قابلة للتنفيذ، بدون كلام عام).
4) قرار واضح لكل نقطة: Keep / Refactor / Replace مع السبب.
5) مخاطر تشغيلية (كاش، نشر مزدوج، OneDrive، tenant isolation، ملفات عملاقة).
6) توصية قاعدة بيانات نهائية: الاستمرار على Turso shared أم العودة لـ Postgres/Neon مع DB لكل مستأجر كما في المواصفات؟
7) كيف نمنع تكرار مشكلة «النشر تم لكن المستخدم لا يرى تغيير»؟
8) قائمة أسئلة يجب أن أسأل فريق التطوير قبل أي استثمار جديد.

كن مباشراً، رتب حسب الأثر التجاري، وتجنب النصائح العامة.
```

---

## 1) ملخص تنفيذي (للمستشار)

نبني **ERP سحابي لمحلات الملابس** باسم منتج **Ma7alyErp** وواجهة إنتاج باسم **Kipu**.  
الواقع الحالي: **واجهة React كبيرة (أصلها نقل من AI Studio سابقاً، والديزاين أصبح ملك Kipu رسمياً — اللينك ملغى)** + **Backend Django/DRF على Fly.io** + **قاعدة Turso (libSQL) مشتركة** + **فرونت على Vercel**.

### ما يشعر به صاحب المنتج (مشاكل ظاهرة)
- تغييرات تُنشر ويُقال إنها جاهزة، لكن الشاشة **لا تتغير** (كاش iframe / Service Worker / فتح رابط Cloudflare القديم).
- أجزاء UI تبدو كاملة لكن **غير مربوطة فعلياً بالداتابيز**.
- النظام يبدو «كبير جداً» ومتشعّب؛ صعب معرفة ما هو production-ready وما هو mock.
- فجوة واضحة بين **مواصفات المنتج** (SaaS + DB لكل مستأجر + Android) وبين **ما يعمل اليوم**.

### الحكم المختصر قبل التفصيل
هذا ليس MVP بسيطاً: فيه سطح API واسع وواجهات canvas كثيرة.  
المشكلة الأساسية ليست «نقص مزايا» فقط، بل **دين تقني في معمارية الـ iframes وملفات UI العملاقة** + **عزل المستأجرين غير مكتمل كما في المواصفات** + **هشاشة النشر/الكاش**. (ملاحظة: اعتماد لينك Studio كمرجع بصري أُلغي؛ المرجع الآن Kipu نفسه.)

---

## 2) هوية المنتج والروابط الحية

| البند | القيمة |
|--------|--------|
| اسم الواجهة للمستخدم | **Kipu** |
| اسم المنتج/API/المواصفات | **Ma7alyErp** / mahalyerp.com (مستهدف) |
| Frontend إنتاج | https://kipu-web-seven.vercel.app |
| API إنتاج | https://mahalyerp-api.fly.dev/api/v1 |
| Health | `GET /api/v1/health/` |
| مرجع التصميم UI | **Kipu المنفَّذ** — https://kipu-web-seven.vercel.app + `docs/UI-DESIGN-OWNERSHIP.md` (لينك Studio **ملغى**) |
| روابط قديمة/ملغاة للفرونت | `mahalyerp.pages.dev` / `mahalyerp-2vj.pages.dev` (Cloudflare Pages — **ملغى للإنتاج** حسب قواعد المشروع، لكن الروابط ما زالت موجودة في docs/CORS وقد يفتحها المستخدم بالخطأ) |
| اسم npm في package.json | `react-example` (اسم قديم غير محدث) |

---

## 3) ماذا يقول المنتج المطلوب (Spec) مقابل الواقع

### المطلوب حسب المواصفات (ثلاث طبقات)
1. **SaaS Super Admin** — اشتراكات، خطط، فوترة (فوري/Paymob…)، تجميد، تذاكر، DB لكل شركة، subdomain لكل مستأجر.
2. **ERP المنشأة** — حسابات، مخازن مقاس/لون، مشتريات، مبيعات/POS/تقسيط، HR، تصنيع خفيف، تقارير، ضرائب ETA.
3. **Android** — ERP موبايل + سوق B2C.

### قواعد معمارية غير قابلة للتفاوض في المواصفات
- عزل مستأجر: subdomain + **قاعدة بيانات منفصلة لكل شركة**.
- فرع ≠ مخزن (المخزن لا يظهر في البيع/الشراء).
- موسم (Season) يمر في الشراء/البيع/التقارير/إعادة الطلب.
- واجهة عربية RTL + إنجليزي، نمط CRUD موحّد (~80%).

### الواقع الحالي (Implementation)
| الطبقة | الحالة |
|--------|--------|
| SaaS Super Admin React | **غير موجود** كمنتج منفصل؛ يوجد Django Jazzmin admin + `saas/plans/` محدود |
| ERP Web | **موجود بقوة كواجهة**؛ ربط API/Turso **جزئي ومتفاوت حسب الموديول** |
| Android | **غير موجود** |
| DB لكل مستأجر | **غير مفعّل في الإنتاج** — Fly يعمل بـ `CLOUD_SHARED_DB=true` (قاعدة مشتركة) |
| subdomain tenants | مذكور في المواصفات/middleware؛ الإنتاج يعتمد غالباً على `X-Tenant-Slug` + JWT claims داخل DB مشتركة |

**هذه أكبر فجوة استراتيجية:** المواصفات تفرض multi-DB isolation، والإنتاج يعمل shared Turso.

---

## 4) المكدس التقني الكامل (Stack Inventory)

### 4.1 Frontend
| طبقة | التقنية |
|------|---------|
| Framework | React **19** + TypeScript ~5.8 |
| Bundler | Vite **6** (multi-page / multi-entry) |
| CSS | Tailwind **4** + tw-animate |
| UI | lucide-react, Base UI, shadcn tooling, framer-motion/motion, recharts, dnd-kit |
| Fonts | Cairo Variable + Geist Variable |
| i18n | مخصص (`lib/i18n`) — ar/en + RTL |
| PDF/QR | html2pdf.js, html5-qrcode, qrcode.react |
| AI SDK | `@google/genai` موجود في dependencies (غير مطلوب لـ ERP حسب قواعد المشروع) |
| PWA | `manifest.webmanifest` + `public/sw.js` (cache name `kipu-erp-v7`) |

### 4.2 Backend
| طبقة | التقنية |
|------|---------|
| Framework | Django **5.x** + Django REST Framework |
| Auth | SimpleJWT + `TenantJWTAuthentication` |
| Docs | drf-spectacular (OpenAPI/Swagger) |
| Admin UI | django-jazzmin |
| Static | WhiteNoise |
| Server | Gunicorn/Waitress على Fly (`WEB_CONCURRENCY=2`, `WEB_THREADS=4`) |
| Apps | `core`, `saas`, `tenancy`, `erp` |

### 4.3 Database
| طبقة | التقنية |
|------|---------|
| إنتاج | **Turso** (libSQL / SQLite-compatible) عبر `django-libsql-backend` |
| وضع Fly | `CLOUD_SHARED_DB=true` → default و tenant يشيران لنفس القاعدة |
| محلي بديل | PostgreSQL عبر `DB_*` إن لم يُضبط Turso |
| Migrations ERP | حوالي **76** ملف هجرة تحت `backend/erp/migrations/` |
| SaaS migrations | حوالي **7** |
| Redis | معطّل على Fly (`USE_REDIS=false`) → LocMemCache |

### 4.4 Deploy / Infra
```
المستخدم
  → Vercel (kipu-web-seven.vercel.app)
      → Static Vite (shell + 9 canvases)
      → /api/* rewrite أو proxy → Fly mahalyerp-api
          → Django/DRF
              → Turso (shared DB)
```

| جزء | أمر النشر |
|-----|-----------|
| Frontend | `npm run deploy:vercel` فقط (الإنتاج) |
| Backend | `npm run deploy:fly` |
| Cloudflare Pages | ملغى للإنتاج (لكن السكربتات/الروابط ما زالت في الريبو) |
| Render/Netlify/VPS | سكربتات موجودة — ليست المسار الأساسي الحالي |

إعدادات Fly المهمة:
- `auto_stop_machines = "off"` + `min_machines_running = 1` (لتفادي برودة الآلة وأخطاء تُظهر كـ CORS من المتصفح)
- `SKIP_STARTUP_MIGRATE = true` (الهجرات لا تعمل تلقائياً عند كل إقلاع — سبب تاريخي: 504 عند الإقلاع)

---

## 5) معمارية الواجهة (أهم جزء تقنياً)

### 5.1 نمط «Studio Canvas داخل iframe»
الـ shell الرئيسي (`src/App.tsx`) يستضيف موديولات كبيرة داخل **iframe** منفصل لكل نطاق:

| Canvas entry | المسار |
|--------------|--------|
| Product | `/canvas/product/` |
| Purchases | `/canvas/purchases/` |
| Employees/HR | `/canvas/employees/` |
| Suppliers | `/canvas/suppliers/` |
| Customers | `/canvas/customers/` |
| Sales | `/canvas/sales/` |
| Vouchers | `/canvas/vouchers/` |
| Accounts | `/canvas/accounts/` |
| Reports | `/canvas/reports/` |

كل entry له `index.html` خاص + `*-main.tsx` + مجلد `*-v13/` أو `music1-standalone/`.

### 5.2 لماذا يوجد iframe؟
تم نقل شاشات ضخمة من **Google AI Studio** كمشاريع شبه مستقلة، ثم تُضمَّن في الـ ERP عبر:
- `postMessage` لمزامنة التبويب
- `mahaly-auth-sync` لنقل JWT / tenant / branch من الأب إلى الـ iframe
- **cache bust query** مثل `?v=v13-bonus-deduct-studio-20261203d` لإجبار تحديث الـ iframe بعد النشر
- **keep-alive**: الإبقاء على iframe مركّب حتى بعد مغادرة التبويب حتى لا «تختفي» بيانات Turso المحمّلة في الذاكرة

### 5.3 POS
نقطة البيع تعمل داخل الـ **shell الرئيسي** (ليست canvas منفصل)، مع ربط API واسع (`lib/api/pos`, sales, receivables…).

### 5.4 مخاطر هذا النمط (مشكلة يشعر بها المستخدم)
1. **كاش مزدوج:** متصفح + Service Worker + CDN Vercel + `v=` قديم داخل جلسة لم تُحدَّث بقوة.
2. المستخدم يفتح أحياناً **Cloudflare القديم** فيظن أن النشر فشل.
3. كل موديول = تطبيق تقريباً → تكرار كود، ازدهار mocks، صعوبة اختبار موحّد.
4. ملفات وحشية الحجم (مثال: `employees-v13/components/EmployeesTab.tsx` ≈ **9900 سطر**).
5. تكرار مصادر للمنتجات: `music1-standalone/` و `components/product/src/`.

---

## 6) سطح الـ API (Backend Capabilities)

الـ API تحت `/api/v1/` واسع جداً، يشمل تقريباً:

- Auth: login / refresh / me / logout / profile
- Organization: branches, warehouses, seasons
- Inventory/Products: أصناف، مقاسات، ألوان، تحويلات، جرد، باركود، عروض، okazion…
- Suppliers + payments + weekly reports
- Customers + installments + collection + consignment + CRM
- HR: departments, sections, shifts, employees, attendance, leaves, bonuses, deductions, payroll, commissions
- Purchases: invoices, returns, orders, reorder alerts
- Sales + tax invoices + quotations + reservations
- POS: context, sales, exchanges, sellers, delivery
- Accounting: chart, journals, treasuries, vouchers, shifts/handovers, reports
- Banking: banks, cheques, cards, e-wallets, statements
- Dashboard control panel
- SaaS: `saas/plans/` فقط تقريباً من جهة API العامة

**ملاحظة:** وجود endpoint لا يعني أن كل شاشة React تستخدمه بشكل صحيح أو كامل.

عميل الفرونت: `lib/api/client.ts` + حوالي **43** ملف API تحت `lib/api/`.

---

## 7) مصفوفة نضج الموديولات (UI vs Database)

أسطورة:
- **UI ✅** = شاشات موجودة
- **API/Turso ✅** = حفظ/تحميل عبر API فعلي
- **جزئي** = بعض الشاشات مربوطة وبعضها mock/local
- **❌** = غير موجود أو غير مربوط

| الموديول | UI | ربط DB/API | ملاحظات |
|----------|----|------------|---------|
| الهيكل الوظيفي / ورديات / موظفين | ✅ | ✅ غالباً | Bridges: org/shifts/staff |
| حضور / إجازات | ✅ | ✅ | `attendanceLeavesBridge` |
| مكافآت / خصومات | ✅ | ✅ حديثاً | `bonusDeductionBridge` — ما زال تعديل/حذف المحفوظ محدود |
| كشوف رواتب / أذون صرف | ✅ | جزئي/غير مؤكد بالكامل | يحتاج مراجعة endpoint usage |
| تقارير الموظفين | ✅ | جزئي | جزء UI Studio |
| المنتجات / المخزون | ✅ | ✅ غالباً | `productPersistence` / `catalogPersistence` — ازدواج شجرة كود |
| المشتريات | ✅ | ✅ غالباً | ما زال `mockData.ts` لبعض العناصر الشكلية |
| المبيعات | ✅ | ✅ غالباً | بعض التبويبات ما زالت local defaults |
| العملاء / أقساط | ✅ | ✅ غالباً | |
| الموردين | ✅ | ✅ غالباً | |
| سندات قبض/صرف (Vouchers) | ✅ | **جزئي** | بعض التبويبات بدون استيراد `lib/api` |
| الحسابات | ✅ | ✅ غالباً | تداخل مع شاشات vouchers |
| التقارير العامة | ✅ | **ضعيف / UI hub** | `reports-v13` بلا `lib/api` واضح |
| POS | ✅ | ✅ | داخل الـ shell |
| الإعدادات / صلاحيات المستخدمين | ✅ | **ضعيف / Studio seeds** | غالباً غير مربوطة بـ API |
| SaaS Super Admin | ❌/Jazzmin فقط | محدود | ليس منتج الاشتراكات الكامل |
| Android | ❌ | ❌ | مواصفات فقط |
| ضريبة ETA / تصنيع كامل | غير مكتمل | غير مكتمل | حسب المواصفات — لم يُثبت اكتماله |

### ملفات جسر مهمة (Persistence / Bridge)
- `employees-v13/lib/*Bridge.ts` (5 ملفات)
- `purchases-v13/purchasePersistence.ts`
- `sales-v13/salesPersistence.ts`
- `customers-v13/customerPersistence.ts`
- `suppliers-v13/supplierPersistence.ts`
- `lib/canvas/*Persistence.ts` (منتجات، محاسبة، بنوك، سندات…)

---

## 8) مشاكل كبيرة موثّقة من التشغيل الفعلي

### 8.1 «اتنشر ومفيش تغيير» (Critical UX / Ops)
**السبب الجذري الأخير الذي تم التحقق منه:**  
الجلسة كانت تشغّل shell قديماً، و`iframe.src` بقي على  
`v=v13-studio-stable-iframe-20261202o`  
بينما الإنتاج الجديد يستخدم  
`v=v13-bonus-deduct-studio-20261203d`.

عوامل مساعدة:
- عدم عمل Hard Refresh بعد النشر
- Service Worker قديم (`kipu-erp-v6` تم مسحه يدوياً أثناء التشخيص)
- فتح `*.pages.dev` بدل Vercel
- الاعتماد اليدوي على bump لثابت `*_CACHE_BUST` في كل deploy

### 8.2 OneDrive كمسار مشروع
المستودع تحت `OneDrive\Desktop\...` — معروف بتسبب:
- أخطاء قفل ملفات / ftruncate
- بطء build
- تعارض sync مع `node_modules` وملفات البناء

### 8.3 هوية مزدوجة للفرونت
Vercel = الإنتاج الرسمي.  
Cloudflare ما زال في الذاكرة/التبويبات/CORS/docs → يخلق انطباعاً أن النظام «مش بيتحدث».

### 8.4 Shared DB vs Spec
الإنتاج لا يعزل المستأجرين بقاعدة منفصلة.  
العزل حالياً تطبيقي (tenant slug في JWT/header) داخل DB واحدة.  
هذا قرار يسرّع الإطلاق لكنه يخالف المواصفات ويزيد مخاطر الامتثال/التسريب المنطقي للبيانات إن وُجدت ثغرة scoping.

### 8.5 ملفات UI وحشية + استراتيجية Clone من Studio
نقل حرفي لشاشات Studio يسرّع الشكل، لكنه:
- يضاعف الكود
- يبقي mocks بجانب API
- يصعّب المراجعة والاختبار
- يجعل «شكل تمام / بيانات مش تمام» الحالة الافتراضية

### 8.6 هجرات الإنتاج اليدوية
`SKIP_STARTUP_MIGRATE=true` يعني أي نسيان لتشغيل migrate بعد تغيير موديل → API ينكسر بصمت أو بأخطاء 500.

### 8.7 جودة التغذية الراجعة للمستخدم
كثيراً ما يُبلَّغ «تم» بعد deploy بدون:
- تحقق بصري على الـ URL الصحيح
- التحقق من قيمة `iframe.src?v=`
- اختبار حفظ فعلي + refresh يثبت البقاء في Turso

---

## 9) الأمان والعزل (للمستشار الأمني)

موجود:
- JWT + refresh
- Tenant middleware / claims
- CORS مضبوط لقائمة origins
- Deploy gate middleware (يمكن تفعيله)
- Health bypass

مخاطر يجب تقييمها:
- Shared database + اعتماد scoping في التطبيق فقط
- نقل التوكن عبر `postMessage`/`localStorage` بين الأب والـ iframe (نفس الأصل حالياً — مقبول نسبياً، لكنه سطح هجوم إن ضُعف origin check)
- إعدادات المستخدمين/الصلاحيات في الواجهة قد تكون غير مكتملة الربط → خطر «UI صلاحيات وهمية»
- أسرار Fly/Turso يجب ألا تدخل git (التحقق التشغيلي مطلوب)

---

## 10) قرارات تقنية تاريخية مهمة (Context)

1. التحويل من Neon Postgres → **Turso** كمسار إنتاج.
2. الإبقاء على Fly للـ API حتى/إن حصل cutover لاحق لـ Render (مذكور في نقاشات تشغيلية).
3. إلغاء Cloudflare Pages كفرونت إنتاج؛ Vercel فقط.
4. قرار منتج: لا إعادة تصميم أزرق/ثيمات عشوائية — مطابقة Studio.
5. استراتيجية ربط تدريجي: شاشة شاشة من mock → Persistence/Bridge → Turso.
6. Canvas keep-alive لتفادي وهم «البيانات اتمسحت» عند تبديل التبويبات.

---

## 11) مؤشرات حجم المشروع (تقريبية)

| مؤشر | تقدير من الريبو |
|------|-----------------|
| Canvas entries | 9 + shell |
| مجلدات Studio (`*-v13` + music1) | متعددة وكبيرة |
| `lib/api/*.ts` | ~43 |
| ERP migrations | ~76 |
| EmployeesTab.tsx | ~9900 سطر |
| حالة git | تغييرات محلية ضخمة غير مُرتَّبة بالضرورة على شكل commits صغيرة |

---

## 12) أسئلة يجب أن يجيب عليها المستشار (Checklist)

1. هل نبقي معمارية iframe canvases أم ندمج تدريجياً في SPA واحد؟
2. هل Turso shared مقبول لمرحلة الـ beta التجارية أم يجب Postgres + DB-per-tenant فوراً؟
3. ما الحد الأدنى لـ «Definition of Done» لكل شاشة؟ (UI + API + refresh + اختبار مستأجرَين)
4. كيف نؤتمت كسر الكاش بعد كل deploy بدون تدخل يدوي؟
5. هل نوقف إضافة مزايا جديدة 30 يوماً ون dedicating لـ hardening؟
6. أين نضع SaaS billing فعلياً (أولوية تجارية)؟
7. هل Android في النطاق القريب أم يؤجَّل صراحة؟
8. كيف نفصل بيئات: local / staging / production بروابط لا تلتبس؟
9. ما سياسة الملفات العملاقة (تفكيك EmployeesTab وغيرها)؟
10. هل ننقل المشروع خارج OneDrive فوراً؟

---

## 13) اقتراح أهداف قياس نجاح بعد الاستشارة

- صفر حوادث «نشر بدون ظهور» خلال أسبوعين
- قائمة موديولات: كل تبويب = Connected / Partial / Mock مع لوحة حالة
- اختبار عزل مستأجرين (حتى على shared DB) succeds
- مسار نشر واحد موثّق للمستخدم النهائي (رابط واحد فقط)
- زمن إضافة شاشة جديدة مربوطة بـ DB ينخفض (بسبب تفكيك الملفات العملاقة)

---

## 14) ملفات مرجعية للمستشار / المطوّر

| الموضوع | المسار |
|---------|--------|
| مواصفات المنتج | `docs/MAHALY-ERP-SPEC.md` |
| قاعدة البيانات | `docs/DATABASE.md` |
| نشر Vercel | `docs/DEPLOY-VERCEL.md` |
| قواعد Cursor للنشر | `.cursor/rules/always-deploy.mdc` |
| قواعد المنتج | `.cursor/rules/mahaly-erp-spec.mdc` |
| Shell | `src/App.tsx` |
| Vite entries | `vite.config.ts` |
| Fly | `fly.toml` |
| Vercel routes | `vercel.json` |
| API routes | `backend/erp/urls.py` |
| Settings | `backend/config/settings.py` |
| SW | `public/sw.js` |
| هذا التقرير | `docs/SYSTEM-CONSULTATION-REPORT.md` |

---

## 15) خلاصة بصيغة فقرة واحدة (للصق السريع)

نظام Kipu/Ma7alyErp هو ERP ملابس بواجهة React 19/Vite مستنسخة من AI Studio داخل 9 iframes، وBackend Django/DRF على Fly مع Turso shared DB، وفرونت إنتاج على Vercel؛ المواصفات تطلب SaaS multi-tenant بقاعدة لكل شركة وAndroid، لكن الإنتاج حالياً shared-DB وبلا Android وبلا Super Admin كامل، مع نضج ربط بيانات متفاوت، وهشاشة نشر بسبب cache bust يدوي وروابط Cloudflare قديمة وملفات UI عملاقة ومسار OneDrive — المطلوب استشارة CTO تحدد: الإبقاء أو استبدال معمارية الـ iframes، قرار قاعدة البيانات النهائي، تجميد الميزات لصالح hardening، وتعريف Done صارم لكل شاشة مربوط بقاعدة البيانات.

---

*نهاية التقرير.*
