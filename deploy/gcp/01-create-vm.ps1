# =============================================================================
# 01-create-vm.ps1  —  Run on your LOCAL Windows machine in PowerShell
# Creates a GCP Compute Engine VM ready for Docker Compose deployment.
# =============================================================================

param(
    [string]$ProjectId    = $env:GCP_PROJECT_ID,
    [string]$VmName       = "Geomedico-vm",
    [string]$Zone         = "us-east4-a",
    [string]$MachineType  = "e2-standard-8",
    [string]$DiskSize     = "50GB"
)

if (-not $ProjectId) {
    Write-Error "ERROR: Set `$env:GCP_PROJECT_ID or pass -ProjectId YOUR_PROJECT_ID"
    exit 1
}

Write-Host "`n▶  Setting active project: $ProjectId" -ForegroundColor Cyan
gcloud config set project $ProjectId

Write-Host "`n▶  Enabling required APIs..." -ForegroundColor Cyan
gcloud services enable compute.googleapis.com `
                       sqladmin.googleapis.com `
                       secretmanager.googleapis.com `
                       --project=$ProjectId

Write-Host "`n▶  Creating VM: $VmName in $Zone..." -ForegroundColor Cyan
gcloud compute instances create $VmName `
    --project=$ProjectId `
    --zone=$Zone `
    --machine-type=$MachineType `
    --image-family=ubuntu-2204-lts `
    --image-project=ubuntu-os-cloud `
    --boot-disk-size=$DiskSize `
    --boot-disk-type=pd-ssd `
    --tags=healthcare-server,http-server,https-server `
    --metadata=enable-oslogin=TRUE `
    --scopes=cloud-platform

Write-Host "`n▶  Creating firewall rules..." -ForegroundColor Cyan

$rules = @(
    @{ name = "allow-http";         port = "tcp:80";   tag = "http-server";        desc = "Allow HTTP" },
    @{ name = "allow-https";        port = "tcp:443";  tag = "https-server";       desc = "Allow HTTPS" },
    @{ name = "allow-api-gateway";  port = "tcp:8080"; tag = "healthcare-server";  desc = "Allow API Gateway 8080" }
)

foreach ($r in $rules) {
    $exists = gcloud compute firewall-rules describe $r.name --project=$ProjectId 2>$null
    if ($LASTEXITCODE -ne 0) {
        gcloud compute firewall-rules create $r.name `
            --project=$ProjectId `
            --allow=$r.port `
            --target-tags=$r.tag `
            --description=$r.desc
    } else {
        Write-Host "   Firewall rule '$($r.name)' already exists — skipping"
    }
}

# Get the external IP
$ExternalIp = gcloud compute instances describe $VmName `
    --zone=$Zone `
    --project=$ProjectId `
    --format="get(networkInterfaces[0].accessConfigs[0].natIP)"

Write-Host ""
Write-Host "✅  VM created!" -ForegroundColor Green
Write-Host ""
Write-Host "   VM Name    : $VmName"
Write-Host "   External IP: $ExternalIp"
Write-Host "   Zone       : $Zone"
Write-Host ""
Write-Host "── NEXT STEP ────────────────────────────────────────────" -ForegroundColor Yellow
Write-Host "1. Upload setup scripts to the VM:"
Write-Host ""
Write-Host "   gcloud compute scp deploy\gcp\02-setup-vm.sh ${VmName}:/tmp/ --zone=$Zone"
Write-Host "   gcloud compute scp deploy\gcp\03-deploy.sh   ${VmName}:/tmp/ --zone=$Zone"
Write-Host "   gcloud compute scp deploy\gcp\.env.production.template ${VmName}:/tmp/ --zone=$Zone"
Write-Host ""
Write-Host "2. SSH in:"
Write-Host "   gcloud compute ssh $VmName --zone=$Zone --project=$ProjectId"
Write-Host ""
Write-Host "3. On the VM, run:  sudo bash /tmp/02-setup-vm.sh"
Write-Host "────────────────────────────────────────────────────────" -ForegroundColor Yellow
