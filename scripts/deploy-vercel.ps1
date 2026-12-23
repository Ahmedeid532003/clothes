# Deploy React frontend to Vercel (ERP API/DB on Fly + Turso).
# Browser uses same-origin /api/v1 → api/proxy.ts → Fly (no CORS).
# Usage: npm run deploy:vercel
$ErrorActionPreference = "Stop"
Set-Location (Split-Path $PSScriptRoot -Parent)

$ApiUrl = "/api/v1"
$env:VITE_API_URL = $ApiUrl
Write-Host "Deploying frontend to Vercel with VITE_API_URL=$ApiUrl (same-origin proxy → Fly)" -ForegroundColor Cyan

npx --yes vercel deploy --prod --yes `
  --build-env "VITE_API_URL=$ApiUrl" `
  --env "VITE_API_URL=$ApiUrl"

Write-Host ""
Write-Host "Frontend: https://kipu-web-seven.vercel.app" -ForegroundColor Green
Write-Host "API (browser): $ApiUrl → https://mahalyerp-api.fly.dev/api/v1" -ForegroundColor Green
