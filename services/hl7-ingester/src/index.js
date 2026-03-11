const express = require('express');
const helmet = require('helmet');
const { mapHl7ToFhirResources } = require('./hl7Mapper');
const { upsertResource } = require('./fhirClient');
const config = require('./config');

const app = express();
app.use(helmet());
app.use(express.json({ limit: '2mb' }));

app.get('/health', (_req, res) => {
  res.json({ status: 'UP', service: 'hl7-ingester', fhirStore: `${config.datasetId}/${config.storeId}` });
});

app.post('/ingest/hl7', async (req, res) => {
  try {
    const { message } = req.body || {};
    if (!message || typeof message !== 'string') {
      return res.status(400).json({ error: 'Body must include an HL7 v2 message string under "message"' });
    }

    const resources = mapHl7ToFhirResources(message);

    const results = [];
    for (const resource of resources) {
      const response = await upsertResource(resource.resourceType, resource.id, resource.body);
      results.push({ resourceType: resource.resourceType, id: response.id, version: response.meta?.versionId });
    }

    res.status(202).json({ stored: results, total: results.length });
  } catch (err) {
    console.error('HL7 ingestion failed', err);
    res.status(500).json({ error: err.message || 'HL7 ingestion failed' });
  }
});

app.listen(config.port, () => {
  console.log(`HL7 ingester listening on port ${config.port}`);
});
