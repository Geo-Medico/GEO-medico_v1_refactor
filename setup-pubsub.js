/**
 * One-time script to create all required Pub/Sub topics and subscriptions
 * Run: node setup-pubsub.js
 */
const { PubSub } = require('@google-cloud/pubsub');

const PROJECT_ID = 'ent-geomedico-dev';
const client = new PubSub({ projectId: PROJECT_ID });

const TOPICS = [
  'auth-events',
  'provider-events',
  'appointment-events',
  'data-access-logs',
  'consent-events',
  'billing-events',
  // Lab broadcast events — real-time SSE fan-out across all medical-records-service instances.
  // Per-instance subscriptions (lab-events-<uuid>) are created dynamically at service startup;
  // only the topic itself needs to exist beforehand.
  'lab-events',
];

const SUBSCRIPTIONS = [
  { sub: 'auth-events-analytics',        topic: 'auth-events' },
  { sub: 'provider-events-analytics',    topic: 'provider-events' },
  { sub: 'appointment-events-analytics', topic: 'appointment-events' },
  { sub: 'data-access-logs-analytics',   topic: 'data-access-logs' },
  { sub: 'consent-events-analytics',     topic: 'consent-events' },
  { sub: 'billing-events-analytics',     topic: 'billing-events' },
  // Note: lab-events subscriptions are per-instance (lab-events-<uuid>) and created
  // dynamically by medical-records-service on startup. No static subscription needed here.
];

async function ensureTopic(name) {
  try {
    await client.createTopic(name);
    console.log(`✓ Topic created: ${name}`);
  } catch (err) {
    if (err.code === 6) {
      console.log(`  Topic already exists: ${name}`);
    } else {
      console.error(`✗ Error creating topic ${name}:`, err.message);
    }
  }
}

async function ensureSubscription(subName, topicName) {
  const topic = client.topic(topicName);
  try {
    await topic.createSubscription(subName);
    console.log(`✓ Subscription created: ${subName} → ${topicName}`);
  } catch (err) {
    if (err.code === 6) {
      console.log(`  Subscription already exists: ${subName}`);
    } else {
      console.error(`✗ Error creating subscription ${subName}:`, err.message);
    }
  }
}

async function listAll() {
  const [topics] = await client.getTopics();
  console.log('\n--- Topics ---');
  topics.forEach(t => console.log(' ', t.name));

  const [subs] = await client.getSubscriptions();
  console.log('\n--- Subscriptions ---');
  subs.forEach(s => console.log(' ', s.name));
}

(async () => {
  console.log(`Setting up Pub/Sub for project: ${PROJECT_ID}\n`);

  for (const t of TOPICS) await ensureTopic(t);
  console.log();
  for (const { sub, topic } of SUBSCRIPTIONS) await ensureSubscription(sub, topic);

  await listAll();
  console.log('\nDone.');
})();
