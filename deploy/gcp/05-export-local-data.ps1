# =============================================================================
# 05-export-local-data.ps1  —  Run on Windows LOCAL machine
#
# Exports PostgreSQL + MongoDB data from your local Docker containers into a
# single archive (data-export.tar.gz) that you then SCP to the GCP VM.
#
# Prerequisites:
#   • Docker Desktop running with local containers up (docker compose up)
#   • docker compose up has been run at the project root at least once
#
# Usage:
#   cd <repo-root>
#   .\deploy\gcp\05-export-local-data.ps1
#
# After it finishes, upload the archive to the VM and run 03-deploy.sh:
#   gcloud compute scp deploy\gcp\data-export.tar.gz `
#       Geomedico-vm:/opt/healthcare/deploy/gcp/data-export.tar.gz `
#       --zone us-east4-a
# =============================================================================
Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

# ── Config ────────────────────────────────────────────────────────────────────
$ProjectRoot   = Resolve-Path "$PSScriptRoot\..\.."
$ExportDir     = Join-Path $ProjectRoot "deploy\gcp\data-export"
$ArchivePath   = Join-Path $ProjectRoot "deploy\gcp\data-export.tar.gz"

# Names of the postgres and mongodb containers as seen by docker ps
# (docker-compose names them <project>_<service>_<index> or <project>-<service>-<index>)
# We detect them dynamically below.
$PgContainer    = $null
$MongoContainer = $null

# ── Helpers ───────────────────────────────────────────────────────────────────
function Write-Step([string]$msg) {
    Write-Host ""
    Write-Host "══════════════════════════════════════════════════════" -ForegroundColor Cyan
    Write-Host "  $msg" -ForegroundColor Cyan
    Write-Host "══════════════════════════════════════════════════════" -ForegroundColor Cyan
}

function Find-Container([string]$ServiceName) {
    # Try both naming conventions: project-service-1 and project_service_1
    $candidates = docker ps --format "{{.Names}}" 2>$null |
        Where-Object { $_ -match "[-_]${ServiceName}[-_1]" -or $_ -eq $ServiceName }
    if ($candidates) { return ($candidates | Select-Object -First 1) }
    return $null
}

# ── Preflight ─────────────────────────────────────────────────────────────────
Write-Step "Preflight — verify Docker is running"
try {
    docker info *>$null
    Write-Host "   ✅ Docker is running" -ForegroundColor Green
} catch {
    Write-Error "Docker is not running. Please start Docker Desktop and try again."
    exit 1
}

# Locate containers
$PgContainer    = Find-Container "postgres"
$MongoContainer = Find-Container "mongodb"

if (-not $PgContainer) {
    Write-Warning "PostgreSQL container not found. Make sure 'docker compose up' has been run first."
    Write-Warning "Skipping PostgreSQL export."
}
if (-not $MongoContainer) {
    Write-Warning "MongoDB container not found. Make sure 'docker compose up' has been run first."
    Write-Warning "Skipping MongoDB export."
}
if (-not $PgContainer -and -not $MongoContainer) {
    Write-Error "No database containers found. Run 'docker compose up -d' from the project root first."
    exit 1
}

# ── Prepare export directory ──────────────────────────────────────────────────
Write-Step "Preparing export directory"
if (Test-Path $ExportDir) {
    Remove-Item -Recurse -Force $ExportDir
}
New-Item -ItemType Directory -Path "$ExportDir\postgres" | Out-Null
New-Item -ItemType Directory -Path "$ExportDir\mongodb"  | Out-Null
Write-Host "   Export dir: $ExportDir" -ForegroundColor Gray

# ── Export PostgreSQL ─────────────────────────────────────────────────────────
Write-Step "Step 1 — Export PostgreSQL (pg_dump)"
if ($PgContainer) {
    Write-Host "   Container : $PgContainer"

    # Dump all databases relevant to the project using pg_dumpall (schema + data)
    Write-Host "   Running pg_dumpall (all databases)..."
    docker exec -e PGPASSWORD=healthcare123 $PgContainer `
        pg_dumpall -U healthcare `
        | Out-File -Encoding UTF8 "$ExportDir\postgres\all-databases.sql"

    # Also do targeted dumps of the main healthcare db for clean individual restores
    Write-Host "   Running pg_dump for 'healthcare' database..."
    docker exec -e PGPASSWORD=healthcare123 $PgContainer `
        pg_dump -U healthcare -d healthcare --no-owner --no-acl `
        | Out-File -Encoding UTF8 "$ExportDir\postgres\healthcare.sql"

    $pgSize = (Get-Item "$ExportDir\postgres\all-databases.sql").Length / 1KB
    Write-Host "   ✅ PostgreSQL exported ($('{0:N1}' -f $pgSize) KB)" -ForegroundColor Green
} else {
    Write-Host "   ⚠  Skipped (container not found)" -ForegroundColor Yellow
}

# ── Export MongoDB ────────────────────────────────────────────────────────────
Write-Step "Step 2 — Export MongoDB (mongodump)"
if ($MongoContainer) {
    Write-Host "   Container : $MongoContainer"
    Write-Host "   Running mongodump for 'healthcare' database..."

    # mongodump outputs BSON to /tmp/mongodump inside the container, then we copy it out
    docker exec $MongoContainer `
        mongodump --db healthcare --out /tmp/mongodump --quiet

    # Copy the dump directory from container to local
    docker cp "${MongoContainer}:/tmp/mongodump/healthcare" "$ExportDir\mongodb\healthcare"

    # Clean up inside container
    docker exec $MongoContainer rm -rf /tmp/mongodump 2>$null

    $mongoFiles = (Get-ChildItem "$ExportDir\mongodb" -Recurse -File).Count
    Write-Host "   ✅ MongoDB exported ($mongoFiles files)" -ForegroundColor Green
} else {
    Write-Host "   ⚠  Skipped (container not found)" -ForegroundColor Yellow
}

# ── Write metadata ────────────────────────────────────────────────────────────
$meta = @{
    exported_at    = (Get-Date -Format "yyyy-MM-dd HH:mm:ss zzz")
    local_machine  = $env:COMPUTERNAME
    postgres_done  = ($null -ne $PgContainer)
    mongodb_done   = ($null -ne $MongoContainer)
} | ConvertTo-Json
$meta | Out-File -Encoding UTF8 "$ExportDir\export-meta.json"

# ── Create archive ────────────────────────────────────────────────────────────
Write-Step "Step 3 — Create archive (data-export.tar.gz)"

# Use docker to create the tar.gz (avoids needing tar.exe locally)
Write-Host "   Compressing with docker..."
$exportDirUnix = ($ExportDir -replace '\\', '/' -replace '^([A-Za-z]):', '/\1')
docker run --rm `
    -v "${ExportDir}:/src:ro" `
    alpine:3 `
    sh -c "cd /src && tar czf /src/../data-export.tar.gz ." `
    2>$null

# The archive is written inside the container mount; docker puts it in the
# parent of ExportDir (i.e., deploy/gcp/). Let's verify:
if (-not (Test-Path $ArchivePath)) {
    # Fallback: try PowerShell Compress-Archive (creates .zip instead)
    Write-Host "   tar.gz creation failed, falling back to .zip..."
    $ZipPath = $ArchivePath -replace '\.tar\.gz$', '.zip'
    Compress-Archive -Path "$ExportDir\*" -DestinationPath $ZipPath -Force
    $ArchivePath = $ZipPath
    Write-Host "   Created: $ArchivePath" -ForegroundColor Yellow
}

$archiveSize = (Get-Item $ArchivePath).Length / 1MB
Write-Host "   ✅ Archive ready: $ArchivePath ($('{0:N2}' -f $archiveSize) MB)" -ForegroundColor Green

# ── Clean up temp dir ─────────────────────────────────────────────────────────
Remove-Item -Recurse -Force $ExportDir -ErrorAction SilentlyContinue

# ── Upload instructions ───────────────────────────────────────────────────────
$archiveName = Split-Path $ArchivePath -Leaf
Write-Host ""
Write-Host "════════════════════════════════════════════════════════" -ForegroundColor Yellow
Write-Host "  NEXT STEPS: Upload archive to GCP VM" -ForegroundColor Yellow
Write-Host "════════════════════════════════════════════════════════" -ForegroundColor Yellow
Write-Host ""
Write-Host "  1. SCP the archive to the VM:" -ForegroundColor White
Write-Host "     gcloud compute scp deploy\gcp\$archiveName ``" -ForegroundColor Cyan
Write-Host "         Geomedico-vm:/opt/healthcare/deploy/gcp/$archiveName ``" -ForegroundColor Cyan
Write-Host "         --zone us-east4-a" -ForegroundColor Cyan
Write-Host ""
Write-Host "  2. SSH into the VM and run the deploy script:" -ForegroundColor White
Write-Host "     gcloud compute ssh Geomedico-vm --zone us-east4-a" -ForegroundColor Cyan
Write-Host "     cd /opt/healthcare && bash deploy/gcp/03-deploy.sh" -ForegroundColor Cyan
Write-Host ""
Write-Host "  The deploy script will detect the archive and call" -ForegroundColor Gray
Write-Host "  06-import-data-on-vm.sh automatically." -ForegroundColor Gray
Write-Host ""
