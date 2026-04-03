# =============================================================================
# deploy-pubsub-lab-events.ps1  —  Run on LOCAL Windows machine
#
# Deploys Phase 9 (SSE real-time lab-events) +
#         Phase 10 (GCP Pub/Sub fan-out for multi-instance scalability):
#
#   Phase 9 files:
#   - services/medical-records-service/src/middleware/auth.js   (JWT via ?token=)
#   - services/medical-records-service/src/models/LabRequest.js (accept() + labName)
#   - api-gateway/src/index.js                                  (SSE proxy 0-timeout)
#   - frontend/src/pages/LabPortal.jsx                          (EventSource SSE)
#   - frontend/src/pages/Appointments.jsx                       (doctor SSE panel)
#
#   Phase 10 files:
#   - services/medical-records-service/src/config/pubsub.js     (fan-out bus)
#   - services/medical-records-service/src/routes/labRequests.js(publishLabEvent)
#   - services/medical-records-service/src/index.js             (initPubSub)
#   - docker-compose.yml                                        (Pub/Sub env vars)
#
# Usage:
#   .\deploy-pubsub-lab-events.ps1
#   .\deploy-pubsub-lab-events.ps1 -VmName geomedico-vm -Zone us-east4-c
# =============================================================================

param(
    [string]$VmName = "geomedico-vm",
    [string]$Zone   = "us-east4-c"
)

$RepoRoot  = Resolve-Path "$PSScriptRoot\..\.."
$DeployDir = $PSScriptRoot

# Map: local file → remote /tmp/ name (avoids path collisions)
$FilesToUpload = @(
    # ── Phase 10: medical-records-service config + route + index ─────────────
    @{ Local = "$RepoRoot\services\medical-records-service\src\config\pubsub.js";    Remote = "mrs-pubsub.js" },
    @{ Local = "$RepoRoot\services\medical-records-service\src\routes\labRequests.js"; Remote = "mrs-labRequests.js" },
    @{ Local = "$RepoRoot\services\medical-records-service\src\index.js";            Remote = "mrs-index.js" },
    # ── Phase 9: auth, model, gateway, frontend ───────────────────────────────
    @{ Local = "$RepoRoot\services\medical-records-service\src\middleware\auth.js";  Remote = "mrs-auth.js" },
    @{ Local = "$RepoRoot\services\medical-records-service\src\models\LabRequest.js"; Remote = "mrs-LabRequest.js" },
    @{ Local = "$RepoRoot\api-gateway\src\index.js";                                 Remote = "api-gateway-index.js" },
    @{ Local = "$RepoRoot\frontend\src\pages\LabPortal.jsx";                         Remote = "LabPortal.jsx" },
    @{ Local = "$RepoRoot\frontend\src\pages\Appointments.jsx";                      Remote = "Appointments.jsx" },
    # ── docker-compose (Pub/Sub env vars for medical-records-service) ─────────
    @{ Local = "$RepoRoot\docker-compose.yml";                                       Remote = "docker-compose.yml" },
    # ── On-VM rebuild script ─────────────────────────────────────────────────
    @{ Local = "$DeployDir\rebuild-pubsub-lab-events.sh";                            Remote = "rebuild-pubsub-lab-events.sh" }
)

Write-Host ""
Write-Host "==================================================" -ForegroundColor Cyan
Write-Host "  GEOMEDICO  ·  Deploy: Pub/Sub lab-events SSE" -ForegroundColor Cyan
Write-Host "  VM: $VmName  |  Zone: $Zone" -ForegroundColor Cyan
Write-Host "==================================================" -ForegroundColor Cyan
Write-Host ""

# ── Validate all files exist before uploading ─────────────────────────────────
Write-Host "▶  Checking local files..." -ForegroundColor Yellow
$missing = $false
foreach ($f in $FilesToUpload) {
    if (-not (Test-Path $f.Local)) {
        Write-Host "   MISSING: $($f.Local)" -ForegroundColor Red
        $missing = $true
    }
}
if ($missing) { Write-Error "Aborting: one or more source files not found."; exit 1 }
Write-Host "   All files found ✓" -ForegroundColor Green

# ── Upload via SCP ────────────────────────────────────────────────────────────
Write-Host ""
Write-Host "▶  Uploading files to VM..." -ForegroundColor Yellow

foreach ($f in $FilesToUpload) {
    Write-Host "   $($f.Local | Split-Path -Leaf) -> /tmp/$($f.Remote)" -ForegroundColor Gray
    gcloud compute scp $f.Local "${VmName}:/tmp/$($f.Remote)" --zone $Zone
    if ($LASTEXITCODE -ne 0) {
        Write-Error "SCP failed for $($f.Local)"
        exit 1
    }
}
Write-Host "   Upload complete ✓" -ForegroundColor Green

# ── Run rebuild script on VM ──────────────────────────────────────────────────
Write-Host ""
Write-Host "▶  Running deploy script on VM..." -ForegroundColor Yellow
gcloud compute ssh $VmName --zone $Zone --command "sudo bash /tmp/rebuild-pubsub-lab-events.sh"
if ($LASTEXITCODE -ne 0) {
    Write-Error "Deployment script failed on VM. Check output above for details."
    exit 1
}

Write-Host ""
Write-Host "==================================================" -ForegroundColor Green
Write-Host "  Deploy complete!" -ForegroundColor Green
Write-Host "  SSE endpoint: /api/lab-requests/stream?token=JWT" -ForegroundColor Green
Write-Host "  Pub/Sub topic: lab-events (fan-out per instance)" -ForegroundColor Green
Write-Host "==================================================" -ForegroundColor Green
