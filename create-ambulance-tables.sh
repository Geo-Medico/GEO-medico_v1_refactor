#!/bin/bash
# Creates ambulance tables in healthcaredb WITHOUT touching existing healthcare tables
# Uses CREATE TYPE IF NOT EXISTS / CREATE TABLE IF NOT EXISTS to be idempotent

sudo docker exec -i healthcare-postgres-1 psql -U healthcare -d healthcaredb <<'ENDSQL'

-- ============================================================
-- ENUMS (safe: ignore if already exists)
-- ============================================================
DO $$ BEGIN CREATE TYPE "AdminRole" AS ENUM ('SUPER_ADMIN','ORG_ADMIN','DISPATCHER','FLEET_MANAGER','VIEWER'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE "AmbulanceType" AS ENUM ('BLS','ALS','CRITICAL_CARE','NEONATAL','BARIATRIC','MORTUARY','AIR'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE "AmbulanceStatus" AS ENUM ('AVAILABLE','ON_TRIP','RETURNING','MAINTENANCE','OFFLINE','STANDBY'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE "StaffRole" AS ENUM ('DRIVER','EMT','PARAMEDIC','NURSE','DOCTOR','ATTENDANT'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE "EmergencyType" AS ENUM ('CARDIAC','TRAUMA','RESPIRATORY','STROKE','OBSTETRIC','PEDIATRIC','BURN','PSYCHIATRIC','POISONING','DIABETIC','FRACTURE','DROWNING','GENERAL'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE "EmergencySeverity" AS ENUM ('P1_CRITICAL','P2_HIGH','P3_MEDIUM','P4_LOW'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE "RequestStatus" AS ENUM ('BROADCASTING','PENDING_ACCEPTANCE','ASSIGNED','EN_ROUTE','PATIENT_PICKED_UP','EN_ROUTE_TO_HOSPITAL','AT_HOSPITAL','COMPLETED','CANCELLED_BY_PATIENT','CANCELLED_NO_AMBULANCE','CANCELLED_BY_ADMIN'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE "ResponseAction" AS ENUM ('ACCEPTED','DECLINED','TIMEOUT'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE "TripStatus" AS ENUM ('DISPATCHED','EN_ROUTE_TO_PATIENT','ARRIVED_AT_PATIENT','PATIENT_ONBOARD','EN_ROUTE_TO_HOSPITAL','ARRIVED_AT_HOSPITAL','COMPLETED','CANCELLED'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE "PatientCondition" AS ENUM ('STABLE','SERIOUS','CRITICAL','DECEASED'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE "ConsciousnessLevel" AS ENUM ('ALERT','VERBAL','PAIN','UNRESPONSIVE'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE "ChatSenderRole" AS ENUM ('NURSE','DOCTOR','DISPATCHER'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE "ChatMessageType" AS ENUM ('TEXT','VITALS_UPDATE','CONDITION_UPDATE','ETA_UPDATE','HOSPITAL_INSTRUCTION'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE "PupilResponse" AS ENUM ('EQUAL_REACTIVE','UNEQUAL','FIXED_DILATED','PINPOINT'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE "MaintenanceType" AS ENUM ('ROUTINE_SERVICE','REPAIR','EQUIPMENT_CHECK','DEEP_CLEANING','INSPECTION','EMERGENCY_REPAIR'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE "ContractType" AS ENUM ('PREFERRED','SECONDARY','GOVERNMENT','PRIVATE'); EXCEPTION WHEN duplicate_object THEN null; END $$;

-- ============================================================
-- TABLES
-- ============================================================

CREATE TABLE IF NOT EXISTS "ambulance_organizations" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "name" TEXT NOT NULL,
  "licenseNumber" TEXT NOT NULL UNIQUE,
  "registrationNo" TEXT NOT NULL UNIQUE,
  "address" TEXT NOT NULL,
  "city" TEXT NOT NULL,
  "state" TEXT NOT NULL,
  "country" TEXT NOT NULL DEFAULT 'IN',
  "pincode" TEXT NOT NULL,
  "phone" TEXT NOT NULL,
  "email" TEXT NOT NULL UNIQUE,
  "website" TEXT,
  "logoUrl" TEXT,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "isVerified" BOOLEAN NOT NULL DEFAULT false,
  "verifiedAt" TIMESTAMP(3),
  "serviceCoverageRadiusKm" DOUBLE PRECISION NOT NULL DEFAULT 50.0,
  "headquartersLat" DOUBLE PRECISION,
  "headquartersLng" DOUBLE PRECISION,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "ambulance_admins" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "organizationId" TEXT NOT NULL REFERENCES "ambulance_organizations"("id") ON DELETE CASCADE,
  "name" TEXT NOT NULL,
  "email" TEXT NOT NULL UNIQUE,
  "passwordHash" TEXT NOT NULL,
  "phone" TEXT NOT NULL,
  "role" "AdminRole" NOT NULL DEFAULT 'ORG_ADMIN',
  "permissions" JSONB NOT NULL DEFAULT '[]',
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "lastLoginAt" TIMESTAMP(3),
  "fcmToken" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "ambulances" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "organizationId" TEXT NOT NULL REFERENCES "ambulance_organizations"("id"),
  "vehicleNumber" TEXT NOT NULL UNIQUE,
  "registrationNo" TEXT NOT NULL UNIQUE,
  "vehicleType" "AmbulanceType" NOT NULL,
  "make" TEXT NOT NULL,
  "model" TEXT NOT NULL,
  "year" INTEGER NOT NULL,
  "color" TEXT NOT NULL DEFAULT 'WHITE',
  "chassisNumber" TEXT UNIQUE,
  "insuranceExpiry" TIMESTAMP(3) NOT NULL,
  "fitnessCertExpiry" TIMESTAMP(3) NOT NULL,
  "permitExpiry" TIMESTAMP(3) NOT NULL,
  "patientCapacity" INTEGER NOT NULL DEFAULT 1,
  "stretcherCount" INTEGER NOT NULL DEFAULT 1,
  "oxygenCylinders" INTEGER NOT NULL DEFAULT 2,
  "hasVentilator" BOOLEAN NOT NULL DEFAULT false,
  "hasDefibrillator" BOOLEAN NOT NULL DEFAULT false,
  "hasECGMonitor" BOOLEAN NOT NULL DEFAULT false,
  "equipmentList" JSONB NOT NULL DEFAULT '[]',
  "status" "AmbulanceStatus" NOT NULL DEFAULT 'AVAILABLE',
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "maintenanceNotes" TEXT,
  "nextMaintenanceDate" TIMESTAMP(3),
  "currentLatitude" DOUBLE PRECISION,
  "currentLongitude" DOUBLE PRECISION,
  "currentSpeed" DOUBLE PRECISION DEFAULT 0,
  "currentHeading" DOUBLE PRECISION,
  "lastLocationUpdate" TIMESTAMP(3),
  "locationAccuracy" DOUBLE PRECISION,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "ambulance_staff" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "ambulanceId" TEXT NOT NULL REFERENCES "ambulances"("id") ON DELETE CASCADE,
  "name" TEXT NOT NULL,
  "email" TEXT NOT NULL UNIQUE,
  "passwordHash" TEXT NOT NULL,
  "phone" TEXT NOT NULL,
  "role" "StaffRole" NOT NULL,
  "licenseNo" TEXT NOT NULL UNIQUE,
  "licenseExpiry" TIMESTAMP(3) NOT NULL,
  "isAvailable" BOOLEAN NOT NULL DEFAULT true,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "fcmToken" TEXT,
  "certifications" JSONB NOT NULL DEFAULT '[]',
  "specializations" JSONB NOT NULL DEFAULT '[]',
  "shiftStart" TIMESTAMP(3),
  "shiftEnd" TIMESTAMP(3),
  "onDuty" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "emergency_requests" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "patientId" TEXT,
  "patientName" TEXT NOT NULL,
  "patientPhone" TEXT NOT NULL,
  "patientAge" INTEGER,
  "patientGender" TEXT,
  "patientBloodGroup" TEXT,
  "patientAllergies" TEXT,
  "patientMedHistory" TEXT,
  "emergencyType" "EmergencyType" NOT NULL,
  "severity" "EmergencySeverity" NOT NULL,
  "chiefComplaint" TEXT NOT NULL,
  "description" TEXT,
  "isConscious" BOOLEAN,
  "isBleeding" BOOLEAN,
  "requiresOxygen" BOOLEAN,
  "pickupLatitude" DOUBLE PRECISION NOT NULL,
  "pickupLongitude" DOUBLE PRECISION NOT NULL,
  "pickupAddress" TEXT,
  "pickupLandmark" TEXT,
  "destinationLatitude" DOUBLE PRECISION,
  "destinationLongitude" DOUBLE PRECISION,
  "destinationAddress" TEXT,
  "preferredHospitalId" TEXT,
  "preferredHospitalName" TEXT,
  "status" "RequestStatus" NOT NULL DEFAULT 'BROADCASTING',
  "broadcastRadius" DOUBLE PRECISION NOT NULL DEFAULT 10.0,
  "broadcastAttempts" INTEGER NOT NULL DEFAULT 0,
  "lastBroadcastAt" TIMESTAMP(3),
  "expiresAt" TIMESTAMP(3),
  "assignedAt" TIMESTAMP(3),
  "completedAt" TIMESTAMP(3),
  "cancelledAt" TIMESTAMP(3),
  "cancellationReason" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "emergency_responses" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "requestId" TEXT NOT NULL REFERENCES "emergency_requests"("id"),
  "ambulanceId" TEXT NOT NULL REFERENCES "ambulances"("id"),
  "staffId" TEXT NOT NULL REFERENCES "ambulance_staff"("id"),
  "action" "ResponseAction" NOT NULL,
  "etaMinutes" INTEGER,
  "distanceKm" DOUBLE PRECISION,
  "responseLatitude" DOUBLE PRECISION,
  "responseLongitude" DOUBLE PRECISION,
  "reason" TEXT,
  "respondedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE("requestId", "ambulanceId")
);

CREATE TABLE IF NOT EXISTS "ambulance_trips" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "requestId" TEXT NOT NULL UNIQUE REFERENCES "emergency_requests"("id"),
  "ambulanceId" TEXT NOT NULL REFERENCES "ambulances"("id"),
  "driverId" TEXT NOT NULL REFERENCES "ambulance_staff"("id"),
  "paramedicId" TEXT REFERENCES "ambulance_staff"("id"),
  "hospitalId" TEXT,
  "hospitalName" TEXT,
  "hospitalPhone" TEXT,
  "receivingDoctorId" TEXT,
  "receivingDoctorName" TEXT,
  "receivingDoctorPhone" TEXT,
  "status" "TripStatus" NOT NULL DEFAULT 'DISPATCHED',
  "dispatchedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "enRouteAt" TIMESTAMP(3),
  "arrivedAtPatientAt" TIMESTAMP(3),
  "patientPickedUpAt" TIMESTAMP(3),
  "enRouteToHospitalAt" TIMESTAMP(3),
  "arrivedAtHospitalAt" TIMESTAMP(3),
  "completedAt" TIMESTAMP(3),
  "cancelledAt" TIMESTAMP(3),
  "cancelReason" TEXT,
  "distanceToPatientKm" DOUBLE PRECISION,
  "distanceToHospitalKm" DOUBLE PRECISION,
  "totalDistanceKm" DOUBLE PRECISION,
  "responseTimeMinutes" INTEGER,
  "totalTripMinutes" INTEGER,
  "patientConditionOnPickup" "PatientCondition",
  "patientConditionOnDelivery" "PatientCondition",
  "handoverNotes" TEXT,
  "treatmentGiven" TEXT,
  "routePolyline" TEXT
);

CREATE TABLE IF NOT EXISTS "medical_vitals" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "requestId" TEXT NOT NULL REFERENCES "emergency_requests"("id"),
  "tripId" TEXT REFERENCES "ambulance_trips"("id"),
  "recordedById" TEXT NOT NULL REFERENCES "ambulance_staff"("id"),
  "heartRate" INTEGER,
  "bloodPressureSystolic" INTEGER,
  "bloodPressureDiastolic" INTEGER,
  "oxygenSaturation" DOUBLE PRECISION,
  "temperature" DOUBLE PRECISION,
  "glucoseLevel" DOUBLE PRECISION,
  "respiratoryRate" INTEGER,
  "glasgowComaScore" INTEGER,
  "painScore" INTEGER,
  "consciousness" "ConsciousnessLevel",
  "pupils" "PupilResponse",
  "skinCondition" TEXT,
  "notes" TEXT,
  "recordedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "hospital_handovers" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "tripId" TEXT NOT NULL UNIQUE REFERENCES "ambulance_trips"("id"),
  "hospitalId" TEXT NOT NULL,
  "hospitalName" TEXT NOT NULL,
  "receivingWard" TEXT,
  "bedNumber" TEXT,
  "erTicketNumber" TEXT,
  "receivingDoctorId" TEXT,
  "receivingDoctorName" TEXT,
  "handoverTime" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "handoverNotes" TEXT,
  "treatmentSummary" TEXT,
  "vitalsSummary" JSONB,
  "hospitalConfirmed" BOOLEAN NOT NULL DEFAULT false,
  "hospitalConfirmedAt" TIMESTAMP(3),
  "hospitalConfirmedBy" TEXT
);

CREATE TABLE IF NOT EXISTS "ambulance_location_history" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "ambulanceId" TEXT NOT NULL REFERENCES "ambulances"("id") ON DELETE CASCADE,
  "tripId" TEXT,
  "latitude" DOUBLE PRECISION NOT NULL,
  "longitude" DOUBLE PRECISION NOT NULL,
  "speed" DOUBLE PRECISION DEFAULT 0,
  "heading" DOUBLE PRECISION,
  "accuracy" DOUBLE PRECISION,
  "altitude" DOUBLE PRECISION,
  "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "ambulance_location_history_ambulanceId_timestamp_idx" ON "ambulance_location_history"("ambulanceId", "timestamp");

CREATE TABLE IF NOT EXISTS "maintenance_logs" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "ambulanceId" TEXT NOT NULL REFERENCES "ambulances"("id"),
  "type" "MaintenanceType" NOT NULL,
  "description" TEXT NOT NULL,
  "cost" DOUBLE PRECISION,
  "performedBy" TEXT NOT NULL,
  "performedAt" TIMESTAMP(3) NOT NULL,
  "nextDueAt" TIMESTAMP(3),
  "mileage" INTEGER,
  "documents" JSONB NOT NULL DEFAULT '[]',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "trip_chat_messages" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "tripId" TEXT NOT NULL REFERENCES "ambulance_trips"("id") ON DELETE CASCADE,
  "senderRole" "ChatSenderRole" NOT NULL,
  "senderId" TEXT NOT NULL,
  "senderName" TEXT NOT NULL,
  "messageType" "ChatMessageType" NOT NULL DEFAULT 'TEXT',
  "body" TEXT NOT NULL,
  "attachments" JSONB NOT NULL DEFAULT '[]',
  "readAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "trip_chat_messages_tripId_createdAt_idx" ON "trip_chat_messages"("tripId", "createdAt");

CREATE TABLE IF NOT EXISTS "organization_hospital_contracts" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "organizationId" TEXT NOT NULL REFERENCES "ambulance_organizations"("id"),
  "hospitalId" TEXT NOT NULL,
  "hospitalName" TEXT NOT NULL,
  "contractType" "ContractType" NOT NULL DEFAULT 'PREFERRED',
  "priorityLevel" INTEGER NOT NULL DEFAULT 1,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "effectiveFrom" TIMESTAMP(3) NOT NULL,
  "effectiveTo" TIMESTAMP(3),
  "slaResponseTime" INTEGER NOT NULL DEFAULT 10,
  "terms" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE("organizationId", "hospitalId")
);

CREATE TABLE IF NOT EXISTS "audit_logs" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "adminId" TEXT REFERENCES "ambulance_admins"("id"),
  "requestId" TEXT REFERENCES "emergency_requests"("id"),
  "action" TEXT NOT NULL,
  "entityType" TEXT NOT NULL,
  "entityId" TEXT NOT NULL,
  "oldValue" JSONB,
  "newValue" JSONB,
  "ipAddress" TEXT,
  "userAgent" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Mark migration as applied in prisma migrations table (if it exists)
INSERT INTO "_prisma_migrations" ("id","checksum","finished_at","migration_name","logs","rolled_back_at","started_at","applied_steps_count")
VALUES (
  'ambulance_manual_migration_001',
  'manual',
  NOW(),
  '20260427_ambulance_tables',
  NULL, NULL, NOW(), 1
) ON CONFLICT DO NOTHING;

SELECT 'Ambulance tables created in healthcaredb' AS result;
SELECT table_name FROM information_schema.tables
WHERE table_schema='public' AND table_name IN (
  'ambulances','emergency_requests','emergency_responses',
  'ambulance_trips','ambulance_staff','ambulance_organizations'
) ORDER BY table_name;

ENDSQL
