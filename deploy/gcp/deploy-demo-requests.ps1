# =============================================================================
# deploy-demo-requests.ps1  —  Run on LOCAL Windows machine
#
# Deploys the "Request a Demo" feature to the production VM:
#   - New backend route:  services/user-service/src/routes/demoRequests.js
#   - Updated index.js:   services/user-service/src/index.js
#   - Updated database.js (demo_requests table migration):
#                         services/user-service/src/config/database.js
#   - New frontend page:  frontend/src/pages/RequestDemo.jsx
#   - Updated App.jsx:    frontend/src/App.jsx
#   - Updated GeoAdmin:   frontend/src/pages/GeoAdmin.jsx
#   - Updated Landing:    frontend/src/pages/Landing.jsx
#
# Usage:
#   .\deploy-demo-requests.ps1
#   .\deploy-demo-requests.ps1 -ProjectId my-gcp-project -VmName Geomedico-vm -Zone us-east4-a
# =============================================================================

param(
    [string]$ProjectId = $env:GCP_PROJECT_ID,
    [string]$VmName    = "Geomedico-vm",
    [string]$Zone      = "us-east4-a"
)

if (-not $ProjectId) {
    Write-Error "Set `$env:GCP_PROJECT_ID or pass -ProjectId YOUR_PROJECT_ID"
    exit 1
}

$RepoRoot  = Resolve-Path "$PSScriptRoot\..\.."
$DeployDir = $PSScriptRoot

$FilesToUpload = @(
    # ── Backend ──────────────────────────────────────────────────────────────
    @{ Local = "$RepoRoot\services\user-service\src\routes\demoRequests.js"; Remote = "demoRequests.js" },
    @{ Local = "$RepoRoot\services\user-service\src\index.js";               Remote = "user-service-index.js" },
    @{ Local = "$RepoRoot\services\user-service\src\config\database.js";     Remote = "user-service-database.js" },
    # ── Frontend ─────────────────────────────────────────────────────────────
    @{ Local = "$RepoRoot\frontend\src\pages\RequestDemo.jsx";               Remote = "RequestDemo.jsx" },
    @{ Local = "$RepoRoot\frontend\src\App.jsx";                             Remote = "App.jsx" },
    @{ Local = "$RepoRoot\frontend\src\pages\GeoAdmin.jsx";                  Remote = "GeoAdmin.jsx" },
    @{ Local = "$RepoRoot\frontend\src\pages\Landing.jsx";                   Remote = "Landing.jsx" },
    # ── On-VM rebuild script ──────────────────────────────────────────────────
    @{ Local = "$DeployDir\rebuild-demo-requests.sh";                        Remote = "rebuild-demo-requests.sh" }
)

Write-Host "`n▶  Uploading files to $VmName ($Zone)..." -ForegroundColor Cyan

foreach ($entry in $FilesToUpload) {
    if (-not (Test-Path $entry.Local)) {
        Write-Error "File not found: $($entry.Local)"
        exit 1
    }
    Write-Host "   $($entry.Remote)"
    gcloud compute scp $entry.Local "${VmName}:/tmp/$($entry.Remote)" --zone=$Zone --project=$ProjectId
    if ($LASTEXITCODE -ne 0) {
        Write-Error "Upload failed for $($entry.Local)"
        exit 1
    }
}

Write-Host "`n✅  All files uploaded." -ForegroundColor Green
Write-Host "`n▶  Running rebuild on VM..." -ForegroundColor Cyan

gcloud compute ssh $VmName --zone=$Zone --project=$ProjectId `
    --command="chmod +x /tmp/rebuild-demo-requests.sh && sudo -u deploy bash /tmp/rebuild-demo-requests.sh 2>&1"

if ($LASTEXITCODE -ne 0) {
    Write-Error "Remote rebuild failed. SSH into the VM and check logs."
    exit 1
}

Write-Host "`n✅  Deploy complete!  https://geomedico.com/request-demo" -ForegroundColor Green
Write-Host "   Admin demo requests tab: https://geomedico.com/geo-admin  (tab 3)" -ForegroundColor Green
