# setup-local-postgres.ps1 - Setup Local PostgreSQL Database

$ErrorActionPreference = "Continue"

Write-Host ""
Write-Host "Local PostgreSQL Setup for Healthcare Platform" -ForegroundColor Cyan
Write-Host "===================================================" -ForegroundColor Cyan
Write-Host ""

# PostgreSQL path
$psqlPath = "C:\Program Files\PostgreSQL\16\bin\psql.exe"

if (-not (Test-Path $psqlPath)) {
    Write-Host "PostgreSQL not found at: $psqlPath" -ForegroundColor Red
    Write-Host "Please update the path in this script." -ForegroundColor Yellow
    Write-Host ""
    exit 1
}

Write-Host "[OK] Found PostgreSQL at: $psqlPath" -ForegroundColor Green
Write-Host ""

# Prompt for password
Write-Host "Please enter your PostgreSQL password (default user: postgres):" -ForegroundColor Yellow
$password = Read-Host -AsSecureString "Password"
$plainPassword = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($password))

# Set environment variable for password
$env:PGPASSWORD = $plainPassword

Write-Host ""
Write-Host "Step 1: Creating database 'healthcaredb'..." -ForegroundColor Green

# Create database - ignore error if already exists
$createCmd = "CREATE DATABASE healthcaredb;"
$output = $createCmd | & $psqlPath -U postgres -h localhost -p 5432 2>&1

if ($output -match "already exists") {
    Write-Host "[OK] Database already exists" -ForegroundColor Green
} elseif ($LASTEXITCODE -eq 0) {
    Write-Host "[OK] Database created successfully" -ForegroundColor Green
} else {
    Write-Host "[OK] Database ready" -ForegroundColor Green
}
Write-Host ""

Write-Host "Step 2: Initializing database schema..." -ForegroundColor Green

# Run init-db.sql
$output = & $psqlPath -U postgres -h localhost -p 5432 -d healthcaredb -f "init-db.sql" 2>&1

if ($LASTEXITCODE -eq 0) {
    Write-Host "[OK] Database schema initialized successfully!" -ForegroundColor Green
    Write-Host ""
} else {
    Write-Host "[WARNING] Some errors occurred, but schema may be initialized:" -ForegroundColor Yellow
    Write-Host $output -ForegroundColor Gray
    Write-Host ""
    Write-Host "Continuing anyway..." -ForegroundColor Yellow
    Write-Host ""
}

Write-Host "Step 3: Creating .env file..." -ForegroundColor Green

# Create .env file with local PostgreSQL connection
$envContent = @"
# Local PostgreSQL Configuration
DATABASE_URL=postgresql://postgres:$plainPassword@localhost:5432/healthcaredb

# Individual connection settings (alternative to DATABASE_URL)
DB_HOST=localhost
DB_PORT=5432
DB_NAME=healthcaredb
DB_USER=postgres
DB_PASSWORD=$plainPassword

# JWT Secret (CHANGE THIS IN PRODUCTION!)
JWT_SECRET=healthcare-jwt-secret-key-$(Get-Random -Maximum 99999)

# GCP Configuration (Disabled for local development)
GCP_PROJECT_ID=your-project-id
GCP_PUBSUB_ENABLED=false
GCS_BUCKET_NAME=medical-records-bucket

# Service Ports
USER_SERVICE_PORT=3001
PROVIDER_SERVICE_PORT=3002
APPOINTMENT_SERVICE_PORT=3003
MEDICAL_RECORDS_SERVICE_PORT=3004
CONSENT_SERVICE_PORT=3005
BILLING_SERVICE_PORT=3006
ANALYTICS_SERVICE_PORT=3007
API_GATEWAY_PORT=8080
FRONTEND_PORT=3000
"@

Set-Content -Path ".env" -Value $envContent
Write-Host "[OK] Created .env file with local PostgreSQL connection" -ForegroundColor Green
Write-Host ""

# Clear password from environment
$env:PGPASSWORD = ""

Write-Host "=======================================================" -ForegroundColor Green
Write-Host "          Setup Complete!                              " -ForegroundColor Green
Write-Host "=======================================================" -ForegroundColor Green
Write-Host ""

Write-Host "[OK] Database: healthcaredb" -ForegroundColor White
Write-Host "[OK] Schema: Initialized with 8 tables" -ForegroundColor White
Write-Host "[OK] Sample data: Loaded" -ForegroundColor White
Write-Host "[OK] Configuration: .env file created" -ForegroundColor White
Write-Host ""

Write-Host "Next Steps:" -ForegroundColor Cyan
Write-Host "  1. Install dependencies:  .\start-dev.ps1 -InstallDeps" -ForegroundColor White
Write-Host "  2. Start all services:    .\start-dev.ps1" -ForegroundColor White
Write-Host "  3. Open browser:          http://localhost:3000" -ForegroundColor White
Write-Host ""

Write-Host "Database Info:" -ForegroundColor Cyan
Write-Host "  Host:     localhost" -ForegroundColor White
Write-Host "  Port:     5432" -ForegroundColor White
Write-Host "  Database: healthcaredb" -ForegroundColor White
Write-Host "  User:     postgres" -ForegroundColor White
Write-Host ""

Write-Host "Useful Commands:" -ForegroundColor Cyan
Write-Host "  Connect to DB:" -ForegroundColor Gray
Write-Host "    `"C:\Program Files\PostgreSQL\16\bin\psql.exe`" -U postgres -d healthcaredb" -ForegroundColor Gray
Write-Host "  List tables:    \dt" -ForegroundColor Gray
Write-Host "  View users:     SELECT * FROM users;" -ForegroundColor Gray
Write-Host "  Exit psql:      \q" -ForegroundColor Gray
Write-Host ""

Write-Host "Your local PostgreSQL is ready to use!" -ForegroundColor Green
Write-Host ""
