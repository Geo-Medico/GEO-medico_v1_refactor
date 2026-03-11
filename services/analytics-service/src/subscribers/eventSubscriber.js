const { PubSub } = require('@google-cloud/pubsub');
const AnalyticsModel = require('../models/Analytics');
const { insertEvent } = require('../config/bigquery');

let pubsubClient = null;

const getClient = () => {
  if (pubsubClient) return pubsubClient;
  const projectId =
    process.env.PUBSUB_PROJECT_ID ||
    process.env.GCP_PROJECT_ID ||
    process.env.GOOGLE_CLOUD_PROJECT;
  if (!projectId) return null;
  pubsubClient = new PubSub({ projectId });
  console.log('PubSub analytics subscriber initialized for project:', projectId);
  return pubsubClient;
};

const handleEvent = async (message, source) => {
  try {
    const eventData = JSON.parse(message.data.toString());
    
    // Store in PostgreSQL
    await AnalyticsModel.recordEvent({
      eventType: eventData.type,
      eventSource: source,
      userId: eventData.userId || eventData.patientId,
      metadata: eventData,
      timestamp: eventData.timestamp,
    });

    // Store in BigQuery for advanced analytics
    if (process.env.BIGQUERY_DATASET) {
      await insertEvent(process.env.BIGQUERY_DATASET, 'events', {
        event_type: eventData.type,
        event_source: source,
        user_id: eventData.userId || eventData.patientId,
        metadata: JSON.stringify(eventData),
        timestamp: eventData.timestamp,
      });
    }

    console.log(`Processed ${source} event: ${eventData.type}`);
    message.ack();
  } catch (error) {
    console.error('Error processing event:', error);
    message.nack();
  }
};

const subscribeToEvents = () => {
  const client = getClient();
  if (!client) {
    console.warn('PubSub not configured, skipping event subscription');
    return;
  }

  const topics = [
    'auth-events',
    'provider-events',
    'appointment-events',
    'data-access-logs',
    'consent-events',
    'billing-events',
  ];

  topics.forEach((topicName) => {
    const subscription = client.subscription(`${topicName}-analytics`);

    subscription.on('message', (message) => handleEvent(message, topicName));
    subscription.on('error', (error) => {
      console.error(`Error with ${topicName} subscription:`, error);
    });

    console.log(`Subscribed to ${topicName}`);
  });
};

module.exports = { subscribeToEvents };
