'use strict';
require('dotenv').config();
const { MongoClient } = require('mongodb');
const { createApp, ensureIndexes, seedAdmin } = require('./app');

const cfg = {
  mongoUri: process.env.MONGODB_URI,
  dbName: process.env.MONGODB_DB || 'bizpro',
  jwtSecret: process.env.JWT_SECRET,
  port: parseInt(process.env.PORT, 10) || 3000,
  adminName: process.env.ADMIN_NAME,
  adminEmail: process.env.ADMIN_EMAIL,
  adminPassword: process.env.ADMIN_PASSWORD
};

(async () => {
  if (!cfg.mongoUri) { console.error('MONGODB_URI is missing – copy .env.example to .env and fill it in'); process.exit(1); }
  const client = new MongoClient(cfg.mongoUri);
  await client.connect();
  const db = client.db(cfg.dbName);
  await ensureIndexes(db);
  if (await seedAdmin(db, cfg)) console.log('Admin account created for', cfg.adminEmail);
  const app = createApp(db, cfg);
  app.listen(cfg.port, () => console.log(`Biz Pro running on http://localhost:${cfg.port}  (database: ${cfg.dbName})`));
  const stop = async () => { await client.close(); process.exit(0); };
  process.on('SIGINT', stop); process.on('SIGTERM', stop);
})().catch(e => { console.error('Could not start:', e.message); process.exit(1); });
