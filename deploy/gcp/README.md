# GCP Deployment Guide — Healthcare Platform

This folder contains everything needed to deploy the full stack to a **single GCP Compute Engine VM** using Docker Compose. No Kubernetes, no GKE — simple, cost-effective, and easy to manage.

## Architecture on the VM

```
Internet
   │
   ▼
Nginx (port 80 / 443)
   ├─► /        → Frontend container  (port 3000, loopback only)
   └─► /api/*   → API Gateway         (port 8080, loopback only)
                       │
              ┌────────┴────────────────────────────────────┐
              │                                             │
          user-service   provider-service   appointment-service
          (3001)         (3002)             (3003)
          medical-records consent-service   billing-service
          (3004)          (3005)            (3006)
          analytics-service  voice-transcriber
          (3007)             (9100)
              │
          PostgreSQL (5432, internal only)
```

---

## Prerequisites (on your LOCAL machine)

- [Google Cloud SDK](https://cloud.google.com/sdk/docs/install) installed and authenticated:  
  `gcloud auth login`
- A GCP project with billing enabled
- Your repo pushed to GitHub (or any Git remote)

---

## Step-by-Step

### Step 1 — Create the VM  *(local machine)*

```bash
# Set your project ID
export GCP_PROJECT_ID=your-project-id

# Optional overrides
export VM_NAME=Geomedico-vm
export ZONE=us-east4-a             # Northern Virginia
export MACHINE_TYPE=e2-standard-8  # 8 vCPU / 32GB RAM

bash deploy/gcp/01-create-vm.sh
```

This creates a VM and prints the external IP. Note it down.

---

### Step 2 — SSH into the VM

```bash
gcloud compute ssh Geomedico-vm --zone=us-east4-a --project=your-project-id
```

---

### Step 3 — Bootstrap the VM  *(on the VM, as root)*

```bash
# Upload the script first (from your local machine):
gcloud compute scp deploy/gcp/02-setup-vm.sh Geomedico-vm:/tmp/ --zone=us-east4-a

# Then on the VM:
sudo bash /tmp/02-setup-vm.sh
```

This installs Docker, Nginx, Certbot, and creates the `deploy` user.

---

### Step 4 — Prepare the environment file  *(on the VM)*

```bash
sudo mkdir -p /opt/healthcare
sudo chown deploy:deploy /opt/healthcare
sudo su - deploy

# Create the env file from template
cp /tmp/.env.production.template /opt/healthcare/.env.production
nano /opt/healthcare/.env.production   # Fill in every value
```

**Required values to fill in:**

| Variable | Description |
|---|---|
| `POSTGRES_PASSWORD` | Strong random password |
| `JWT_SECRET` | 64+ character random string |
| `GCP_PROJECT_ID` | Your GCP project ID |
| `FHIR_BASE_URL` | Google Cloud Healthcare API FHIR store URL (optional) |
| `DOMAIN` | Your domain name (optional — can use raw IP) |

Upload the template from local:
```bash
gcloud compute scp deploy/gcp/.env.production.template Geomedico-vm:/tmp/ --zone=us-east4-a
```

---

### Step 5 — Run the deploy script  *(on the VM, as deploy user)*

```bash
# Upload deploy scripts
gcloud compute scp deploy/gcp/03-deploy.sh Geomedico-vm:/tmp/ --zone=us-east4-a

# On the VM as deploy user:
sudo su - deploy
export REPO_URL=https://github.com/YOUR_ORG/YOUR_REPO.git
export BRANCH=main
bash /tmp/03-deploy.sh
```

The script will:
1. Clone your repo to `/opt/healthcare`
2. Configure Nginx
3. Build all Docker images
4. Start all services
5. Run a health check

---

### Step 6 — Verify  *(local machine)*

```bash
# Replace with your VM's external IP
curl http://EXTERNAL_IP/health
# Expected: {"status":"UP","service":"api-gateway"}
```

Open in browser: `http://EXTERNAL_IP`

---

### Step 7 — SSL Certificate (optional, requires a domain)  *(on the VM)*

```bash
# Point your domain's A record to EXTERNAL_IP first, then:
bash /tmp/04-ssl.sh your-domain.com admin@your-domain.com
```

---

## Re-deploying (updates)

Every time you push new code:

```bash
# On the VM as deploy user:
cd /opt/healthcare
bash deploy/gcp/03-deploy.sh
```

It will pull latest code, rebuild changed images, and restart services with zero-downtime rolling update.

---

## Useful Commands (on the VM)

```bash
# Short alias — define once
alias dc="docker compose -f /opt/healthcare/docker-compose.yml -f /opt/healthcare/deploy/gcp/docker-compose.prod.yml --env-file /opt/healthcare/.env.production"

# View all service status
dc ps

# Follow logs for all services
dc logs -f

# Follow logs for one service
dc logs -f appointment-service

# Restart a single service
dc restart appointment-service

# Stop everything
dc down

# Start everything
dc up -d

# See resource usage
docker stats
```

---

## Costs (approximate)

| Resource | Machine | Monthly |
|---|---|---|
| VM | e2-standard-8 (8 vCPU, 32 GB) | ~$200 USD |
| VM | e2-standard-4 (4 vCPU, 16 GB) | ~$100 USD |
| Persistent disk | 50 GB SSD | ~$9 USD |
| Egress | depends on traffic | ~$0–20 USD |

Use `e2-standard-2` for staging/low traffic, `e2-standard-4` for production.

---

## Files in this folder

| File | Purpose |
|---|---|
| `01-create-vm.sh` | Creates the GCP VM (run locally) |
| `02-setup-vm.sh` | Installs Docker/Nginx on the VM (run on VM as root) |
| `03-deploy.sh` | Clones repo, builds images, starts services (run on VM as deploy) |
| `04-ssl.sh` | Provisions Let's Encrypt SSL certificate (optional) |
| `docker-compose.prod.yml` | Production overrides: `restart: always`, no exposed ports except gateway |
| `nginx.conf` | Nginx reverse proxy config |
| `.env.production.template` | Template for all environment variables |
