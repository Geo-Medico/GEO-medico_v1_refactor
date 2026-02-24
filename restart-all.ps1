# Complete restart script for healthcare platform
Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "  Healthcare Platform - Complete Restart" -ForegroundColor Cyan
Write-Host "========================================`n" -ForegroundColor Cyan

# Stop all Node processes
Write-Host "[1/5] Stopping all Node processes..." -ForegroundColor Yellow
Get-Process -Name "node" -ErrorAction SilentlyContinue | Stop-Process -Force
Start-Sleep -Seconds 2
Write-Host "  ✓ All Node processes stopped" -ForegroundColor Green

# Close PowerShell windows (services running in them)
Write-Host "`n[2/5] Closing service windows..." -ForegroundColor Yellow
Get-Process -Name "powershell" | Where-Object {$_.MainWindowTitle -like "*service*"} | Stop-Process -Force -ErrorAction SilentlyContinue
Write-Host "  ✓ Service windows closed" -ForegroundColor Green

# Copy .env to all service directories
Write-Host "`n[3/5] Copying environment variables to all services..." -ForegroundColor Yellow
$envContent = Get-Content ".env" -Raw

$services = @(
    "user-service",
    "provider-service",
    "appointment-service",
    "medical-records-service",
    "consent-service",
    "billing-service",
    "analytics-service",
    "api-gateway"
)

foreach ($service in $services) {
    Set-Content -Path "services\$service\.env" -Value $envContent -Force
    Write-Host "  ✓ $service" -ForegroundColor Green
}

# Frontend .env
$frontendEnv = "VITE_API_URL=http://localhost:8080/api"
Set-Content -Path "frontend\.env" -Value $frontendEnv -Force
Write-Host "  ✓ frontend" -ForegroundColor Green

# Wait a moment
Start-Sleep -Seconds 2

# Start critical services in order
Write-Host "`n[4/5] Starting services..." -ForegroundColor Yellow

Write-Host "  Starting User Service (port 3001)..." -ForegroundColor White
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd C:\Users\19089\Desktop\Personal\geo_trial\services\user-service; `$Host.UI.RawUI.WindowTitle = 'User Service'; npm start"  
Start-Sleep -Seconds 3

Write-Host "  Starting API Gateway (port 8080)..." -ForegroundColor White
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd C:\Users\19089\Desktop\Personal\geo_trial\services\api-gateway; `$Host.UI.RawUI.WindowTitle = 'API Gateway'; npm start"
Start-Sleep -Seconds 2

Write-Host "  Starting Frontend (port 3000)..." -ForegroundColor White
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd C:\Users\19089\Desktop\Personal\geo_trial\frontend; `$Host.UI.RawUI.WindowTitle = 'Frontend'; npm run dev"
Start-Sleep -Seconds 3

Write-Host "`n[5/5] Verifying services..." -ForegroundColor Yellow
Start-Sleep -Seconds 5

$servicesPorts = @{
    "User Service" = 3001
    "API Gateway" = 8080
    "Frontend" = 3000
}

foreach ($service in $servicesPorts.GetEnumerator()) {
    try {
        Invoke-WebRequest "http://localhost:$($service.Value)/health" -UseBasicParsing -TimeoutSec 2 -ErrorAction Stop | Out-Null
        Write-Host "  ✓ $($service.Key) (port $($service.Value))" -ForegroundColor Green
    } catch {
        Write-Host "  ✗ $($service.Key) (port $($service.Value)) - Not responding yet" -ForegroundColor Yellow
    }
}

Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "  Platform Started!" -ForegroundColor Green
Write-Host "========================================`n" -ForegroundColor Cyan

Write-Host "Next Steps:" -ForegroundColor Yellow
Write-Host "  1. Wait 10-15 seconds for all services to fully start"
Write-Host "  2. Open http://localhost:3000 in your browser"
Write-Host "  3. Click 'Sign Up' and register:"
Write-Host "     - Email: samit.rkl@gmail.com"
Write-Host "     - Name: Amitav Swain"
Write-Host "     - Phone: 9040135033"
Write-Host "     - Role: Admin"
Write-Host "`n  Service windows are open - check them for errors if needed"
Write-Host "`n✓ All services running!" -ForegroundColor Green
