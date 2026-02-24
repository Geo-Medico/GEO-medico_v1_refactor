# Initialize all service databases
Write-Host "Initializing all service databases..." -ForegroundColor Cyan

$services = @(
    "user-service",
    "provider-service",
    "appointment-service",
    "medical-records-service",
    "consent-service",
    "billing-service",
    "analytics-service"
)

# Copy .env to all services first
Write-Host "`nCopying environment variables..." -ForegroundColor Yellow
$envContent = Get-Content ".env" -Raw
foreach ($service in $services) {
    $servicePath = "services\$service\.env"
    Set-Content -Path $servicePath -Value $envContent
    Write-Host "  ✓ $service" -ForegroundColor Green
}

# Initialize each service database
Write-Host "`nInitializing databases..." -ForegroundColor Yellow
foreach ($service in $services) {
    Write-Host "`nInitializing $service..." -ForegroundColor Cyan
    
    # Create a simple initialization script
    $initScript = @"
require('dotenv').config();
const { initDatabase } = require('./src/config/database');

initDatabase()
  .then(() => {
    console.log('✓ $service database initialized');
    process.exit(0);
  })
  .catch((error) => {
    console.error('✗ $service database initialization failed:', error.message);
    process.exit(1);
  });
"@
    
    $scriptPath = "services\$service\init-db-temp.js"
    Set-Content -Path $scriptPath -Value $initScript
    
    # Run the initialization
    Push-Location "services\$service"
    $result = node init-db-temp.js 2>&1
    Write-Host $result
    Remove-Item init-db-temp.js -ErrorAction SilentlyContinue
    Pop-Location
}

Write-Host "`n✓ All databases initialized!" -ForegroundColor Green
Write-Host "You can now run .\start-dev.ps1 to start all services" -ForegroundColor Cyan
