const { MongoClient } = require('mongodb');

const uri    = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/healthcare';
const dbName = process.env.MONGODB_DB  || 'healthcare';

let client;
let db;

async function connectMongo() {
  if (db) return db;
  client = new MongoClient(uri, { maxPoolSize: 5 });
  await client.connect();
  db = client.db(dbName);
  console.log(`[provider-service] Connected to MongoDB at ${uri}/${dbName}`);
  return db;
}

function getDb() {
  return db;
}

function getCollection(name) {
  if (!db) throw new Error('MongoDB not connected');
  return db.collection(name);
}

async function closeMongo() {
  if (client) {
    await client.close();
    db     = null;
    client = null;
  }
}

module.exports = { connectMongo, getDb, getCollection, closeMongo };
