const { PubSub } = require('@google-cloud/pubsub');

let pubsubClient = null;

const initPubSub = () => {
  if (process.env.NODE_ENV === 'production' && process.env.PUBSUB_PROJECT_ID) {
    pubsubClient = new PubSub({ projectId: process.env.PUBSUB_PROJECT_ID });
  }
};

const publishEvent = async (topicName, data) => {
  if (!pubsubClient) {
    console.log('Pub/Sub not configured, event not published:', topicName);
    return;
  }
  try {
    const topic = pubsubClient.topic(topicName);
    await topic.publish(Buffer.from(JSON.stringify(data)));
  } catch (error) {
    console.error('Error publishing event:', error);
  }
};

initPubSub();
module.exports = { publishEvent };
