# GeoMedico Healthcare Platform — Database Model

**Database:** `healthcaredb` (PostgreSQL 15+)  
**Last Updated:** April 2026  
**Single-source DDL:** [`healthcare_ddl_complete.sql`](healthcare_ddl_complete.sql)

---

## Contents

1. [Architecture Overview](#architecture-overview)
2. [Section Map](#section-map)
3. [Core Identity & Provider Tables](#1-core-identity--provider-tables)
4. [Patient & Nurse Profiles](#2-patient--nurse-profiles)
5. [Appointments](#3-appointments)
6. [Medical Records & Clinical Sub-tables](#4-medical-records--clinical-sub-tables)
7. [Consent](#5-consent)
8. [Patient Billing](#6-patient-billing)
9. [Analytics & FHIR Cache](#7-analytics--fhir-cache)
10. [Virtual Care System](#8-virtual-care-system)
11. [Bed Management](#9-bed-management)
12. [Nurse Management](#10-nurse-management)
13. [Lab Broadcast & Demo Requests](#11-lab-broadcast--demo-requests)
14. [Video Consultations](#12-video-consultations)
15. [Lab Module](#13-lab-module)
16. [Care Plans](#14-care-plans)
17. [Department-Level Billing](#15-department-level-billing)
18. [Views](#views)
19. [Seed Data](#seed-data)
20. [Key Conventions](#key-conventions)
21. [Full Table List (57 tables)](#full-table-list)

---

## Architecture Overview

GeoMedico is a multi-role healthcare SaaS platform. The PostgreSQL database is shared across six Docker microservices:

| Service | Port | Primary Tables Owned |
|---|---|---|
| `user-service` | 3001 | `users`, `patients`, `care_plans`, `care_plan_*`, consents |
| `provider-service` | 3002 | `providers`, `departments`, `hospital_*`, `nurses`, department billing |
| `appointment-service` | 3003 | `appointments`, `video_sessions` |
| `medical-records-service` | 3004 | `medical_records`, `vitals`, `prescriptions`, `labs`, `lab_orders`, `lab_*` |
| `billing-service` | 3005 | `subscriptions`, `transactions`, `invoices`, `department_*` billing |
| `analytics-service` | 3006 | `analytics_events`, `fhir_resources` |

All services connect to the same `healthcaredb` instance; cross-service FKs use integer IDs but foreign key constraints are only declared within a single service's schema scope.

---

## Section Map

| Section | Tables |
|---|---|
| Core Identity | `users`, `providers`, `departments`, `hospital_departments`, `department_users`, `department_role_policy_assignments` |
| Profiles | `patients`, `nurses` |
| Scheduling | `appointments` |
| Clinical | `medical_records`, `vitals`, `prescriptions`, `labs` |
| Consent | `consents` |
| Patient Billing | `subscriptions`, `transactions` |
| Analytics | `analytics_events`, `fhir_resources` |
| Virtual Care | `virtual_homes`, `virtual_care_templates`, `virtual_care_centers`, `virtual_care_members`, `virtual_care_enrollments`, `home_registrations`, `referrals` |
| Bed Management | `department_beds`, `patient_admissions` |
| Nurse Management | `nurses`, `nurse_patient_assignments`, `nurse_tasks`, `nurse_shifts`, `nurse_leave_requests`, `nurse_skills`, `nurse_training`, `nurse_performance`, `nurse_patient_communication`, `nurse_notes` |
| Lab Broadcast | `lab_requests`, `demo_requests` |
| Video | `video_sessions` |
| Lab Module | `lab_test_master`, `lab_orders`, `lab_order_audit`, `lab_combo_packages`, `lab_combo_package_tests` |
| Care Plans | `care_plans`, `care_plan_providers`, `care_plan_enrollments` |
| Dept Billing | `invoices`, `department_subscription_plans`, `department_subscriptions`, `department_billing_items`, `department_revenue` |

---

## 1. Core Identity & Provider Tables

### `users`
Central authentication table. Integer `id` is the FK used by most relationships. UUID `user_id` is used by nurse/patient profile tables.

| Column | Type | Notes |
|---|---|---|
| `id` | SERIAL PK | Integer FK used across most tables |
| `user_id` | UUID UNIQUE | UUID FK used by `patients`, `nurses` |
| `email` | VARCHAR(255) UNIQUE NOT NULL | Login identifier |
| `password_hash` | VARCHAR(255) NOT NULL | bcrypt hash |
| `role` | VARCHAR(50) | `patient` · `doctor` · `hospital` · `nurse` · `staff` · `lab` · `admin` · `virtualcare_admin` · `virtualhome_admin` |
| `approval_status` | VARCHAR(50) | `pending` · `approved` · `rejected` |
| `subscription_tier` | VARCHAR(20) | `silver` · `gold` (from migrate_sub.sql) |
| `is_active` | BOOLEAN | Soft-delete flag |

---

### `providers`
Hospitals, doctors, labs, pharmacies, clinics — all in one polymorphic table.

| Column | Type | Notes |
|---|---|---|
| `id` | SERIAL PK | |
| `type` | VARCHAR(50) | `hospital` · `doctor` · `lab` · `pharmacy` · `clinic` |
| `hospital_id` | INTEGER → providers(id) | Self-reference: doctor belongs to hospital |
| `department_id` | INTEGER (soft) | Soft-link to `departments` |
| `online_status` | BOOLEAN | Live video availability flag |
| `is_lab_verified` | BOOLEAN | Lab-module flag |
| `subscription_tier` | VARCHAR(50) | `basic` · `standard` · `premium` |

---

### `departments`
System-wide department catalogue (Cardiology, Pediatrics, etc.).  
16 departments are seeded by default.

---

### `hospital_departments`
Many-to-many join: a hospital `providers` row can offer multiple departments.

```
providers (hospital) ──< hospital_departments >── departments
```

---

### `department_users`
Staff accounts for the department portal (roles: `department_admin`, `reception`, etc.).  
Separate from `users` — department users log in via a different portal.

---

### `department_role_policy_assignments`
Per-hospital, per-department permission matrix. 9 boolean flags per role:

`view_patients` · `edit_records` · `book_appts` · `prescribe` · `order_tests` · `view_reports` · `enter_vitals` · `billing` · `dept_reports`

---

## 2. Patient & Nurse Profiles

### `patients`
Extended demographic profile — UUID PK, linked to `users.user_id`.

Key fields: `abha_number`, `abdm_id`, `blood_group`, `chronic_conditions` (JSONB), `permanent_medications` (JSONB), `known_allergies` (JSONB), `emergency_contact` (JSONB), `is_walkin`.

### `nurses`
Extended professional profile — UUID PK, linked to `users.user_id`.

Key fields: `registration_number`, `nursing_council_registration`, `availability_status` (`AVAILABLE` · `ON_DUTY` · `ON_BREAK` · `OFF_DUTY` · `ON_LEAVE` · `UNAVAILABLE`), `employment_type`, `skills` (JSONB), `work_schedule` (JSONB), `hospital_provider_id` (assigned hospital), `department_id`.

---

## 3. Appointments

### `appointments`
Core scheduling table. Every booking — direct, care-plan, hospital/department, walk-in, or video — creates one row here.

| Column | Type | Notes |
|---|---|---|
| `id` | SERIAL PK | |
| `patient_id` | INTEGER → users(id) | |
| `provider_id` | INTEGER → providers(id) | The doctor/clinic booked with |
| `appointment_date` | TIMESTAMP | |
| `status` | VARCHAR(50) | `scheduled` · `confirmed` · `completed` · `cancelled` · `no_show` · `served` · `admitted` · `discharged` |
| `appointment_source` | VARCHAR(50) | `direct` · `careplan` · `hospital` · `referral` · `virtual_care` · `walk_in` · `video` |
| `care_plan_id` | INTEGER → care_plans(id) | Set when source=`careplan` |
| `care_plan_lab_id` | INTEGER | Cross-service lab provider ref |
| `department_id` | INTEGER → departments(id) | Set when booked via hospital dept |
| `hospital_id` | INTEGER → providers(id) | Set when booked via hospital |
| `virtual_care_id` | INTEGER → virtual_care_centers(id) | Set for virtual care appointments |
| `served_by_provider_id` | INTEGER → providers(id) | Doctor who actually served the patient |

---

## 4. Medical Records & Clinical Sub-tables

```
appointments
    └── medical_records
            ├── vitals          (one set of vitals per encounter)
            ├── prescriptions   (one prescription per appointment — UNIQUE)
            └── labs            (multiple lab/imaging results)
```

### `medical_records`
Parent record for a clinical encounter. `care_context` distinguishes: `clinic` · `hospital` · `virtual_care` · `home`.

### `vitals`
Blood pressure (`bp`), heart rate (`hr`), SpO2 (`spo2`), temperature (`temp`), weight, height.

### `prescriptions`
One per appointment (UNIQUE constraint on `appointment_id`). AI-assist fields: `ai_symptoms`, `ai_history`, `ai_meds`, `ai_suggested`.

### `labs`
Multiple lab/imaging results per encounter. `status`: `ordered` · `in_progress` · `resulted` · `reviewed`. `assigned_lab_provider_id` links to the fulfilling lab.

---

## 5. Consent

### `consents`
ABDM-style patient consent for data access.  
`status`: `pending` · `active` · `rejected` · `revoked` · `expired`.  
`data_scope` (JSONB) specifies which data categories the consent covers.

---

## 6. Patient Billing

### `subscriptions`
Platform subscription plans per user (`plan_name`, `billing_cycle`, `amount`, `status`).

### `transactions`
Payment event log for subscriptions and ad-hoc charges. Immutable audit trail.

---

## 7. Analytics & FHIR Cache

### `analytics_events`
Generic event log: `event_type`, `user_id`, `session_id`, `event_data` (JSONB), `ip_address`.

### `fhir_resources`
Cache for FHIR R4 resources. Composite PK `(resource_type, resource_id)`. `payload` is JSONB.

---

## 8. Virtual Care System

```
virtual_homes
    └── virtual_care_centers  (instance of a template within a home)
            ├── virtual_care_members     (providers in the centre)
            └── virtual_care_enrollments (patients enrolled)

virtual_care_templates  (reusable programme definitions)
home_registrations      (patient home address + care preferences)
referrals               (provider-to-provider or provider-to-VCC)
```

### `virtual_homes`
Organisations that manage home-care / tele-care programmes (e.g. "Apollo Virtual Home").

### `virtual_care_templates`
Reusable programme types: Diabetes Care · Cardio Care · Mental Health · Maternal Care · Oncology · Respiratory · Ortho · Paediatric.

### `virtual_care_centers`
A deployed instance of a template within a virtual home. Links `appointments` and `medical_records` via `virtual_care_id`.

### `referrals`
Priority (`routine` · `urgent` · `emergency`), status (`pending` · `accepted` · `rejected` · `completed`).

---

## 9. Bed Management

### `department_beds`
Individual numbered beds per department per hospital. `bed_type`: `GENERAL` · `ICU` · `HDU` · `ISOLATION` · `PAEDIATRIC`.

### `patient_admissions`
Full admission → discharge lifecycle. `admission_number` format: `ADM-2026-0001`. UUID `patient_id` links to `users.user_id`. Discharge fields: `discharge_diagnosis`, `discharge_medications` (JSONB), `discharge_instructions`, `follow_up_date`.

---

## 10. Nurse Management

10 tables cover every aspect of nurse operations:

| Table | Purpose |
|---|---|
| `nurses` | Profile (in Section 2) |
| `nurse_patient_assignments` | Assign nurse to patient/appointment (`PRIMARY` · `SECONDARY` · `HANDOVER` · `RELIEF`) |
| `nurse_tasks` | Task management: `MEDICATION` · `VITALS` · `WOUND_CARE` · `IV_INFUSION` · `PATIENT_EDUCATION` · `DOCUMENTATION` · `OTHER` |
| `nurse_shifts` | Shift scheduling: `DAY` · `NIGHT` · `EVENING` · `ROTATING` · `WEEKEND` |
| `nurse_leave_requests` | Leave: `SICK` · `CASUAL` · `ANNUAL` · `MATERNITY` · `PATERNITY` · `EMERGENCY` · `COMPENSATORY` |
| `nurse_skills` | Skills with proficiency: `BASIC` · `INTERMEDIATE` · `ADVANCED` · `EXPERT` |
| `nurse_training` | Training records: `ORIENTATION` · `MANDATORY` · `PROFESSIONAL_DEVELOPMENT` · `CERTIFICATION` · `SIMULATION` |
| `nurse_performance` | Periodic evaluation with 6 rating dimensions |
| `nurse_patient_communication` | Communication log: `IN_PERSON` · `PHONE` · `EMAIL` · `SMS` · `TELEHEALTH` · `APP` |
| `nurse_notes` | Clinical notes: `GENERAL` · `ASSESSMENT` · `HANDOVER` · `MEDICATION` · `VITALS` · `INCIDENT` · `DISCHARGE` |

---

## 11. Lab Broadcast & Demo Requests

### `lab_requests`
Uber-style broadcast: a doctor posts a lab test request; the first lab to claim it wins (atomic accept via `accepted_lab_id`). Real-time notifications via GCP Pub/Sub → SSE.

### `demo_requests`
"Request a Demo" leads from the public landing page. Status: `new` · `reviewed` · `contacted` · `closed`.

---

## 12. Video Consultations

### `video_sessions`
One row per video appointment. `room_id` (UUID) is the PeerJS room identifier.

| Column | Type | Notes |
|---|---|---|
| `appointment_id` | INTEGER UNIQUE → appointments(id) | One session per appointment |
| `room_id` | UUID UNIQUE | PeerJS room |
| `status` | VARCHAR(20) | `waiting` · `active` · `ended` |
| `patient_joined` / `doctor_joined` | BOOLEAN | Presence tracking |
| `started_at` / `ended_at` / `duration_mins` | | Session duration audit |

Provider availability: `providers.online_status` + `providers.last_seen_at` columns control whether a doctor is bookable for video.

---

## 13. Lab Module

Full structured lab order lifecycle, replacing the basic `lab_requests` broadcast model.

```
lab_test_master   (canonical test catalogue)
    └── lab_combo_packages
            └── lab_combo_package_tests  (M:N: package ↔ test master)

appointments → lab_orders → labs
                   └── lab_order_audit  (immutable status trail)
```

### `lab_test_master`
Canonical test catalogue with `code`, `category`, `default_unit`, `turnaround_hours`, `default_range_low/high`.

### `lab_orders`
Doctor-initiated order. Status lifecycle: `new` → `collected` → `review` → `completed` (or `cancelled`). `order_code` is human-readable (e.g. `ORD-20260416-001`).

### `lab_order_audit`
Immutable status-change trail: `from_status`, `to_status`, `actor_id`, `actor_role`, `occurred_at`.

### `lab_combo_packages`
Panel groupings (e.g. "Full Blood Count + LFT + KFT"). M:N link to `lab_test_master` via `lab_combo_package_tests`.

---

## 14. Care Plans

Silver/Gold tiered managed care programmes that bundle doctors, labs, and pharmacy services.

```
care_plans
    ├── care_plan_providers    (doctors/labs/pharma/ambulance/therapist in the plan)
    └── care_plan_enrollments  (patients enrolled)

appointments.care_plan_id  →  care_plans(id)   (when source = 'careplan')
```

### `care_plans`
| Column | Notes |
|---|---|
| `tier` | `silver` · `gold` |
| `care_type` | `diabetes` · `cardio` · `ortho` · `mental_health` etc. |
| `price_setup` / `price_monthly` | Plan pricing |
| `duration` | e.g. `3 months` · `ongoing` |
| `is_published` | Controls patient visibility |

### `care_plan_providers`
`provider_type`: `doctor` · `lab` · `pharma` · `ambulance` · `therapist`.  
`provider_ref_id` is a cross-service reference (no DB-level FK — provider-service owns `providers`).

### `care_plan_enrollments`
Status: `pending` · `approved` · `rejected` · `active` · `cancelled`.

---

## 15. Department-Level Billing

Hierarchical billing for hospital departments (SaaS subscription model).

```
department_subscription_plans  (plan catalogue per department)
    └── department_subscriptions  (active subscription)
            ├── department_billing_items  (line items)
            └── department_revenue        (daily revenue summary)

invoices  (UUID PK — referenced by subscriptions and billing items)
```

### `department_subscription_plans`
Tiers: `BASIC` · `STANDARD` · `PREMIUM` · `ENTERPRISE`.  
Caps: `max_doctors`, `max_staff`, `max_monthly_appointments`, `storage_gb`.  
`modules_included` (JSONB) lists feature flags.

### `department_subscriptions`
Billing cycle: `MONTHLY` · `QUARTERLY` · `YEARLY`.  
Status: `ACTIVE` · `TRIAL` · `EXPIRED` · `CANCELLED` · `SUSPENDED`.

### `department_billing_items`
Charge types: `SUBSCRIPTION` · `PER_APPOINTMENT` · `PER_DOCTOR` · `PER_STAFF` · `TELEMEDICINE_USAGE` · `LAB_INTEGRATION` · `PHARMACY_INTEGRATION` · `CUSTOMIZATION` · `TRAINING` · `SUPPORT`.  
Includes `tax_percentage` (default 18%), `discount_amount`, `subtotal`, `total_amount`.

---

## Views

| View | Purpose |
|---|---|
| `active_subscriptions` | All active patient subscriptions joined with user details |
| `upcoming_appointments` | Scheduled future appointments with patient and provider names |
| `nurse_caseload` | Per-nurse: active patients, pending tasks, overdue tasks, shifts today |
| `nurse_daily_activity` | Per-nurse today: tasks scheduled/completed, communications, shift hours |

---

## Seed Data

Applied idempotently (`ON CONFLICT DO NOTHING`):

- **16 Departments**: Cardiology, Orthopedics, Pediatrics, OB/GYN, Oncology, Radiology, Pathology, Emergency, Neurology, Dermatology, ENT, Urology, Gastroenterology, Nephrology, Endocrinology, Pulmonology
- **8 Virtual Care Templates**: Diabetes, Cardio, Mental Health, Maternal, Oncology, Respiratory, Ortho, Paediatric
- **5 Sample Providers**: City General Hospital, Dr. Sarah Johnson, HealthLab Diagnostics, Community Pharmacy, Wellness Clinic
- **Application DB user**: `healthcare` (password `healthcare123`) with full schema grants

---

## Key Conventions

| Convention | Detail |
|---|---|
| **PKs** | Most tables: `SERIAL` integer. Nurse/patient/assignment tables: `UUID DEFAULT gen_random_uuid()`. Department billing: `UUID` for invoices. |
| **`updated_at` triggers** | All major tables have a `BEFORE UPDATE` trigger calling `update_updated_at_column()`. |
| **Soft deletes** | `is_active` boolean used on `users`, `providers`, `nurses`, `virtual_care_centers`; no hard deletes in application code. |
| **Cross-service FKs** | `care_plan_providers.provider_ref_id` and `appointments.care_plan_lab_id` reference IDs in other service tables — no DB-level FK constraint. |
| **JSONB fields** | Used for: `operating_hours`, `payment_method`, `data_scope`, `event_data`, `chronic_conditions`, `permanent_medications`, `known_allergies`, `emergency_contact`, `discharge_medications`, `modules_included`, `current_usage`. |
| **TIMESTAMPTZ vs TIMESTAMP** | Newer tables (care plans, lab module) use `TIMESTAMPTZ`; older tables use `TIMESTAMP`. |
| **Dual patient identity** | `users.id` (integer) used in `appointments`, `medical_records`, `consents`, `care_plan_enrollments`. `users.user_id` (UUID) used in `patients`, `nurses`, `patient_admissions`. |

---

## Full Table List

57 tables across 15 functional groups:

```
Core (6):          users, providers, departments, hospital_departments,
                   department_users, department_role_policy_assignments

Profiles (2):      patients, nurses

Clinical (5):      appointments, medical_records, vitals, prescriptions, labs

Consent (1):       consents

Patient Billing    subscriptions, transactions
(2):

Analytics (2):     analytics_events, fhir_resources

Virtual Care (7):  virtual_homes, virtual_care_templates, virtual_care_centers,
                   virtual_care_members, virtual_care_enrollments,
                   home_registrations, referrals

Bed Mgmt (2):      department_beds, patient_admissions

Nurse Mgmt (10):   nurse_patient_assignments, nurse_tasks, nurse_shifts,
                   nurse_leave_requests, nurse_skills, nurse_training,
                   nurse_performance, nurse_patient_communication, nurse_notes
                   (+ nurses profile in Profiles group)

Lab Broadcast (2): lab_requests, demo_requests

Video (1):         video_sessions

Lab Module (5):    lab_test_master, lab_orders, lab_order_audit,
                   lab_combo_packages, lab_combo_package_tests

Care Plans (3):    care_plans, care_plan_providers, care_plan_enrollments

Dept Billing (5):  invoices, department_subscription_plans,
                   department_subscriptions, department_billing_items,
                   department_revenue
```
