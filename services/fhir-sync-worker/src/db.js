const { Pool } = require('pg');
const config = require('./config');

if (!config.databaseUrl) {
  console.warn('DATABASE_URL not set; fhir-sync-worker will not be able to mirror resources until configured');
}

const pool = config.databaseUrl
  ? new Pool({
      connectionString: config.databaseUrl,
      ssl:
        config.dbSslMode === 'require'
          ? {
              rejectUnauthorized: false
            }
          : undefined
    })
  : null;

async function upsertResource(resource) {
  if (!pool) {
    throw new Error('DATABASE_URL is not configured');
  }

  const text = `
    INSERT INTO fhir_resources (resource_type, resource_id, resource_version, payload, last_changed)
    VALUES ($1, $2, $3, $4, NOW())
    ON CONFLICT (resource_type, resource_id)
    DO UPDATE SET resource_version = EXCLUDED.resource_version,
                  payload = EXCLUDED.payload,
                  last_changed = NOW();
  `;

  const values = [
    resource.resourceType,
    resource.id,
    resource.meta?.versionId,
    resource
  ];

  await pool.query(text, values);
}

module.exports = {
  upsertResource
};
