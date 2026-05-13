# ============================================================
# STEP 6 — Verify all services healthy on NEW VM (before DNS switch)
# Run from Windows PowerShell: .\abdm_migration\06-verify-health.ps1
# ============================================================

$NewVM      = "geomedico-vm-mumbai"
$NewZone    = "asia-south1-b"
$NewProject = "ent-geomedico-dev"

$NewIP = gcloud compute instances describe $NewVM `
    --zone=$NewZone --project=$NewProject `
    --format="value(networkInterfaces[0].accessConfigs[0].natIP)"

Write-Host "============================================" -ForegroundColor Cyan
Write-Host " STEP 6 — Health Verification" -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan
Write-Host "  New VM IP : $NewIP"
Write-Host ""

$allOk = $true

# ── Container status ──────────────────────────────────────────────────────────
Write-Host "=== Container Status ===" -ForegroundColor Yellow
$containers = gcloud compute ssh $NewVM --zone=$NewZone --project=$NewProject `
    --command="sudo docker ps --format 'table {{.Names}}\t{{.Status}}'" 2>&1
Write-Host $containers

$expected = @(
    "healthcare-frontend-1",
    "healthcare-api-gateway-1",
    "healthcare-user-service-1",
    "healthcare-provider-service-1",
    "healthcare-appointment-service-1",
    "healthcare-medical-records-service-1",
    "healthcare-postgres-1",
    "healthcare-mongodb-1"
)
foreach ($svc in $expected) {
    if ($containers -notmatch $svc) {
        Write-Host "  MISSING: $svc" -ForegroundColor Red
        $allOk = $false
    }
}

# ── PostgreSQL ────────────────────────────────────────────────────────────────
Write-Host ""
Write-Host "=== PostgreSQL ===" -ForegroundColor Yellow
$pgResult = gcloud compute ssh $NewVM --zone=$NewZone --project=$NewProject `
    --command="sudo docker exec healthcare-postgres-1 pg_isready -U postgres 2>&1" 2>&1
if ($pgResult -match "accepting") {
    Write-Host "  PostgreSQL: READY" -ForegroundColor Green
} else {
    Write-Host "  PostgreSQL: $pgResult" -ForegroundColor Red
    $allOk = $false
}

# ── ABDM credentials ──────────────────────────────────────────────────────────
Write-Host ""
Write-Host "=== ABDM Credentials in container ===" -ForegroundColor Yellow
$abdmVars = gcloud compute ssh $NewVM --zone=$NewZone --project=$NewProject `
    --command="sudo docker exec healthcare-user-service-1 env 2>&1 | grep ABDM" 2>&1
if ($abdmVars -match "ABDM_CLIENT_ID") {
    Write-Host "  ABDM creds: PRESENT" -ForegroundColor Green
    Write-Host "  $abdmVars"
} else {
    Write-Host "  ABDM creds: MISSING" -ForegroundColor Red
    $allOk = $false
}

# ── HTTP health checks via direct IP ─────────────────────────────────────────
Write-Host ""
Write-Host "=== HTTP Checks (direct IP — bypasses domain) ===" -ForegroundColor Yellow

function Test-Endpoint($url, $expectCode) {
    try {
        $r = Invoke-WebRequest -Uri $url -TimeoutSec 15 -UseBasicParsing -ErrorAction Stop
        $code = $r.StatusCode
    } catch {
        $code = $_.Exception.Response.StatusCode.Value__
        if (-not $code) { $code = 0 }
    }
    if ($code -eq $expectCode -or ($expectCode -eq 200 -and $code -eq 200)) {
        Write-Host "  $url -> $code OK" -ForegroundColor Green
        return $true
    } elseif ($code -in @(401,403) -and $expectCode -in @(200,401,403)) {
        Write-Host "  $url -> $code (auth required — OK)" -ForegroundColor Green
        return $true
    } else {
        Write-Host "  $url -> $code UNEXPECTED" -ForegroundColor Red
        return $false
    }
}

$checks = @(
    @{ url = "http://$NewIP/api/providers/public-stats"; expect = 200 },
    @{ url = "http://$NewIP/api/abha/status";            expect = 401 },
    @{ url = "http://$NewIP/api/providers/health-tips";  expect = 200 }
)

foreach ($c in $checks) {
    $ok = Test-Endpoint $c.url $c.expect
    if (-not $ok) { $allOk = $false }
}

# ── User service logs ─────────────────────────────────────────────────────────
Write-Host ""
Write-Host "=== User Service recent logs ===" -ForegroundColor Yellow
gcloud compute ssh $NewVM --zone=$NewZone --project=$NewProject `
    --command="sudo docker logs healthcare-user-service-1 2>&1 | tail -8" 2>&1

# ── Result ────────────────────────────────────────────────────────────────────
Write-Host ""
if ($allOk) {
    Write-Host "============================================" -ForegroundColor Green
    Write-Host " STEP 6 PASSED — New VM is healthy!" -ForegroundColor Green
    Write-Host "============================================" -ForegroundColor Green
    Write-Host ""
    Write-Host "NEXT — Update DNS A record for geomedico.com" -ForegroundColor Cyan
    Write-Host "  Current A record: 136.107.144.63  (old VM — us-east4-c)"
    Write-Host "  New     A record: $NewIP  (new VM — asia-south1-b Mumbai)"
    Write-Host ""
    Write-Host "  1. Go to your DNS provider and update the A record"
    Write-Host "  2. Reduce TTL to 60s BEFORE switching (if not already done)"
    Write-Host "  3. After updating DNS, run Step 7:"
    Write-Host "     .\abdm_migration\07-dns-cutover.ps1"
} else {
    Write-Host "============================================" -ForegroundColor Red
    Write-Host " STEP 6 FAILED — Fix issues above before DNS cutover" -ForegroundColor Red
    Write-Host "============================================" -ForegroundColor Red
    Write-Host ""
    Write-Host "Check logs:"
    Write-Host "  gcloud compute ssh $NewVM --zone=$NewZone --project=$NewProject --command='sudo docker logs healthcare-user-service-1 2>&1 | tail -30'"
}
