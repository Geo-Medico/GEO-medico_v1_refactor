# Geo Med v2 - Deployment Guide

This guide covers what the project is, what services it has, and step-by-step instructions to run locally or deploy to common clouds (GCP, AWS, Hostinger via Docker/VPS). Keep secrets out of git; use environment variables or secret managers.

## What this project is
- Multi-service healthcare platform with API gateway and React frontend.
- Services: user, provider, appointment, medical-records (with prescriptions), consent, billing, analytics, **virtual care & home based care**.
- Data: PostgreSQL (primary), optional MongoDB for medical-records sync; GCP Pub/Sub/BQ configs present but optional for local/dev.
- Frontend: Vite + React (port 3088 by default in this repo).
- Gateway: Express proxy (port 8088 by default).

## Modules and responsibilities
- User Service (3001): auth/login/register, user profiles, JWT issuance/validation.
- Provider Service (3002): provider directory, specialties, contact/location data.
- Appointment Service (3003): scheduling, availability checks, status updates, serve/cancel flows.
- Medical Records Service (3004): visit records, labs, AI fields, file links; Mongo sync optional; prescriptions API is separate but runs in this service.
- Consent Service (3005): patient consents with scope/purpose and lifecycle (active/revoked).
- Billing Service (3006): subscriptions, transactions, payment metadata (stub for gateway integration).
- Analytics Service (3007): ingest events, basic analytics storage (BigQuery hooks optional).
- API Gateway (8088): single entrypoint, proxies to all services, rewrites /api/medical-records to /api/records.
- Frontend (3088): React UI for patients/doctors/admin; uses gateway at VITE_API_URL.
- Virtual Care System (via user-service): virtual homes, care templates, care centers, member management, patient enrollment, home registrations, referrals. API base: `/api/virtual-care`.

## Data model (core tables)
- users: id, email, password_hash, names, role, phone, dob, is_verified, timestamps.
- providers: id, name, type, contact/location, specialization, services, rating, is_verified, operating_hours JSONB.
- appointments: id, patient_id, provider_id, appointment_date, duration_minutes, status (scheduled/served/cancelled/completed), type, reason, notes, cancellation_reason, served_at (mapped), timestamps.
- medical_records: id, patient_id, provider_id, record_type (visit/ai_assist/etc.), title, description, diagnosis, prescription, lab_results JSONB, medications JSONB, file_url, file_type, visit_date, is_sensitive, ai_suggested, timestamps. (Service schema auto-creates without prescription column; init-db.sql includes it.)
- prescriptions: id, medical_record_id (FK), patient_id, provider_id, visit_date, prescription_text, ai_suggested, ai_symptoms, ai_history, ai_meds, timestamps (unique per patient/provider/date).
- consents: id, patient_id, provider_id, third_party_id, consent_type, data_scope JSONB, purpose, granted_at/expires_at/revoked_at, is_active.
- subscriptions: id, user_id, plan_name, billing_cycle, amount/currency, status, start/end, next_billing_date, payment_method JSONB.
- transactions: id, user_id, subscription_id, amount/currency, status, transaction_type, payment_method, reference, metadata JSONB, processed_at.
- analytics_events: id, event_type, user_id, session_id, event_data JSONB, ip, user_agent, timestamp.

Virtual Care tables (added via patch-virtual-care.sql)
- virtual_homes: id, name, description, address, city, state, phone, email, is_active, timestamps.
- virtual_care_templates: id, name, description, care_type, color, icon, is_active (seeded with 8 defaults).
- virtual_care_centers: id, virtual_home_id (FK), template_id (FK), name, description, is_active, timestamps.
- virtual_care_members: id, center_id (FK), provider_id (FK), member_role (lead_doctor/member/support), joined_at.
- virtual_care_enrollments: id, center_id (FK), patient_id (FK), enrolled_at, discharged_at, notes.
- home_registrations: id, user_id (FK), address, city, state, pin_code, primary_conditions JSONB, assigned_virtual_home_id (FK), assigned_virtual_care_id (FK), is_active, timestamps.
- referrals: id, from_provider_id, patient_id, to_provider_id, to_virtual_care_id, referral_reason, clinical_notes, priority (routine/urgent/emergency), status (pending/accepted/completed/declined), timestamps.

Altered tables
- appointments: added virtual_care_id INTEGER REFERENCES virtual_care_centers(id).
- medical_records: added virtual_care_id INTEGER REFERENCES virtual_care_centers(id); added care_context VARCHAR(50) DEFAULT 'clinic' (values: clinic/hospital/virtual_care/home).

Relationships (primary ones)
- users 1..* appointments (patient_id)
- providers 1..* appointments (provider_id)
- appointments 1..1 medical_record (by date/patient/provider convention) and 1..1 prescription (by patient/provider/date uniqueness)
- users 1..* consents; providers 1..* consents (provider_id)
- users 1..* subscriptions; subscriptions 1..* transactions

### Data model diagram (Mermaid)
Rendered automatically on GitHub/VS Code previews; paste into any Mermaid renderer if needed.
```mermaid
erDiagram
   users ||--o{ appointments : "patient_id"
   providers ||--o{ appointments : "provider_id"
   appointments ||--|| medical_records : "by visit date/patient/provider"
   appointments ||--|| prescriptions : "by visit date/patient/provider"
   medical_records ||--o{ prescriptions : "medical_record_id"
   users ||--o{ consents : "patient_id"
   providers ||--o{ consents : "provider_id"
   users ||--o{ subscriptions : "user_id"
   subscriptions ||--o{ transactions : "subscription_id"

   users {
      int id
      string email
      string role
   }
   providers {
      int id
      string type
      string name
   }
   appointments {
      int id
      int patient_id
      int provider_id
      datetime appointment_date
      string status
   }
   medical_records {
      int id
      int patient_id
      int provider_id
      string record_type
      date visit_date
   }
   prescriptions {
      int id
      int medical_record_id
      int patient_id
      int provider_id
      date visit_date
   }
   consents {
      int id
      int patient_id
      int provider_id
   }
   subscriptions {
      int id
      int user_id
      string plan_name
   }
   transactions {
      int id
      int subscription_id
   }
```

## Repo layout (key parts)
- api-gateway/ : HTTP proxy to services.
- services/* : microservices (user, provider, appointment, medical-records, consent, billing, analytics).
- frontend/ : Vite React app.
- k8s/ : Kubernetes manifests for all components.
- start-dev.ps1 : helper to copy envs and run all services locally.
- init-db.sql : reference schema for PostgreSQL (monolithic form); services also auto-create their own tables.

## Environment variables (common)
- DB: DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD or DATABASE_URL.
- JWT_SECRET
- API_GATEWAY_PORT (default 8088), FRONTEND_PORT (default 3088)
- VITE_API_URL (frontend) -> gateway base URL, e.g. http://localhost:8088/api
- Optional: GCP_PUBSUB_ENABLED, MONGODB_URI, etc.

## User roles
- patient: book appointments, view records, consent, home registration.
- doctor: appointments, diagnose, prescriptions, voice notes, virtual care team member.
- nurse: patient queue, vitals, ward.
- hospital: bed management, departments, billing.
- staff: department-level scheduling.
- admin: full platform access; created by existing admin only (not self-registerable).
- virtualcare_admin: create/manage care centers under a virtual home, enroll patients, referrals.
- virtualhome_admin: create/manage virtual homes, assign home registrations to sub-systems, oversee all care centers in the home.

## API docs (Swagger)
- Swagger UI is exposed by the API Gateway at `/api/docs` (e.g., http://localhost:8088/api/docs). It documents proxied routes such as auth, providers, appointments, medical-records, billing, **virtual-care**, etc.
- Virtual Care routes: `GET/POST /api/virtual-care/homes`, `/api/virtual-care/templates`, `/api/virtual-care/centers`, `/api/virtual-care/centers/:id/members`, `/api/virtual-care/centers/:id/enroll`, `/api/virtual-care/home-registration`, `/api/virtual-care/referrals`.
- Health: gateway `/health`; services `/health` on their respective ports (3001�3007).
- Example curl via gateway: `curl -H "Authorization: Bearer <TOKEN>" "http://localhost:8088/api/appointments"`

## Run locally (Windows PowerShell)
1) Install dependencies: `powershell -NoLogo -NoProfile -ExecutionPolicy Bypass -File .\start-dev.ps1 -InstallDeps`
2) Start everything: `powershell -NoLogo -NoProfile -ExecutionPolicy Bypass -File .\start-dev.ps1`
3) Open frontend: http://localhost:3088
4) Health checks: gateway http://localhost:8088/health, services http://localhost:3001..3007/health.

## Start all services (manual option)
If you prefer manual terminals instead of the script:
- Gateway (uses VITE_API_URL target):
   - `cd services/api-gateway`
   - `$env:API_GATEWAY_PORT=8088`
   - `npm install` (first time)
   - `node src/index.js`
- Core services (each in its own terminal, ensure `npm install` done):
   - `cd services/user-service && node src/index.js`
   - `cd services/provider-service && node src/index.js`
   - `cd services/appointment-service && node src/index.js`
   - `cd services/medical-records-service && node src/index.js`
   - `cd services/consent-service && node src/index.js`
   - `cd services/billing-service && node src/index.js`
   - `cd services/analytics-service && node src/index.js`
- Frontend:
   - `cd frontend`
   - `npm install` (first time)
   - `npm run dev -- --host --port 3088`

Health endpoints:
- Gateway: http://localhost:8088/health
- Services: http://localhost:3001..3007/health
- Swagger: http://localhost:8088/api/docs

## Docker Compose (single host)
1) Ensure .env has DB settings and secrets (same variables).
2) Run: `docker-compose up -d`
3) Access gateway via published port (set in compose), frontend via its published port.

## Kubernetes (GCP GKE or AWS EKS)
1) Build and push images (adjust registry):
   - Set `REGISTRY` env (e.g., gcr.io/<project> or <aws_account>.dkr.ecr.<region>.amazonaws.com/<repo>).
   - Use scripts/build-and-push.sh (or ps1) after logging into the registry.
2) Update image references in k8s/*.yaml to match your registry tags.
3) Apply manifests:
   - `kubectl apply -f k8s/00-namespace.yaml`
   - `kubectl apply -f k8s/01-postgres.yaml` (or point to managed Postgres)
   - Apply remaining service manifests `kubectl apply -f k8s/02-*.yaml`
4) Configure secrets/configmaps:
   - Create `db-credentials` secret with DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD.
   - Create `app-env` configmap/secret for JWT_SECRET, API_GATEWAY_PORT, etc., referenced by deployments.
5) Expose ingress/load balancer per your cluster (GKE: Ingress + HTTP LB; EKS: ALB/ELB). Map hostname to gateway service; serve frontend via gateway/static host or separate bucket/site.

## AWS EC2 / Hostinger VPS (Docker)
1) Provision VM with Docker.
2) Copy env file to server (do not commit). Include DB creds, JWT_SECRET, VITE_API_URL pointing to gateway.
3) Option A: run `docker-compose up -d` on the VM.
   Option B: run built images individually: `docker run -d --env-file .env -p 8088:8088 <registry>/api-gateway:tag` etc.
4) Point DNS to the VM IP; terminate TLS with a reverse proxy (nginx/traefik) in front of gateway/frontend.

## GCP (GCE VM + Docker) quick path
1) Create GCE VM with Docker installed.
2) Use Cloud SQL for Postgres; set DB_* in .env to Cloud SQL private IP or use the Cloud SQL Auth proxy sidecar.
3) Pull/push images from Artifact Registry; run via docker-compose as above.
4) Use Cloud Load Balancer or reserve static IP and point DNS to it; front with HTTPS (Cert Manager or LB SSL).

## Data and migrations
- Services auto-create minimal tables; init-db.sql provides a full schema reference.
- For production, manage migrations per service (e.g., using SQL files or a migration tool).
- Back up Postgres and Mongo regularly; secure DB with strong passwords and restricted network.

## Security essentials
- Set strong JWT_SECRET and DB_PASSWORD; store in secrets manager (AWS Secrets Manager, GCP Secret Manager, Vault).
- Enable TLS for all public endpoints (use a reverse proxy/ingress with certificates).
- Restrict DB access to service network/VPC only.

## Troubleshooting
- 404s from frontend usually mean VITE_API_URL not pointing to the gateway or gateway not running.
- Check service health endpoints (ports 3001�3007) and gateway /health on its port.
- Review logs: container logs (`docker logs <id>`), `kubectl logs`, or service console output.

## Deploy order (recommended)
1) Database (Postgres, optional Mongo)
2) Core services: user, provider, appointment, medical-records, consent, billing, analytics
3) API gateway
4) Frontend

## Credentials and demo
- Create accounts via the frontend Register flow or POST to /api/auth/register through the gateway.
- Roles available on Register page: patient, doctor, nurse, hospital, staff, virtualcare_admin, virtualhome_admin.
- admin role: elevated by an existing admin via the Admin Users panel (/admin/users).
- Seed data: use init-db.sql + patch-virtual-care.sql for reference; 8 default Virtual Care templates are seeded automatically.

