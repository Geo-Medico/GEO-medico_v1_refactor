# Healthcare Platform - Complete Setup Guide

## 🏗️ Architecture Overview

This is a production-ready healthcare platform built with microservices architecture on GCP. The application includes:

### Microservices
- **User Service** (Port 3001): Authentication and user management
- **Provider Service** (Port 3002): Healthcare providers (hospitals, doctors, labs, pharmacies)
- **Appointment Service** (Port 3003): Appointment scheduling and management
- **Medical Records Service** (Port 3004): Patient medical records with Cloud Storage integration
- **Consent Service** (Port 3005): Patient consent management for data sharing
- **Billing Service** (Port 3006): Billing, payments, and subscriptions
- **Analytics Service** (Port 3007): Usage tracking and analytics with BigQuery

### Infrastructure
- **API Gateway** (Port 8080): Request routing and load balancing
- **Frontend** (Port 3000): React-based web application
- **PostgreSQL**: Primary database
- **GCP Services**: Cloud Storage, Pub/Sub, BigQuery

## 📋 Prerequisites

- Node.js 18+
- Docker & Docker Compose
- PostgreSQL (for local development)
- GCP Account with billing enabled (for production)
- kubectl and gcloud CLI (for Kubernetes deployment)

## 🚀 Quick Start - Local Development

### 1. Clone and Setup

```bash
cd geo_trial
```

### 2. Install Dependencies

```bash
# Install all service dependencies
cd services/user-service && npm install && cd ../..
cd services/provider-service && npm install && cd ../..
cd services/appointment-service && npm install && cd ../..
cd services/medical-records-service && npm install && cd ../..
cd services/consent-service && npm install && cd ../..
cd services/billing-service && npm install && cd ../..
cd services/analytics-service && npm install && cd ../..
cd api-gateway && npm install && cd ..
cd frontend && npm install && cd ..
```

### 3. Setup Environment Variables

Create `.env` files in each service directory based on `.env.example`:

```bash
# User Service
cd services/user-service
cp .env.example .env
# Edit .env with your configurations

# Repeat for other services...
```

### 4. Run with Docker Compose (Recommended)

```bash
# Start all services
docker-compose up

# Or run in detached mode
docker-compose up -d

# View logs
docker-compose logs -f

# Stop all services
docker-compose down
```

### 5. Run Services Individually (Alternative)

Open multiple terminal windows:

```bash
# Terminal 1 - PostgreSQL
# Make sure PostgreSQL is running on port 5432

# Terminal 2 - User Service
cd services/user-service
npm run dev

# Terminal 3 - Provider Service
cd services/provider-service
npm run dev

# Terminal 4 - Appointment Service
cd services/appointment-service
npm run dev

# Terminal 5 - Medical Records Service
cd services/medical-records-service
npm run dev

# Terminal 6 - Consent Service
cd services/consent-service
npm run dev

# Terminal 7 - Billing Service
cd services/billing-service
npm run dev

# Terminal 8 - Analytics Service
cd services/analytics-service
npm run dev

# Terminal 9 - API Gateway
cd api-gateway
npm run dev

# Terminal 10 - Frontend
cd frontend
npm start
```

### 6. Access the Application

- **Frontend**: http://localhost:3000
- **API Gateway**: http://localhost:8080
- **Health Checks**: 
  - http://localhost:8080/health (Gateway)
  - http://localhost:3001/health (User Service)
  - http://localhost:3002/health (Provider Service)
  - etc.

## 🧪 Testing the Application

### 1. Register a New User

```bash
curl -X POST http://localhost:8080/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "patient@example.com",
    "password": "SecurePass123",
    "firstName": "John",
    "lastName": "Doe",
    "role": "patient",
    "phone": "555-0123"
  }'
```

### 2. Login

```bash
curl -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "patient@example.com",
    "password": "SecurePass123"
  }'
```

Save the returned token for subsequent requests.

### 3. Get Providers

```bash
curl -X GET http://localhost:8080/api/providers \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### 4. Create an Appointment

```bash
curl -X POST http://localhost:8080/api/appointments \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "patientId": 1,
    "providerId": 1,
    "appointmentDate": "2024-12-31T10:00:00Z",
    "type": "consultation",
    "reason": "Annual checkup"
  }'
```

## ☁️ GCP/GKE Deployment

### 1. Setup GCP Project

```bash
# Set your project
gcloud config set project YOUR_PROJECT_ID

# Enable required APIs
gcloud services enable container.googleapis.com
gcloud services enable cloudbuild.googleapis.com
gcloud services enable storage-api.googleapis.com
gcloud services enable pubsub.googleapis.com
gcloud services enable bigquery.googleapis.com
```

### 2. Create GKE Cluster

```bash
gcloud container clusters create healthcare-cluster \
  --zone us-central1-a \
  --num-nodes 3 \
  --machine-type n1-standard-2 \
  --enable-autoscaling \
  --min-nodes 3 \
  --max-nodes 10
```

### 3. Build and Push Docker Images

```bash
# Configure Docker to use gcloud as credential helper
gcloud auth configure-docker

# Build and push all images
./scripts/build-and-push.sh YOUR_PROJECT_ID
```

### 4. Deploy to Kubernetes

```bash
# Update manifests with your project ID
sed -i 's/PROJECT_ID/YOUR_PROJECT_ID/g' k8s/*.yaml

# Apply manifests
kubectl apply -f k8s/
```

### 5. Monitor Deployment

```bash
# Check pods
kubectl get pods -n healthcare

# Check services
kubectl get services -n healthcare

# View logs
kubectl logs -f deployment/api-gateway -n healthcare
```

## 🔧 Configuration

### Database Configuration

For production, use Cloud SQL:

```bash
# Create Cloud SQL instance
gcloud sql instances create healthcare-db \
  --database-version=POSTGRES_15 \
  --tier=db-f1-micro \
  --region=us-central1
```

### Cloud Storage Setup

```bash
# Create bucket for medical records
gsutil mb -l us-central1 gs://YOUR_PROJECT_ID-healthcare-records
```

### Pub/Sub Setup

```bash
# Create topics
gcloud pubsub topics create auth-events
gcloud pubsub topics create provider-events
gcloud pubsub topics create appointment-events
gcloud pubsub topics create data-access-logs
gcloud pubsub topics create consent-events
gcloud pubsub topics create billing-events

# Create subscriptions for analytics
gcloud pubsub subscriptions create auth-events-analytics --topic=auth-events
gcloud pubsub subscriptions create provider-events-analytics --topic=provider-events
# ... repeat for other topics
```

### BigQuery Setup

```bash
# Create dataset
bq mk --dataset YOUR_PROJECT_ID:healthcare_analytics

# Create events table
bq mk --table YOUR_PROJECT_ID:healthcare_analytics.events \
  event_type:STRING,event_source:STRING,user_id:INTEGER,metadata:STRING,timestamp:TIMESTAMP
```

## 📊 Monitoring and Debugging

### View Logs

```bash
# Docker Compose
docker-compose logs -f [service-name]

# Kubernetes
kubectl logs -f deployment/[service-name] -n healthcare
```

### Database Access

```bash
# Docker Compose
docker-compose exec postgres psql -U healthcare -d healthcare

# Kubernetes
kubectl exec -it postgres-0 -n healthcare -- psql -U healthcare -d healthcare
```

### Check Service Health

```bash
# All services have /health endpoints
curl http://localhost:8080/health
```

## 🔐 Security Best Practices

1. **Change default passwords** in production
2. **Use Google Secret Manager** for sensitive data
3. **Enable SSL/TLS** for all endpoints
4. **Implement rate limiting** (configured in API Gateway)
5. **Set up CORS** properly for your domain
6. **Regular security audits** and dependency updates
7. **Enable Cloud Armor** for DDoS protection

## 📈 Scaling

### Horizontal Scaling

```bash
# Kubernetes (HPA configured automatically)
kubectl scale deployment user-service --replicas=5 -n healthcare

# Docker Compose
docker-compose up --scale user-service=3
```

### Vertical Scaling

Adjust resource limits in `k8s/*-service.yaml` files.

## 🐛 Troubleshooting

### Common Issues

1. **Port already in use**
   ```bash
   # Find process using port
   lsof -i :3001
   # Kill process
   kill -9 PID
   ```

2. **Database connection failed**
   - Check PostgreSQL is running
   - Verify connection credentials
   - Check network connectivity

3. **Docker build fails**
   ```bash
   # Clear Docker cache
   docker system prune -a
   ```

4. **Kubernetes pods not starting**
   ```bash
   # Describe pod to see events
   kubectl describe pod POD_NAME -n healthcare
   ```

## 📚 API Documentation

### Authentication Endpoints
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login

### User Endpoints
- `GET /api/users` - List users (admin only)
- `GET /api/users/:id` - Get user by ID
- `PUT /api/users/:id` - Update user
- `DELETE /api/users/:id` - Delete user (admin only)

### Provider Endpoints
- `GET /api/providers` - List providers
- `GET /api/providers/nearby` - Search nearby providers
- `GET /api/providers/:id` - Get provider by ID
- `POST /api/providers` - Create provider
- `PUT /api/providers/:id` - Update provider

### Appointment Endpoints
- `GET /api/appointments` - List appointments
- `GET /api/appointments/:id` - Get appointment
- `POST /api/appointments` - Create appointment
- `PUT /api/appointments/:id` - Update appointment
- `POST /api/appointments/:id/cancel` - Cancel appointment

### Medical Records Endpoints
- `GET /api/records` - List records
- `GET /api/records/:id` - Get record
- `POST /api/records` - Create record (with file upload)
- `PUT /api/records/:id` - Update record
- `DELETE /api/records/:id` - Delete record

### Consent Endpoints
- `GET /api/consents` - List consents
- `GET /api/consents/:id` - Get consent
- `GET /api/consents/check/:patientId/:providerId/:type` - Check consent
- `POST /api/consents` - Grant consent
- `POST /api/consents/:id/revoke` - Revoke consent

### Billing Endpoints
- `GET /api/subscriptions` - List subscriptions
- `POST /api/subscriptions` - Create subscription
- `POST /api/subscriptions/:id/cancel` - Cancel subscription
- `GET /api/billing/transactions` - List transactions
- `POST /api/billing/transactions` - Create transaction

### Analytics Endpoints
- `GET /api/analytics/stats` - Get event statistics
- `GET /api/analytics/user-activity` - Get user activity
- `GET /api/analytics/events/:type` - Get events by type
- `POST /api/analytics/track` - Track custom event

## 📝 License

MIT

## 🤝 Contributing

Contributions are welcome! Please read the contributing guidelines first.

## 📧 Support

For issues and questions, please open a GitHub issue.
