# Deploy / update Ma7alyErp API on Render (Docker → Turso).
# Requires: RENDER_API_KEY
# Optional: RENDER_SERVICE_ID (else looks up service named mahalyerp-api)
$ErrorActionPreference = "Stop"
$Root = Split-Path $PSScriptRoot -Parent
Set-Location $Root

$ApiKey = $env:RENDER_API_KEY
if (-not $ApiKey) {
    Write-Error "Set RENDER_API_KEY (Render Dashboard → Account Settings → API Keys)"
}

$Headers = @{
    Authorization = "Bearer $ApiKey"
    Accept        = "application/json"
}

function Invoke-Render([string]$Method, [string]$Path, $Body = $null) {
    $uri = "https://api.render.com/v1$Path"
    if ($null -eq $Body) {
        return Invoke-RestMethod -Method $Method -Uri $uri -Headers $Headers
    }
    $json = $Body | ConvertTo-Json -Depth 8
    return Invoke-RestMethod -Method $Method -Uri $uri -Headers $Headers -ContentType "application/json" -Body $json
}

Write-Host "=== Render API deploy helper ===" -ForegroundColor Cyan

$serviceId = $env:RENDER_SERVICE_ID
if (-not $serviceId) {
    Write-Host "Looking up service mahalyerp-api..." -ForegroundColor DarkCyan
    $list = Invoke-Render GET "/services?limit=50"
    $hit = @($list) | ForEach-Object {
        if ($_.service) { $_.service } else { $_ }
    } | Where-Object { $_.name -eq "mahalyerp-api" } | Select-Object -First 1
    if (-not $hit) {
        Write-Host ""
        Write-Host "No Render service named mahalyerp-api yet." -ForegroundColor Yellow
        Write-Host "1) Open https://dashboard.render.com/blueprints"
        Write-Host "2) New Blueprint Instance → this repo → render.yaml"
        Write-Host "3) Set SECRET_KEY, TURSO_DATABASE_URL, TURSO_AUTH_TOKEN"
        Write-Host "4) After create: set RENDER_SERVICE_ID and re-run"
        exit 2
    }
    $serviceId = $hit.id
    Write-Host "Found service: $serviceId ($($hit.name))" -ForegroundColor Green
}

Write-Host "Triggering deploy for $serviceId ..." -ForegroundColor Yellow
$deploy = Invoke-Render POST "/services/$serviceId/deploys" @{ clearCache = "do_not_clear" }
Write-Host ($deploy | ConvertTo-Json -Depth 5)

$svc = Invoke-Render GET "/services/$serviceId"
$url = $null
if ($svc.service) { $url = $svc.service.serviceDetails.url }
elseif ($svc.serviceDetails) { $url = $svc.serviceDetails.url }

if ($url) {
    $health = ($url.TrimEnd('/') + "/api/v1/health/")
    Write-Host ""
    Write-Host "Health URL: $health" -ForegroundColor Green
    Write-Host "After green health: update Vercel proxy UPSTREAM then npm run deploy:vercel"
}
