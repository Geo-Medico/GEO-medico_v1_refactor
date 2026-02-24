# Healthcare Platform - Microservices Architecture

A comprehensive healthcare platform built with microservices architecture, designed for GCP but runs anywhere.

## 🚀 Quick Start (3 Steps)

### No Docker? No Problem!

```powershell
# Step 1: Create .env file
.\start-dev.ps1

# Step 2: Edit .env with your database URL, then install
.\start-dev.ps1 -InstallDeps

# Step 3: Start all services
.\start-dev.ps1
```

**Open browser:** http://localhost:3000

👉 **Detailed Guide:** See [QUICKSTART.md](QUICKSTART.md) for complete setup instructions

---

## Architecture Overview

- **User Service**: Authentication and user management
- **Provider Service**: Hospitals, doctors, labs, and pharmacies management
- **Appointment Service**: Scheduling and appointment management  
- **Medical Records Service**: Patient medical records and documents
- **Consent Service**: Patient consent management for data sharing
- **Billing & Subscription Service**: Billing, payments, and subscriptions
- **Analytics & Usage Service**: Usage tracking and analytics
- **API Gateway**: Request routing and load balancing
- **Frontend**: React-based web application

## Tech Stack

- **Backend**: Node.js 20, Express.js
- **Frontend**: React 18, Vite, Material-UI
- **Database**: PostgreSQL 15
- **Authentication**: JWT
- **Message Queue**: Google Pub/Sub
- **Storage**: Google Cloud Storage
- **Analytics**: BigQuery
- **Container**: Docker (optional)
- **Orchestration**: Kubernetes/GKE

## Project Structure

```
.
├── services/               # 7 Microservices
│   ├── user-service/       # Port 3001
│   ├── provider-service/   # Port 3002
│   ├── appointment-service/# Port 3003
│   ├── medical-records-service/ # Port 3004
│   ├── consent-service/    # Port 3005
│   ├── billing-service/    # Port 3006
│   └── analytics-service/  # Port 3007
├── api-gateway/            # Port 8080
├── frontend/               # Port 3000
├── k8s/                    # Kubernetes manifests
├── scripts/                # Build & deployment scripts
├── start-dev.ps1          # Start all services
├── stop-dev.ps1           # Stop all services
├── init-db.sql            # Database schema
└── docker-compose.yml     # Docker setup (optional)
```

## Getting Started

### Prerequisites

✅ **Node.js 20** (Already installed)
✅ **PostgreSQL Database** (Cloud or local)
❌ **Docker** (Optional - not required)

### Setup Options

#### Option 1: Without Docker (Recommended for Windows)

**See [QUICKSTART.md](QUICKSTART.md)** for detailed instructions.

**Summary:**
1. Get a free PostgreSQL database (Supabase, Railway, or ElephantSQL)
2. Run `.\start-dev.ps1` to create `.env` file
3. Edit `.env` with your database connection string
4. Run `.\start-dev.ps1 -InstallDeps`
5. Run `.\start-dev.ps1`
6. Open http://localhost:3000

#### Option 2: With Docker (If Docker is installed)

```bash
docker compose up
```

Access at http://localhost:3000

## 📚 Documentation

- **[QUICKSTART.md](QUICKSTART.md)** - 3-step quick start guide (no Docker)
- **[LOCAL_DEV_SETUP.md](LOCAL_DEV_SETUP.md)** - Detailed local development guide
- **[SETUP_GUIDE.md](SETUP_GUIDE.md)** - Comprehensive setup & deployment guide
- **[PROJECT_OVERVIEW.md](PROJECT_OVERVIEW.md)** - Architecture & features overview

## 🛠️ Common Commands

```powershell
# Development
.\start-dev.ps1              # Start all services
.\start-dev.ps1 -InstallDeps # Install dependencies
.\stop-dev.ps1               # Stop all services

# Docker (if installed)
docker compose up            # Start with Docker
docker compose down          # Stop Docker containers

# Kubernetes
kubectl apply -f k8s/        # Deploy to Kubernetes
```

## 📊 Services & Ports

| Service | Port | Health Check |
|---------|------|--------------|
| Frontend | 3000 | http://localhost:3000 |
| API Gateway | 8080 | http://localhost:8080/health |
| User Service | 3001 | http://localhost:3001/health |
| Provider Service | 3002 | http://localhost:3002/health |
| Appointment Service | 3003 | http://localhost:3003/health |
| Medical Records | 3004 | http://localhost:3004/health |
| Consent Service | 3005 | http://localhost:3005/health |
| Billing Service | 3006 | http://localhost:3006/health |
| Analytics Service | 3007 | http://localhost:3007/health |

## 🔒 Security Features

- JWT-based authentication
- Role-based access control (RBAC)
- Password hashing with bcrypt
- Rate limiting on API Gateway
- CORS configuration
- Input validation
- SQL injection prevention

## 📈 Scalability

- Horizontal Pod Autoscaling (HPA)
- Load balancing at multiple levels
- Stateless service design
- Event-driven architecture
- Database connection pooling
- Microservices isolation

## 🚀 Deployment Options

### Local Development (No Docker)
```powershell
.\start-dev.ps1
```

### Docker Compose
```bash
docker compose up
```

### Kubernetes/GKE
```bash
# Build images
.\scripts\build-and-push.ps1

# Deploy
kubectl apply -f k8s/
```

## 🧪 Testing

Once running, test the application:

1. Open http://localhost:3000
2. Click "Register" to create an account
3. Login with your credentials
4. Explore:
   - **Dashboard** - Overview cards
   - **Providers** - Search healthcare providers
   - **Appointments** - Schedule appointments
   - **Medical Records** - View records
   - **Billing** - Manage subscriptions

## 🔧 Troubleshooting

**Services won't start?**
- Check `.env` file has correct database credentials
- Verify PostgreSQL is running
- See [QUICKSTART.md](QUICKSTART.md#troubleshooting)

**Port already in use?**
```powershell
netstat -ano | findstr :3000
taskkill /PID <PID> /F
```

**Database connection error?**
- Verify DATABASE_URL in `.env`
- Test with: `psql "your-connection-string"`

## 🌟 Features

✅ User registration & authentication
✅ Provider search with geolocation
✅ Appointment scheduling
✅ Medical records management
✅ Consent tracking (HIPAA compliant)
✅ Subscription & billing
✅ Analytics & event tracking
✅ Real-time event streaming
✅ File upload support
✅ Role-based access control

## 🤝 Contributing

This is a production-ready template. Feel free to:
- Fork and customize
- Add more services
- Extend existing features
- Implement additional GCP services

## 📄 License

MIT - Free for personal and commercial use

## 💡 Need Help?

- Check the [QUICKSTART.md](QUICKSTART.md) for immediate help
- See [LOCAL_DEV_SETUP.md](LOCAL_DEV_SETUP.md) for detailed setup
- All services have `/health` endpoints for diagnostics
- View logs with: `Get-Job | Receive-Job`

---

**Built with ❤️ for scalable healthcare solutions**
