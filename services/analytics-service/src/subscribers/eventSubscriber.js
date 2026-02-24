const { PubSub } = require('@google-cloud/pubsub');
const AnalyticsModel = require('../models/Analytics');
const { insertEvent } = require('../config/bigquery');

let pubsubClient = null;

const initPubSub = () => {
  if (process.env.NODE_ENV === 'production' && process.env.PUBSUB_PROJECT_ID) {
    pubsubClient = new PubSub({ projectId: process.env.PUBSUB_PROJECT_ID });
  }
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
  if (!pubsubClient) {
    console.log('PubSub not configured, skipping event subscription');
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
    const subscription = pubsubClient.subscription(`${topicName}-analytics`);

    subscription.on('message', (message) => handleEvent(message, topicName));
    subscription.on('error', (error) => {
      console.error(`Error with ${topicName} subscription:`, error);
    });

    console.log(`Subscribed to ${topicName}`);
  });
};

initPubSub();

module.exports = { subscribeToEvents };
