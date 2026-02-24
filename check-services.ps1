Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "  Healthcare Platform - Service Check" -ForegroundColor Cyan  
Write-Host "========================================`n" -ForegroundColor Cyan

# Check Node processes
$nodeCount = (Get-Process -Name "node" -ErrorAction SilentlyContinue | Measure-Object).Count
Write-Host "Node processes running: $nodeCount" -ForegroundColor $(if ($nodeCount -gt 0) { "Green" } else { "Red" })

Write-Host "`nChecking ports:`n" -ForegroundColor Yellow

# Port 3001 - User Service
$port3001 = netstat -ano | findstr ":3001" | findstr "LISTENING"
if ($port3001) {
    Write-Host "  ✓ Port 3001 (User Service): LISTENING" -ForegroundColor Green
} else {
    Write-Host "  ✗ Port 3001 (User Service): Not listening" -ForegroundColor Red
}

# Port 8080 - API Gateway  
$port8080 = netstat -ano | findstr ":8080" | findstr "LISTENING"
if ($port8080) {
    Write-Host "  ✓ Port 8080 (API Gateway): LISTENING" -ForegroundColor Green
} else {
    Write-Host "  ✗ Port 8080 (API Gateway): Not listening" -ForegroundColor Red
}

# Port 3000 - Frontend
$port3000 = netstat -ano | findstr ":3000" | findstr "LISTENING"
if ($port3000) {
    Write-Host "  ✓ Port 3000 (Frontend): LISTENING" -ForegroundColor Green
} else {
    Write-Host "  ✗ Port 3000 (Frontend): Not listening" -ForegroundColor Red
}

Write-Host "`n========================================`n" -ForegroundColor Cyan

if (-not $port3000) {
    Write-Host "Frontend is NOT running!" -ForegroundColor Red
    Write-Host "`nTo start frontend manually:" -ForegroundColor Yellow
    Write-Host "  cd frontend" -ForegroundColor White
    Write-Host "  npm run dev" -ForegroundColor White
    Write-Host "`n"
}

if (-not $port3001) {
    Write-Host "User Service is NOT running!" -ForegroundColor Red
    Write-Host "`nTo start User Service manually:" -ForegroundColor Yellow
    Write-Host "  cd services\user-service" -ForegroundColor White
    Write-Host "  npm start" -ForegroundColor White
    Write-Host "`n"
}

if (-not $port8080) {
    Write-Host "API Gateway is NOT running!" -ForegroundColor Red
    Write-Host "`nTo start API Gateway manually:" -ForegroundColor Yellow
    Write-Host "  cd services\api-gateway" -ForegroundColor White
    Write-Host "  npm start" -ForegroundColor White
    Write-Host "`n"
}
