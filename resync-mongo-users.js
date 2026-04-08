/**
 * resync-mongo-users.js
 * Full bidirectional sync: PostgreSQL users → MongoDB users collection.
 * Run inside the user-service container:
 *   docker exec healthcare-user-service-1 node /tmp/resync-mongo-users.js
 */

const { Pool } = require('pg');
const { MongoClient } = require('mongodb');

const pgPool = new Pool({
  host: process.env.DB_HOST || 'postgres',
  port: parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME || 'healthcaredb',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres123',
});

const mongoUri = process.env.MONGODB_URI || 'mongodb://mongoadmin:changeme_mongo_dev@mongodb:27017/healthcare?authSource=admin';

async function run() {
  const mongo = new MongoClient(mongoUri);
  try {
    await mongo.connect();
    const db = mongo.db('healthcare');
    const col = db.collection('users');

    // 1. Fetch all users from PostgreSQL
    const pgResult = await pgPool.query(
      `SELECT id, email, first_name, last_name, role, phone, is_active, email_verified,
              approval_status, created_at, updated_at
       FROM users ORDER BY id`
    );
    const pgUsers = pgResult.rows;
    console.log(`PostgreSQL: ${pgUsers.length} users`);

    // 2. Upsert each PG user into MongoDB
    let upserted = 0;
    for (const user of pgUsers) {
      const doc = { ...user, _id: Number(user.id) };
      await col.updateOne({ _id: doc._id }, { $set: doc }, { upsert: true });
      upserted++;
    }
    console.log(`MongoDB: upserted ${upserted} users from PostgreSQL`);

    // 3. Delete MongoDB users that no longer exist in PostgreSQL
    const pgIds = new Set(pgUsers.map((u) => Number(u.id)));
    const mongoCursor = col.find({}, { projection: { _id: 1 } });
    const mongoIds = [];
    await mongoCursor.forEach((doc) => mongoIds.push(doc._id));

    const orphanIds = mongoIds.filter((id) => !pgIds.has(id));
    if (orphanIds.length > 0) {
      const delResult = await col.deleteMany({ _id: { $in: orphanIds } });
      console.log(`MongoDB: deleted ${delResult.deletedCount} orphan records (IDs: ${orphanIds.join(', ')})`);
    } else {
      console.log('MongoDB: no orphan records found');
    }

    // 4. Summary
    const mongoCount = await col.countDocuments();
    console.log(`\nSync complete. MongoDB users collection now has ${mongoCount} documents.`);

  } catch (err) {
    console.error('Sync error:', err);
    process.exit(1);
  } finally {
    await mongo.close();
    await pgPool.end();
  }
}

run();
