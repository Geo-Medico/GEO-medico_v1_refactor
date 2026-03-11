const express = require('express');
const helmet = require('helmet');
const config = require('./config');
const { fetchResource } = require('./fhirClient');
const { upsertResource } = require('./db');

const app = express();
app.use(helmet());
app.use(express.json({ limit: '2mb' }));

function decodePubSubMessage(body) {
  const encodedMessage = body?.message?.data;
  if (!encodedMessage) {
    throw new Error('Missing Pub/Sub message data');
  }
  const decoded = Buffer.from(encodedMessage, 'base64').toString('utf8');
  return JSON.parse(decoded);
}

async function ensureConsent(resource) {
  if (!config.requireConsent) return true;
  const consentFlag = resource?.meta?.tag?.some((tag) => tag.system === 'https://geomedico.com/consent' && tag.code === 'approved');
  if (!consentFlag) {
    throw new Error(`Consent validation failed for ${resource.resourceType}/${resource.id}`);
  }
  return true;
}

app.get('/health', (_req, res) => {
  res.json({ status: 'UP', service: 'fhir-sync-worker', store: config.datasetPath, db: Boolean(config.databaseUrl) });
});

app.post('/pubsub', async (req, res) => {
  try {
    const event = decodePubSubMessage(req.body || {});
    const resourceName = event.resourceName;
    if (!resourceName) {
      throw new Error('Pub/Sub event missing resourceName');
    }

    const resource = await fetchResource(resourceName);
    await ensureConsent(resource);
    await upsertResource(resource);

    res.status(204).send();
  } catch (err) {
    console.error('Failed to process Pub/Sub event', err);
    res.status(500).json({ error: err.message || 'Sync failed' });
  }
});

/**
 * Direct FHIR resource ingestion from medical-records-service.
 * Accepts: { resource: <FHIR R4 object> }
 * Upserts into local fhir_resources table without fetching from GCP.
 */
app.post('/ingest/fhir', async (req, res) => {
  try {
    const { resource } = req.body || {};
    if (!resource || !resource.resourceType || !resource.id) {
      return res.status(400).json({ error: 'Body must include a FHIR resource with resourceType and id' });
    }
    await upsertResource(resource);
    console.log(`[fhir-sync-worker] Stored ${resource.resourceType}/${resource.id}`);
    res.status(204).send();
  } catch (err) {
    console.error('[fhir-sync-worker] Failed to store resource', err);
    res.status(500).json({ error: err.message || 'Store failed' });
  }
});

app.listen(config.port, () => {
  console.log(`FHIR sync worker listening on port ${config.port}`);
});
