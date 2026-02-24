# Start Healthcare Platform Services in Separate Windows
# Each service will run in its own PowerShell window for easy monitoring

Write-Host "`n=====================================================" -ForegroundColor Cyan
Write-Host "  Healthcare Platform - Local Development Startup   " -ForegroundColor Cyan
Write-Host "====================================================`n" -ForegroundColor Cyan

# Copy .env to all services
Write-Host "Copying environment variables to all services..." -ForegroundColor Yellow
$envContent = Get-Content ".env" -Raw

$services = @(
    @{Name="user-service"; Port=3001},
    @{Name="provider-service"; Port=3002},
    @{Name="appointment-service"; Port=3003},
    @{Name="medical-records-service"; Port=3004},
    @{Name="consent-service"; Port=3005},
    @{Name="billing-service"; Port=3006},
    @{Name="analytics-service"; Port=3007}
)

# Copy .env to each service
foreach ($service in $services) {
    $servicePath = "services\$($service.Name)\.env"
    Set-Content -Path $servicePath -Value $envContent
    Write-Host "  Copied to $($service.Name)" -ForegroundColor Green
}

# API Gateway
Set-Content -Path "services\api-gateway\.env" -Value $envContent
Write-Host "  Copied to API Gateway" -ForegroundColor Green

# Frontend
$frontendEnv = "VITE_API_URL=http://localhost:8080/api"
Set-Content -Path "frontend\.env" -Value $frontendEnv
Write-Host "  Created Frontend .env`n" -ForegroundColor Green

Write-Host "Environment variables configured!`n" -ForegroundColor Green

# Start each backend service in a new window
Write-Host "Starting backend services in separate windows...`n" -ForegroundColor Yellow
foreach ($service in $services) {
    $serviceName = $service.Name
    Write-Host "  Starting $serviceName on port $($service.Port)..." -ForegroundColor Cyan
    
    $startCommand = "cd services\$serviceName; Write-Host 'Starting $serviceName...' -ForegroundColor Cyan; npm start; Write-Host '`n$serviceName stopped. Press any key to close...' -ForegroundColor Red; `$null = `$Host.UI.RawUI.ReadKey('NoEcho,IncludeKeyDown')"
    
    Start-Process powershell -ArgumentList "-NoExit", "-Command", $startCommand
    Start-Sleep -Milliseconds 500
}

# Start API Gateway
Write-Host "  Starting API Gateway on port 8080..." -ForegroundColor Cyan
$gatewayCommand = "cd services\api-gateway; Write-Host 'Starting API Gateway...' -ForegroundColor Cyan; npm start; Write-Host '`nAPI Gateway stopped. Press any key to close...' -ForegroundColor Red; `$null = `$Host.UI.RawUI.ReadKey('NoEcho,IncludeKeyDown')"
Start-Process powershell -ArgumentList "-NoExit", "-Command", $gatewayCommand
Start-Sleep -Milliseconds 500

# Start Frontend
Write-Host "  Starting Frontend on port 3000..." -ForegroundColor Cyan
$frontendCommand = "cd frontend; Write-Host 'Starting Frontend...' -ForegroundColor Cyan; npm run dev; Write-Host '`nFrontend stopped. Press any key to close...' -ForegroundColor Red; `$null = `$Host.UI.RawUI.ReadKey('NoEcho,IncludeKeyDown')"
Start-Process powershell -ArgumentList "-NoExit", "-Command", $frontendCommand

Write-Host "`n========================================================" -ForegroundColor Green
Write-Host "         Healthcare Platform - Starting..." -ForegroundColor Green
Write-Host "========================================================`n" -ForegroundColor Green

Write-Host "Services are starting in separate windows." -ForegroundColor White
Write-Host "Each service will have its own window for easy monitoring.`n" -ForegroundColor White

Write-Host "Expected Services:" -ForegroundColor Yellow
Write-Host "  Backend Services:" -ForegroundColor Cyan
foreach ($service in $services) {
    Write-Host "    - $($service.Name): http://localhost:$($service.Port)/health" -ForegroundColor White
}
Write-Host "`n  Main Endpoints:" -ForegroundColor Cyan
Write-Host "    - API Gateway:  http://localhost:8080/api" -ForegroundColor White
Write-Host "    - Frontend App: http://localhost:3000" -ForegroundColor White

Write-Host "`nNext Steps:" -ForegroundColor Yellow
Write-Host "  1. Wait 10-20 seconds for all services to start" -ForegroundColor White
Write-Host "  2. Open http://localhost:3000 in your browser" -ForegroundColor White
Write-Host "  3. Register a new user account" -ForegroundColor White
Write-Host "  4. Login and explore the dashboard" -ForegroundColor White

Write-Host "`nTo stop all services:" -ForegroundColor Yellow
Write-Host "  Close all the PowerShell windows" -ForegroundColor White
Write-Host "  Or run: Get-Process -Name 'node' | Stop-Process -Force" -ForegroundColor White

Write-Host "`n========================================================`n" -ForegroundColor Green
