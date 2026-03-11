# =============================================================================
# 02-upload-and-ssh.ps1  —  Run on LOCAL Windows machine
# Uploads all deploy scripts to the VM, then opens an SSH session.
# Run this AFTER 01-create-vm.ps1
# =============================================================================

param(
    [string]$ProjectId  = $env:GCP_PROJECT_ID,
    [string]$VmName     = "Geomedico-vm",
    [string]$Zone       = "us-east4-a"
)

if (-not $ProjectId) {
    Write-Error "Set `$env:GCP_PROJECT_ID or pass -ProjectId YOUR_PROJECT_ID"
    exit 1
}

$DeployDir = "$PSScriptRoot"
$RepoRoot  = Resolve-Path "$PSScriptRoot\..\.."

Write-Host "`n▶  Uploading deploy scripts to $VmName..." -ForegroundColor Cyan

$FilesToUpload = @(
    "$DeployDir\02-setup-vm.sh",
    "$DeployDir\03-deploy.sh",
    "$DeployDir\04-ssl.sh",
    "$DeployDir\.env.production.template"
)

foreach ($f in $FilesToUpload) {
    if (Test-Path $f) {
        Write-Host "   Uploading $(Split-Path $f -Leaf)..."
        gcloud compute scp $f "${VmName}:/tmp/" --zone=$Zone --project=$ProjectId
    } else {
        Write-Warning "   File not found, skipping: $f"
    }
}

Write-Host ""
Write-Host "✅  Files uploaded." -ForegroundColor Green
Write-Host ""
Write-Host "── NEXT STEPS ON THE VM ─────────────────────────────────" -ForegroundColor Yellow
Write-Host "After SSH opens, run these commands in order:"
Write-Host ""
Write-Host "  # 1. Bootstrap (as root)"
Write-Host "  sudo bash /tmp/02-setup-vm.sh"
Write-Host ""
Write-Host "  # 2. Create env file for the app"
Write-Host "  sudo mkdir -p /opt/healthcare"
Write-Host "  sudo cp /tmp/.env.production.template /opt/healthcare/.env.production"
Write-Host "  sudo nano /opt/healthcare/.env.production    # fill in values"
Write-Host "  sudo chown -R deploy:deploy /opt/healthcare"
Write-Host ""
Write-Host "  # 3. Deploy (as deploy user)"
Write-Host "  sudo su - deploy"
  Write-Host "  export REPO_URL=https://github.com/amitwangdu/geo_med_v2.git"
Write-Host "  bash /tmp/03-deploy.sh"
Write-Host "─────────────────────────────────────────────────────────" -ForegroundColor Yellow
Write-Host ""
Write-Host "Opening SSH session now..." -ForegroundColor Cyan
gcloud compute ssh $VmName --zone=$Zone --project=$ProjectId
