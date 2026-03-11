# HL7 Ingester

Express service that accepts HL7 v2 messages (currently ADT events) and mirrors them into the managed Google Cloud FHIR store via REST. Deploy it to Cloud Run or run locally with ADC credentials.

## Endpoints

- `POST /ingest/hl7` – body: `{ "message": "<HL7 string>" }`
- `GET /health`

## Environment variables

```
PORT=3010
FHIR_PROJECT_ID=geomedico-dev
FHIR_REGION=us-east4
FHIR_DATASET=healthcare-platform
FHIR_STORE=prod-fhir
```

Requires `gcloud auth application-default login` (local) or Workload Identity on GKE/Cloud Run.
