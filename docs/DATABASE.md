# Ma7alyErp — قاعدة البيانات (Production)

## 1) النوع والمكان

| العنصر | القيمة |
|--------|--------|
| المحرك | **Turso** (libSQL / SQLite-compatible) |
| ORM | **Django ORM** عبر `django-libsql-backend` (`ENGINE=django_libsql`) |
| Backend | Django + DRF على Fly.io `mahalyerp-api` |
| الاتصال | `TURSO_DATABASE_URL` + `TURSO_AUTH_TOKEN` كـ Fly secrets + `CLOUD_SHARED_DB=true` |
| Frontend | Cloudflare Pages → `https://mahalyerp.pages.dev` → API `https://mahalyerp-api.fly.dev/api/v1` |
| Health | `GET /api/v1/health/` → `{"status":"ok","database":"connected"}` |

البيانات **لا تُحفظ في React State أو LocalStorage** للوحدات المربوطة؛ المتصفح يعرض فقط ما يأتي من API.

> Neon PostgreSQL أُلغي من مسار الإنتاج. لا تضبط `DATABASE_URL` لـ Neon مع Turso.

## 2) Schema / Migrations

- تطبيق ERP: `backend/erp/` + `tenancy/` + `saas/`
- Migrations: `backend/erp/migrations/`
- عند إقلاع Fly: `python manage.py migrate --noinput` (انظر `backend/start.sh`)
- وضع السحابة: **قاعدة واحدة مشتركة** (`CLOUD_SHARED_DB=true`) لـ SaaS + tenant ERP

## 3) التكامل التشغيلي (Backend)

عمليات مالية/مخزنية حساسة تعمل داخل **`transaction.atomic`** في خدمات Django — مصدر الحقيقة هو Turso عبر ORM.

## 4) تهيئة من الصفر (بيئة جديدة)

1. أنشئ قاعدة على [Turso](https://turso.tech) (CLI أو Dashboard):

```bash
turso db create mahalyerp
turso db show mahalyerp --url
turso db tokens create mahalyerp
```

2. عيّن أسرار Fly (بدون طباعة التوكن في الشات):

```powershell
flyctl secrets unset DATABASE_URL -a mahalyerp-api
flyctl secrets set -a mahalyerp-api `
  TURSO_DATABASE_URL="libsql://mahalyerp-ORG.turso.io" `
  TURSO_AUTH_TOKEN="eyJ..." `
  SECRET_KEY="long-random-secret" `
  CLOUD_SHARED_DB="true" `
  DEBUG="false"
```

3. انشر API:

```powershell
npm run deploy:fly
```

4. بذور أولية (مرة واحدة إن لزم):

```text
flyctl ssh console -a mahalyerp-api
python manage.py seed_platform
python manage.py seed_demo_tenant
```

## 5) محلي

- بدون Turso: PostgreSQL محلي عبر `DB_*` في `backend/.env`
- مع Turso: ضع `TURSO_DATABASE_URL` + `TURSO_AUTH_TOKEN` في البيئة أو `.env`

## 6) تحذيرات

- لا تمسح قاعدة الإنتاج بدون Backup وموافقة صريحة.
- لا تخلط Neon `DATABASE_URL` مع إعدادات Turso على نفس النشر.
