# =============================================================================
# deploy-video-consultation.ps1  —  Run on LOCAL Windows machine
#
# Uses plain ssh/scp (Windows OpenSSH) — no gcloud required.
#
# USAGE:
#   .\deploy\gcp\deploy-video-consultation.ps1 -VmIp 34.x.x.x
#   .\deploy\gcp\deploy-video-consultation.ps1 -VmIp 34.x.x.x -SshKey C:\path\to\key.pem
#   .\deploy\gcp\deploy-video-consultation.ps1 -VmIp 34.x.x.x -SshUser ubuntu
# =============================================================================

param(
    [Parameter(Mandatory=$true)]
    [string]$VmIp,                           # e.g. 34.85.12.34

    [string]$SshUser   = "deploy",           # VM SSH username (default: deploy)
    [string]$SshKey    = "",                 # Path to .pem / id_rsa (leave empty for password)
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
    # DB migration
    @{ Local = "$DeployDir\video-consultation-migration.sql";                            Remote = "video-consultation-migration.sql" },
    # Backend — provider-service
    @{ Local = "$RepoRoot\services\provider-service\src\routes\providers.js";            Remote = "provider-routes.js" },
    # Backend — appointment-service
    @{ Local = "$RepoRoot\services\appointment-service\src\routes\appointments.js";      Remote = "appointment-routes.js" },
    # Backend — api-gateway
    @{ Local = "$RepoRoot\api-gateway\src\index.js";                                     Remote = "api-gateway-index.js" },
    # Frontend
    @{ Local = "$RepoRoot\frontend\src\pages\VideoCall.jsx";                             Remote = "VideoCall.jsx" },
    @{ Local = "$RepoRoot\frontend\src\components\ChatbotWidget.jsx";                    Remote = "ChatbotWidget.jsx" },
    @{ Local = "$RepoRoot\frontend\src\components\BookAppointmentDialog.jsx";            Remote = "BookAppointmentDialog.jsx" },
    @{ Local = "$RepoRoot\frontend\src\pages\Appointments.jsx";                          Remote = "Appointments.jsx" },
    @{ Local = "$RepoRoot\frontend\src\App.jsx";                                         Remote = "App.jsx" },
    # VM rebuild script
    @{ Local = "$DeployDir\rebuild-video-consultation.sh";                               Remote = "rebuild-video-consultation.sh" }
)

Write-Host ""
Write-Host "╔══════════════════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "║  GEOMEDICO  ·  Deploy: Video Consultation feature    ║" -ForegroundColor Cyan
Write-Host "╚══════════════════════════════════════════════════════╝" -ForegroundColor Cyan
Write-Host ""
Write-Host "  Target  :  $Remote:$SshPort" -ForegroundColor Yellow
Write-Host "  SSH Key :  $(if ($SshKey) { $SshKey } else { '(password auth)' })" -ForegroundColor Yellow
Write-Host ""

# ── Validate all local files exist ───────────────────────────────────────────
Write-Host "▶  [1/2] Validating local files..." -ForegroundColor Cyan
foreach ($entry in $FilesToUpload) {
    if (-not (Test-Path $entry.Local)) {
        Write-Error "File not found: $($entry.Local)"
        exit 1
    }
    Write-Host "   ✓  $(Split-Path $entry.Local -Leaf)"
}
Write-Host ""

# ── Upload files ─────────────────────────────────────────────────────────────
Write-Host "▶  [2a/2] Uploading files to $Remote..." -ForegroundColor Cyan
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
Write-Host "▶  [2b/2] Running rebuild on VM (~3-6 min)..." -ForegroundColor Cyan
Write-Host ""

& ssh.exe @SshOpts $Remote "chmod +x /tmp/rebuild-video-consultation.sh && sudo bash /tmp/rebuild-video-consultation.sh 2>&1"

if ($LASTEXITCODE -ne 0) {
    Write-Host ""
    Write-Host "⚠  Rebuild exited with a non-zero code." -ForegroundColor Yellow
    Write-Host "   SSH in and check logs:" -ForegroundColor Yellow
    Write-Host "     sudo docker logs healthcare-provider-service-1" -ForegroundColor Yellow
    Write-Host "     sudo docker logs healthcare-appointment-service-1" -ForegroundColor Yellow
    Write-Host "     sudo docker logs healthcare-api-gateway-1" -ForegroundColor Yellow
    Write-Host "     sudo docker logs healthcare-frontend-1" -ForegroundColor Yellow
    exit 1
}

Write-Host ""
Write-Host "╔══════════════════════════════════════════════════════╗" -ForegroundColor Green
Write-Host "║  ✅  Deploy complete!                                 ║" -ForegroundColor Green
Write-Host "║                                                      ║" -ForegroundColor Green
Write-Host "║  /appointments  → Book Video Consultation mode       ║" -ForegroundColor Green
Write-Host "║  /video-call    → WebRTC video room (per booking)    ║" -ForegroundColor Green
Write-Host "║  AI Chatbot     → Floating widget — 'Who is online?' ║" -ForegroundColor Green
Write-Host "╚══════════════════════════════════════════════════════╝" -ForegroundColor Green
