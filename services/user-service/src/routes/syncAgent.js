/**
 * Sync Agent — keeps PostgreSQL (healthcaredb) and MongoDB in sync.
 *
 * Endpoints (all require admin role):
 *   POST /api/sync/run          — trigger a full sync immediately
 *   GET  /api/sync/status       — last sync result + auto-sync schedule info
 *   POST /api/sync/schedule     — enable/disable auto-sync and set interval (minutes)
 *
 * Auto-sync runs every SYNC_INTERVAL_MINUTES (default 60) in the background.
 */

const express = require('express');
const { pool } = require('../config/database');
const { getCollection } = require('../config/mongo');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');

const router = express.Router();

// ─── State ───────────────────────────────────────────────────────────────────
let lastSyncResult = null;   // { startedAt, finishedAt, upserted, deleted, errors, status }
let autoSyncTimer  = null;
let autoSyncEnabled = true;
let autoSyncIntervalMs = (parseInt(process.env.SYNC_INTERVAL_MINUTES) || 60) * 60 * 1000;

// ─── Core sync logic ─────────────────────────────────────────────────────────
async function runSync() {
  const startedAt = new Date().toISOString();
  const errors = [];
  let upserted = 0;
  let deleted  = 0;

  try {
    const col = getCollection('users');
    if (!col) throw new Error('MongoDB collection unavailable');

    // 1. Fetch all users from PostgreSQL, enriched with dept assignment from nurses/providers
    const { rows: pgUsers } = await pool.query(
      `SELECT u.id, u.email, u.first_name, u.last_name, u.role, u.phone, u.is_active,
              u.email_verified, u.approval_status, u.created_at, u.updated_at,
              COALESCE(n.department_id, p.department_id) AS department_id
       FROM users u
       LEFT JOIN nurses n ON n.user_id = u.user_id
       LEFT JOIN providers p ON LOWER(p.email) = LOWER(u.email)
                             AND p.type NOT IN ('hospital', 'lab', 'pharmacy')
       ORDER BY u.id`
    );

    // 2. Upsert every PG user into MongoDB
    const pgIdSet = new Set();
    for (const user of pgUsers) {
      try {
        const doc = { ...user, _id: Number(user.id) };
        pgIdSet.add(doc._id);
        await col.updateOne({ _id: doc._id }, { $set: doc }, { upsert: true });
        upserted++;
      } catch (err) {
        errors.push(`upsert id=${user.id}: ${err.message}`);
      }
    }

    // 3. Remove MongoDB documents that no longer exist in PostgreSQL
    const cursor = col.find({}, { projection: { _id: 1 } });
    const mongoIds = [];
    await cursor.forEach((doc) => mongoIds.push(doc._id));

    const orphanIds = mongoIds.filter((id) => !pgIdSet.has(id));
    if (orphanIds.length) {
      const delResult = await col.deleteMany({ _id: { $in: orphanIds } });
      deleted = delResult.deletedCount;
    }

    lastSyncResult = {
      startedAt,
      finishedAt: new Date().toISOString(),
      upserted,
      deleted,
      pgTotal: pgUsers.length,
      mongoTotal: await col.countDocuments(),
      errors,
      status: errors.length ? 'partial' : 'ok',
    };
  } catch (err) {
    lastSyncResult = {
      startedAt,
      finishedAt: new Date().toISOString(),
      upserted,
      deleted,
      errors: [err.message],
      status: 'error',
    };
  }

  console.log(`[SyncAgent] ${lastSyncResult.status.toUpperCase()} — upserted=${upserted} deleted=${deleted} errors=${errors.length}`);
  return lastSyncResult;
}

// ─── Auto-sync scheduler ─────────────────────────────────────────────────────
function startAutoSync() {
  if (autoSyncTimer) clearInterval(autoSyncTimer);
  if (!autoSyncEnabled) return;
  autoSyncTimer = setInterval(() => {
    console.log('[SyncAgent] Auto-sync triggered');
    runSync();
  }, autoSyncIntervalMs);
  console.log(`[SyncAgent] Auto-sync enabled every ${autoSyncIntervalMs / 60000} min`);
}

function stopAutoSync() {
  if (autoSyncTimer) {
    clearInterval(autoSyncTimer);
    autoSyncTimer = null;
  }
}

// Start auto-sync when the module loads
startAutoSync();

// ─── Routes ──────────────────────────────────────────────────────────────────
const adminOnly = [authMiddleware, roleMiddleware('admin')];

/** POST /api/sync/run — trigger a full sync now */
router.post('/run', ...adminOnly, async (req, res) => {
  try {
    const result = await runSync();
    res.json({ message: 'Sync complete', result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/** GET /api/sync/status — last sync result + schedule info */
router.get('/status', ...adminOnly, (req, res) => {
  res.json({
    lastSync: lastSyncResult || { status: 'never_run' },
    autoSync: {
      enabled: autoSyncEnabled,
      intervalMinutes: autoSyncIntervalMs / 60000,
      nextRunAt: autoSyncTimer
        ? new Date(Date.now() + autoSyncIntervalMs).toISOString()
        : null,
    },
  });
});

/** POST /api/sync/schedule — configure auto-sync */
router.post('/schedule', ...adminOnly, (req, res) => {
  const { enabled, intervalMinutes } = req.body;

  if (typeof enabled === 'boolean') autoSyncEnabled = enabled;
  if (typeof intervalMinutes === 'number' && intervalMinutes >= 1) {
    autoSyncIntervalMs = Math.floor(intervalMinutes) * 60 * 1000;
  }

  stopAutoSync();
  if (autoSyncEnabled) startAutoSync();

  res.json({
    message: 'Schedule updated',
    autoSync: {
      enabled: autoSyncEnabled,
      intervalMinutes: autoSyncIntervalMs / 60000,
    },
  });
});

/**
 * POST /api/sync/dept-update — internal endpoint (no JWT required)
 * Called by other services (e.g. provider-service) to immediately push a
 * department_id change to the MongoDB user document identified by email.
 *
 * Body: { email: string, departmentId: number|null }
 *
 * This is intentionally auth-free because it is only reachable from within
 * the Docker private network (not exposed externally via the API gateway).
 */
router.post('/dept-update', async (req, res) => {
  try {
    const { email, departmentId } = req.body;
    if (!email) return res.status(400).json({ error: 'email required' });

    const col = getCollection('users');
    if (!col) return res.status(503).json({ error: 'MongoDB unavailable' });

    // Find PostgreSQL user id by email so we can match the MongoDB _id
    const { rows } = await pool.query('SELECT id FROM users WHERE LOWER(email) = LOWER($1)', [email]);
    if (!rows[0]) return res.status(404).json({ error: 'User not found' });

    await col.updateOne(
      { _id: Number(rows[0].id) },
      { $set: { department_id: departmentId !== undefined ? departmentId : null } },
      { upsert: false }
    );

    res.json({ ok: true });
  } catch (err) {
    console.error('[sync/dept-update]', err.message);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
