# Ma7alyErp — نشر Fly.io (API) + Cloudflare (Frontend)

## المعمارية

```
المستخدم
   ↓
Cloudflare Pages / Vercel   ← React
   ↓  /api/v1/*
Fly.io mahalyerp-api        ← Django + Gunicorn
   ↓
Turso (libSQL)              ← TURSO_DATABASE_URL + TURSO_AUTH_TOKEN
```

| الجزء | المنصة | الرابط |
|-------|--------|--------|
| API | Fly.io | https://mahalyerp-api.fly.dev |
| Frontend | Cloudflare Pages | https://mahalyerp.pages.dev |
| Database | Turso | `libsql://…turso.io` عبر Fly secrets |

> Neon PostgreSQL أُلغي من مسار الإنتاج.

---

## المتطلبات

1. **Fly.io** — https://fly.io
2. **Turso** — https://turso.tech (حساب + قاعدة)
3. **Cloudflare** — فرونت
4. **flyctl** + **turso** CLI

---

## الجزء 1 — قاعدة البيانات (Turso)

```bash
turso group create mahalyerp
turso db create mahalyerp-prod --group mahalyerp
turso db show mahalyerp-prod --url
turso db tokens create mahalyerp-prod
```

أو ارفع ملف SQLite جاهز بعد `migrate` محلي:

```bash
turso db create mahalyerp-prod --group mahalyerp --from-file ./turso_bootstrap.sqlite3
```

---

## الجزء 2 — أسرار Fly

```powershell
flyctl secrets unset DATABASE_URL -a mahalyerp-api
flyctl secrets set -a mahalyerp-api `
  TURSO_DATABASE_URL="libsql://mahalyerp-prod-ORG.turso.io" `
  TURSO_AUTH_TOKEN="eyJ..." `
  SECRET_KEY="long-random-secret" `
  CLOUD_SHARED_DB="true" `
  DEBUG="false"
```

أو عدّل `deploy/fly.local.env` ثم:

```powershell
powershell -File scripts/fly-secrets.ps1
```

---

## الجزء 3 — النشر

```powershell
npm run deploy:fly
```

Health: `https://mahalyerp-api.fly.dev/api/v1/health/` → `{"status":"ok","database":"connected"}`

بذور أولية (مرة واحدة):

```text
flyctl ssh console -a mahalyerp-api -C "python manage.py seed_platform"
flyctl ssh console -a mahalyerp-api -C "python manage.py seed_demo_tenant"
```
