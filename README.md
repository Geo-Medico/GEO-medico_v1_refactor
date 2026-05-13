# GeoMedico — Healthcare Platform (Microservices)

A full-featured, production-grade healthcare platform built with a microservices architecture. Designed for Google Cloud Platform (GCP) but runs anywhere — local, Docker, or Kubernetes.

## 📋 Recent Changes (May 2026)

| Area | Change |
|------|--------|
| **ABHA V3 — X-CM-ID header** | All NHA V3 API calls now include `X-CM-ID: sbx` — required by every endpoint including `/sessions`, `/profile/public/certificate`, and all `abhasbx.abdm.gov.in` calls |
| **ABHA V3 — loginId encryption** | ABHA number is RSA-OAEP/SHA-256 encrypted (same as Aadhaar) before being sent as `loginId` in `link-existing/request-otp` |
| **ABHA V3 — PEM key wrapping** | NHA public cert returned as bare base64 DER string; now wrapped in `-----BEGIN PUBLIC KEY-----` headers before use in Node.js crypto |
| **ABHA V3 — verify-otp body** | `txnId` moved inside `authData.otp.txnId` per V3 spec (was incorrectly at top level) |
| **ABHA V3 — cert headers** | `/abha/api/v3/profile/public/certificate` now sends `REQUEST-ID`, `TIMESTAMP`, `X-CM-ID` — was returning 404 without them |
| **ABHA V3 — error mapping** | NHA field-level 400 errors (`{"loginId":"LoginId is invalid"}`) mapped to HTTP 404 with user-friendly message |
| **ABHA V3 — token session** | `getAccessToken()` now sends `REQUEST-ID`, `TIMESTAMP`, `X-CM-ID: sbx`, and `grantType: client_credentials` — fixes 401 |
| **docker-compose** | ABDM env vars (`ABDM_CLIENT_ID`, `ABDM_CLIENT_SECRET`, `ABDM_GATEWAY_URL`, `ABDM_V3_BASE_URL`, `ABDM_BASE_URL`) added to user-service container section |
| **ASHA Didi App** | Patient registration now auto-creates a `public.users` account (email `<phone>@patient.geomedico.com`, temp password `GEO@<last4>`) and shows a printable registration card with QR login |
| **Walk-in Patients (Admin)** | New "Walk-in Patients" section in GeoMedico admin: account status column, per-patient card generation, printable registration card dialog |
| **QR Scan Login** | Redesigned flow — scanning QR now sends a 6-digit OTP to the registered email; users with no email are logged in immediately (passwordless) |
| **ID Card endpoint** | `GET /api/users/:id/id-card` (admin) — returns `userIdCode`, name, role, regDate, and a QR data URL for the print card |
| **Admin Dashboard** | Removed ASHA Didis section (belongs to ASHA admin, not GeoMedico geo-admin); removed ASHA field image from `/geo-admin` |
| **PUT /users/:id fix** | Sending empty `firstName`/`lastName` no longer returns 400; `isActive` and `dateOfBirth` fields are now accepted |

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

- **User Service**: Authentication, user management, nurse & geo-admin management, **Virtual Care system**, **SMS OTP via Twilio**, **QR token + ID card issuance**
- **Provider Service**: Hospitals, doctors, departments, beds, patient admissions, real-time bed queue, and daily MongoDB bed snapshots
- **Appointment Service**: Scheduling, admission guard, status lifecycle management
- **Medical Records Service**: Patient records, diagnoses, consultations, discharge summaries
- **Consent Service**: Patient consent management for data sharing (HIPAA)
- **Billing & Subscription Service**: Billing, payments, and subscriptions (hospital-level + department-level)
- **Analytics & Usage Service**: Usage tracking and analytics
- **API Gateway**: Request routing and load balancing
- **Frontend**: React 18 + MUI — role-based portals for patients, doctors, nurses, hospital admins, geo-admins, and virtual care admins
- **HL7 Ingester**: Bridges HL7 v2 feeds into the managed FHIR store
- **FHIR Sync Worker**: Mirrors FHIR resources to Postgres via Pub/Sub
- **Virtual Care & Home Based Care**: AI-managed chronic disease programs, virtual homes, care centers, home registrations, and cross-center referrals
- **Ambulance / Medical Transport Service**: Separate TypeScript/Node.js microservice for emergency dispatch, real-time GPS tracking, trip management, driver location broadcast, and Socket.IO live chat between dispatch and ambulance crew. Runs as its own Docker stack (`docker-compose.ambulance.yml`) with a dedicated PostgreSQL + Redis
- **ID Card / QR Registration System**: Each user is issued a unique `GE`-prefixed ID code (e.g. `GE026DR000034`) and a QR-token registration card. The `IdCardModal` component generates a print-ready card with logo, QR code, and role information. Scanning the QR code triggers OTP delivery to the registered email (passwordless for users with no email)
- **ASHA Didi Community Health Programme**: Standalone mobile-first app (`Asha_didi_app`) for ASHA Didi workers to register village patients in the field, schedule home visits, and generate printable registration cards. Patients registered via the ASHA app are automatically synced into the main GeoMedico `public.patients` table via a DB trigger and receive a GeoMedico login account

## 🏥 ABDM / ABHA V3 Integration

GeoMedico is integrated with the Ayushman Bharat Digital Mission (ABDM) for ABHA (Ayushman Bharat Health Account) creation and linking.

### Features

| Feature | Endpoint | Status |
|---------|----------|--------|
| Create ABHA via Aadhaar OTP | `POST /api/abha/enrol/request-otp` | ✅ |
| Verify enrolment OTP | `POST /api/abha/enrol/verify-otp` | ✅ |
| Link existing ABHA by number | `POST /api/abha/link-existing/request-otp` | ✅ |
| Verify link OTP | `POST /api/abha/link-existing/verify-otp` | ✅ |
| ABHA status | `GET /api/abha/status` | ✅ |
| ABHA card (PDF) | `GET /api/abha/card` | ✅ |
| ABHA card (PNG) | `GET /api/abha/card/png` | ✅ |

### Required NHA V3 Headers

Every NHA V3 API call — including the session token endpoint — requires:

```
REQUEST-ID:   <UUID v4>
TIMESTAMP:    <ISO 8601>
X-CM-ID:      sbx          (sandbox) / your CM-ID (production)
Content-Type: application/json
Authorization: Bearer <token>   (all calls except /sessions)
```

### loginId Encryption

Both Aadhaar and ABHA numbers must be **RSA-OAEP / SHA-256 encrypted** using NHA's public key before transmission. The public key is fetched from `/abha/api/v3/profile/public/certificate` and returned as a bare base64 DER string — it must be wrapped in PEM headers before use:

```js
`-----BEGIN PUBLIC KEY-----\n${rawKey}\n-----END PUBLIC KEY-----`
```

### Environment Variables

```env
ABDM_CLIENT_ID=SBXID_xxxxx
ABDM_CLIENT_SECRET=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
ABDM_BASE_URL=https://healthidsbx.abdm.gov.in
ABDM_V3_BASE_URL=https://abhasbx.abdm.gov.in
ABDM_GATEWAY_URL=https://dev.abdm.gov.in/api/hiecm/gateway/v3/sessions
```

Set in `/opt/healthcare/.env` on the GCP VM. `docker-compose.yml` passes these into the `user-service` container.

> Sandbox credentials are registered at https://sandbox.abdm.gov.in — **never commit credentials to git**.

---

## Tech Stack
- **Frontend**: React 18, Vite, Material-UI
- **Database**: PostgreSQL 15 + MongoDB 7 (bed snapshots & time-series data)
- **Authentication**: JWT
- **Message Queue**: Google Pub/Sub
- **Storage**: Google Cloud Storage
- **Analytics**: BigQuery
- **Container**: Docker (optional)
- **Orchestration**: Kubernetes/GKE

## Project Structure

```
.
├── services/
│   ├── user-service/           # Port 3001 — auth, users, nurses, geo-admin
│   ├── provider-service/        # Port 3002 — hospitals, doctors, beds, admissions, bed queue
│   ├── appointment-service/    # Port 3003 — scheduling, status guard
│   ├── medical-records-service/# Port 3004 — records, diagnoses, consultations
│   ├── consent-service/        # Port 3005 — patient consent (HIPAA)
│   ├── billing-service/        # Port 3006 — billing & subscriptions
│   ├── analytics-service/      # Port 3007 — usage & event tracking
│   ├── voice-transcriber/      # Whisper/faster-whisper microservice (Python)
│   └── shared/                 # Shared utilities and middleware
├── api-gateway/                # Port 8080 — request routing
├── frontend/
│   └── src/
│       ├── pages/
│       │   ├── Appointments.jsx        # Doctor 4-view schedule + patient booking
│       │   ├── DepartmentAppointments.jsx # Dept patient panel (Diagnose/History)
│       │   ├── NurseDashboard.jsx      # Nurse patient queue
│       │   ├── GeoAdmin.jsx            # Platform super-admin
│       │   ├── HospitalAdmin.jsx       # Hospital admin dashboard
│       │   ├── VirtualCareAdmin.jsx    # Virtual Home/Care center management
│       │   ├── VirtualCareCenter.jsx   # Individual care center dashboard
│       │   └── ...
│       └── components/
│           ├── DeptRoleMatrix.jsx      # Department role permission matrix
│           ├── PatientLookupField.jsx  # Reusable patient search
│           └── ...
├── deploy/gcp/                 # GCP deploy scripts & SQL migrations
├── k8s/                        # Kubernetes manifests
├── helm/                       # Helm chart
├── scripts/                    # Build & deployment scripts
├── start-dev.ps1               # Start all services (no Docker)
├── stop-dev.ps1                # Stop all services
├── init-db.sql                 # Database schema
├── docker-compose.yml          # Docker setup
└── docker-compose.ambulance.yml # Ambulance service stack (PostgreSQL + Redis + backend + frontend)

## 🚑 Ambulance Service

The ambulance stack runs independently as a separate Docker Compose project:

```bash
# Start the ambulance service stack
docker compose -f docker-compose.ambulance.yml up -d
```

### Services
| Container | Port | Purpose |
|-----------|------|---------|
| `ambulance-backend-1` | 4000 | REST API + Socket.IO dispatch server |
| `ambulance-frontend-1` | 5000 | React driver/dispatch UI (served at `/ambulance/`) |
| `ambulance-postgres-1` | 5433 | Dedicated PostgreSQL (PostGIS) |
| `ambulance-redis-1` | 6380 | Real-time location cache |

### Features
- **Emergency dispatch** — broadcast trip requests to nearby drivers within configurable radius (default 15 km)
- **Real-time GPS tracking** — Socket.IO location updates from driver app → dispatch dashboard
- **Trip lifecycle** — REQUESTED → ACCEPTED → EN_ROUTE → AT_SCENE → TRANSPORTING → COMPLETED
- **Live chat** — dispatch ↔ ambulance crew messaging over Socket.IO
- **Driver authentication** — separate JWT (7-day access, 30-day refresh) isolated from main platform
- **Staff management** — dispatcher, driver, and supervisor roles

### Environment Variables (`.env`)
```
AMBULANCE_DB_USER=ambulance
AMBULANCE_DB_PASSWORD=your-secure-password
AMBULANCE_JWT_SECRET=change-me-in-production
AMBULANCE_JWT_REFRESH_SECRET=change-me-in-production
ALLOWED_ORIGINS=https://geomedico.com
```

---

## 🪪 ID Card & QR Registration

Every registered user gets:
- A unique **ID code** in the format `GE` + `YY` + role-code + `000000` (e.g., `GE026DR000034` for a 2026 doctor)
- A **64-character hex QR token** stored in `users.qr_token`
- A **printable registration card** — purple design, logo, QR code, name, role, and ID code

### Generating a Card
In the Admin Users page (`/admin/users`), click the ID Card icon next to any user. The `IdCardModal` fetches `GET /api/users/:id/id-card` and renders a print-ready card with Download/Print buttons.

### QR Login Flow
1. Scan QR code → opens `/scan-login?token=<cardToken>`
2. `POST /auth/card-login` validates the signed JWT embedded in the QR
   - **Has email** → generates 6-digit OTP, emails it, returns `{ requiresOtp: true, hint: "a*****@domain.com" }`
   - **No email** (walk-in / ASHA-registered patients) → issues session JWT immediately (passwordless)
3. User enters OTP → `POST /auth/verify-otp` → JWT issued, redirected to role dashboard

Role codes: `PA` (patient), `DR` (doctor), `NU` (nurse), `HO` (hospital admin), `LA` (lab), `AD` (admin), `GA` (geo-admin)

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

---

## 🌿 ASHA Didi Community Health Programme

ASHA (Accredited Social Health Activist) Didis are community health workers who register and follow up with rural patients. This platform has a dedicated companion app and deep integration with GeoMedico.

### ASHA Didi App (`Asha_didi_app`)

| Feature | Detail |
|---------|--------|
| Patient Registration | Offline-capable form: name, phone, village, age, gender, blood group, ABHA number |
| Home Visit Scheduling | Log visits linked to a registered patient |
| Registration Card | Printable card generated on the spot with patient ID + GeoMedico login QR |
| Auto Account Creation | On registration, a `public.users` account is created: email `<phone>@patient.geomedico.com`, temp password `GEO@<last4digits>` |
| DB Sync | `trg_asha_patient_sync` trigger auto-populates `public.patients` and links `geomedico_patient_id` |

### GeoMedico Admin Integration

- **Walk-in Patients panel** (`/geo-admin` → Walk-in Patients): Lists all ASHA-registered patients with their GeoMedico account status. Admins can generate/reset a registration card (with QR login) for any walk-in patient directly from the admin panel.
- **API endpoint** `POST /api/geo-admin/walkin-patients/:patientId/create-account` — upserts a `public.users` account for any walk-in patient and links `public.patients.user_id`.

### Database Schema (ASHA)

```
asha.users          — ASHA worker accounts (role: 'asha', 'supervisor', ...)
asha.patients       — Patients registered in the field
  └── geomedico_patient_id  → public.patients.patient_id  (set by trigger)
public.patients
  └── user_id               → public.users.user_id         (linked on account creation)
  └── is_walkin = true      — marks ASHA-registered patients
```

---

## 📚 Documentation

- **[QUICKSTART.md](QUICKSTART.md)** - 3-step quick start guide (no Docker)
- **[LOCAL_DEV_SETUP.md](LOCAL_DEV_SETUP.md)** - Detailed local development guide
- **[SETUP_GUIDE.md](SETUP_GUIDE.md)** - Comprehensive setup & deployment guide
- **[PROJECT_OVERVIEW.md](PROJECT_OVERVIEW.md)** - Architecture & features overview
- **[docs/fhir-integration-playbook.md](docs/fhir-integration-playbook.md)** - Google Cloud FHIR integration runbook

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
| HL7 Ingester | 3010 | http://localhost:3010/health |
| FHIR Sync Worker | 3011 | http://localhost:3011/health |
| Ambulance Backend | 4000 | http://localhost:4000/health (separate stack) |
| Ambulance Frontend | 5000 | http://localhost:5000 (separate stack) |
| MongoDB | 27017 | (bed snapshots, time-series data) |

## 👥 User Roles

| Role | Access |
|------|--------|
| `patient` | Book appointments, view records, consent management, home registration |
| `doctor` | Appointment calendar, diagnose patients, prescriptions, voice notes |
| `nurse` | Patient queue, vitals, ward assignments |
| `hospital` | Bed management, departments, billing, staff roster |
| `staff` | Department-level scheduling and patient lookup |
| `admin` | Full platform access — users, roles, geo-admin panel, ID card issuance |
| `virtualcare_admin` | Create & manage virtual care centers, enroll patients, send referrals |
| `virtualhome_admin` | Manage virtual home networks, assign homes to patients, oversee multiple care centers |
| `ambulance_driver` | Accept/update trips, share real-time GPS location, chat with dispatch |
| `ambulance_dispatcher` | Broadcast emergency requests, monitor driver locations, manage trip lifecycle |
| `asha` | ASHA Didi worker — register village patients, log home visits, generate registration cards (ASHA app) |

> **Note:** `admin` accounts are created by an existing admin via `/admin/users`. All other roles are self-registerable.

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
```powershell
.\scripts\deploy-gke.ps1 -ProjectId YOUR_GCP_PROJECT
```

### Helm (single command deploy)

```bash
helm upgrade --install healthcare helm/healthcare-platform \
   --namespace healthcare --create-namespace
```

Override any value by supplying `-f custom-values.yaml` or `--set key=value`. The chart lives in [helm/healthcare-platform](helm/healthcare-platform) and provisions Postgres, all Node services, the API gateway, frontend, HPAs, and ingress resources with the defaults from [k8s](k8s).

#### Step-by-step GKE flow with scripts

- **Prerequisites:** Install Google Cloud CLI, authenticate `docker` with GCP, and ensure `kubectl` is on your `PATH`.
- **1. Authenticate once** (opens a browser window):
   ```powershell
   gcloud auth login
   gcloud auth application-default login
   ```
- **2. Run the orchestration script** in [scripts/deploy-gke.ps1](scripts/deploy-gke.ps1). It enables required APIs, creates (or reuses) the cluster, builds/pushes images via [scripts/build-and-push.ps1](scripts/build-and-push.ps1), patches manifests with your project ID, and waits for rollouts:
   ```powershell
   .\scripts\deploy-gke.ps1 -ProjectId YOUR_GCP_PROJECT `
         -ClusterName healthcare-cluster `
         -Region us-central1 `
         -MinNodes 3 -MaxNodes 10
   ```
   Use `-SkipClusterCreate` if the cluster already exists or `-SkipBuild` when images are already in Container Registry.
- **3. Verify the deployment** once the script reports success:
   ```powershell
   kubectl get svc -n healthcare
   kubectl get pods -n healthcare
   ```
- **4. Update manifests or redeploy** any time by rerunning the same script; it is idempotent and reapplies only the changed resources.

#### Linux/macOS alternative

If PowerShell is not available, build and push with [scripts/build-and-push.sh](scripts/build-and-push.sh) and then apply the manifests manually:

```bash
./scripts/build-and-push.sh YOUR_GCP_PROJECT
kubectl apply -f k8s/
kubectl rollout status deployment/api-gateway -n healthcare
```

## 🎙️ Whisper Voice Intake (Local)

`/api/voice-symptoms` now delegates to a lightweight FastAPI wrapper around Whisper via [`faster-whisper`](https://github.com/SYSTRAN/faster-whisper). Run it locally to unlock Odia speech capture without Google APIs.

1. **Install prerequisites**
   - Python 3.10+ and FFmpeg available on your `PATH` (`choco install ffmpeg` on Windows)
2. **Set up the service**
   ```powershell
   cd services\voice-transcriber
   python -m venv .venv
   .\.venv\Scripts\Activate.ps1
   pip install -r requirements.txt
   ```
3. **Start the Whisper API** (keep this window running):
   ```powershell
   uvicorn app:app --host 0.0.0.0 --port 9000
   ```
4. **Point the platform at it** by adding to your root `.env`:
   ```
   VOICE_SERVICE_URL=http://localhost:9000
   VOICE_SERVICE_TIMEOUT_MS=45000
   ```
   Re-run `.\start-dev.ps1` so the setting is copied to the appointment service.
5. **Test in the UI**: log in as a patient, open the Symptom Bot, click the mic icon, and watch the transcription + translation arrive from Whisper.
6. **Doctor voice notes**: when a doctor opens an appointment in the visit drawer, the new *Voice note* controls let you record audio, run transcription via Whisper, and persist both the audio clip and transcript back to the appointment + medical record.

See [services/voice-transcriber/README.md](services/voice-transcriber/README.md) for advanced tuning (GPU, model size, translation toggles).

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
   - **Virtual Care Admin** (`/virtual-care/admin`) - Manage virtual homes, care templates, care centers, home registrations
   - **Virtual Care Center** (`/virtual-care/center/:id`) - Center dashboard with team members, enrolled patients, and referrals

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

### Patient Portal
✅ Self-registration & JWT authentication  
✅ Cascading hospital → department → doctor appointment booking  
✅ Appointment lifecycle: scheduled → admitted → discharged / served  
✅ Medical records timeline with consent-gated access  
✅ Odia / multilingual voice symptom intake (Whisper + faster-whisper)  
✅ Symptom booking bot with AI-assisted suggestions  
✅ Re-schedule & cancel with slot availability picker  
✅ **Patient Dashboard** — fully interactive right-column with:  
  - **Week calendar** — clickable days, highlights days with appointments in blue  
  - **Appointments section** — clickable cards navigate directly to the correct filter tab (upcoming / served / cancelled) and scroll-highlight the specific appointment  
  - **Notifications section** — sorted by most recent date, each row clickable, navigates to correct filter tab + highlights appointment  
  - **Past Appointments** — sorted most-recent-first; "View Details" deep-links to served/cancelled tab with appointment highlighted  
  - **Analytics** — Heart Rate / Blood Pressure bar chart with correct color rendering  
  - All appointment statuses displayed with correct chip colors: scheduled (green), admitted (purple), served/discharged (teal), cancelled (red), no-show (orange), proposed (blue)  
✅ **Appointment deep-linking** — URL `?filter=served&apptId=157` opens the correct tab and scroll-highlights the row for 3 seconds  

### Doctor Portal
✅ **4-view engagement schedule** on the Appointments page:
  - **Month view** — click any day to see its appointments at a glance
  - **Day view** — hourly timeline (7 am – 9 pm), blocks sized by duration, live current-time bar
  - **Appointments view** — filterable list (status / hospital / type / date range)
  - **Duty view** — per-hospital/clinic summary: scheduled/admitted/served counts, department chips, type breakdown, next appointment
✅ Patient panel with tabbed Diagnose & Consult / History layout  
  - Vitals grid (BP, HR, SpO₂, temp, weight, height)
  - Chief complaint, diagnosis / assessment, treatment plan, consultation notes
  - Full color-coded records timeline (diagnosis, consultation, admission note, discharge summary, visit)
✅ Voice-note recording with Whisper transcription + persist to appointment & medical record  
✅ Dr. Om AI assistant (GPT-powered clinical suggestions)  
✅ Lab order templates (General Medicine, Cardiology, Orthopaedics, OB/GYN, Paediatrics, Emergency, Imaging)  
✅ Consent request to patient for records access  

### Hospital / Department Admin Portal
✅ Hospital admin dashboard with live department & appointment stats  
✅ Department-level appointment management with patient panel  
✅ **Bed management** — admit / discharge patients, auto-link to appointment  
✅ **Live Bed Queue** — real-time admitted-patient view across all departments, auto-refreshed every 30 s  
  - Per-department grouping sorted by criticality (CRITICAL → HIGH → MEDIUM → LOW) with color-coded borders  
  - Patient duration counter (Xd Yh / Xh Ym), red-highlighted for CRITICAL patients  
  - Quick Discharge dialog from the queue — select discharging doctor, diagnosis, clinical notes, follow-up date  
  - Recently Discharged panel showing the last 24 h of discharges with length-of-stay  
✅ **Daily bed snapshots** — MongoDB `bed_daily_snapshots` collection captures per-hospital bed status at midnight; surfaced in a *Daily Snapshot History* accordion when a date range is selected  
✅ **Date-range bed filter** — beds created after the selected `To Date` are excluded from historical counts (`bedExistsFilter`)  
✅ Department role matrix — granular permission configuration per role  
✅ Nurse management — assign nurses to departments across hospitals  
✅ Department user provisioning with employee codes  

### Nurse Module
✅ Nurse dashboard with assigned-patient queue  
✅ Nurse notes, tasks, and patient communication per appointment  
✅ Shift management and department-nurse assignments  

### Geo-Admin Portal
✅ Platform-wide super-admin for managing all providers, hospitals, and users  
✅ System analytics and cross-hospital visibility  
✅ **Admin Users page** (`/admin/users`) — create, edit, approve/reject users with full profile (city/state/country), and issue ID cards  

### ID Card & QR Registration
✅ **Auto-generated ID codes** — unique `GE`-prefixed codes per user (format: `GE` + year + role + userId)  
✅ **QR token registration card** — `IdCardModal` renders a print/download-ready card (purple design, logo, QR code, role chip)  
✅ **Passwordless QR login** — scan QR → OTP to email + SMS → JWT issued, redirect to `/dashboard`  
✅ **SMS OTP via Twilio** — all MFA OTPs (login + QR scan) sent to both email and registered mobile number  

### Ambulance / Medical Transport
✅ **Separate Docker stack** (`docker-compose.ambulance.yml`) — isolated PostgreSQL + Redis + backend + frontend  
✅ **Emergency dispatch** — broadcast to drivers within configurable radius with timeout/retry logic  
✅ **Real-time GPS** — Socket.IO location updates from driver → dispatch dashboard  
✅ **Trip lifecycle management** — REQUESTED → ACCEPTED → EN_ROUTE → AT_SCENE → TRANSPORTING → COMPLETED  
✅ **Live dispatch-to-crew chat** — bi-directional messaging over Socket.IO  
✅ **Driver authentication** — separate JWT flow, 7-day access token + 30-day refresh  
✅ **Ambulance login page** — role-based login for drivers and dispatchers

### Platform / Infrastructure
✅ Role-based access control (patient, doctor, hospital, department_admin, nurse, geo_admin)  
✅ Admission guard — prevents marking a patient "served" while admitted  
✅ Auto-link of appointment on admission, with backfill of `appointment_id`  
✅ FHIR R4 integration via Google Cloud Healthcare API  
✅ Real-time event streaming via Google Pub/Sub  
✅ GCP Deployment scripts & SQL migration library in `deploy/gcp/`  
✅ MongoDB integration for time-series bed data — daily cron scheduler, index management, graceful degradation if unavailable  
✅ `GET /api/beds/queue/:hospitalId` — real-time admitted-patient feed grouped by department  
✅ `GET /api/beds/snapshots/:hospitalId` — historical daily bed counts from MongoDB  
✅ **MUI Accessibility** — `aria-hidden` warnings resolved for `MuiPopover`, `MuiMenu`, `MuiDialog`, `MuiSelect`, `MuiDrawer`, `MuiAutocomplete` via consistent focus-blur handlers in theme defaults  
✅ **Department-level Billing & Subscriptions** — hospital admins can manage billing plans and subscriptions per department  
✅ **Hospital Billing module** — invoices, billing plans, and subscription management surfaced in the Hospital Dashboard sidebar  

---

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
