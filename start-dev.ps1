# start-dev.ps1 - Local Development Startup Script
param(
    [switch]$InstallDeps,
    [switch]$SkipFrontend
)

$ErrorActionPreference = "Continue"

Write-Host ""
Write-Host "Healthcare Platform - Local Development Startup" -ForegroundColor Cyan
Write-Host "====================================================" -ForegroundColor Cyan
Write-Host ""

# Check if .env exists
if (-not (Test-Path ".env")) {
    Write-Host ".env file not found!" -ForegroundColor Red
    Write-Host ""
    Write-Host "Creating a template .env file..." -ForegroundColor Yellow
    
    $envContent = @"
# Database Configuration
DATABASE_URL=postgresql://postgres:password@localhost:5432/healthcaredb

# OR use individual settings
DB_HOST=localhost
DB_PORT=5432
DB_NAME=healthcaredb
DB_USER=postgres
DB_PASSWORD=your_password_here

# JWT Secret
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production-$(Get-Random)

# GCP Configuration (Optional - disable for local dev)
GCP_PROJECT_ID=your-project-id
GCP_PUBSUB_ENABLED=false
GCS_BUCKET_NAME=medical-records-bucket

# FHIR / Google Cloud Healthcare API
FHIR_PROJECT_ID=your-project-id
FHIR_REGION=us-east4
FHIR_DATASET=healthcare-platform
FHIR_STORE=prod-fhir
FHIR_BASE_URL=https://healthcare.googleapis.com/v1/projects/your-project-id/locations/us-east4/datasets/healthcare-platform/fhirStores/prod-fhir/fhir

# Local ADC JSON path for GoogleAuth (set after running `gcloud auth application-default login`)
GOOGLE_APPLICATION_CREDENTIALS=C:\path\to\application_default_credentials.json

# Voice Transcription Service
VOICE_SERVICE_URL=http://localhost:9000
VOICE_SERVICE_TIMEOUT_MS=45000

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
    Write-Host "Created .env file with default values." -ForegroundColor Green
    Write-Host ""
    Write-Host "IMPORTANT: Edit .env and update your database credentials!" -ForegroundColor Yellow
    Write-Host "Then run this script again." -ForegroundColor Yellow
    Write-Host ""
    
    # Open the .env file in default editor
    Invoke-Item ".env"
    exit 0
}

# Install dependencies if requested
if ($InstallDeps) {
    Write-Host ""
    Write-Host "Installing dependencies for all services..." -ForegroundColor Green
    
    $services = @("user-service", "provider-service", "appointment-service", 
                  "medical-records-service", "consent-service", "billing-service", 
                  "analytics-service", "hl7-ingester", "fhir-sync-worker")
    
    foreach ($service in $services) {
        Write-Host "  Installing $service..." -ForegroundColor Gray
        Push-Location "services\$service"
        npm install
        if ($LASTEXITCODE -ne 0) {
            Write-Host "    Failed to install $service" -ForegroundColor Red
        } else {
            Write-Host "    $service installed" -ForegroundColor Green
        }
        Pop-Location
    }
    
    Write-Host "  Installing API Gateway..." -ForegroundColor Gray
    Push-Location "api-gateway"
    npm install
    if ($LASTEXITCODE -ne 0) {
        Write-Host "    Failed to install API Gateway" -ForegroundColor Red
    } else {
        Write-Host "    API Gateway installed" -ForegroundColor Green
    }
    Pop-Location
    
    if (-not $SkipFrontend) {
        Write-Host "  Installing Frontend..." -ForegroundColor Gray
        Push-Location "frontend"
        npm install
        if ($LASTEXITCODE -ne 0) {
            Write-Host "    Failed to install Frontend" -ForegroundColor Red
        } else {
            Write-Host "    Frontend installed" -ForegroundColor Green
        }
        Pop-Location
    }
    
    Write-Host ""
    Write-Host "All dependencies installed!" -ForegroundColor Green
    Write-Host "Now run: .\start-dev.ps1 (without -InstallDeps)" -ForegroundColor Cyan
    Write-Host ""
    exit 0
}

# Copy .env to all service directories
Write-Host ""
Write-Host "Copying environment variables to all services..." -ForegroundColor Green
$services = @("user-service", "provider-service", "appointment-service", 
              "medical-records-service", "consent-service", "billing-service", 
              "analytics-service", "hl7-ingester", "fhir-sync-worker")

foreach ($service in $services) {
    $targetPath = "services\$service\.env"
    Copy-Item ".env" $targetPath -Force
    Write-Host "  Copied to $service" -ForegroundColor Gray
}
Copy-Item ".env" "api-gateway\.env" -Force
Write-Host "  Copied to API Gateway" -ForegroundColor Gray

if (-not $SkipFrontend) {
    # Create frontend .env with API URL
    $frontendEnv = @"
VITE_API_URL=http://localhost:8088/api
"@
    Set-Content -Path "frontend\.env" -Value $frontendEnv
    Write-Host "  Created Frontend .env" -ForegroundColor Gray
}

Write-Host ""
Write-Host "Environment variables configured!" -ForegroundColor Green

# Start services
Write-Host ""
Write-Host "Starting all services..." -ForegroundColor Green
Write-Host "(This may take 30-60 seconds for all services to start)" -ForegroundColor Yellow
Write-Host ""

$jobs = @()

# Start backend services in background
$serviceConfigs = @(
    @{Name="User Service"; Path="services\user-service"; Port=3001},
    @{Name="Provider Service"; Path="services\provider-service"; Port=3002},
    @{Name="Appointment Service"; Path="services\appointment-service"; Port=3003},
    @{Name="Medical Records"; Path="services\medical-records-service"; Port=3004},
    @{Name="Consent Service"; Path="services\consent-service"; Port=3005},
    @{Name="Billing Service"; Path="services\billing-service"; Port=3006},
    @{Name="Analytics Service"; Path="services\analytics-service"; Port=3007},
    @{Name="HL7 Ingester"; Path="services\hl7-ingester"; Port=3010},
    @{Name="FHIR Sync Worker"; Path="services\fhir-sync-worker"; Port=3011},
    @{Name="API Gateway"; Path="api-gateway"; Port=8080}
)

foreach ($config in $serviceConfigs) {
    $servicePath = Join-Path $PWD $config.Path
    Write-Host "  Starting $($config.Name) on port $($config.Port)..." -ForegroundColor Gray
    
    $job = Start-Job -Name $config.Name -ScriptBlock {
        param($path, $name)
        Set-Location $path
        
        # Check if node_modules exists
        if (-not (Test-Path "node_modules")) {
            Write-Warning "Dependencies not installed in $name. Run with -InstallDeps flag."
            exit 1
        }
        
        # Start the service
        npm run dev 2>&1
    } -ArgumentList $servicePath, $config.Name
    
    $jobs += @{Job=$job; Name=$config.Name; Port=$config.Port}
    Start-Sleep -Milliseconds 800
}

# Start frontend if not skipped
if (-not $SkipFrontend) {
    Write-Host "  Starting Frontend on port 3000..." -ForegroundColor Gray
    $frontendPath = Join-Path $PWD "frontend"
    $frontendJob = Start-Job -Name "Frontend" -ScriptBlock {
        param($path)
        Set-Location $path
        
        if (-not (Test-Path "node_modules")) {
            Write-Warning "Frontend dependencies not installed. Run with -InstallDeps flag."
            exit 1
        }
        
        npm run dev 2>&1
    } -ArgumentList $frontendPath
    
    $jobs += @{Job=$frontendJob; Name="Frontend"; Port=3000}
}

Write-Host ""
Write-Host "Waiting for services to start..." -ForegroundColor Yellow
Start-Sleep -Seconds 5

Write-Host ""
Write-Host "All services started!" -ForegroundColor Green
Write-Host ""
Write-Host "========================================================" -ForegroundColor Cyan
Write-Host "         Healthcare Platform - Running                  " -ForegroundColor Cyan
Write-Host "========================================================" -ForegroundColor Cyan

Write-Host ""
Write-Host "Backend Services:" -ForegroundColor Cyan
Write-Host "  User Service:        http://localhost:3001/health" -ForegroundColor White
Write-Host "  Provider Service:    http://localhost:3002/health" -ForegroundColor White
Write-Host "  Appointment Service: http://localhost:3003/health" -ForegroundColor White
Write-Host "  Medical Records:     http://localhost:3004/health" -ForegroundColor White
Write-Host "  Consent Service:     http://localhost:3005/health" -ForegroundColor White
Write-Host "  Billing Service:     http://localhost:3006/health" -ForegroundColor White
Write-Host "  Analytics Service:   http://localhost:3007/health" -ForegroundColor White
Write-Host "  HL7 Ingester:        http://localhost:3010/health" -ForegroundColor White
Write-Host "  FHIR Sync Worker:    http://localhost:3011/health" -ForegroundColor White

Write-Host ""
Write-Host "Main Endpoints:" -ForegroundColor Cyan
Write-Host "  API Gateway:         http://localhost:8080/api" -ForegroundColor Yellow
if (-not $SkipFrontend) {
    Write-Host "  Frontend App:        http://localhost:3000" -ForegroundColor Green
}

Write-Host ""
Write-Host "Management Commands:" -ForegroundColor Cyan
Write-Host "  View all logs:          Get-Job | Receive-Job" -ForegroundColor White
Write-Host "  View specific service:  Receive-Job -Name 'User Service'" -ForegroundColor White
Write-Host "  Check status:           Get-Job" -ForegroundColor White
Write-Host "  Stop all services:      Ctrl+C or run stop-dev.ps1" -ForegroundColor White

if (-not $SkipFrontend) {
    Write-Host ""
    Write-Host "Next Steps:" -ForegroundColor Green
    Write-Host "  1. Open http://localhost:3000 in your browser" -ForegroundColor White
    Write-Host "  2. Register a new user account" -ForegroundColor White
    Write-Host "  3. Login and explore the dashboard" -ForegroundColor White
}

Write-Host ""
Write-Host "Press Ctrl+C to stop all services" -ForegroundColor Yellow
Write-Host "========================================================" -ForegroundColor Cyan
Write-Host ""

# Monitor services and display logs
try {
    $logCount = 0
    while ($true) {
        Start-Sleep -Seconds 2
        
        # Check job status
        $runningJobs = (Get-Job -State Running).Count
        $failedJobs = Get-Job -State Failed
        
        if ($failedJobs) {
            Write-Host ""
            Write-Host "Some services failed:" -ForegroundColor Red
            foreach ($failedJob in $failedJobs) {
                Write-Host "  $($failedJob.Name)" -ForegroundColor Red
                $error = Receive-Job -Job $failedJob 2>&1 | Select-Object -Last 5
                Write-Host "  Error: $error" -ForegroundColor Gray
            }
        }
        
        # Display recent logs (limited to avoid spam)
        if ($logCount % 10 -eq 0) {  # Every 20 seconds
            foreach ($jobInfo in $jobs) {
                $recentOutput = Receive-Job -Job $jobInfo.Job 2>&1 | Select-Object -Last 2
                if ($recentOutput) {
                    foreach ($line in $recentOutput) {
                        if ($line -match "error|Error|ERROR|fail|Fail|FAIL") {
                            Write-Host "[$($jobInfo.Name)] $line" -ForegroundColor Red
                        } elseif ($line -match "warn|Warn|WARN") {
                            Write-Host "[$($jobInfo.Name)] $line" -ForegroundColor Yellow
                        } elseif ($line -match "success|Success|started|listening|ready") {
                            Write-Host "[$($jobInfo.Name)] $line" -ForegroundColor Green
                        }
                    }
                }
            }
        }
        $logCount++
    }
} catch {
    Write-Host ""
    Write-Host ""
    Write-Host "Interrupt received. Stopping all services..." -ForegroundColor Yellow
} finally {
    Write-Host ""
    Write-Host "Shutting down all services..." -ForegroundColor Yellow
    
    foreach ($jobInfo in $jobs) {
        Write-Host "  Stopping $($jobInfo.Name)..." -ForegroundColor Gray
        Stop-Job -Job $jobInfo.Job -ErrorAction SilentlyContinue
        Remove-Job -Job $jobInfo.Job -Force -ErrorAction SilentlyContinue
    }
    
    Write-Host ""
    Write-Host "All services stopped." -ForegroundColor Green
    Write-Host "To start again, run: .\start-dev.ps1" -ForegroundColor Cyan
    Write-Host ""
}
