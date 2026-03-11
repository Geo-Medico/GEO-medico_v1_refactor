# Google Cloud FHIR Integration Playbook

This playbook captures the exact steps we follow to make every microservice treat the managed FHIR store in **projects/geomedico-dev/locations/us-east4/datasets/healthcare-platform/fhirStores/prod-fhir** as the single source of truth.

## 1. Provision the managed store (one-time)

```bash
# enable API
gcloud services enable healthcare.googleapis.com --project=geomedico-dev

# dataset + R4 store (already created via fhirsetu.sh)
gcloud healthcare datasets create healthcare-platform \
  --location=us-east4 --project=geomedico-dev  # no-op if it exists

gcloud healthcare fhir-stores create prod-fhir \
  --dataset=healthcare-platform --location=us-east4 \
  --version=R4 --enable-update-create --project=geomedico-dev

# optional profiles/valuesets
FHIR_PATH="projects/geomedico-dev/locations/us-east4/datasets/healthcare-platform/fhirStores/prod-fhir"
for file in ./profiles/*.json; do
  gcloud healthcare fhir-stores fhir import "$FHIR_PATH" \
    --content-structure=BUNDLE --gcs-uri="gs://YOUR_BUCKET/${file##*/}"
done
```

## 2. Grant access & auth

Use the automation script to create a service account per microservice, bind roles, and wire Pub/Sub notifications:

```bash
bash ./scripts/provision-fhir-iam.sh \
  PROJECT_ID=geomedico-dev \
  FHIR_REGION=us-east4 \
  FHIR_DATASET=healthcare-platform \
  FHIR_STORE=prod-fhir \
  PUBSUB_TOPIC=fhir-events
```

The script creates:
- Writers (`roles/healthcare.fhirResourceEditor`): appointment, billing, consent, medical-records, provider, user services
- Viewers (`roles/healthcare.fhirResourceViewer`): analytics, api-gateway, voice-transcriber
- Pub/Sub topic `projects/geomedico-dev/topics/fhir-events` and attaches it to the store

Additional auth notes:
- **Workload Identity:** Bind each Kubernetes service account to its matching GCP service account.
  ```bash
  gcloud iam service-accounts add-iam-policy-binding svc-appointment-service@geomedico-dev.iam.gserviceaccount.com \
    --role=roles/iam.workloadIdentityUser \
    --member="serviceAccount:geomedico-dev.svc.id.goog[appointments/appointment-service]"
  ```
- **Local dev:** run `gcloud auth application-default login` so Node/Python ADC works.
- **Service code:** always call the Healthcare API via HTTPS with Google-auth libraries (no manual tokens).

## 3. HL7 ingestion path (hospital → FHIR)

1. Accept HL7v2 messages through Mirth, Redox, or a custom Cloud Run service (`hl7-ingester`).
2. Map segments to FHIR using StructureMap or code (ADT → `Patient`/`Encounter`, ORM → `ServiceRequest`, ORU → `Observation`).
3. Transform message into valid R4 JSON and POST/PUT it.

```bash
INGEST_URL="https://healthcare.googleapis.com/v1/projects/geomedico-dev/locations/us-east4/datasets/healthcare-platform/fhirStores/prod-fhir/fhir"
curl -X POST "$INGEST_URL/Observation" \
  -H "Authorization: Bearer $(gcloud auth print-access-token)" \
  -H "Content-Type: application/fhir+json" \
  --data-binary @observation.json
```

Recommended controls:
- Validate incoming HL7 with Mirth filters before mapping.
- Run `$validate` requests against profiles if custom constraints matter.

### Local HL7 bridge (services/hl7-ingester)

```bash
cd services/hl7-ingester
npm install
FHIR_PROJECT_ID=geomedico-dev FHIR_REGION=us-east4 FHIR_DATASET=healthcare-platform FHIR_STORE=prod-fhir \
  npm run start

curl -X POST http://localhost:3010/ingest/hl7 \
  -H "Content-Type: application/json" \
  -d '{"message":"MSH|^~\\&|..."}'
```

Deploy the same container to Cloud Run and point hospital interfaces (or Mirth channels) at the Cloud Run URL. The service currently covers ADT events; extend `services/hl7-ingester/src/hl7Mapper.js` for ORM/ORU needs.

## 4. Mirror critical data into Postgres

1. Pub/Sub topic `fhir-events` already attached via the script.
2. Deploy a Cloud Run/Functions subscriber with the **viewer** service account.
3. Subscriber flow:
   ```mermaid
   flowchart LR
     FHIR[FHIR Store] -- Pub/Sub --> Sub[Cloud Run subscriber]
     Sub --> Consent[Consent check]
     Consent --> PG[(Postgres)]
   ```
4. Sample Node.js subscriber outline:

```javascript
import {HealthcareApiClient} from '@google-cloud/healthcare-apiv1';
import pg from 'pg';

const client = new HealthcareApiClient();
const pool = new pg.Pool({ connectionString: process.env.PG_URL });

export async function handler(pubsubEvent) {
  const message = JSON.parse(Buffer.from(pubsubEvent.data, 'base64').toString());
  const { resourceName } = message; // e.g. projects/.../Patient/123/_history/2
  const [_, resourceType, resourceId] = resourceName.match(/fhir\/(.+?)\/(.+?)\/_history/);

  const [resource] = await client.projects.locations.datasets.fhirStores.fhir.read({ name: resourceName.replace(/\/_history\/.+$/, '') });

  await ensureConsent(resource);
  await upsertResource(resourceType, resourceId, resource);
}

async function upsertResource(type, id, resource) {
  const text = 'INSERT INTO fhir_resources(type, id, payload) VALUES ($1,$2,$3)\n' +
               'ON CONFLICT (type, id) DO UPDATE SET payload = EXCLUDED.payload';
  await pool.query(text, [type, id, resource]);
}
```

5. Store `meta.versionId` in a column to detect staleness; use JSONB indexes for common query shapes.

### Local/Postgres mirror (services/fhir-sync-worker)

```bash
cd services/fhir-sync-worker
npm install
DATABASE_URL=postgres://user:pass@localhost:5432/healthcaredb \
FHIR_PROJECT_ID=geomedico-dev FHIR_REGION=us-east4 FHIR_DATASET=healthcare-platform FHIR_STORE=prod-fhir \
  npm run start
```

Create a Pub/Sub push subscription that targets `/pubsub` on the deployed Cloud Run instance. The service enforces optional consent tags and upserts into the new `fhir_resources` table defined in `init-db.sql`.

## 5. Push platform changes back to FHIR

- Emit an internal Pub/Sub event (`domain-to-fhir`) when services mutate data.
- A mapper service converts internal DTOs to FHIR and either:
  1. Calls `$validate` then `PUT` to the Healthcare API, or
  2. Uses batch/transaction bundles if multiple resources must stay atomic.
- Never modify Postgres directly without reflecting the change in FHIR.

Example curl:
```bash
curl -X PUT "$INGEST_URL/Patient/${PATIENT_ID}" \
  -H "Authorization: Bearer $(gcloud auth application-default print-access-token)" \
  -H "Content-Type: application/fhir+json" \
  --data-binary @patient.json
```

## 6. Secure & audit

- **CMEK:** `gcloud healthcare datasets update healthcare-platform --location=us-east4 --kms-key=projects/...`
- **VPC Service Controls:** add dataset project to the restricted perimeter.
- **IAM minimization:** only grant Viewer/Editor roles to the service accounts created earlier.
- **Audit logs:** route `DATA_READ`/`DATA_WRITE` logs to BigQuery or Chronicle via Log Sinks.
- **Consent enforcement:** store `Consent` resources in the FHIR store and have the sync service read them before mirroring data.

## 7. Validate & monitor

- Smoke tests:
  ```bash
  gcloud healthcare fhir-stores fhir search \
    "projects/geomedico-dev/locations/us-east4/datasets/healthcare-platform/fhirStores/prod-fhir" \
    --resource-type=Patient --query='_id=patient-test-001'
  ```
- Contract tests: replay sample HL7 ADT/ORM messages end-to-end and assert FHIR + Postgres state.
- Monitoring: Cloud Monitoring alerting on Pub/Sub dead-letter queues, subscriber latency, FHIR quota usage.
- Quotas: watch `healthcare.googleapis.com` `ReadRequests`/`WriteRequests` metrics.

## 8. Local developer workflow

1. Run `gcloud auth login` and `gcloud auth application-default login`.
2. Start microservices with `npm run dev` or `start-dev.ps1`.
3. Point `.env` entries to the managed FHIR endpoint.
4. Use `npm run sync-fhir` (to be added) to replay Pub/Sub messages locally when debugging.

## Appendix: Helpful commands

```bash
# Describe dataset/store
gcloud healthcare datasets describe healthcare-platform --location=us-east4
gcloud healthcare fhir-stores describe prod-fhir --dataset=healthcare-platform --location=us-east4

# Attach IAM manually
gcloud healthcare fhir-stores add-iam-policy-binding prod-fhir \
  --dataset=healthcare-platform --location=us-east4 \
  --member=serviceAccount:svc-appointment-service@geomedico-dev.iam.gserviceaccount.com \
  --role=roles/healthcare.fhirResourceEditor

# Export FHIR data to GCS
FHIR_PATH="projects/geomedico-dev/locations/us-east4/datasets/healthcare-platform/fhirStores/prod-fhir"
gcloud healthcare fhir-stores export gcs "$FHIR_PATH" \
  --gcs-uri=gs://healthcare-backups/fhir-prod --content-structure=RESOURCE
```
