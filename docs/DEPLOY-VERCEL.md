# نشر الفرونت على Vercel

## النتيجة

| جزء | أين |
|-----|-----|
| Frontend | https://kipu-web-seven.vercel.app |
| API / ERP DB | Fly + **Turso** (libSQL عبر `django-libsql-backend`) |

الواجهة على Vercel تتصل بـ API: `https://mahalyerp-api.fly.dev/api/v1`.

## إعادة النشر

```powershell
npm run deploy:vercel
```

أو:

```powershell
npx vercel deploy --prod --yes --archive=tgz `
  --build-env "VITE_API_URL=https://mahalyerp-api.fly.dev/api/v1" `
  --env "VITE_API_URL=https://mahalyerp-api.fly.dev/api/v1"
```
