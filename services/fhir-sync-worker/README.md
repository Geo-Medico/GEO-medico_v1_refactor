# FHIR Sync Worker

Receives Pub/Sub push events from the Google Cloud Healthcare API FHIR store, fetches the referenced resource, enforces consent tags, and mirrors the payload into Postgres (`fhir_resources` table).

## Endpoints

- `POST /pubsub` – Pub/Sub push subscription target
- `GET /health`

## Environment variables

```
PORT=3011
DATABASE_URL=postgres://user:password@localhost:5432/healthcaredb
DB_SSLMODE=prefer
FHIR_PROJECT_ID=geomedico-dev
FHIR_REGION=us-east4
FHIR_DATASET=healthcare-platform
FHIR_STORE=prod-fhir
REQUIRE_CONSENT=false
```

This service expects the Pub/Sub topic `fhir-events` to deliver `resourceName` attributes and relies on ADC (gcloud auth application-default login or Workload Identity).
