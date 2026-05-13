# ============================================================
# STEP 1 — Create new VM in ent-geomedico-dev / asia-south1-b
# Run from Windows PowerShell:  .\abdm_migration\01-create-vm.ps1
# ============================================================

$OLD_PROJECT  = "geomedico-dev"
$NEW_PROJECT  = "ent-geomedico-dev"
$NEW_ZONE     = "asia-south1-b"
$NEW_VM       = "geomedico-vm-mumbai"
$MACHINE_TYPE = "e2-custom-4-23808"          # same as current VM
$DISK_SIZE    = "80GB"                        # extra headroom (current is 81% of 50GB)
$IMAGE_FAMILY = "ubuntu-2204-lts"
$IMAGE_PROJECT= "ubuntu-os-cloud"

Write-Host "============================================" -ForegroundColor Cyan
Write-Host " STEP 1 — Create VM in Mumbai (asia-south1-b)" -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan

# ── Enable required APIs ──────────────────────────────────────────────────────
Write-Host "`n=== Enabling Compute API ===" -ForegroundColor Yellow
gcloud services enable compute.googleapis.com --project=$NEW_PROJECT
if ($LASTEXITCODE -ne 0) { Write-Host "ERROR enabling compute API" -ForegroundColor Red; exit 1 }
Write-Host "APIs enabled" -ForegroundColor Green

# ── Reserve static external IP ────────────────────────────────────────────────
Write-Host "`n=== Reserving static IP in asia-south1 ===" -ForegroundColor Yellow
$existingIP = gcloud compute addresses describe geomedico-mumbai-ip `
    --region=asia-south1 --project=$NEW_PROJECT `
    --format="value(address)" 2>&1
if ($LASTEXITCODE -ne 0) {
    gcloud compute addresses create geomedico-mumbai-ip `
        --region=asia-south1 --project=$NEW_PROJECT
    if ($LASTEXITCODE -ne 0) { Write-Host "ERROR reserving IP" -ForegroundColor Red; exit 1 }
    Write-Host "Static IP reserved" -ForegroundColor Green
} else {
    Write-Host "Static IP already exists: $existingIP" -ForegroundColor Yellow
}
$NEW_IP = gcloud compute addresses describe geomedico-mumbai-ip `
    --region=asia-south1 --project=$NEW_PROJECT --format="value(address)"
Write-Host "IP address: $NEW_IP" -ForegroundColor Green

# ── Firewall rules ────────────────────────────────────────────────────────────
Write-Host "`n=== Creating firewall rules ===" -ForegroundColor Yellow

gcloud compute firewall-rules describe allow-http --project=$NEW_PROJECT 2>&1 | Out-Null
if ($LASTEXITCODE -ne 0) {
    gcloud compute firewall-rules create allow-http `
        --project=$NEW_PROJECT --direction=INGRESS --priority=1000 `
        --network=default --action=ALLOW `
        --rules=tcp:80 --source-ranges=0.0.0.0/0 --target-tags=http-server
}

gcloud compute firewall-rules describe allow-https --project=$NEW_PROJECT 2>&1 | Out-Null
if ($LASTEXITCODE -ne 0) {
    gcloud compute firewall-rules create allow-https `
        --project=$NEW_PROJECT --direction=INGRESS --priority=1000 `
        --network=default --action=ALLOW `
        --rules=tcp:443 --source-ranges=0.0.0.0/0 --target-tags=https-server
}

gcloud compute firewall-rules describe allow-ssh --project=$NEW_PROJECT 2>&1 | Out-Null
if ($LASTEXITCODE -ne 0) {
    gcloud compute firewall-rules create allow-ssh `
        --project=$NEW_PROJECT --direction=INGRESS --priority=65534 `
        --network=default --action=ALLOW `
        --rules=tcp:22 --source-ranges=0.0.0.0/0
}
Write-Host "Firewall rules ready" -ForegroundColor Green

# ── Create VM ─────────────────────────────────────────────────────────────────
Write-Host "`n=== Creating VM $NEW_VM ===" -ForegroundColor Yellow
gcloud compute instances describe $NEW_VM --zone=$NEW_ZONE --project=$NEW_PROJECT 2>&1 | Out-Null
if ($LASTEXITCODE -eq 0) {
    Write-Host "VM already exists — skipping create" -ForegroundColor Yellow
} else {
    gcloud compute instances create $NEW_VM `
        --project=$NEW_PROJECT `
        --zone=$NEW_ZONE `
        --machine-type=$MACHINE_TYPE `
        --image-family=$IMAGE_FAMILY `
        --image-project=$IMAGE_PROJECT `
        --boot-disk-size=$DISK_SIZE `
        --boot-disk-type=pd-balanced `
        --address=geomedico-mumbai-ip `
        --tags=http-server,https-server `
        --scopes=cloud-platform
    if ($LASTEXITCODE -ne 0) { Write-Host "ERROR creating VM" -ForegroundColor Red; exit 1 }
}

# ── Summary ───────────────────────────────────────────────────────────────────
$FINAL_IP = gcloud compute instances describe $NEW_VM `
    --zone=$NEW_ZONE --project=$NEW_PROJECT `
    --format="value(networkInterfaces[0].accessConfigs[0].natIP)"

Write-Host ""
Write-Host "============================================" -ForegroundColor Green
Write-Host " STEP 1 COMPLETE" -ForegroundColor Green
Write-Host "============================================" -ForegroundColor Green
Write-Host "  Project : $NEW_PROJECT"
Write-Host "  VM      : $NEW_VM"
Write-Host "  Zone    : $NEW_ZONE"
Write-Host "  IP      : $FINAL_IP"
Write-Host ""
Write-Host "NEXT — Run Step 2 (setup new VM):" -ForegroundColor Cyan
Write-Host "  gcloud compute scp abdm_migration\02-setup-new-vm.sh geomedico-vm-mumbai:/tmp/02-setup-new-vm.sh --zone=asia-south1-b --project=ent-geomedico-dev"
Write-Host "  gcloud compute ssh geomedico-vm-mumbai --zone=asia-south1-b --project=ent-geomedico-dev --command='sudo bash /tmp/02-setup-new-vm.sh'"
