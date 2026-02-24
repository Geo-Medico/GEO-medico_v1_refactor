# stop-dev.ps1 - Stop all running development services

Write-Host "`n🛑 Stopping Healthcare Platform services..." -ForegroundColor Yellow

$jobs = Get-Job

if ($jobs.Count -eq 0) {
    Write-Host "No running services found." -ForegroundColor Gray
    exit 0
}

Write-Host "Found $($jobs.Count) running service(s):`n" -ForegroundColor Gray

foreach ($job in $jobs) {
    Write-Host "  → Stopping $($job.Name)..." -ForegroundColor Gray
    Stop-Job -Job $job -ErrorAction SilentlyContinue
    Remove-Job -Job $job -Force -ErrorAction SilentlyContinue
}

Write-Host "`n✅ All services stopped successfully!" -ForegroundColor Green
Write-Host "To start again, run: .\start-dev.ps1`n" -ForegroundColor Cyan
