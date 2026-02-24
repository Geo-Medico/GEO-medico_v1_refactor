const { BigQuery } = require('@google-cloud/bigquery');

let bigquery = null;

const initBigQuery = () => {
  if (process.env.NODE_ENV === 'production' && process.env.BIGQUERY_PROJECT) {
    bigquery = new BigQuery({
      projectId: process.env.BIGQUERY_PROJECT,
    });
  }
};

const insertEvent = async (datasetId, tableId, row) => {
  if (!bigquery) {
    console.log('BigQuery not configured, skipping insert');
    return;
  }

  try {
    await bigquery.dataset(datasetId).table(tableId).insert([row]);
    console.log(`Inserted row into ${datasetId}.${tableId}`);
  } catch (error) {
    console.error('Error inserting into BigQuery:', error);
  }
};

const query = async (sqlQuery) => {
  if (!bigquery) {
    console.log('BigQuery not configured');
    return [];
  }

  try {
    const [rows] = await bigquery.query({ query: sqlQuery });
    return rows;
  } catch (error) {
    console.error('Error querying BigQuery:', error);
    throw error;
  }
};

initBigQuery();

module.exports = { insertEvent, query };
