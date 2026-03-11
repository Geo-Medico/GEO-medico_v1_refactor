# =============================================================================
# generate-lock-files.ps1
# Run this ONCE from the repo root to generate package-lock.json in every
# service, then commit the lock files so Docker builds can use `npm ci`.
#
# Usage:  .\generate-lock-files.ps1
# =============================================================================

$root = $PSScriptRoot
$services = @(
    "api-gateway",
    "frontend",
    "services\user-service",
    "services\provider-service",
    "services\appointment-service",
    "services\medical-records-service",
    "services\consent-service",
    "services\billing-service",
    "services\analytics-service",
    "services\fhir-sync-worker",
    "services\hl7-ingester"
)

$ok   = @()
$fail = @()

foreach ($rel in $services) {
    $path = Join-Path $root $rel
    Write-Host ""
    Write-Host "── $rel" -ForegroundColor Cyan

    if (-not (Test-Path $path)) {
        Write-Host "   SKIP: directory not found" -ForegroundColor Yellow
        continue
    }

    Push-Location $path
    try {
        # npm install writes package-lock.json without touching node_modules unnecessarily
        $result = & npm install 2>&1
        if ($LASTEXITCODE -eq 0) {
            $lockSize = (Get-Item "package-lock.json" -ErrorAction SilentlyContinue)?.Length
            Write-Host "   OK  (lock: $([math]::Round($lockSize/1KB, 0)) KB)" -ForegroundColor Green
            $ok += $rel
        } else {
            Write-Host "   FAIL (exit $LASTEXITCODE)" -ForegroundColor Red
            $result | Write-Host
            $fail += $rel
        }
    } catch {
        Write-Host "   ERROR: $_" -ForegroundColor Red
        $fail += $rel
    } finally {
        Pop-Location
    }
}

Write-Host ""
Write-Host "════════════════════════════════════════" -ForegroundColor Cyan
Write-Host "  Results: $($ok.Count) OK / $($fail.Count) failed" -ForegroundColor Cyan
Write-Host "════════════════════════════════════════" -ForegroundColor Cyan

if ($fail.Count -gt 0) {
    Write-Host "  Failed:" -ForegroundColor Red
    $fail | ForEach-Object { Write-Host "    - $_" -ForegroundColor Red }
    exit 1
}

Write-Host ""
Write-Host "Now switching Dockerfiles from 'npm install' to 'npm ci'..." -ForegroundColor Cyan

# Patch all Dockerfiles to use npm ci --omit=dev (services)
$dockerfiles = Get-ChildItem -Path $root -Recurse -Filter "Dockerfile" |
    Where-Object { $_.FullName -notmatch "voice-transcriber" }

foreach ($df in $dockerfiles) {
    $content = Get-Content $df.FullName -Raw
    # Build stage in frontend uses plain npm install (needs devDeps for Vite)
    if ($df.FullName -match "frontend") {
        $new = $content -replace 'RUN npm install\b(?! --omit)', 'RUN npm ci'
    } else {
        $new = $content -replace 'RUN npm install --omit=dev', 'RUN npm ci --omit=dev'
    }
    if ($new -ne $content) {
        Set-Content -Path $df.FullName -Value $new -NoNewline
        Write-Host "  Patched: $($df.FullName -replace [regex]::Escape($root), '.')" -ForegroundColor Green
    }
}

Write-Host ""
Write-Host "Next steps:" -ForegroundColor Yellow
Write-Host "  git add **/package-lock.json **/Dockerfile"
Write-Host "  git commit -m 'chore: add package-lock.json, switch Dockerfiles to npm ci'"
Write-Host ""
