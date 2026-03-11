const dotenv = require('dotenv');
dotenv.config();

const PROJECT_ID = process.env.FHIR_PROJECT_ID || process.env.PROJECT_ID || 'geomedico-dev';
const REGION = process.env.FHIR_REGION || 'us-east4';
const DATASET_ID = process.env.FHIR_DATASET || 'healthcare-platform';
const STORE_ID = process.env.FHIR_STORE || 'prod-fhir';

const datasetPath = `projects/${PROJECT_ID}/locations/${REGION}/datasets/${DATASET_ID}/fhirStores/${STORE_ID}`;

module.exports = {
  port: Number(process.env.PORT || 3011),
  databaseUrl: process.env.DATABASE_URL,
  dbSslMode: process.env.DB_SSLMODE || 'prefer',
  requireConsent: process.env.REQUIRE_CONSENT === 'true',
  projectId: PROJECT_ID,
  datasetPath,
  fhirBaseUrl: `https://healthcare.googleapis.com/v1/${datasetPath}/fhir`
};
