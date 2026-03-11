const { PubSub } = require('@google-cloud/pubsub');

let pubsubClient = null;

const getClient = () => {
  if (pubsubClient) return pubsubClient;
  const projectId =
    process.env.PUBSUB_PROJECT_ID ||
    process.env.GCP_PROJECT_ID ||
    process.env.GOOGLE_CLOUD_PROJECT;
  if (!projectId) return null;
  pubsubClient = new PubSub({ projectId });
  console.log('PubSub initialized for project:', projectId);
  return pubsubClient;
};

const publishEvent = async (topicName, data) => {
  const client = getClient();
  if (!client) {
    console.warn('Pub/Sub not configured: PUBSUB_PROJECT_ID / GCP_PROJECT_ID not set');
    return;
  }
  try {
    const topic = client.topic(topicName);
    await topic.publishMessage({ data: Buffer.from(JSON.stringify(data)) });
    console.log(`Event published to ${topicName}`);
  } catch (error) {
    console.error(`Error publishing to ${topicName}:`, error.message);
  }
};

module.exports = { publishEvent };
