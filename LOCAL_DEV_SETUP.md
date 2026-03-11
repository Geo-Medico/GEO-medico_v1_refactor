# Local Development Setup (Without Docker)

Since Docker is not installed, you can run the application directly using Node.js.

## ✅ Prerequisites Verified
- ✅ Node.js v20.18.0 installed
- ✅ npm 10.8.2 installed
- ❌ PostgreSQL not installed (see options below)

## 🎯 Quick Start Options

### Option 1: Use Cloud PostgreSQL (Recommended - Easiest)

Use a free cloud PostgreSQL database to get started immediately without installing PostgreSQL locally.

#### Free PostgreSQL Providers:
1. **Supabase** (https://supabase.com) - Free tier, easy setup
2. **ElephantSQL** (https://www.elephantsql.com) - Free 20MB
3. **Railway** (https://railway.app) - Free tier
4. **Neon** (https://neon.tech) - Free tier with generous limits

**After creating a database, you'll get a connection string like:**
```

> **Tip:** run `gcloud auth application-default login` once, note the path printed for your Application Default Credentials JSON, and set `GOOGLE_APPLICATION_CREDENTIALS` to that path so every Node process can mint access tokens for FHIR.
postgresql://username:password@hostname:5432/database_name
```

### Option 2: Install PostgreSQL Locally

**Download PostgreSQL for Windows:**
https://www.postgresql.org/download/windows/

After installation, create a database:
```powershell
# Connect to PostgreSQL
psql -U postgres

# Create database
CREATE DATABASE healthcaredb;
\q
```

## 🚀 Running the Application

### Step 1: Set Environment Variables

Create a `.env` file in the root directory:

```env
# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=healthcaredb
DB_USER=postgres
DB_PASSWORD=your_password

# OR use cloud database URL
# DATABASE_URL=postgresql://username:password@hostname:5432/database_name

# JWT Secret
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production

# GCP Configuration (Optional for now)
GCP_PROJECT_ID=your-project-id
GCP_PUBSUB_ENABLED=false
GCS_BUCKET_NAME=medical-records-bucket

# FHIR / Google Cloud Healthcare API
FHIR_PROJECT_ID=your-project-id
FHIR_REGION=us-east4
FHIR_DATASET=healthcare-platform
FHIR_STORE=prod-fhir
FHIR_BASE_URL=https://healthcare.googleapis.com/v1/projects/your-project-id/locations/us-east4/datasets/healthcare-platform/fhirStores/prod-fhir/fhir

# ADC JSON path emitted by `gcloud auth application-default login`
GOOGLE_APPLICATION_CREDENTIALS=C:\path\to\application_default_credentials.json
```

### Step 2: Create Environment Files for Each Service

I'll create a script to copy the .env file to each service directory.

### Step 3: Install Dependencies

Quick path (installs every backend, HL7 helper, sync worker, gateway, frontend):

```powershell
npm run setup:stack
```

Or run this manual PowerShell loop if you prefer:

```powershell
# Navigate to project root
cd c:\Users\19089\Desktop\Personal\geo_trial

# Install dependencies for all services
foreach ($service in @("user-service", "provider-service", "appointment-service", "medical-records-service", "consent-service", "billing-service", "analytics-service", "hl7-ingester", "fhir-sync-worker")) {
    Write-Host "Installing dependencies for $service..." -ForegroundColor Green
    cd "services\$service"
    npm install
    cd ..\..
}

# Install API Gateway dependencies
Write-Host "Installing dependencies for API Gateway..." -ForegroundColor Green
cd api-gateway
npm install
cd ..

# Install Frontend dependencies
Write-Host "Installing dependencies for Frontend..." -ForegroundColor Green
cd frontend
npm install
cd ..

Write-Host "All dependencies installed!" -ForegroundColor Green
```

### Step 4: Initialize Database Schema

After PostgreSQL is running, initialize the database:

```powershell
# Connect to PostgreSQL and run the schema
psql -U postgres -d healthcaredb -f init-db.sql
```

(I'll create the init-db.sql file with all table schemas)

### Step 5: Start All Services

You have two options:

#### Option A: Manual Start (Multiple Terminals)

**Terminal 1 - User Service:**
```powershell
cd services\user-service
npm run dev
```

**Terminal 2 - Provider Service:**
```powershell
cd services\provider-service
npm run dev
```

**Terminal 3 - Appointment Service:**
```powershell
cd services\appointment-service
npm run dev
```

**Terminal 4 - Medical Records Service:**
```powershell
cd services\medical-records-service
npm run dev
```

**Terminal 5 - Consent Service:**
```powershell
cd services\consent-service
npm run dev
```

**Terminal 6 - Billing Service:**
```powershell
cd services\billing-service
npm run dev
```

**Terminal 7 - Analytics Service:**
```powershell
cd services\analytics-service
npm run dev
```

**Terminal 8 - API Gateway:**
```powershell
cd api-gateway
npm run dev
```

**Terminal 9 - Frontend:**
```powershell
cd frontend
npm run dev
```

**Terminal 10 - HL7 Ingester:**
```powershell
cd services\hl7-ingester
npm run dev
```

**Terminal 11 - FHIR Sync Worker:**
```powershell
cd services\fhir-sync-worker
npm run dev
```

#### Option B: Use Automated Startup Script

I'll create a PowerShell script to start all services in background processes.

## 🔧 Automated Setup Script

Save this as `start-dev.ps1`:

```powershell
# start-dev.ps1
param(
    [switch]$InstallDeps,
    [switch]$InitDb
)

$ErrorActionPreference = "Continue"

Write-Host "🚀 Healthcare Platform - Local Development Startup" -ForegroundColor Cyan
Write-Host "=================================================" -ForegroundColor Cyan

# Check if .env exists
if (-not (Test-Path ".env")) {
    Write-Host "❌ .env file not found!" -ForegroundColor Red
    Write-Host "Please create a .env file with database configuration." -ForegroundColor Yellow
    Write-Host "See LOCAL_DEV_SETUP.md for details." -ForegroundColor Yellow
    exit 1
}

# Install dependencies if requested
if ($InstallDeps) {
    Write-Host "`n📦 Installing dependencies..." -ForegroundColor Green
    
    $services = @("user-service", "provider-service", "appointment-service", 
                  "medical-records-service", "consent-service", "billing-service", 
                  "analytics-service")
    
    foreach ($service in $services) {
        Write-Host "  → Installing $service..." -ForegroundColor Gray
        Push-Location "services\$service"
        npm install | Out-Null
        Pop-Location
    }
    
    Write-Host "  → Installing API Gateway..." -ForegroundColor Gray
    Push-Location "api-gateway"
    npm install | Out-Null
    Pop-Location
    
    Write-Host "  → Installing Frontend..." -ForegroundColor Gray
    Push-Location "frontend"
    npm install | Out-Null
    Pop-Location
    
    Write-Host "✅ Dependencies installed!" -ForegroundColor Green
}

# Copy .env to all service directories
Write-Host "`n📋 Copying environment variables..." -ForegroundColor Green
$services = @("user-service", "provider-service", "appointment-service", 
              "medical-records-service", "consent-service", "billing-service", 
              "analytics-service")

foreach ($service in $services) {
    Copy-Item ".env" "services\$service\.env" -Force
}
Copy-Item ".env" "api-gateway\.env" -Force

Write-Host "✅ Environment variables copied!" -ForegroundColor Green

# Start services
Write-Host "`n🚀 Starting services..." -ForegroundColor Green

$jobs = @()

# Start backend services
$serviceConfigs = @(
    @{Name="User Service"; Path="services\user-service"; Port=3001},
    @{Name="Provider Service"; Path="services\provider-service"; Port=3002},
    @{Name="Appointment Service"; Path="services\appointment-service"; Port=3003},
    @{Name="Medical Records Service"; Path="services\medical-records-service"; Port=3004},
    @{Name="Consent Service"; Path="services\consent-service"; Port=3005},
    @{Name="Billing Service"; Path="services\billing-service"; Port=3006},
    @{Name="Analytics Service"; Path="services\analytics-service"; Port=3007},
    @{Name="API Gateway"; Path="api-gateway"; Port=8080}
)

foreach ($config in $serviceConfigs) {
    Write-Host "  → Starting $($config.Name) on port $($config.Port)..." -ForegroundColor Gray
    
    $job = Start-Job -ScriptBlock {
        param($path)
        Set-Location $path
        npm run dev
    } -ArgumentList (Join-Path $PWD $config.Path)
    
    $jobs += @{Job=$job; Name=$config.Name}
    Start-Sleep -Milliseconds 500
}

# Start frontend
Write-Host "  → Starting Frontend on port 3000..." -ForegroundColor Gray
$frontendJob = Start-Job -ScriptBlock {
    Set-Location "frontend"
    npm run dev
} -WorkingDirectory $PWD

$jobs += @{Job=$frontendJob; Name="Frontend"}

Write-Host "`n✅ All services started!" -ForegroundColor Green
Write-Host "`n📊 Service Status:" -ForegroundColor Cyan
Write-Host "  User Service:           http://localhost:3001" -ForegroundColor White
Write-Host "  Provider Service:       http://localhost:3002" -ForegroundColor White
Write-Host "  Appointment Service:    http://localhost:3003" -ForegroundColor White
Write-Host "  Medical Records:        http://localhost:3004" -ForegroundColor White
Write-Host "  Consent Service:        http://localhost:3005" -ForegroundColor White
Write-Host "  Billing Service:        http://localhost:3006" -ForegroundColor White
Write-Host "  Analytics Service:      http://localhost:3007" -ForegroundColor White
Write-Host "  API Gateway:            http://localhost:8080" -ForegroundColor Yellow
Write-Host "  Frontend:               http://localhost:3000" -ForegroundColor Green

Write-Host "`n📝 Commands:" -ForegroundColor Cyan
Write-Host "  View logs:    Get-Job | Receive-Job" -ForegroundColor White
Write-Host "  Stop all:     Get-Job | Stop-Job; Get-Job | Remove-Job" -ForegroundColor White

Write-Host "`n🌐 Open your browser to: http://localhost:3000" -ForegroundColor Green
Write-Host "`nPress Ctrl+C to stop all services." -ForegroundColor Yellow

# Keep script running and show logs
try {
    while ($true) {
        Start-Sleep -Seconds 5
        foreach ($jobInfo in $jobs) {
            $output = Receive-Job -Job $jobInfo.Job 2>&1
            if ($output) {
                Write-Host "[$($jobInfo.Name)] $output" -ForegroundColor Gray
            }
        }
    }
} finally {
    Write-Host "`n🛑 Stopping all services..." -ForegroundColor Yellow
    Get-Job | Stop-Job
    Get-Job | Remove-Job
    Write-Host "✅ All services stopped." -ForegroundColor Green
}
```

### Usage:

**First time setup:**
```powershell
# Shortcut via npm script
npm run setup:stack

# Install dependencies
.\start-dev.ps1 -InstallDeps

# OR install manually
.\scripts\install-deps.ps1
```

**Start all services:**
```powershell
# Shortcut via npm script
npm run dev:stack

.\start-dev.ps1
```

**Stop all services:**
Press `Ctrl+C` or run:
```powershell
Get-Job | Stop-Job
Get-Job | Remove-Job
```

### Step 6: Verify FHIR connectivity

1. Ensure `GOOGLE_APPLICATION_CREDENTIALS` points to your ADC JSON and `FHIR_BASE_URL` matches the dataset (e.g., `https://healthcare.googleapis.com/v1/projects/<project>/locations/us-east4/datasets/healthcare-platform/fhirStores/prod-fhir/fhir`).
2. With any backend service running, hit its diagnostic endpoint:

```powershell
Invoke-RestMethod http://localhost:3001/fhir/metadata | Select-Object -Property fhirVersion, software
```

3. Repeat on other services (ports 3001-3007) if you want to double-check that every process can mint tokens.
4. HL7 ingester exposes `POST /ingest/hl7`; send an HL7 sample and verify the FHIR sync worker logs the mirrored resource.

## 🗄️ Database Schema

The database schema will be automatically created when you first run each service. Alternatively, you can create all tables manually by running the SQL schema file.

## 🧪 Testing the Application

1. **Open browser to:** http://localhost:3000
2. **Register a new user**
3. **Login and explore the dashboard**

## 🔍 Troubleshooting

### Port Already in Use
```powershell
# Find process using port (e.g., 3001)
netstat -ano | findstr :3001

# Kill process by PID
taskkill /PID <PID> /F
```

### Database Connection Issues
- Verify PostgreSQL is running
- Check credentials in .env file
- Test connection:
```powershell
psql -U postgres -d healthcaredb
```

### Module Not Found Errors
```powershell
# Reinstall dependencies
cd services\user-service
Remove-Item node_modules -Recurse -Force
npm install
```

## 📦 Installing Docker (Optional for Future)

If you want to use Docker in the future:

**Download Docker Desktop for Windows:**
https://www.docker.com/products/docker-desktop

After installation, you can use:
```powershell
docker compose up
```

## 🎯 Next Steps

1. Create `.env` file with database configuration
2. Install PostgreSQL or use cloud database
3. Run `.\start-dev.ps1 -InstallDeps` to install dependencies
4. Run `.\start-dev.ps1` to start all services
5. Open http://localhost:3000 in your browser

## 💡 Quick Start with Cloud Database (Fastest)

1. Create free database at https://supabase.com
2. Copy connection string
3. Create `.env`:
   ```env
   DATABASE_URL=your-connection-string-here
   JWT_SECRET=my-secret-key-12345
   GCP_PUBSUB_ENABLED=false
   ```
4. Run: `.\start-dev.ps1 -InstallDeps`
5. Access: http://localhost:3000

---

**Need help?** Check SETUP_GUIDE.md for more detailed instructions.
