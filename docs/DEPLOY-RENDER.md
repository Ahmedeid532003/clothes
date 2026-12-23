# Deploy API to Render (Fly replacement)

Goal: same Django API + **same Turso DB**. Frontend stays on Vercel.

## Architecture after cutover

| Layer | Host |
|-------|------|
| Frontend | Vercel → `https://kipu-web-seven.vercel.app` |
| API | Render → `https://mahalyerp-api.onrender.com` (or custom) |
| Database | Turso `mahalyerp-prod` (unchanged) |

Do **not** provision Render PostgreSQL. Production data is Turso.

## One-time setup

1. Open [Render Blueprints](https://dashboard.render.com/blueprints) → **New Blueprint Instance** → this repo → `render.yaml`.
2. In the service **Environment**, set (copy from Fly secrets / Turso dashboard):
   - `SECRET_KEY`
   - `TURSO_DATABASE_URL` (e.g. `libsql://mahalyerp-prod-….turso.io`)
   - `TURSO_AUTH_TOKEN`
3. Deploy. Wait until health is green:
   - `https://<your-service>.onrender.com/api/v1/health/`
4. Point Vercel proxy to Render (repo files `api/proxy.ts`, `api/[...path].ts`, `vercel.json`) then `npm run deploy:vercel`.
5. Verify login + customers + products on Vercel.
6. Only then stop / delete the Fly app `mahalyerp-api`.

## CLI helper

```powershell
npm run deploy:render
```

Requires `RENDER_API_KEY` in the environment (Render Dashboard → Account Settings → API Keys).

## Rollback

Point Vercel proxy back to `https://mahalyerp-api.fly.dev` and redeploy Vercel while Fly is still up.
