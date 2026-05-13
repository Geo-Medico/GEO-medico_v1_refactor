# =============================================================================
# deploy-i18n-translations.ps1  —  Run on LOCAL Windows machine
#
# Uploads updated i18n.js (translations) and Landing.jsx to the VM,
# then rebuilds the frontend Docker container.
#
# USAGE (uses gcloud, same as other deploy scripts in this project):
#   .\deploy\gcp\deploy-i18n-translations.ps1
#   .\deploy\gcp\deploy-i18n-translations.ps1 -VmName my-vm -Zone us-east4-c -ProjectId my-proj
# =============================================================================

param(
    [string]$VmName    = "geomedico-vm",
    [string]$Zone      = "us-east4-c",
    [string]$ProjectId = "geomedico-dev"
)

$RepoRoot  = Resolve-Path "$PSScriptRoot\..\.."
$DeployDir = $PSScriptRoot

$FilesToUpload = @(
    @{ L = "$RepoRoot\frontend\src\i18n.js";          R = "/tmp/i18n.js" },
    @{ L = "$RepoRoot\frontend\src\pages\Landing.jsx"; R = "/tmp/Landing.jsx" },
    @{ L = "$DeployDir\rebuild-i18n-frontend.sh";     R = "/tmp/rebuild-i18n-frontend.sh" }
)

Write-Host ""
Write-Host "===================================================" -ForegroundColor Cyan
Write-Host "  GEOMEDICO - Deploy: Odia i18n Translations      " -ForegroundColor Cyan
Write-Host "===================================================" -ForegroundColor Cyan
Write-Host "  VM      : $VmName ($Zone)" -ForegroundColor Yellow
Write-Host "  Project : $ProjectId" -ForegroundColor Yellow
Write-Host ""

Write-Host "[1/2] Uploading files via gcloud..." -ForegroundColor Cyan
foreach ($f in $FilesToUpload) {
    if (-not (Test-Path $f.L)) { Write-Error "Not found: $($f.L)"; exit 1 }
    Write-Host "   scp -> $($f.R)"
    gcloud compute scp $f.L "${VmName}:$($f.R)" --zone=$Zone --project=$ProjectId --quiet
    if ($LASTEXITCODE -ne 0) { Write-Error "Upload failed: $($f.L)"; exit 1 }
}
Write-Host "   All files uploaded OK" -ForegroundColor Green

Write-Host ""
Write-Host "[2/2] Rebuilding frontend on VM (~3-5 min)..." -ForegroundColor Cyan
gcloud compute ssh $VmName --zone=$Zone --project=$ProjectId --quiet --command="chmod +x /tmp/rebuild-i18n-frontend.sh && sudo bash /tmp/rebuild-i18n-frontend.sh 2>&1"

if ($LASTEXITCODE -ne 0) { Write-Error "Remote rebuild failed"; exit 1 }
Write-Host ""
Write-Host "===================================================" -ForegroundColor Green
Write-Host "  DONE - Odia translations live!                  " -ForegroundColor Green
Write-Host "===================================================" -ForegroundColor Green
