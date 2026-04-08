param(
    [string]$VmName    = "geomedico-vm",
    [string]$Zone      = "us-east4-c",
    [string]$ProjectId = "geomedico-dev"
)

$RepoRoot  = Resolve-Path "$PSScriptRoot\..\.."
$DeployDir = $PSScriptRoot

$FilesToUpload = @(
    @{ L = "$DeployDir\video-consultation-migration.sql";                           R = "/tmp/video-consultation-migration.sql" },
    @{ L = "$RepoRoot\services\provider-service\src\routes\providers.js";           R = "/tmp/provider-routes.js" },
    @{ L = "$RepoRoot\services\appointment-service\src\routes\appointments.js";     R = "/tmp/appointment-routes.js" },
    @{ L = "$RepoRoot\api-gateway\src\index.js";                                    R = "/tmp/api-gateway-index.js" },
    @{ L = "$RepoRoot\frontend\src\pages\VideoCall.jsx";                            R = "/tmp/VideoCall.jsx" },
    @{ L = "$RepoRoot\frontend\src\components\ChatbotWidget.jsx";                   R = "/tmp/ChatbotWidget.jsx" },
    @{ L = "$RepoRoot\frontend\src\components\BookAppointmentDialog.jsx";           R = "/tmp/BookAppointmentDialog.jsx" },
    @{ L = "$RepoRoot\frontend\src\pages\Appointments.jsx";                         R = "/tmp/Appointments.jsx" },
    @{ L = "$RepoRoot\frontend\src\App.jsx";                                        R = "/tmp/App.jsx" },
    @{ L = "$DeployDir\rebuild-video-consultation.sh";                              R = "/tmp/rebuild-video-consultation.sh" }
)

Write-Host ""
Write-Host "====================================================" -ForegroundColor Cyan
Write-Host "  GEOMEDICO - Deploy: Video Consultation feature   " -ForegroundColor Cyan
Write-Host "====================================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "  VM      : $VmName ($Zone)" -ForegroundColor Yellow
Write-Host "  Project : $ProjectId" -ForegroundColor Yellow
Write-Host ""

Write-Host "[1/2] Checking local files..." -ForegroundColor Cyan
foreach ($f in $FilesToUpload) {
    if (-not (Test-Path $f.L)) {
        Write-Error "File not found: $($f.L)"
        exit 1
    }
    Write-Host "   OK  $(Split-Path $f.L -Leaf)"
}
Write-Host ""

Write-Host "[2a/2] Uploading files via gcloud..." -ForegroundColor Cyan
foreach ($f in $FilesToUpload) {
    Write-Host "   scp -> $($f.R)"
    gcloud compute scp $f.L "${VmName}:$($f.R)" --zone=$Zone --project=$ProjectId --quiet
    if ($LASTEXITCODE -ne 0) {
        Write-Error "Upload failed: $($f.L)"
        exit 1
    }
}
Write-Host "   All files uploaded OK" -ForegroundColor Green
Write-Host ""

Write-Host "[2b/2] Running rebuild on VM (~4-6 min)..." -ForegroundColor Cyan
Write-Host ""

gcloud compute ssh $VmName --zone=$Zone --project=$ProjectId --quiet --command="chmod +x /tmp/rebuild-video-consultation.sh && sudo bash /tmp/rebuild-video-consultation.sh 2>&1"

if ($LASTEXITCODE -ne 0) {
    Write-Host ""
    Write-Host "! Rebuild exited non-zero. Check logs on VM:" -ForegroundColor Yellow
    Write-Host "    gcloud compute ssh $VmName --zone=$Zone --project=$ProjectId --command='sudo docker logs healthcare-provider-service-1'" -ForegroundColor Yellow
    exit 1
}

Write-Host ""
Write-Host "====================================================" -ForegroundColor Green
Write-Host "  [OK] Deploy complete!                            " -ForegroundColor Green
Write-Host "  /appointments  -> Book Video Consultation        " -ForegroundColor Green
Write-Host "  /video-call    -> WebRTC video room              " -ForegroundColor Green
Write-Host "  AI Chatbot     -> Floating widget (Who is online?)" -ForegroundColor Green
Write-Host "====================================================" -ForegroundColor Green