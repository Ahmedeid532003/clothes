# Cloudflare Pages deploy (fixes Node TLS on some Windows setups)
$ErrorActionPreference = "Stop"
$Root = Split-Path $PSScriptRoot -Parent
Set-Location $Root

# Load local CF credentials if present (gitignored)
$cfEnv = Join-Path $Root ".cf-deploy-env.ps1"
if (Test-Path $cfEnv) {
    . $cfEnv
    Write-Host "Loaded .cf-deploy-env.ps1" -ForegroundColor DarkGray
}

$ApiUrl = "https://mahalyerp-api.fly.dev/api/v1"
$env:VITE_API_URL = $ApiUrl
Write-Host "Building with VITE_API_URL=$ApiUrl" -ForegroundColor Cyan
npm run build:cloudflare

if (-not (Test-Path (Join-Path $Root "dist\index.html"))) {
    Write-Error "Build failed - dist/index.html missing"
}

$env:NODE_OPTIONS = "--use-system-ca"
if ($env:CLOUDFLARE_ACCOUNT_ID) {
    $env:WRANGLER_ACCOUNT_ID = $env:CLOUDFLARE_ACCOUNT_ID
}

# Prefer Wrangler OAuth when API tokens are IP-restricted (Cloudflare error 9109).
# Clear token env vars so wrangler uses the logged-in OAuth session instead.
if ($env:CLOUDFLARE_API_TOKEN) {
    Write-Host "Clearing CLOUDFLARE_API_TOKEN to use Wrangler OAuth (avoids IP block 9109)" -ForegroundColor DarkYellow
    Remove-Item Env:CLOUDFLARE_API_TOKEN -ErrorAction SilentlyContinue
}
Remove-Item Env:CF_API_TOKEN -ErrorAction SilentlyContinue

# Include functions + wrangler.toml so /api/* proxy works if ever needed
$stage = Join-Path $Root (".pages-deploy-" + [guid]::NewGuid().ToString("N").Substring(0, 8))
if (Test-Path $stage) { Remove-Item $stage -Recurse -Force -ErrorAction SilentlyContinue }
New-Item -ItemType Directory -Force -Path $stage | Out-Null
Copy-Item -Path (Join-Path $Root "dist\*") -Destination $stage -Recurse -Force
if (Test-Path (Join-Path $Root "functions")) {
    Copy-Item -Path (Join-Path $Root "functions") -Destination (Join-Path $stage "functions") -Recurse -Force
}
Copy-Item -Path (Join-Path $Root "wrangler.toml") -Destination (Join-Path $stage "wrangler.toml") -Force

# Canonical writable project in this account → mahalyerp-2vj.pages.dev
# Note: mahalyerp.pages.dev is a DIFFERENT Cloudflare project/account and is NOT updated by this deploy.
$ErrorActionPreference = "Continue"
npx wrangler pages deploy $stage --project-name=mahalyerp --commit-dirty=true --branch=main
$deployOk = ($LASTEXITCODE -eq 0)
$ErrorActionPreference = "Stop"

if (-not $deployOk) {
    Write-Host "Deploy failed — retrying after clearing token env (OAuth fallback)..." -ForegroundColor Yellow
    Remove-Item Env:CLOUDFLARE_API_TOKEN -ErrorAction SilentlyContinue
    Remove-Item Env:CF_API_TOKEN -ErrorAction SilentlyContinue
    npx wrangler pages deploy $stage --project-name=mahalyerp --commit-dirty=true --branch=main
    if ($LASTEXITCODE -ne 0) {
        Remove-Item $stage -Recurse -Force -ErrorAction SilentlyContinue
        Write-Error "Cloudflare Pages deploy failed"
    }
}

Write-Host ""
Write-Host "Canonical site: https://mahalyerp-2vj.pages.dev" -ForegroundColor Green
Write-Host "API:  $ApiUrl" -ForegroundColor Green
Write-Host "NOTE: https://mahalyerp.pages.dev is a separate CF project — not updated by this deploy." -ForegroundColor Yellow

# Cleanup stage folder
Remove-Item $stage -Recurse -Force -ErrorAction SilentlyContinue
