'use strict';
/*
 * Grouper Logic Biz Pro – API server (Express + MongoDB)
 * Collections:
 *   users    – login accounts (admin / staff)
 *   records  – every quotation, invoice, client, job, report… one document each
 *   media    – photos, scanned copies and other files from reports
 *   meta     – revision counter used for syncing between devices
 */
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const compression = require('compression');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

function createApp(db, cfg) {
  const users = db.collection('users');
  const records = db.collection('records');
  const media = db.collection('media');
  const meta = db.collection('meta');
  const tickets = db.collection('tickets');
  const SECRET = cfg.jwtSecret;
  if (!SECRET || SECRET.length < 16) throw new Error('JWT_SECRET must be set (at least 16 characters)');

  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(compression());
  app.use(express.json({ limit: '60mb' }));
  app.use((req, res, next) => {
    res.set({ 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'SAMEORIGIN', 'Referrer-Policy': 'same-origin' });
    next();
  });

  const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
  const pub = (u) => ({ id: String(u._id), name: u.name, email: u.email, role: u.role, teamId: u.teamId || '', clientId: u.clientId || '', active: u.active !== false, createdAt: u.createdAt, lastLogin: u.lastLogin || null });
  const sign = (u) => jwt.sign({ sub: String(u._id), role: u.role }, SECRET, { expiresIn: '30d' });
  const normEmail = (e) => String(e || '').trim().toLowerCase();
  const strongEnough = (p) => typeof p === 'string' && p.length >= 6;

  async function nextRev(n = 1) {
    const r = await meta.findOneAndUpdate({ _id: 'rev' }, { $inc: { seq: n } }, { upsert: true, returnDocument: 'after' });
    const doc = r && r.value !== undefined && r.ok !== undefined ? r.value : r; // driver v4 / v5+
    return doc.seq;
  }

  /* ---------- login rate limit (per IP) ---------- */
  const tries = new Map();
  const limited = (ip) => { const t = tries.get(ip); return t && t.n >= 8 && Date.now() - t.at < 15 * 60e3; };
  const fail = (ip) => { const t = tries.get(ip) || { n: 0, at: Date.now() }; if (Date.now() - t.at > 15 * 60e3) { t.n = 0; t.at = Date.now(); } t.n++; tries.set(ip, t); };

  /* ---------- auth middleware ---------- */
  const auth = wrap(async (req, res, next) => {
    const h = req.get('authorization') || '';
    const tok = h.startsWith('Bearer ') ? h.slice(7) : '';
    let p; try { p = jwt.verify(tok, SECRET); } catch (e) { return res.status(401).json({ error: 'Please log in again' }); }
    const u = await users.findOne({ _id: p.sub });
    if (!u || u.active === false) return res.status(401).json({ error: 'Account disabled' });
    req.user = u; next();
  });
  const admin = (req, res, next) => ['admin', 'owner'].includes(req.user.role) ? next() : res.status(403).json({ error: 'Admins only' });
  const staff = (req, res, next) => req.user.role === 'customer' ? res.status(403).json({ error: 'Not available for customer accounts' }) : next();
  const ROLE = (r) => ['admin', 'owner', 'staff', 'customer'].includes(r) ? r : 'staff';

  /* ---------- public ---------- */
  app.get('/api/health', wrap(async (req, res) => {
    const n = await users.countDocuments({});
    res.json({ app: 'bizpro', ok: true, needsSetup: n === 0 });
  }));

  // first admin account – only works while there are no users at all
  app.post('/api/auth/setup', wrap(async (req, res) => {
    if (await users.countDocuments({}) > 0) return res.status(403).json({ error: 'Setup already done' });
    const { name, email, password } = req.body || {};
    if (!name || !normEmail(email) || !strongEnough(password)) return res.status(400).json({ error: 'Name, email and a password of at least 6 characters are required' });
    const u = { _id: crypto.randomUUID(), name: String(name).trim(), email: normEmail(email), hash: await bcrypt.hash(password, 10), role: 'admin', active: true, createdAt: new Date() };
    await users.insertOne(u);
    res.json({ token: sign(u), user: pub(u) });
  }));

  app.post('/api/auth/login', wrap(async (req, res) => {
    const ip = req.ip;
    if (limited(ip)) return res.status(429).json({ error: 'Too many attempts. Try again in 15 minutes.' });
    const { email, password } = req.body || {};
    const u = await users.findOne({ email: normEmail(email) });
    if (!u || u.active === false || !(await bcrypt.compare(String(password || ''), u.hash))) { fail(ip); return res.status(401).json({ error: 'Wrong email or password' }); }
    tries.delete(ip);
    await users.updateOne({ _id: u._id }, { $set: { lastLogin: new Date() } });
    res.json({ token: sign(u), user: pub(u) });
  }));

  app.get('/api/auth/me', auth, (req, res) => res.json({ user: pub(req.user) }));

  app.post('/api/auth/password', auth, wrap(async (req, res) => {
    const { current, password } = req.body || {};
    if (!(await bcrypt.compare(String(current || ''), req.user.hash))) return res.status(400).json({ error: 'Current password is wrong' });
    if (!strongEnough(password)) return res.status(400).json({ error: 'New password must be at least 6 characters' });
    await users.updateOne({ _id: req.user._id }, { $set: { hash: await bcrypt.hash(password, 10) } });
    res.json({ ok: true });
  }));

  /* ---------- users (admin) ---------- */
  app.get('/api/users', auth, admin, wrap(async (req, res) => {
    const list = await users.find({}).toArray();
    res.json({ users: list.map(pub).sort((a, b) => String(a.name).localeCompare(b.name)) });
  }));
  app.post('/api/users', auth, admin, wrap(async (req, res) => {
    const { name, email, password, role, teamId, clientId } = req.body || {};
    if (!name || !normEmail(email) || !strongEnough(password)) return res.status(400).json({ error: 'Name, email and a password of at least 6 characters are required' });
    if (await users.findOne({ email: normEmail(email) })) return res.status(400).json({ error: 'This email is already used' });
    const u = { _id: crypto.randomUUID(), name: String(name).trim(), email: normEmail(email), hash: await bcrypt.hash(password, 10), role: ROLE(role), teamId: typeof teamId === 'string' ? teamId.slice(0, 80) : '', clientId: typeof clientId === 'string' ? clientId.slice(0, 80) : '', active: true, createdAt: new Date() };
    await users.insertOne(u);
    res.json({ user: pub(u) });
  }));
  app.patch('/api/users/:id', auth, admin, wrap(async (req, res) => {
    const u = await users.findOne({ _id: req.params.id });
    if (!u) return res.status(404).json({ error: 'User not found' });
    const b = req.body || {}, set = {};
    if (b.name) set.name = String(b.name).trim();
    if (b.role) set.role = ROLE(b.role);
    if (typeof b.clientId === 'string') set.clientId = b.clientId.slice(0, 80);
    if (typeof b.active === 'boolean') set.active = b.active;
    if (typeof b.teamId === 'string') set.teamId = b.teamId.slice(0, 80);
    if (b.password) { if (!strongEnough(b.password)) return res.status(400).json({ error: 'Password must be at least 6 characters' }); set.hash = await bcrypt.hash(b.password, 10); }
    if (String(u._id) === String(req.user._id) && (set.active === false || (set.role && !['admin', 'owner'].includes(set.role)))) return res.status(400).json({ error: 'You cannot disable or demote your own account' });
    await users.updateOne({ _id: u._id }, { $set: set });
    res.json({ user: pub(Object.assign(u, set)) });
  }));
  app.delete('/api/users/:id', auth, admin, wrap(async (req, res) => {
    if (req.params.id === String(req.user._id)) return res.status(400).json({ error: 'You cannot delete your own account' });
    await users.deleteOne({ _id: req.params.id });
    res.json({ ok: true });
  }));

  /* ---------- data sync ---------- */
  // pull: everything (since=0) or only what changed after a revision
  app.get('/api/state', auth, staff, wrap(async (req, res) => {
    const since = Math.max(0, parseInt(req.query.since, 10) || 0);
    const filter = since ? { rev: { $gt: since } } : { deleted: { $ne: true } };
    // ?paths=jobs,clients – only some lists (used by the team mobile app)
    const paths = String(req.query.paths || '').split(',').map(x => x.trim()).filter(Boolean).slice(0, 30);
    if (paths.length) filter.path = { $in: paths };
    const docs = await records.find(filter).toArray();
    const top = await meta.findOne({ _id: 'rev' });
    res.json({
      rev: (top && top.seq) || 0,
      docs: docs.map(d => ({ key: d._id, json: d.deleted ? null : d.json, deleted: !!d.deleted, by: d.updatedByName || '' }))
    });
  }));

  // searchable fields copied out of each record (handy for reports / MongoDB Compass)
  const pick = (o) => {
    if (!o || typeof o !== 'object' || Array.isArray(o)) return {};
    const s = (v) => v === undefined || v === null || typeof v === 'object' ? undefined : String(v).slice(0, 200);
    const f = { companyId: s(o.companyId), no: s(o.no || o.number || o.ref), name: s(o.client || o.clientName || o.name || o.title || o.subject), status: s(o.status), date: s(o.date) };
    Object.keys(f).forEach(k => f[k] === undefined && delete f[k]);
    return f;
  };

  // push: upserts + deletes from one device
  app.post('/api/sync', auth, staff, wrap(async (req, res) => {
    const up = Array.isArray(req.body && req.body.upserts) ? req.body.upserts : [];
    const del = Array.isArray(req.body && req.body.deletes) ? req.body.deletes : [];
    const n = up.length + del.length;
    if (!n) { const t = await meta.findOne({ _id: 'rev' }); return res.json({ rev: (t && t.seq) || 0 }); }
    const last = await nextRev(n);
    let r = last - n;
    const now = new Date(), by = String(req.user._id), byName = req.user.name;
    const ops = [];
    // signatures given by customers online are never lost when the office saves an older copy of the same document
    const SIGNED = /^i:(quotes|proposals|certs|insp\.reports|psr\.reports|wtc\.docs|acr\.docs|dsr\.docs|sir\.docs|dos\.docs):/;
    const olds = new Map();
    const keys = up.filter(u => u && typeof u.key === 'string' && SIGNED.test(u.key)).map(u => u.key);
    if (keys.length) (await records.find({ _id: { $in: keys } }).toArray()).forEach(d => { try { if (d.json && !d.deleted) olds.set(d._id, JSON.parse(d.json)); } catch (e) { } });
    const keepSign = (key, data) => {
      const o = olds.get(key); if (!o) return false; let ch = false;
      if (o.custSign && o.custSign.via === 'customer-app' && !data.custSign && !(data.custSignRemovedAt > (o.custSign.at || 0))) { data.custSign = o.custSign; data.acceptedAt = data.acceptedAt || o.acceptedAt; if (data.status !== 'Rejected') data.status = 'Accepted'; ch = true; }
      if (o.signedVia === 'customer-app' && o.customerSign && !data.customerSign && !(data.custSignRemovedAt > (o.signedAt || 0))) { ['customerSign', 'customerName', 'signedAt', 'signedVia', 'signedBy'].forEach(k => { data[k] = o[k]; }); data.status = 'Signed'; ch = true; }
      // report signatures from any user (team app, customer app, office) are merged, never overwritten by an older copy
      if (Array.isArray(o.signs) && o.signs.length) {
        const gone = new Set([...(o.signsRemoved || []), ...(data.signsRemoved || [])]), have = new Set((data.signs || []).map(x => x && x.id));
        const add = o.signs.filter(x => x && x.id && !have.has(x.id) && !gone.has(x.id));
        if (add.length || (data.signs || []).some(x => x && gone.has(x.id))) { data.signs = (data.signs || []).filter(x => x && !gone.has(x.id)).concat(add).sort((a, b) => (a.at || 0) - (b.at || 0)); ch = true; }
        if (gone.size) data.signsRemoved = [...gone].slice(-200);
      }
      return ch;
    };
    for (const u of up) {
      if (!u || typeof u.key !== 'string' || typeof u.json !== 'string') continue;
      const m = /^i:([^:]+):/.exec(u.key);
      let data; try { data = JSON.parse(u.json); } catch (e) { continue; }
      if (SIGNED.test(u.key) && keepSign(u.key, data)) u.json = JSON.stringify(data);
      ops.push({ updateOne: { filter: { _id: u.key }, update: { $set: Object.assign({ kind: u.key[0], path: m ? m[1] : u.key.slice(2), json: u.json, deleted: false, rev: ++r, updatedAt: now, updatedBy: by, updatedByName: byName }, pick(data)) }, upsert: true } });
    }
    for (const k of del) {
      if (typeof k !== 'string') continue;
      ops.push({ updateOne: { filter: { _id: k }, update: { $set: { json: null, deleted: true, rev: ++r, updatedAt: now, updatedBy: by, updatedByName: byName } }, upsert: true } });
    }
    if (ops.length) await records.bulkWrite(ops, { ordered: false });
    res.json({ rev: last });
  }));

  /* ---------- media (photos / scans) ---------- */
  const MID = /^[\w.\-]{1,120}$/;
  app.get('/api/media', auth, staff, wrap(async (req, res) => {
    const list = await media.find({}, { projection: { _id: 1 } }).toArray();
    res.json({ ids: list.map(m => m._id) });
  }));
  app.get('/api/media/:id', auth, wrap(async (req, res) => {
    if (!MID.test(req.params.id)) return res.status(400).json({ error: 'Bad id' });
    if (req.user.role === 'customer' && !(await customerMedia(req.user, req.params.id))) return res.status(404).json({ error: 'Not found' });
    const m = await media.findOne({ _id: req.params.id });
    if (!m) return res.status(404).json({ error: 'Not found' });
    res.json({ id: m._id, data: m.data });
  }));
  app.put('/api/media/:id', auth, wrap(async (req, res) => {
    if (!MID.test(req.params.id)) return res.status(400).json({ error: 'Bad id' });
    const data = req.body && req.body.data;
    if (typeof data !== 'string' || data.length > 15e6) return res.status(400).json({ error: 'File missing or larger than ~11 MB' });
    if (req.user.role === 'customer') {
      if (!req.params.id.startsWith('tk_')) return res.status(403).json({ error: 'Not allowed' });
      const ex = await media.findOne({ _id: req.params.id });
      if (ex && ex.updatedBy !== String(req.user._id)) return res.status(403).json({ error: 'Not allowed' });
    }
    await media.updateOne({ _id: req.params.id }, { $set: { data, size: data.length, updatedAt: new Date(), updatedBy: String(req.user._id) } }, { upsert: true });
    res.json({ ok: true });
  }));
  app.delete('/api/media/:id', auth, staff, wrap(async (req, res) => {
    if (!MID.test(req.params.id)) return res.status(400).json({ error: 'Bad id' });
    await media.deleteOne({ _id: req.params.id });
    res.json({ ok: true });
  }));

  /* ---------- customer portal: only this customer's own documents ---------- */
  const lc = (v) => String(v || '').trim().toLowerCase();
  // ids of the clients that exist now: a document whose client id is no longer a client (re-imported, merged) is matched by name
  const KC = { at: 0, set: new Set() };
  async function refreshKC() { if (Date.now() - KC.at < 30000) return; const L = await records.find({ path: 'clients', deleted: { $ne: true } }, { projection: { _id: 1 } }).toArray(); KC.set = new Set(L.map(d => String(d._id).replace(/^i:clients:/, ''))); KC.at = Date.now(); }
  async function clientOf(u) {
    if (!u.clientId) return null;
    await refreshKC();
    const r = await records.findOne({ _id: 'i:clients:' + u.clientId });
    if (!r || r.deleted || !r.json) return null;
    try { return JSON.parse(r.json); } catch (e) { return null; }
  }
  const belongs = (o, cl) => {
    if (!o || !cl) return false;
    const c = o.client, ids = [o.clientId, c && typeof c === 'object' ? c.clientId : null].filter(Boolean);
    if (ids.length && (ids.includes(cl.id) || ids.some(i => KC.set.has(i)))) return ids.includes(cl.id);
    const n = typeof c === 'string' ? c : (c && c.name) || o.clientName || '';
    return !!n && lc(n) === lc(cl.name);
  };
  async function portalData(u) {
    const cl = await clientOf(u);
    if (!cl) return null;
    const docs = await records.find({ path: { $in: ['jobs', 'psr.reports', 'insp.reports', 'wtc.docs', 'acr.docs', 'dsr.docs', 'sir.docs', 'dos.docs', 'invoices', 'quotes', 'proposals', 'certs', 'companies'] }, deleted: { $ne: true } }).toArray();
    const out = { client: { id: cl.id, name: cl.name, contact: cl.contact || '', phone: cl.phone || cl.mainPhone || '', email: cl.email || '', address: cl.address || '' }, companies: [], jobs: [], reports: [], insp: [], wtc: [], acr: [], dsr: [], sir: [], dos: [], invoices: [], quotes: [], proposals: [], certs: [] };
    const used = new Set();
    for (const d of docs) {
      if (d.kind !== 'i') continue;
      let o; try { o = JSON.parse(d.json); } catch (e) { continue; }
      if (d.path === 'companies') { out.companies.push({ id: o.id, name: o.name, color: o.color, accent: o.accent, logo: o.logo || null, initials: o.initials, phone: o.phone, email: o.email, web: o.web, currency: o.currency, address: o.address || '', ntn: o.ntn || '', taxIdLabel: o.taxIdLabel || '', taxLabel: o.taxLabel || '' }); continue; }
      if (!belongs(o, cl)) continue;
      used.add(o.companyId);
      if (d.path === 'jobs') out.jobs.push({ id: o.id, no: o.no, companyId: o.companyId, kind: o.kind, title: o.title, status: o.status, start: o.start, due: o.due, completedAt: o.completedAt, site: o.site, progress: o.progress, tasks: (o.tasks || []).map(t => ({ text: t.text, done: !!t.done })), visits: (o.visits || []).map(v => ({ name: v.name, in: v.in, out: v.out })), photos: (o.photos || []).map(p => ({ id: p.id, at: p.at })), signId: o.signId || '', signName: o.signName || '' });
      else if (d.path === 'psr.reports') { if (o.status !== 'Draft') out.reports.push(o); }
      else if (d.path === 'invoices') { if (o.state !== 'Draft' && o.state !== 'Cancelled') out.invoices.push({ id: o.id, no: o.no, companyId: o.companyId, date: o.date, dueDate: o.dueDate, dueDays: o.dueDays, subject: o.subject, project: o.project || '', po: o.po || '', terms: o.terms || '', layout: o.layout || '', taxLabel: o.taxLabel || '', taxPct: o.taxPct, discType: o.discType, discVal: o.discVal, taxNote: o.taxNote, client: { name: (o.client || {}).name || '', address: (o.client || {}).address || '', trn: (o.client || {}).trn || '', trnLabel: (o.client || {}).trnLabel || '', phone: (o.client || {}).phone || '' }, items: (o.items || []).map(i => ({ type: i.type, code: i.code, desc: i.desc, spec: i.spec, qty: i.qty, unit: i.unit, rate: i.rate })), sum: o._sum || null }); }
      else if (d.path === 'quotes' || d.path === 'proposals') { if (o.status && o.status !== 'Draft') (d.path === 'quotes' ? out.quotes : out.proposals).push(docForCustomer(o, d.path)); }
      else if (d.path === 'certs') { const c = Object.assign({}, o); delete c.sentLog; out.certs.push(c); }
      else if (d.path === 'insp.reports') { if (o.status && o.status !== 'Draft') { const c = Object.assign({}, o); delete c.sentLog; out.insp.push(c); } }
      else if (d.path === 'wtc.docs') { if (o.status && o.status !== 'Draft') { const c = Object.assign({}, o); delete c.sentLog; out.wtc.push(c); } }
      else if (d.path === 'dos.docs') { if (o.status && o.status !== 'Draft') { const c = Object.assign({}, o); delete c.sentLog; out.dos.push(c); } }
      else if (d.path === 'sir.docs') { if (o.status && o.status !== 'Draft') { const c = Object.assign({}, o); delete c.sentLog; out.sir.push(c); } }
      else if (d.path === 'dsr.docs') { if (o.status && o.status !== 'Draft') { const c = Object.assign({}, o); delete c.sentLog; out.dsr.push(c); } }
      else if (d.path === 'acr.docs') { if (o.status && o.status !== 'Draft') { const c = Object.assign({}, o); delete c.sentLog; out.acr.push(c); } }
    }
    out.companies = out.companies.filter(c => used.has(c.id) || used.size === 0);
    return out;
  }
  app.get('/api/portal', auth, wrap(async (req, res) => {
    if (req.user.role !== 'customer') return res.status(400).json({ error: 'For customer accounts' });
    const d = await portalData(req.user);
    if (!d) return res.status(400).json({ error: 'Your account is not linked to a client yet. Please contact the office.' });
    res.json(d);
  }));
  // quotations / proposals as the customer sees them (no internal notes, our signature image not needed)
  function docForCustomer(o, path) {
    const pick2 = (x, ks) => { const r = {}; ks.forEach(k => { if (x[k] !== undefined) r[k] = x[k]; }); return r; };
    const d = pick2(o, ['id', 'no', 'companyId', 'date', 'subject', 'title', 'subtitle', 'intro', 'status', 'validDays', 'discType', 'discVal', 'taxLabel', 'taxPct', 'closingNote', 'signName', 'signTitle', 'type', 'acceptedAt']);
    d.kind = path === 'quotes' ? 'quote' : 'proposal'; d.sum = o._sum || null;
    d.items = (o.items || []).map(i => pick2(i, ['type', 'desc', 'spec', 'unit', 'qty', 'rate', 'title', 'text']));
    d.sections = (o.sections || []).filter(x => x && (x.text || x.title) && typeof x.text !== 'object').map(x => ({ title: x.title || '', text: typeof x.text === 'string' ? x.text : '' })).slice(0, 40);
    if (o.esign) d.esign = { by: o.esign.by, title: o.esign.title, at: o.esign.at, code: o.esign.code };
    if (o.custSign) d.custSign = { name: o.custSign.name, sig: o.custSign.sig, at: o.custSign.at, via: o.custSign.via };
    return d;
  }
  // the customer accepts and signs a quotation or proposal in the customer app
  app.post('/api/portal/accept', auth, wrap(async (req, res) => {
    if (req.user.role !== 'customer') return res.status(400).json({ error: 'For customer accounts' });
    const b = req.body || {}, id = String(b.id || ''), path = b.kind === 'proposal' ? 'proposals' : 'quotes', sign = b.sign, name = String(b.name || '').trim().slice(0, 120);
    if (!/^[\w.\-]{1,120}$/.test(id) || typeof sign !== 'string' || !/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(sign) || sign.length > 600000) return res.status(400).json({ error: 'Signature missing' });
    if (!name) return res.status(400).json({ error: 'Please type your name' });
    const cl = await clientOf(req.user); if (!cl) return res.status(400).json({ error: 'Your account is not linked to a client yet.' });
    const d = await records.findOne({ _id: 'i:' + path + ':' + id });
    let o = null; try { o = d && !d.deleted && JSON.parse(d.json); } catch (e) { }
    if (!o || !belongs(o, cl) || !o.status || o.status === 'Draft') return res.status(404).json({ error: 'Not found' });
    if (o.custSign) return res.status(409).json({ error: 'Already accepted and signed' });
    if (o.status === 'Rejected') return res.status(409).json({ error: 'This ' + (path === 'quotes' ? 'quotation' : 'proposal') + ' was withdrawn' });
    Object.assign(o, { custSign: { name, sig: sign, at: Date.now(), via: 'customer-app', userId: String(req.user._id) }, status: 'Accepted', acceptedAt: Date.now(), updatedAt: Date.now() });
    const rev = await nextRev(1);
    await records.updateOne({ _id: d._id }, { $set: Object.assign({ json: JSON.stringify(o), rev, updatedAt: new Date(), updatedBy: String(req.user._id), updatedByName: req.user.name }, pick(o)) });
    res.json({ ok: true, doc: docForCustomer(o, path) });
  }));
  // public page behind the QR code on signed PDFs: /verify/QT-XXXX-XXXX
  const fnv = (s) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(36).toUpperCase(); };
  const hesc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  app.get('/verify/:code', wrap(async (req, res) => {
    const code = String(req.params.code || '').trim().toUpperCase().slice(0, 40);
    let hit = null;
    if (/^[A-Z]{2}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(code)) {
      const L = await records.find({ path: { $in: ['quotes', 'proposals', 'invoices'] } }).toArray();
      for (const d of L) {
        if (d.deleted || !d.json || d.json.indexOf(code) < 0) continue;
        let o; try { o = JSON.parse(d.json); } catch (e) { continue; }
        const kind = d.path === 'quotes' ? 'quote' : d.path === 'proposals' ? 'proposal' : 'invoice';
        if (o.esign && String(o.esign.code).toUpperCase() === code) { hit = { kind, o, e: o.esign, grand: o._sum && o._sum.grand, cur: o._sum && o._sum.cur }; break; }
        for (const p of o.payments || []) if (p.esign && String(p.esign.code).toUpperCase() === code) { hit = { kind: 'receipt', o: { no: p.no, date: p.date, client: o.client, companyId: o.companyId }, e: p.esign, grand: Number(p.amount) || 0, cur: o._sum && o._sum.cur, inv: o.no }; break; }
        if (hit) break;
      }
    }
    let co = null; if (hit) { const c = await records.findOne({ _id: 'i:companies:' + hit.o.companyId }); try { co = c && JSON.parse(c.json); } catch (e) { } }
    const LBL = { quote: 'Quotation', proposal: 'Proposal', invoice: 'Invoice', receipt: 'Payment receipt' };
    const when = (t) => t ? new Date(t).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Dubai' }) : '';
    let state = 'none', rows = '';
    if (hit) {
      const e = hit.e, cn = String((hit.o.client && hit.o.client.name) || '').trim();
      const fresh = hit.grand != null ? fnv([hit.kind, hit.o.no || '', hit.o.date || '', cn, Number(hit.grand || 0).toFixed(2)].join('|')) : null;
      state = e.auto || !e.digest || fresh == null || e.digest === fresh ? 'ok' : 'changed';
      const amt = hit.grand != null ? hesc((hit.cur || '') + ' ' + Number(hit.grand).toLocaleString('en-US', { maximumFractionDigits: 2 })) : '—';
      const R = [['Document', '<b>' + LBL[hit.kind] + ' ' + hesc(hit.o.no) + '</b>' + (hit.inv ? ' (invoice ' + hesc(hit.inv) + ')' : '')], ['Issued by', hesc(co ? co.name : '')], ['Date', hesc(hit.o.date)], ['Client', hesc(cn)], ['Amount', amt],
        ['Signed by', hesc(e.by) + (e.title ? ', ' + hesc(e.title) : '') + '<br><small>' + hesc(when(e.at)) + '</small>']];
      if (hit.o.custSign) R.push(['Accepted by', hesc(hit.o.custSign.name) + '<br><small>' + hesc(when(hit.o.custSign.at)) + (hit.o.custSign.via === 'customer-app' ? ' – signed online' : '') + '</small>']);
      R.push(['Verification code', '<code>' + hesc(code) + '</code>']);
      rows = R.map(([k, v]) => `<tr><th>${k}</th><td>${v}</td></tr>`).join('');
    }
    const head = state === 'ok' ? ['#006938', '✓ Genuine document', 'This document was digitally signed by ' + hesc(co ? co.name : 'the company') + ' and matches our records.']
      : state === 'changed' ? ['#a76800', '⚠ Changed after signing', 'A document with this code exists, but its amount, date or client has changed since it was signed. Please contact ' + hesc(co ? co.name : 'the company') + '.']
      : ['#b23a26', '✗ Not found', 'No signed document has the code <code>' + hesc(code) + '</code>. Check the code, or contact the company that sent you the document.'];
    res.set('Content-Type', 'text/html; charset=utf-8').set('Cache-Control', 'no-store').send(`<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Verify document ${hesc(code)}</title>
<style>body{margin:0;font-family:'Segoe UI',Arial,sans-serif;background:#f3f5f4;color:#1f2a24}.w{max-width:560px;margin:0 auto;padding:22px 16px}.c{background:#fff;border-radius:14px;box-shadow:0 4px 18px rgba(0,0,0,.07);overflow:hidden}
.h{background:${head[0]};color:#fff;padding:20px 22px}.h b{font-size:21px;display:block;margin-bottom:4px}.h span{font-size:14px;line-height:1.45;opacity:.95}.co{display:flex;gap:12px;align-items:center;padding:16px 22px;border-bottom:1px solid #e5e8e6}.co img{width:46px;height:46px;object-fit:contain}
table{width:100%;border-collapse:collapse;font-size:14.5px}th{text-align:left;color:#5f666d;font-weight:600;padding:10px 22px;width:38%;vertical-align:top}td{padding:10px 22px 10px 0}tr+tr th,tr+tr td{border-top:1px solid #eef0ef}small{color:#5f666d}code{font-family:Consolas,monospace;color:#006938;font-weight:700}
.f{text-align:center;font-size:12px;color:#8a8f94;margin-top:16px}.f a{color:#006938}</style></head><body><div class="w"><div class="c"><div class="h"><b>${head[1]}</b><span>${head[2]}</span></div>
${co ? `<div class="co">${co.logo && /^data:image\//.test(co.logo) ? `<img src="${co.logo}" alt="">` : ''}<div><b>${hesc(co.name)}</b><br><small>${hesc([co.phone, co.email].filter(Boolean).join(' · '))}</small></div></div>` : ''}
${rows ? `<table>${rows}</table>` : ''}</div><div class="f">Document verification by Grouper Logic Biz Pro · <a href="https://www.grouperlogic.com">grouperlogic.com</a></div></div></body></html>`);
  }));
  // a customer signs any report (inspection, service, water tank, after completion, certificate) in the customer app
  const RPATH = { insp: 'insp.reports', psr: 'psr.reports', wtc: 'wtc.docs', acr: 'acr.docs', dsr: 'dsr.docs', sir: 'sir.docs', do: 'dos.docs', cert: 'certs' };
  app.post('/api/portal/report-sign', auth, wrap(async (req, res) => {
    if (req.user.role !== 'customer') return res.status(400).json({ error: 'For customer accounts' });
    const b = req.body || {}, id = String(b.id || ''), path = RPATH[b.t], sign = b.sign, name = String(b.name || '').trim().slice(0, 120);
    if (!path || !/^[\w.\-]{1,120}$/.test(id) || typeof sign !== 'string' || !/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(sign) || sign.length > 400000) return res.status(400).json({ error: 'Signature missing' });
    if (!name) return res.status(400).json({ error: 'Please type your name' });
    const cl = await clientOf(req.user); if (!cl) return res.status(400).json({ error: 'Your account is not linked to a client yet.' });
    const d = await records.findOne({ _id: 'i:' + path + ':' + id });
    let o = null; try { o = d && !d.deleted && JSON.parse(d.json); } catch (e) { }
    if (!o || !belongs(o, cl)) return res.status(404).json({ error: 'Not found' });
    o.signs = Array.isArray(o.signs) ? o.signs : [];
    if (o.signs.length >= 20) return res.status(409).json({ error: 'This report already has the most signatures allowed' });
    const sg = { id: 'sg' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), img: sign, name, role: String(b.role || 'Customer').slice(0, 60), at: Date.now(), via: 'customer-app', by: { userId: String(req.user._id), name: req.user.name, kind: 'customer' } };
    o.signs.push(sg); o.updatedAt = Date.now();
    const rev = await nextRev(1);
    await records.updateOne({ _id: d._id }, { $set: Object.assign({ json: JSON.stringify(o), rev, updatedAt: new Date(), updatedBy: String(req.user._id), updatedByName: req.user.name }, pick(o)) });
    res.json({ ok: true, sign: sg, signs: o.signs });
  }));
  // customer signs a completion certificate in the customer app
  app.post('/api/portal/cert-sign', auth, wrap(async (req, res) => {
    if (req.user.role !== 'customer') return res.status(400).json({ error: 'For customer accounts' });
    const b = req.body || {}, id = String(b.id || ''), sign = b.sign;
    if (!/^[\w.\-]{1,120}$/.test(id) || typeof sign !== 'string' || !/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(sign) || sign.length > 600000) return res.status(400).json({ error: 'Signature missing' });
    const cl = await clientOf(req.user); if (!cl) return res.status(400).json({ error: 'Your account is not linked to a client yet.' });
    const d = await records.findOne({ _id: 'i:certs:' + id });
    let o = null; try { o = d && !d.deleted && JSON.parse(d.json); } catch (e) { }
    if (!o || !belongs(o, cl)) return res.status(404).json({ error: 'Not found' });
    if (o.customerSign) return res.status(409).json({ error: 'This certificate is already signed' });
    Object.assign(o, { customerSign: sign, customerName: String(b.name || req.user.name || '').slice(0, 120), status: 'Signed', signedAt: Date.now(), signedVia: 'customer-app', signedBy: { userId: String(req.user._id), name: req.user.name, role: 'customer' }, updatedAt: Date.now() }); delete o.reviewedAt;
    const rev = await nextRev(1);
    await records.updateOne({ _id: d._id }, { $set: Object.assign({ json: JSON.stringify(o), rev, updatedAt: new Date(), updatedBy: String(req.user._id), updatedByName: req.user.name }, pick(o)) });
    const c = Object.assign({}, o); delete c.sentLog;
    res.json({ ok: true, cert: c });
  }));
  async function customerMedia(u, id) {
    if (id.startsWith('tk_')) { const list = await ticketsFor(u); return list.some(t => (t.messages || []).some(m => (m.files || []).some(f => f.id === id))); }
    const d = await portalData(u); if (!d) return false;
    return d.jobs.some(j => j.signId === id || j.photos.some(p => p.id === id)) || d.reports.some(r => r.custSignId === id || r.techSignId === id)
      || d.sir.some(r => r.coverId === id || r.clientLogoId === id || (r.chapters || []).some(c => (c.rows || []).some(w => w && w.id === id)))
      || d.dsr.some(r => (r.coverIds || []).includes(id) || (r.sections || []).some(s => (s.photos || []).some(p => p && p.id === id)))
      || d.acr.some(r => (r.groups || []).some(g => g && (g.before === id || g.after === id)) || (r.extras || []).some(x => x && x.id === id))
      || d.insp.some(r => [r.coverId, r.clientLogoId, r.prepared && r.prepared.signId, r.approval && r.approval.signId].includes(id) || (r.photos || []).some(p => p && p.id === id));
  }

  /* ---------- technical support tickets ---------- */
  const T_STATUS = ['Open', 'In Progress', 'Waiting on customer', 'Resolved', 'Closed'];
  const T_PRI = ['Low', 'Normal', 'High', 'Urgent'];
  const T_CAT = ['Service request', 'Complaint', 'Re-treatment', 'Billing', 'App / technical issue', 'General'];
  const who = (u) => ({ id: String(u._id), name: u.name, role: u.role });
  const cleanFiles = (f) => (Array.isArray(f) ? f : []).slice(0, 10).filter(x => x && MID.test(String(x.id))).map(x => ({ id: String(x.id), name: String(x.name || 'file').slice(0, 120), type: String(x.type || '').slice(0, 80), size: +x.size || 0 }));
  async function ticketsFor(u) {
    const all = await tickets.find({}).toArray();
    if (u.role !== 'customer') return all;
    return all.filter(t => t.createdBy.id === String(u._id) || (u.clientId && t.clientId === u.clientId));
  }
  const unreadFor = (t, u) => { const r = (t.readBy || {})[String(u._id)] || 0; return t.lastBy && t.lastBy.id !== String(u._id) && new Date(t.lastMsgAt).getTime() > r; };
  const summary = (t, u) => ({ id: t._id, no: t.no, subject: t.subject, category: t.category, priority: t.priority, status: t.status, clientId: t.clientId, clientName: t.clientName, jobId: t.jobId, jobNo: t.jobNo, createdBy: t.createdBy, assignee: t.assignee, createdAt: t.createdAt, updatedAt: t.updatedAt, lastMsgAt: t.lastMsgAt, lastBy: t.lastBy, count: (t.messages || []).filter(m => m.kind !== 'event').length, files: (t.messages || []).reduce((n, m) => n + (m.files || []).length, 0), preview: (() => { const m = [...(t.messages || [])].reverse().find(x => x.kind !== 'event'); return m ? (m.text || (m.files && m.files.length ? '📎 attachment' : '')).slice(0, 140) : ''; })(), unread: unreadFor(t, u) });
  const visibleMsgs = (t, u) => (t.messages || []).filter(m => !(m.internal && u.role === 'customer'));
  app.get('/api/tickets', auth, wrap(async (req, res) => {
    const list = (await ticketsFor(req.user)).map(t => summary(Object.assign({}, t, { messages: visibleMsgs(t, req.user) }), req.user)).sort((a, b) => new Date(b.lastMsgAt) - new Date(a.lastMsgAt));
    res.json({ tickets: list, unread: list.filter(t => t.unread).length, statuses: T_STATUS, priorities: T_PRI, categories: T_CAT });
  }));
  app.get('/api/tickets/:id', auth, wrap(async (req, res) => {
    const t = (await ticketsFor(req.user)).find(x => x._id === req.params.id);
    if (!t) return res.status(404).json({ error: 'Ticket not found' });
    await tickets.updateOne({ _id: t._id }, { $set: { ['readBy.' + String(req.user._id)]: Date.now() } });
    res.json({ ticket: Object.assign(summary(t, req.user), { unread: false, messages: visibleMsgs(t, req.user) }) });
  }));
  app.post('/api/tickets', auth, wrap(async (req, res) => {
    const b = req.body || {}, u = req.user;
    const subject = String(b.subject || '').trim().slice(0, 160), text = String(b.message || '').trim().slice(0, 8000), files = cleanFiles(b.files);
    if (!subject) return res.status(400).json({ error: 'Please write a subject' });
    if (!text && !files.length) return res.status(400).json({ error: 'Please write a message' });
    let clientId = '', clientName = '';
    if (u.role === 'customer') { const cl = await clientOf(u); clientId = u.clientId || ''; clientName = cl ? cl.name : u.name; }
    else if (b.clientId) { const r = await records.findOne({ _id: 'i:clients:' + String(b.clientId) }); if (r && r.json) { const c = JSON.parse(r.json); clientId = c.id; clientName = c.name; } }
    const seq = await (async () => { const r = await meta.findOneAndUpdate({ _id: 'ticket' }, { $inc: { seq: 1 } }, { upsert: true, returnDocument: 'after' }); const d = r && r.value !== undefined && r.ok !== undefined ? r.value : r; return d.seq; })();
    const now = new Date(), me = who(u);
    const t = { _id: crypto.randomUUID(), no: 'TKT-' + now.getFullYear() + '-' + String(seq).padStart(4, '0'), subject, category: T_CAT.includes(b.category) ? b.category : 'General', priority: T_PRI.includes(b.priority) ? b.priority : 'Normal', status: 'Open',
      clientId, clientName, jobId: String(b.jobId || '').slice(0, 80), jobNo: String(b.jobNo || '').slice(0, 60), createdBy: me, assignee: null,
      messages: [{ id: crypto.randomUUID(), by: me, text, files, at: now, kind: 'msg' }], createdAt: now, updatedAt: now, lastMsgAt: now, lastBy: me, readBy: { [me.id]: Date.now() } };
    await tickets.insertOne(t);
    res.json({ ticket: Object.assign(summary(t, u), { messages: t.messages }) });
  }));
  app.post('/api/tickets/:id/messages', auth, wrap(async (req, res) => {
    const u = req.user, t = (await ticketsFor(u)).find(x => x._id === req.params.id);
    if (!t) return res.status(404).json({ error: 'Ticket not found' });
    const text = String((req.body || {}).text || '').trim().slice(0, 8000), files = cleanFiles((req.body || {}).files), internal = u.role !== 'customer' && !!(req.body || {}).internal;
    if (!text && !files.length) return res.status(400).json({ error: 'Empty message' });
    const now = new Date(), me = who(u), msgs = [{ id: crypto.randomUUID(), by: me, text, files, at: now, kind: 'msg', internal }];
    let status = t.status;
    if (!internal) {
      if (u.role === 'customer' && ['Resolved', 'Closed', 'Waiting on customer'].includes(t.status)) { status = 'Open'; msgs.push({ id: crypto.randomUUID(), by: me, text: 'Ticket re-opened by customer reply', at: now, kind: 'event' }); }
      else if (u.role !== 'customer' && t.status === 'Open') status = 'In Progress';
    }
    const set = { status, updatedAt: now, ['readBy.' + me.id]: Date.now() };
    if (!internal) { set.lastMsgAt = now; set.lastBy = me; }
    await tickets.updateOne({ _id: t._id }, { $set: set, $push: { messages: { $each: msgs } } });
    const nt = await tickets.findOne({ _id: t._id });
    res.json({ ticket: Object.assign(summary(nt, u), { unread: false, messages: visibleMsgs(nt, u) }) });
  }));
  app.patch('/api/tickets/:id', auth, staff, wrap(async (req, res) => {
    const u = req.user, t = await tickets.findOne({ _id: req.params.id });
    if (!t) return res.status(404).json({ error: 'Ticket not found' });
    const b = req.body || {}, set = { updatedAt: new Date() }, ev = [], me = who(u), now = new Date();
    if (b.status && T_STATUS.includes(b.status) && b.status !== t.status) { set.status = b.status; ev.push('Status: ' + t.status + ' → ' + b.status); }
    if (b.priority && T_PRI.includes(b.priority) && b.priority !== t.priority) { set.priority = b.priority; ev.push('Priority: ' + b.priority); }
    if (b.assigneeId !== undefined) {
      const a = b.assigneeId ? await users.findOne({ _id: String(b.assigneeId) }) : null;
      if (b.assigneeId && (!a || a.role === 'customer')) return res.status(400).json({ error: 'Pick an admin or staff user' });
      set.assignee = a ? { id: String(a._id), name: a.name } : null; ev.push(a ? 'Assigned to ' + a.name : 'Unassigned');
    }
    const upd = { $set: set };
    if (ev.length) upd.$push = { messages: { $each: ev.map(x => ({ id: crypto.randomUUID(), by: me, text: x, at: now, kind: 'event' })) } };
    await tickets.updateOne({ _id: t._id }, upd);
    const nt = await tickets.findOne({ _id: t._id });
    res.json({ ticket: Object.assign(summary(nt, u), { messages: visibleMsgs(nt, u) }) });
  }));
  app.get('/api/staff-users', auth, staff, wrap(async (req, res) => {
    res.json({ users: (await users.find({}).toArray()).filter(x => x.role !== 'customer' && x.active !== false).map(x => ({ id: String(x._id), name: x.name, role: x.role })) });
  }));

  /* ---------- the app itself ---------- */
  const pubDir = cfg.publicDir || path.join(__dirname, 'public');
  app.use(express.static(pubDir, { index: 'index.html', maxAge: 0 }));
  app.get(/^\/(team|portal)(\/.*)?$/, (req, res) => res.sendFile(path.join(pubDir, 'team', 'index.html')));
  app.get(/^\/(?!api\/).*/, (req, res) => res.sendFile(path.join(pubDir, 'index.html')));
  app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

  app.use((err, req, res, next) => {
    if (err && err.type === 'entity.too.large') return res.status(413).json({ error: 'Upload too large' });
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  });

  return app;
}

async function ensureIndexes(db) {
  await db.collection('users').createIndex({ email: 1 }, { unique: true });
  await db.collection('records').createIndex({ rev: 1 });
  await db.collection('records').createIndex({ path: 1, companyId: 1 });
  await db.collection('tickets').createIndex({ lastMsgAt: -1 });
}

// first admin from .env (only when the users collection is empty)
async function seedAdmin(db, cfg) {
  const users = db.collection('users');
  if (await users.countDocuments({}) > 0) return false;
  if (!cfg.adminEmail || !cfg.adminPassword) return false;
  await users.insertOne({ _id: crypto.randomUUID(), name: cfg.adminName || 'Administrator', email: String(cfg.adminEmail).trim().toLowerCase(), hash: await bcrypt.hash(cfg.adminPassword, 10), role: 'admin', active: true, createdAt: new Date() });
  return true;
}

module.exports = { createApp, ensureIndexes, seedAdmin };
