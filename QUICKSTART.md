# Quick Start Guide (No Docker Required)

## ⚡ 3-Step Quick Start

### 1️⃣ Get a Free Database

Sign up for a **free PostgreSQL database**:
- **Supabase** (Recommended): https://supabase.com
- **Railway**: https://railway.app
- **ElephantSQL**: https://www.elephantsql.com

Copy your connection string (looks like: `postgresql://user:pass@host:5432/dbname`)

### 2️⃣ Install & Setup

```powershell
# Run this script - it will create a .env file for you
.\start-dev.ps1

# Edit the .env file and paste your database connection string
# Then run:
.\start-dev.ps1 -InstallDeps
```

### 3️⃣ Start the App

```powershell
.\start-dev.ps1
```

**Open your browser:** http://localhost:3000

---

## 🎯 Detailed Instructions

### Prerequisites
✅ Node.js v20 (Already installed on your system)
✅ PostgreSQL database (cloud or local)

### Step-by-Step Setup

#### Option A: Using Cloud Database (Easiest!)

1. **Create a free database at Supabase:**
   - Go to https://supabase.com
   - Click "Start your project"
   - Create a new project
   - Copy the connection string from Settings → Database

2. **Configure the application:**
   ```powershell
   # This creates a .env file
   .\start-dev.ps1
   ```

3. **Edit `.env` file** and update the database connection:
   ```env
   DATABASE_URL=postgresql://your-connection-string-here
   JWT_SECRET=your-secret-key-12345
   GCP_PUBSUB_ENABLED=false
   ```

4. **Initialize database schema:**
   - In Supabase dashboard, go to SQL Editor
   - Copy contents of `init-db.sql`
   - Paste and run it

   OR if you have `psql` installed:
   ```powershell
   psql "your-connection-string" -f init-db.sql
   ```

5. **Install dependencies:**
   ```powershell
   .\start-dev.ps1 -InstallDeps
   ```

6. **Start all services:**
   ```powershell
   .\start-dev.ps1
   ```

7. **Open browser:** http://localhost:3000

#### Option B: Using Local PostgreSQL

1. **Download and install PostgreSQL:**
   https://www.postgresql.org/download/windows/

2. **Create a database:**
   ```powershell
   # Open pgAdmin or use command line
   psql -U postgres
   
   # In psql:
   CREATE DATABASE healthcaredb;
   \q
   ```

3. **Initialize schema:**
   ```powershell
   psql -U postgres -d healthcaredb -f init-db.sql
   ```

4. **Follow steps 2-7 from Option A above**

---

## 🛠️ Common Commands

```powershell
# First time setup
.\start-dev.ps1                    # Creates .env template
# Edit .env with your database credentials
.\start-dev.ps1 -InstallDeps       # Install all dependencies

# Start application
.\start-dev.ps1                    # Start all services

# Stop application
Ctrl+C                             # In the terminal
# OR
.\stop-dev.ps1                     # In a new terminal

# View logs
Get-Job | Receive-Job              # All services
Receive-Job -Name "User Service"   # Specific service

# Check service status
Get-Job
```

---

## 📊 What Gets Started

When you run `.\start-dev.ps1`, these services start:

| Service | Port | URL |
|---------|------|-----|
| Frontend | 3000 | http://localhost:3000 |
| API Gateway | 8080 | http://localhost:8080 |
| User Service | 3001 | http://localhost:3001 |
| Provider Service | 3002 | http://localhost:3002 |
| Appointment Service | 3003 | http://localhost:3003 |
| Medical Records | 3004 | http://localhost:3004 |
| Consent Service | 3005 | http://localhost:3005 |
| Billing Service | 3006 | http://localhost:3006 |
| Analytics Service | 3007 | http://localhost:3007 |

---

## 🧪 Test the Application

1. **Open browser:** http://localhost:3000
2. **Click "Register"** to create an account
3. **Login** with your credentials
4. **Explore:**
   - Dashboard - Overview of your health data
   - Providers - Search healthcare providers
   - Appointments - Schedule appointments
   - Medical Records - View your records
   - Billing - Manage subscriptions

---

## 🔧 Troubleshooting

### Port Already in Use
```powershell
# Find what's using the port
netstat -ano | findstr :3000

# Kill the process
taskkill /PID <PID> /F
```

### Database Connection Error
```
✓ Check .env file has correct DATABASE_URL
✓ Verify database is running (cloud or local)
✓ Test connection with psql
```

### "Dependencies not installed" Error
```powershell
# Install dependencies
.\start-dev.ps1 -InstallDeps

# OR manually for a specific service
cd services\user-service
npm install
cd ..\..
```

### Service Won't Start
```powershell
# Check logs
Get-Job | Receive-Job

# Common fixes:
# 1. Delete node_modules and reinstall
cd services\user-service
Remove-Item node_modules -Recurse -Force
npm install

# 2. Check if port is available
netstat -ano | findstr :3001
```

---

## 🎉 Success!

Once all services are running, you should see:

```
✅ All services started!

📊 Backend Services:
  ├─ User Service:        http://localhost:3001/health
  ├─ Provider Service:    http://localhost:3002/health
  ├─ Appointment Service: http://localhost:3003/health
  ├─ Medical Records:     http://localhost:3004/health
  ├─ Consent Service:     http://localhost:3005/health
  ├─ Billing Service:     http://localhost:3006/health
  └─ Analytics Service:   http://localhost:3007/health

🌐 Main Endpoints:
  ├─ API Gateway:         http://localhost:8080/api
  └─ Frontend App:        http://localhost:3000

🎯 Next Steps:
  1. Open http://localhost:3000 in your browser
  2. Register a new user account
  3. Login and explore the dashboard
```

---

## 📚 More Help

- **Full Setup Guide:** See [LOCAL_DEV_SETUP.md](LOCAL_DEV_SETUP.md)
- **API Documentation:** See [SETUP_GUIDE.md](SETUP_GUIDE.md)
- **Project Overview:** See [PROJECT_OVERVIEW.md](PROJECT_OVERVIEW.md)

---

## 🚀 Want to use Docker later?

If you install Docker Desktop, you can use:
```powershell
docker compose up
```

Download Docker Desktop: https://www.docker.com/products/docker-desktop

---

**Need Help?** All services include health check endpoints at `/health`
