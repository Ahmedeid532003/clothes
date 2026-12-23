# ملكية ديزاين Kipu (مصدر الحقيقة البصري)

> **قرار المنتج (محدَّث بواسطة المالك):** مرجع الشكل البصري للشاشات هو  
> **https://ma7aly-erp.ai.studio/** (Ma7aly-ERP / AI Studio).  
> يُنفَّذ الديزاين في كود Kipu ثم يُنشر على الإنتاج.

## مصدر الحقيقة

| عنصر | القيمة |
|------|--------|
| مرجع التصميم (شكل الشاشات) | https://ma7aly-erp.ai.studio/ |
| إنتاج حي (تنفيذ Kipu) | https://kipu-web-seven.vercel.app |
| براند الواجهة | **Kipu** |
| براند المنتج / المواصفات | **Ma7alyErp** |
| سياسة النشر | `npm run deploy:vercel` فقط (لا Cloudflare للفرونت) |

أي تعديل على الشكل يتم **في الكود** ثم يُنشر على Vercel، مع مطابقة الشاشات على مرجع الاستوديو عند طلب المستخدم.

## أنماط أساسية (المنفَّذة حالياً)

- سايدبار داكن + تمييز برتقالي للعنصر النشط
- Accent شائع: `#FF6900` / `#f06424`
- خط الهيكل: Cairo؛ جداول بخط ثقيل حسب أنماط الشاشات الحالية
- عربي RTL + إنجليزي LTR عبر `lib/i18n`
- أغلب الشاشات CRUD: بحث، فلتر متقدم، تخصيص أعمدة، تصدير، ترقيم صفحات، زر إضافة (~36px برتقالي حيث ينطبق)
- موديولات كبيرة تُستضاف كـ canvas تحت `/canvas/{module}/` داخل iframe keep-alive

## خريطة الموديول → الكود

| الموديول (UI) | أين الديزاين في الريبو |
|---------------|-------------------------|
| Shell / سايدبار / هوم | `src/App.tsx`, `components/app-sidebar.tsx`, `components/dashboard/` |
| الموظفين / HR | `employees-v13/`, host: `components/hr/EmployeesCanvasPage.tsx` |
| المنتجات / المخزون | `music1-standalone/` (+ مرايا تحت `components/product/`), host: `components/product/Music1ProductCanvas.tsx` |
| المشتريات | `purchases-v13/`, host: `components/purchases/PurchasesCanvasPage.tsx` |
| الموردين | `suppliers-v13/`, host: `components/suppliers/SuppliersCanvasPage.tsx` |
| العملاء | `customers-v13/`, host: `components/customers/CustomersCanvasPage.tsx` |
| المبيعات | `sales-v13/`, host: `components/sales/SalesCanvasPage.tsx` |
| سندات قبض/صرف | `vouchers-v13/`, host: `components/vouchers/VouchersCanvasPage.tsx` |
| الحسابات | `accounts-v13/`, host: `components/accounts/AccountsCanvasPage.tsx` |
| التقارير | `reports-v13/`, host: `components/reports/ReportsCanvasPage.tsx` |
| POS / باركود | `components/pos/`, أنماط `src/pos-integrated.css` / `pos-premium` حسب المسارات الحالية |
| إعدادات الواجهة | `components/settings/` |

تفاصيل الربط بالداتابيز تختلف حسب الموديول؛ راجع `docs/SYSTEM-CONSULTATION-REPORT.md` وملفات `*Persistence.ts` / `*Bridge.ts`.

## سياسة العمل للمطوّرين والـ Agents

1. عند طلب مطابقة شكل شاشة: افتح مرجع الاستوديو `https://ma7aly-erp.ai.studio/` وطابق الواجهة في كود Kipu.
2. PDF المواصفات (`docs/MAHALY-ERP-SPEC.md` + ملف PDF) يحكم **سلوك المنتج** (قواعد فرع/مخزن، موسم، اشتراكات…).
3. عند تعارض PDF (سلوك) مع شكل الاستوديو: اسأل المستخدم؛ الشكل من الاستوديو ما لم يُلغِ المالك القرار.
4. بعد تغيير UI للإنتاج: انشر Vercel وحدّث `*_CANVAS_CACHE_BUST` عند الحاجة لكسر كاش الـ iframe.
5. التنفيذ يبقى في الريبو والنشر على `kipu-web-seven.vercel.app` — الاستوديو مرجع بصري وليس بيئة الإنتاج.

---

*انظر أيضاً:* `.cursor/rules/mahaly-erp-spec.mdc`
