/**
 * GCP Pub/Sub event bus for lab-request events.
 *
 * Scalability design — fan-out pattern
 * ──────────────────────────────────────
 * Topic  : lab-events          (one shared topic)
 * Subs   : lab-events-<uuid>   (one per service instance, created at startup)
 *
 * Every instance pulls from its own subscription so ALL connected SSE clients
 * across ALL pods receive every event — even when running N replicas.
 *
 * Flow:
 *   [doctor/lab browser] → POST /api/lab-requests[/accept]
 *     → publishLabEvent()  →  GCP Pub/Sub topic "lab-events"
 *                                    ↓ fan-out ↓
 *                           instance-A sub  instance-B sub  instance-N sub
 *                                ↓                ↓               ↓
 *                          localBus.emit    localBus.emit   localBus.emit
 *                                ↓                ↓               ↓
 *                       SSE clients on A   SSE clients on B   …
 *
 * Local dev fallback (GCP_PUBSUB_ENABLED=false OR no PUBSUB_PROJECT_ID):
 *   publishLabEvent() emits directly to localBus — no GCP call needed.
 *
 * Other services (existing publishEvent helper) are unchanged below.
 */

const { PubSub } = require('@google-cloud/pubsub');
const { EventEmitter } = require('events');
const crypto = require('crypto');

// ── Configuration ────────────────────────────────────────────────────────────
const projectId = process.env.PUBSUB_PROJECT_ID || process.env.GCP_PROJECT_ID || process.env.GOOGLE_CLOUD_PROJECT;
const enabled   = process.env.GCP_PUBSUB_ENABLED !== 'false' && !!projectId;

// ── Existing generic publish helper (unchanged) ──────────────────────────────
let pubsubClient = null;

const getClient = () => {
  if (pubsubClient) return pubsubClient;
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
  } catch (error) {
    console.error(`Error publishing to ${topicName}:`, error.message);
  }
};

// =============================================================================
// LAB-EVENTS — fan-out streaming bus
// =============================================================================

const LAB_TOPIC_NAME = 'lab-events';

// Unique ID for this process instance
const instanceId = crypto.randomBytes(6).toString('hex');
const LAB_SUB_NAME = `lab-events-${instanceId}`;

// Local EventEmitter — all SSE /stream handlers listen here.
// In production it is fed by GCP Pub/Sub pull; in dev it is fed directly.
const localBus = new EventEmitter();
localBus.setMaxListeners(1000); // up to 1000 concurrent SSE connections per instance

let labTopicRef        = null;
let labSubscriptionRef = null;

/**
 * Initialize the lab-events Pub/Sub bus:
 *   1. Auto-create `lab-events` topic if absent.
 *   2. Create a per-instance pull subscription (24 h auto-expiry).
 *   3. Forward pulled messages to localBus so SSE handlers receive them.
 */
async function initPubSub() {
  if (!enabled) {
    console.log('[LabEvents] GCP_PUBSUB_ENABLED=false or no project ID — using in-process bus (single-instance / dev mode)');
    return;
  }

  try {
    const client = getClient();

    // 1. Ensure topic exists
    labTopicRef = client.topic(LAB_TOPIC_NAME);
    try {
      await labTopicRef.create();
      console.log(`[LabEvents] Topic created: ${LAB_TOPIC_NAME}`);
    } catch (err) {
      if (err.code === 6) {
        console.log(`[LabEvents] Topic already exists: ${LAB_TOPIC_NAME}`);
      } else {
        throw err;
      }
    }

    // 2. Per-instance subscription
    //    expirationPolicy TTL = 24 h  → auto-deleted if pod hard-crashes without shutdown()
    //    messageRetentionDuration = 10 min  → we only need messages while alive
    try {
      await labTopicRef.createSubscription(LAB_SUB_NAME, {
        expirationPolicy:         { ttl: { seconds: 86400 } },
        messageRetentionDuration: { seconds: 600 },
        ackDeadlineSeconds:       30,
        enableMessageOrdering:    false,
      });
      console.log(`[LabEvents] Subscription created: ${LAB_SUB_NAME}`);
    } catch (err) {
      if (err.code !== 6) throw err; // ALREADY_EXISTS is fine on hot-reload
    }

    // 3. Pull subscriber → local bus
    labSubscriptionRef = client.subscription(LAB_SUB_NAME, {
      flowControl: { maxMessages: 100 },
    });

    labSubscriptionRef.on('message', (msg) => {
      try {
        const payload = JSON.parse(msg.data.toString());
        localBus.emit('lab_event', payload);
        msg.ack();
      } catch (parseErr) {
        console.error('[LabEvents] Failed to parse message:', parseErr.message);
        msg.nack();
      }
    });

    labSubscriptionRef.on('error', (err) => {
      // Transient errors are self-healing via the library's built-in retry
      console.error('[LabEvents] Subscription error:', err.message);
    });

    console.log(`[LabEvents] Pub/Sub active — project: ${projectId}, instance: ${instanceId}`);
  } catch (err) {
    console.error('[LabEvents] Init failed — degrading to in-process bus:', err.message);
    labTopicRef        = null;
    labSubscriptionRef = null;
  }
}

/**
 * Publish a lab event to all instances.
 *
 * Production (Pub/Sub enabled):
 *   Publishes to `lab-events` topic → every instance's subscription receives
 *   it → forwarded to that instance's SSE clients via localBus.
 *
 * Dev / fallback:
 *   Emits directly to localBus (single-instance, no GCP needed).
 *
 * @param {string} event  'new_request' | 'request_accepted'
 * @param {object} data   Event payload
 */
async function publishLabEvent(event, data) {
  const payload = { event, ...data, instanceId, publishedAt: new Date().toISOString() };

  if (labTopicRef) {
    try {
      await labTopicRef.publishMessage({ data: Buffer.from(JSON.stringify(payload)) });
      return; // received by all instances via their pull subscriptions
    } catch (err) {
      console.error('[LabEvents] Publish failed — falling back to local emit:', err.message);
    }
  }

  // Dev / fallback: direct local emit
  localBus.emit('lab_event', payload);
}

/**
 * Graceful shutdown — close listener and delete per-instance subscription.
 * Called automatically on SIGTERM / SIGINT.
 */
async function shutdownPubSub() {
  console.log('[LabEvents] Shutting down…');
  if (labSubscriptionRef) {
    labSubscriptionRef.removeAllListeners();
    await labSubscriptionRef.close().catch(() => {});
  }
  if (pubsubClient && enabled && labSubscriptionRef) {
    try {
      await pubsubClient.subscription(LAB_SUB_NAME).delete();
      console.log(`[LabEvents] Subscription deleted: ${LAB_SUB_NAME}`);
    } catch (_) { /* already expired or never created */ }
  }
}

process.on('SIGTERM', () => shutdownPubSub().catch(() => {}));
process.on('SIGINT',  () => shutdownPubSub().catch(() => {}));

// =============================================================================
module.exports = { publishEvent, initPubSub, publishLabEvent, localBus, LAB_TOPIC_NAME };
