# =============================================================================
# deploy-demo-requests-ssh.ps1  —  Run on LOCAL Windows machine
#
# Uses plain ssh/scp (Windows OpenSSH) — no gcloud required.
#
# USAGE:
#   .\deploy\gcp\deploy-demo-requests-ssh.ps1 -VmIp 34.x.x.x
#   .\deploy\gcp\deploy-demo-requests-ssh.ps1 -VmIp 34.x.x.x -SshKey C:\path\to\key.pem
#   .\deploy\gcp\deploy-demo-requests-ssh.ps1 -VmIp 34.x.x.x -SshUser ubuntu
# =============================================================================

param(
    [Parameter(Mandatory=$true)]
    [string]$VmIp,                           # e.g. 34.85.12.34

    [string]$SshUser   = "deploy",           # VM SSH username (default: deploy)
    [string]$SshKey    = "",                 # Path to .pem / id_rsa (leave empty for password auth)
    [int]   $SshPort   = 22
)

$RepoRoot  = Resolve-Path "$PSScriptRoot\..\.."
$DeployDir = $PSScriptRoot
$Remote    = "${SshUser}@${VmIp}"

# Build SSH/SCP option strings
$SshOpts = @("-o", "StrictHostKeyChecking=no", "-p", "$SshPort")
if ($SshKey -ne "") {
    if (-not (Test-Path $SshKey)) { Write-Error "SSH key not found: $SshKey"; exit 1 }
    $SshOpts += @("-i", $SshKey)
}
$ScpOpts = @("-o", "StrictHostKeyChecking=no", "-P", "$SshPort")
if ($SshKey -ne "") { $ScpOpts += @("-i", $SshKey) }

# Files to upload: local path → remote /tmp/ name
$FilesToUpload = @(
    @{ Local = "$RepoRoot\services\user-service\src\routes\demoRequests.js"; Remote = "demoRequests.js" },
    @{ Local = "$RepoRoot\services\user-service\src\index.js";               Remote = "user-service-index.js" },
    @{ Local = "$RepoRoot\services\user-service\src\config\database.js";     Remote = "user-service-database.js" },
    @{ Local = "$RepoRoot\frontend\src\pages\RequestDemo.jsx";               Remote = "RequestDemo.jsx" },
    @{ Local = "$RepoRoot\frontend\src\App.jsx";                             Remote = "App.jsx" },
    @{ Local = "$RepoRoot\frontend\src\pages\GeoAdmin.jsx";                  Remote = "GeoAdmin.jsx" },
    @{ Local = "$RepoRoot\frontend\src\pages\Landing.jsx";                   Remote = "Landing.jsx" },
    @{ Local = "$DeployDir\rebuild-demo-requests.sh";                        Remote = "rebuild-demo-requests.sh" }
)

Write-Host ""
Write-Host "╔══════════════════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "║  GEOMEDICO  ·  Deploy: Request-a-Demo feature        ║" -ForegroundColor Cyan
Write-Host "╚══════════════════════════════════════════════════════╝" -ForegroundColor Cyan
Write-Host ""
Write-Host "  Target  :  $Remote:$SshPort" -ForegroundColor Yellow
Write-Host "  SSH Key :  $(if ($SshKey) { $SshKey } else { '(password auth)' })" -ForegroundColor Yellow
Write-Host ""

# ── Validate all local files exist ───────────────────────────────────────────
foreach ($entry in $FilesToUpload) {
    if (-not (Test-Path $entry.Local)) {
        Write-Error "File not found: $($entry.Local)"
        exit 1
    }
}

# ── Upload files ──────────────────────────────────────────────────────────────
Write-Host "▶  [1/2] Uploading files to VM..." -ForegroundColor Cyan
foreach ($entry in $FilesToUpload) {
    Write-Host "   scp → /tmp/$($entry.Remote)"
    & scp.exe @ScpOpts $entry.Local "${Remote}:/tmp/$($entry.Remote)"
    if ($LASTEXITCODE -ne 0) {
        Write-Error "Upload failed for $($entry.Local)"
        exit 1
    }
}
Write-Host "   All files uploaded ✓" -ForegroundColor Green

# ── Run rebuild on VM ─────────────────────────────────────────────────────────
Write-Host ""
Write-Host "▶  [2/2] Running rebuild on VM (this takes ~2-4 min)..." -ForegroundColor Cyan
Write-Host ""

& ssh.exe @SshOpts $Remote "chmod +x /tmp/rebuild-demo-requests.sh && sudo bash /tmp/rebuild-demo-requests.sh 2>&1"

if ($LASTEXITCODE -ne 0) {
    Write-Host ""
    Write-Host "⚠  Rebuild exited with a non-zero code." -ForegroundColor Yellow
    Write-Host "   SSH in and check: sudo docker logs healthcare-user-service-1" -ForegroundColor Yellow
    exit 1
}

Write-Host ""
Write-Host "╔══════════════════════════════════════════════════════╗" -ForegroundColor Green
Write-Host "║  ✅  Deploy complete!                                 ║" -ForegroundColor Green
Write-Host "║                                                      ║" -ForegroundColor Green
Write-Host "║  https://geomedico.com/request-demo                  ║" -ForegroundColor Green
Write-Host "║  https://geomedico.com/geo-admin  (tab: Demo Reqs)  ║" -ForegroundColor Green
Write-Host "╚══════════════════════════════════════════════════════╝" -ForegroundColor Green
