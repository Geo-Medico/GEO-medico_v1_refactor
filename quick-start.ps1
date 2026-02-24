# Simple restart script
Write-Host "Stopping all Node processes..." -ForegroundColor Yellow
Get-Process -Name "node" -ErrorAction SilentlyContinue | Stop-Process -Force
Start-Sleep -Seconds 2

Write-Host "Copying .env files..." -ForegroundColor Yellow
$envContent = Get-Content ".env" -Raw
Set-Content -Path "services\user-service\.env" -Value $envContent
Set-Content -Path "services\api-gateway\.env" -Value $envContent
Set-Content -Path "frontend\.env" -Value "VITE_API_URL=http://localhost:8080/api"

Write-Host "Starting services..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd C:\Users\19089\Desktop\Personal\geo_trial\services\user-service; npm start"  
Start-Sleep -Seconds 4

Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd C:\Users\19089\Desktop\Personal\geo_trial\services\api-gateway; npm start"
Start-Sleep -Seconds 3

Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd C:\Users\19089\Desktop\Personal\geo_trial\frontend; npm run dev"

Write-Host "`n✓ Services starting in separate windows!" -ForegroundColor Green
Write-Host "Wait 10 seconds then open http://localhost:3000" -ForegroundColor Cyan
