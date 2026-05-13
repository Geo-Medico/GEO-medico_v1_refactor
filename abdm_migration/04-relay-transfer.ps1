# ============================================================
# STEP 4 — Relay transfer: old VM -> local machine -> new VM
# Run from Windows PowerShell: .\abdm_migration\04-relay-transfer.ps1
# ============================================================

$OldVM      = "geomedico-vm"
$OldZone    = "us-east4-c"
$OldProject = "geomedico-dev"
$NewVM      = "geomedico-vm-mumbai"
$NewZone    = "asia-south1-b"
$NewProject = "ent-geomedico-dev"

$LocalStaging = "$env:TEMP\geo_migration"
$RemoteExport = "/opt/healthcare/migration-export"
$RemoteImport = "/opt/migration-import"

Write-Host "============================================" -ForegroundColor Cyan
Write-Host " STEP 4 — Relay Transfer (old -> local -> new)" -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan
Write-Host "  Old VM  : $OldVM ($OldZone)"
Write-Host "  New VM  : $NewVM ($NewZone)"
Write-Host "  Staging : $LocalStaging"
Write-Host ""

New-Item -ItemType Directory -Force -Path "$LocalStaging\nginx" | Out-Null

# ── Download from old VM ──────────────────────────────────────────────────────
Write-Host "=== Downloading from old VM ===" -ForegroundColor Yellow

$files = @(
    "healthcaredb.dump",
    "mongodb.archive",
    "app-src.tar.gz",
    "letsencrypt.tar.gz",
    ".env.production",
    "docker-compose.abdm.yml"
)

foreach ($file in $files) {
    Write-Host "  Downloading $file ..." -NoNewline
    $dest = "$LocalStaging\$file"
    gcloud compute scp "${OldVM}:${RemoteExport}/${file}" "$dest" `
        --zone=$OldZone --project=$OldProject --compress 2>&1 | Out-Null
    if ($LASTEXITCODE -eq 0 -and (Test-Path $dest)) {
        $sizeMB = [math]::Round((Get-Item $dest).Length / 1048576, 1)
        Write-Host (" OK (" + $sizeMB + " MB)") -ForegroundColor Green
    } else {
        Write-Host " SKIPPED (not found)" -ForegroundColor Yellow
    }
}

# Download nginx configs
Write-Host "  Downloading nginx configs ..." -NoNewline
gcloud compute scp "${OldVM}:${RemoteExport}/nginx/" "$LocalStaging\nginx\" `
    --recurse --zone=$OldZone --project=$OldProject 2>&1 | Out-Null
Write-Host " OK" -ForegroundColor Green

Write-Host ""
Write-Host "Download complete. Files in: $LocalStaging" -ForegroundColor Green

# ── Prepare target dirs on new VM ─────────────────────────────────────────────
Write-Host ""
Write-Host "=== Preparing new VM directories ===" -ForegroundColor Yellow
gcloud compute ssh $NewVM --zone=$NewZone --project=$NewProject `
    --command="sudo mkdir -p /opt/migration-import/nginx && sudo chmod -R 777 /opt/migration-import" 2>&1 | Out-Null
Write-Host "  Directories ready" -ForegroundColor Green

# ── Upload to new VM ──────────────────────────────────────────────────────────
Write-Host ""
Write-Host "=== Uploading to new VM ===" -ForegroundColor Yellow

foreach ($file in $files) {
    $localFile = "$LocalStaging\$file"
    if (Test-Path $localFile) {
        Write-Host "  Uploading $file ..." -NoNewline
        gcloud compute scp "$localFile" "${NewVM}:${RemoteImport}/${file}" `
            --zone=$NewZone --project=$NewProject --compress 2>&1 | Out-Null
        if ($LASTEXITCODE -eq 0) {
            Write-Host " OK" -ForegroundColor Green
        } else {
            Write-Host " FAILED" -ForegroundColor Red
        }
    }
}

# Upload nginx configs
$nginxFiles = Get-ChildItem "$LocalStaging\nginx" -ErrorAction SilentlyContinue
foreach ($f in $nginxFiles) {
    Write-Host "  Uploading nginx/$($f.Name) ..." -NoNewline
    gcloud compute scp $f.FullName "${NewVM}:${RemoteImport}/nginx/$($f.Name)" `
        --zone=$NewZone --project=$NewProject 2>&1 | Out-Null
    Write-Host " OK" -ForegroundColor Green
}

# ── Verify files landed on new VM ─────────────────────────────────────────────
Write-Host ""
Write-Host "=== Verifying files on new VM ===" -ForegroundColor Yellow
gcloud compute ssh $NewVM --zone=$NewZone --project=$NewProject `
    --command="ls -lh /opt/migration-import/" 2>&1

Write-Host ""
Write-Host "============================================" -ForegroundColor Green
Write-Host " STEP 4 COMPLETE — Transfer done" -ForegroundColor Green
Write-Host "============================================" -ForegroundColor Green
Write-Host "  Local staging (can delete after migration): $LocalStaging"
Write-Host ""
Write-Host "NEXT — Run Step 5 (restore + start services) on new VM:" -ForegroundColor Cyan
Write-Host "  gcloud compute scp abdm_migration\05-restore-and-start.sh geomedico-vm-mumbai:/tmp/ --zone=asia-south1-b --project=ent-geomedico-dev"
Write-Host "  gcloud compute ssh geomedico-vm-mumbai --zone=asia-south1-b --project=ent-geomedico-dev --command='sudo bash /tmp/05-restore-and-start.sh'"
