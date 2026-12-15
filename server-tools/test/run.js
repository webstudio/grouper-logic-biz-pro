const path = require('path');
const { createApp, ensureIndexes, seedAdmin } = require('../biz-pro-server/app');
const db = require('./fakedb')();
(async () => {
  await ensureIndexes(db);
  await seedAdmin(db, { adminName: 'Safdar Abbas', adminEmail: 'admin@test.local', adminPassword: 'secret123' });
  const app = createApp(db, { jwtSecret: 'x'.repeat(40), publicDir: path.join(__dirname, '../biz-pro-server/public') });
  const outer = require('../biz-pro-server/node_modules/express')();
  outer.get('/__dump', (req, res) => res.json(Object.fromEntries(Object.entries(db._cs).map(([k, c]) => [k, [...c.m.values()].map(d => ({ _id: d._id, path: d.path, name: d.name, no: d.no, deleted: d.deleted, rev: d.rev, size: (d.json || d.data || '').length }))]))));
  outer.use(app); outer.listen(4555, () => console.log('test server on 4555'));
})();
