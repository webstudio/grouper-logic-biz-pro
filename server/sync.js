/* ================= Cloud sync – MongoDB server (only active when the app is served by its own server) ================= */
(function () {
  'use strict';
  const FIELD = /[?&]field=1/.test(location.search); // opened from the team app: use the team member's sign-in, keep the office sign-in untouched
  const KEY = 'quotepro_v1', FT = FIELD && localStorage.getItem('bizteam_token') ? 'bizteam_token' : '', TOK = FT || 'bizpro_token', USR = FT ? 'bizfield_user' : 'bizpro_user', REV = 'bizpro_rev', BASE = 'bizpro_base';
  const st = { on: false, token: localStorage.getItem(TOK) || '', user: null, rev: 0, sent: new Map(), mirror: new Map(), queue: [], pushing: false, dirty: false, online: true, status: 'idle', lastErr: '', pendingRender: false, mediaQ: new Map() };
  let QPX, pushT;
  const json = (v) => JSON.stringify(v === undefined ? null : v);
  const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
  const isIdArr = (a) => Array.isArray(a) && (a.length === 0 || (a.every(x => isObj(x) && (typeof x.id === 'string' || typeof x.id === 'number')) && new Set(a.map(x => String(x.id))).size === a.length));

  /* ---------- state <-> documents ----------
     v:<key>            plain value
     o:<key>            order (ids) of a top-level list
     b:<key>            object: {rest, order:{sub:[ids]}}
     i:<path>:<id>      one record of a list (path = key or key.sub) */
  function flatten(S) {
    const out = new Map();
    for (const k of Object.keys(S)) {
      const v = S[k];
      if (isIdArr(v)) {
        out.set('o:' + k, json(v.map(x => String(x.id))));
        v.forEach(x => out.set('i:' + k + ':' + x.id, json(withSum(k, x))));
      } else if (isObj(v)) {
        const rest = {}, order = {};
        for (const sk of Object.keys(v)) {
          const sv = v[sk];
          if (isIdArr(sv)) { order[sk] = sv.map(x => String(x.id)); sv.forEach(x => out.set('i:' + k + '.' + sk + ':' + x.id, json(x))); }
          else rest[sk] = sv;
        }
        out.set('b:' + k, json({ rest, order }));
      } else out.set('v:' + k, json(v));
    }
    return out;
  }
  // totals copied into invoices / quotations so the customer app can show amounts
  function withSum(k, x) {
    if (k !== 'invoices' && k !== 'quotes' && k !== 'proposals') return x;
    try {
      const Q = window.QPX, c = (Q.S.companies || []).find(y => y.id === x.companyId) || {}, cur = c.currency || Q.S.settings.currency || '';
      let sum;
      if (k === 'invoices' && window.INV && INV._info) { const i = INV._info(x); sum = { grand: i.t.grand, paid: i.paid, bal: i.bal, st: i.st, cur }; }
      else if ((k === 'quotes' || k === 'proposals') && Q.calc) sum = { grand: Q.calc(x).grand, cur };
      if (!sum) return x;
      const o = Object.assign({}, x); delete o._sum; return Object.assign(o, { _sum: sum });
    } catch (e) { return x; }
  }
  function unflatten(map) {
    const S = {}, byPath = new Map();
    for (const [key, js] of map) if (key[0] === 'i') {
      const c = key.indexOf(':', 2), path = key.slice(2, c);
      if (!byPath.has(path)) byPath.set(path, new Map());
      byPath.get(path).set(key.slice(c + 1), js);
    }
    // ids listed in the order doc first; records missing from it (added at the same time on another device) are kept, not lost
    const list = (path, ids) => {
      const m = byPath.get(path) || new Map(), seen = new Set(), out = [];
      const orphans = [...m.keys()].filter(id => !ids.includes(id)).map(id => JSON.parse(m.get(id)));
      for (const id of ids) if (m.has(id) && !seen.has(id)) { seen.add(id); out.push(JSON.parse(m.get(id))); }
      return orphans.concat(out);
    };
    for (const [key, js] of map) {
      const k = key.slice(2);
      if (key[0] === 'v') S[k] = JSON.parse(js);
      else if (key[0] === 'o') S[k] = list(k, JSON.parse(js).map(String));
      else if (key[0] === 'b') {
        const d = JSON.parse(js), o = Object.assign({}, d.rest || {});
        for (const sk of Object.keys(d.order || {})) o[sk] = list(k + '.' + sk, d.order[sk].map(String));
        S[k] = o;
      }
    }
    return S;
  }
  // change S in place so screens holding references keep working
  function morphObj(t, s) { for (const k of Object.keys(t)) if (!(k in s)) delete t[k]; Object.assign(t, s); }
  function morphArr(t, s) {
    const byId = new Map(t.filter(isObj).map(x => [String(x.id), x]));
    const next = s.map(x => { const o = isObj(x) && byId.get(String(x.id)); if (o) { morphObj(o, x); return o; } return x; });
    t.length = 0; next.forEach(x => t.push(x));
  }
  function morph(S, N) {
    for (const k of Object.keys(S)) if (!(k in N)) delete S[k];
    for (const k of Object.keys(N)) {
      const a = S[k], b = N[k];
      if (isIdArr(a) && isIdArr(b)) morphArr(a, b);
      else if (isObj(a) && isObj(b)) {
        for (const sk of Object.keys(a)) if (!(sk in b)) delete a[sk];
        for (const sk of Object.keys(b)) { if (isIdArr(a[sk]) && isIdArr(b[sk])) morphArr(a[sk], b[sk]); else a[sk] = b[sk]; }
      } else S[k] = b;
    }
  }

  // what this device last saw on the server (key -> hash); lets offline edits merge safely on the next start
  const hash = (s) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36) + s.length.toString(36); };
  let baseT;
  function saveBase() { clearTimeout(baseT); baseT = setTimeout(() => { try { const o = {}; for (const [k, js] of st.sent) o[k] = hash(js); origSet.call(localStorage, BASE, JSON.stringify(o)); } catch (e) { } }, 500); }
  function readBase() { try { return JSON.parse(localStorage.getItem(BASE) || 'null'); } catch (e) { return null; } }

  /* ---------- HTTP ---------- */
  async function api(method, url, body) {
    const r = await fetch(url, { method, headers: Object.assign({ 'Content-Type': 'application/json' }, st.token ? { Authorization: 'Bearer ' + st.token } : {}), body: body ? JSON.stringify(body) : undefined });
    let d = {}; try { d = await r.json(); } catch (e) { }
    if (r.status === 401 && st.token) { logout(true); throw new Error(d.error || 'Session expired'); }
    if (!r.ok) throw new Error(d.error || ('Error ' + r.status));
    return d;
  }

  /* ---------- push / pull ---------- */
  function schedulePush(ms) { if (!st.on) return; st.dirty = true; clearTimeout(pushT); pushT = setTimeout(push, ms == null ? 1200 : ms); setStatus('pending'); }
  async function push() {
    if (!st.on || st.pushing) return;
    st.pushing = true;
    try {
      const cur = flatten(QPX.S), upserts = [], deletes = [];
      for (const [k, js] of cur) if (st.sent.get(k) !== js) upserts.push({ key: k, json: js });
      for (const k of st.sent.keys()) if (!cur.has(k)) deletes.push(k);
      st.dirty = false;
      if (upserts.length || deletes.length) {
        // send in chunks so very large data sets still go through
        let batch = [], size = 0;
        const send = async (b) => { const d = await api('POST', '/api/sync', { upserts: b.filter(x => x.json !== undefined), deletes: b.filter(x => x.json === undefined).map(x => x.key) }); b.forEach(x => { if (x.json === undefined) { st.sent.delete(x.key); st.mirror.delete(x.key); } else { st.sent.set(x.key, x.json); st.mirror.set(x.key, x.json); } }); return d; };
        const all = upserts.concat(deletes.map(k => ({ key: k, json: undefined })));
        for (const x of all) { batch.push(x); size += (x.json || '').length; if (size > 8e6 || batch.length >= 400) { await send(batch); batch = []; size = 0; } }
        if (batch.length) await send(batch);
      }
      st.online = true; saveBase(); setStatus(st.dirty ? 'pending' : 'synced');
    } catch (e) {
      st.online = false; st.lastErr = e.message; setStatus('offline');
      clearTimeout(pushT); pushT = setTimeout(push, 15000);
    } finally { st.pushing = false; if (st.dirty) schedulePush(); }
  }
  async function pull() {
    if (!st.on || st.pushing || st.dirty) return;
    try {
      const d = await api('GET', '/api/state?since=' + st.rev);
      st.online = true;
      const who = new Set(); let changed = false;
      for (const x of d.docs) {
        const before = st.mirror.get(x.key);
        if (x.deleted) { if (before === undefined) continue; st.mirror.delete(x.key); }
        else { if (before === x.json) continue; st.mirror.set(x.key, x.json); }
        changed = true; if (x.by && x.by !== (st.user && st.user.name)) who.add(x.by);
      }
      st.rev = d.rev; localStorage.setItem(REV, String(st.rev));
      if (changed) { st.pendingRender = true; st.changedBy = [...who]; }
      applyIfIdle();
      if (st.status === 'offline') setStatus('synced');
    } catch (e) { st.online = false; setStatus('offline'); }
  }
  const busy = () => {
    const a = document.activeElement;
    if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && !a.closest('#bpLogin,#bpMenu')) return true;
    if (document.querySelector('#modal .modal')) return true;
    return /edit|new/i.test(QPX.view || '') && QPX.VIEWS[QPX.view] && QPX.VIEWS[QPX.view].length > 0;
  };
  function applyIfIdle(force) {
    if (!st.pendingRender || st.dirty || st.pushing) return;
    if (!force && busy()) return;
    st.pendingRender = false;
    const N = unflatten(st.mirror);
    morph(QPX.S, N);
    st.sent = new Map(flatten(QPX.S)); saveBase();
    quiet = true; try { QPX.save(true); } finally { quiet = false; }
    const v = QPX.view, f = QPX.VIEWS[v];
    if (f && f.length === 0) { const m = document.getElementById('main'), y = m ? m.scrollTop : 0; try { QPX.go(v); } catch (e) { } if (m) m.scrollTop = y; }
    else showRefresh();
    if (st.changedBy && st.changedBy.length) toastIt('☁ Updated by ' + st.changedBy.join(', '));
    st.changedBy = [];
  }
  setInterval(() => applyIfIdle(), 2000);

  /* ---------- watch the app's own saves ---------- */
  let quiet = false;
  const origSet = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k, v) {
    origSet.call(this, k, v);
    if (this === window.localStorage && k === KEY && !quiet && st.on) schedulePush();
  };

  /* ---------- photos & scanned copies (IndexedDB <-> server) ---------- */
  function hookMedia() {
    const DB = window.INSP && window.INSP._db;
    if (!DB || DB.__bp) return;
    DB.__bp = 1;
    const put = DB.put.bind(DB), get = DB.get.bind(DB), del = DB.del.bind(DB);
    DB.put = function (id, v) { const r = put(id, v); if (st.on && id && typeof v === 'string') upMedia(id, v); return r; };
    DB.del = function (id) { const r = del(id); if (st.on && id) api('DELETE', '/api/media/' + encodeURIComponent(id)).catch(() => { }); return r; };
    DB.get = async function (id) {
      const v = await get(id);
      if (v || !st.on || !id) return v;
      try { const d = await api('GET', '/api/media/' + encodeURIComponent(id)); if (d.data) { await put(id, d.data); return d.data; } } catch (e) { }
      return '';
    };
    DB.__local = { put, get, del };
  }
  async function upMedia(id, v, tries = 0) {
    try { await api('PUT', '/api/media/' + encodeURIComponent(id), { data: v }); }
    catch (e) { if (tries < 5) setTimeout(() => upMedia(id, v, tries + 1), 10000 * (tries + 1)); }
  }
  async function pushAllMedia() {
    const DB = window.INSP && window.INSP._db; if (!DB || !DB.all) return;
    const local = await DB.all().catch(() => ({}));
    const ids = Object.keys(local); if (!ids.length) return;
    const have = new Set((await api('GET', '/api/media')).ids || []);
    for (const id of ids) if (!have.has(id) && typeof local[id] === 'string') await upMedia(id, local[id]);
  }

  /* ---------- start after login ---------- */
  async function start(fresh) {
    QPX = window.QPX; hookMedia();
    setStatus('pending', 'Loading data…');
    const d = await api('GET', '/api/state?since=0');
    st.rev = d.rev;
    st.mirror = new Map(d.docs.filter(x => !x.deleted).map(x => [x.key, x.json]));
    st.on = true;
    if (!st.mirror.size) {
      // empty database: upload what this browser has (first setup / after restoring a backup)
      st.sent = new Map();
      await push();
      await pushAllMedia().catch(() => { });
      toastIt('☁ Your data was uploaded to the database');
    } else {
      // keep changes made on this device while it was offline (compared with what it last saw on the server)
      const base = !fresh && readBase();
      let n = 0;
      if (base) {
        const cur = flatten(QPX.S), keep = new Map(st.mirror);
        for (const [k, js] of cur) if (base[k] !== hash(js) && st.mirror.get(k) !== js) { keep.set(k, js); if (k[0] === 'i') n++; }
        for (const k of Object.keys(base)) if (!cur.has(k) && keep.has(k)) { keep.delete(k); if (k[0] === 'i') n++; }
        if (n) {
          st.sent = new Map(st.mirror);
          morph(QPX.S, unflatten(keep));
          quiet = true; try { QPX.save(true); } finally { quiet = false; }
          await push();
          toastIt('☁ ' + n + ' change(s) made offline were saved to the database');
        }
      }
      st.pendingRender = true; applyIfIdle(true);
      if (fresh) QPX.go('dash' in QPX.VIEWS ? 'dash' : QPX.view);
    }
    localStorage.setItem(REV, String(st.rev));
    setStatus('synced');
    setInterval(pull, 15000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) pull(); });
    window.addEventListener('online', () => { schedulePush(100); pull(); });
  }

  /* ---------- UI ---------- */
  const css = `
  #bpLogin{position:fixed;inset:0;z-index:100000;background:linear-gradient(135deg,#0f472c,#006938 55%,#2f7d4f);display:flex;align-items:center;justify-content:center;font-family:inherit;padding:16px}
  #bpLogin .bx{background:#fff;border-radius:16px;box-shadow:0 20px 60px rgba(0,0,0,.35);width:100%;max-width:380px;padding:30px 28px}
  #bpLogin h2{margin:0 0 4px;font-size:22px;color:#0f472c}#bpLogin p{margin:0 0 18px;color:#63696f;font-size:13px}
  #bpLogin label{display:block;font-size:12px;font-weight:600;color:#3b5649;margin:12px 0 5px}
  #bpLogin input{width:100%;box-sizing:border-box;border:1px solid #d5d8da;border-radius:9px;padding:11px 12px;font-size:14px;font-family:inherit}
  #bpLogin input:focus{outline:2px solid #006938;border-color:transparent}
  #bpLogin button{width:100%;margin-top:18px;border:0;border-radius:9px;background:#006938;color:#fff;font-weight:700;font-size:14px;padding:12px;cursor:pointer}
  #bpLogin button:disabled{opacity:.6}#bpLogin .er{color:#c0392b;font-size:13px;min-height:18px;margin-top:10px}
  #bpLogin .lg{width:54px;height:54px;border-radius:14px;background:#006938;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:20px;margin-bottom:14px}
  #bpChip{position:fixed;right:14px;bottom:14px;z-index:9000;background:#fff;border:1px solid #e3e5e6;border-radius:999px;box-shadow:0 4px 16px rgba(0,0,0,.12);padding:7px 13px;font-size:12px;font-weight:600;color:#3b5649;cursor:pointer;display:flex;align-items:center;gap:7px;font-family:inherit}
  #bpChip i{width:8px;height:8px;border-radius:50%;background:#2e9d5b;display:inline-block}#bpChip.pending i{background:#e0a100}#bpChip.offline i{background:#c0392b}
  #bpMenu{position:fixed;right:14px;bottom:54px;z-index:9001;background:#fff;border:1px solid #e3e5e6;border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,.18);width:250px;padding:8px;font-size:13px;font-family:inherit}
  #bpMenu .hd{padding:8px 10px 10px;border-bottom:1px solid #f0f1f2;margin-bottom:6px}#bpMenu .hd b{display:block;color:#0f472c}#bpMenu .hd span{color:#6b7684;font-size:12px}
  #bpMenu button{display:block;width:100%;text-align:left;background:none;border:0;border-radius:8px;padding:9px 10px;font-size:13px;cursor:pointer;font-family:inherit;color:#263f33}#bpMenu button:hover{background:#f5f6f6}
  #bpRef{position:fixed;left:50%;transform:translateX(-50%);top:12px;z-index:9002;background:#0f472c;color:#fff;border-radius:999px;padding:8px 16px;font-size:13px;box-shadow:0 6px 20px rgba(0,0,0,.25);cursor:pointer;font-family:inherit}
  #bpUsers{position:fixed;inset:0;z-index:9500;background:rgba(10,20,35,.5);display:flex;align-items:center;justify-content:center;padding:16px;font-family:inherit}
  #bpUsers .bx{background:#fff;border-radius:14px;width:100%;max-width:640px;max-height:88vh;overflow:auto;padding:22px}
  #bpUsers h3{margin:0 0 14px;color:#0f472c}#bpUsers table{width:100%;border-collapse:collapse;font-size:13px}#bpUsers td,#bpUsers th{padding:8px 6px;border-bottom:1px solid #f0f1f2;text-align:left}
  #bpUsers .row{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px}#bpUsers input,#bpUsers select{border:1px solid #d5d8da;border-radius:8px;padding:9px 10px;font-size:13px;font-family:inherit;width:100%;box-sizing:border-box}
  #bpUsers .b{border:1px solid #d5d8da;background:#fff;border-radius:8px;padding:6px 10px;font-size:12px;cursor:pointer;font-family:inherit}#bpUsers .b.p{background:#006938;color:#fff;border-color:#006938}#bpUsers .b.d{color:#c0392b}
  #bpUsers .tag{font-size:11px;padding:2px 8px;border-radius:999px;background:#eff0f0;color:#006938}#bpUsers .tag.off{background:#fdecea;color:#c0392b}
  @media print{#bpChip,#bpMenu,#bpRef{display:none!important}}`;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function toastIt(m) { try { (window.QPX && QPX.toast) ? QPX.toast(m) : console.log(m); } catch (e) { } }
  function setStatus(s, text) {
    st.status = s;
    const c = document.getElementById('bpChip'); if (!c) return;
    c.className = s;
    const t = text || (s === 'synced' ? 'Saved to database' : s === 'pending' ? 'Saving…' : 'Offline – will sync');
    c.innerHTML = '<i></i>' + esc(t);
    c.title = s === 'offline' && st.lastErr ? st.lastErr : 'Database: MongoDB';
  }
  function chip() {
    if (document.getElementById('bpChip')) return;
    const c = document.createElement('div'); c.id = 'bpChip'; document.body.appendChild(c); setStatus(st.status === 'idle' ? 'synced' : st.status);
    c.onclick = (e) => { e.stopPropagation(); menu(); };
  }
  function menu() {
    let m = document.getElementById('bpMenu'); if (m) return m.remove();
    m = document.createElement('div'); m.id = 'bpMenu';
    const u = st.user || {};
    m.innerHTML = `<div class="hd"><b>${esc(u.name)}</b><span>${esc(u.email)} · ${u.role === 'admin' ? 'Admin' : u.role === 'owner' ? 'Owner' : 'Staff'}</span></div>
      <button data-a="sync">🔄 Sync now</button>${['admin', 'owner'].includes(u.role) ? '<button data-a="users">👥 Manage users</button>' : ''}
      <button data-a="pw">🔑 Change password</button><button data-a="out">🚪 Log out</button>`;
    document.body.appendChild(m);
    m.onclick = async (e) => {
      const a = e.target.closest('button'); if (!a) return; m.remove();
      if (a.dataset.a === 'sync') { await push(); await pull(); applyIfIdle(true); toastIt('☁ Synced'); }
      if (a.dataset.a === 'users') usersUI();
      if (a.dataset.a === 'pw') pwUI();
      if (a.dataset.a === 'out') { if (confirm('Log out? Data on this device will be cleared (it stays safe in the database).')) logout(); }
    };
    setTimeout(() => document.addEventListener('click', function f(ev) { if (!ev.target.closest('#bpMenu')) { const x = document.getElementById('bpMenu'); if (x) x.remove(); document.removeEventListener('click', f); } }), 0);
  }
  function showRefresh() {
    if (document.getElementById('bpRef')) return;
    const b = document.createElement('div'); b.id = 'bpRef'; b.textContent = '☁ New changes saved by your team – click to refresh this page';
    b.onclick = () => { b.remove(); const v = QPX.view, f = QPX.VIEWS[v]; if (f && f.length === 0) QPX.go(v); else QPX.go('dash' in QPX.VIEWS ? 'dash' : 'list'); };
    document.body.appendChild(b); setTimeout(() => b.remove(), 15000);
  }
  function overlay(id, html) { const o = document.createElement('div'); o.id = id; o.innerHTML = html; document.body.appendChild(o); return o; }
  const teamOpts = (sel) => '<option value="">— Not linked to a team member —</option>' + ((window.QPX && QPX.S.team) || []).map(m => `<option value="${esc(m.id)}"${m.id === sel ? ' selected' : ''}>👷 ${esc(m.name)}${m.role ? ' – ' + esc(m.role) : ''}</option>`).join('');
  const clientOpts = (sel) => '<option value="">— Pick the client —</option>' + ((window.QPX && QPX.S.clients) || []).slice().sort((a, b) => String(a.name).localeCompare(b.name)).map(c => `<option value="${esc(c.id)}"${c.id === sel ? ' selected' : ''}>🏢 ${esc(c.name)}</option>`).join('');
  const roleOpts = (sel) => [['owner', 'Owner (owner app)'], ['admin', 'Admin'], ['staff', 'Team / Staff'], ['customer', 'Customer']].map(([v, l]) => `<option value="${v}"${v === sel ? ' selected' : ''}>${l}</option>`).join('');
  const linkSel = (u) => u.role === 'customer' ? `<select data-cl="${u.id}" style="padding:5px 6px;font-size:12px;max-width:180px">${clientOpts(u.clientId)}</select>` : `<select data-tm="${u.id}" style="padding:5px 6px;font-size:12px;max-width:180px">${teamOpts(u.teamId)}</select>`;
  function usersUI() {
    const o = overlay('bpUsers', `<div class="bx"><h3>👥 Users</h3><div id="bpUl">Loading…</div><h3 style="margin-top:20px;font-size:15px">Add user</h3><div class="row"><input id="bpN" placeholder="Full name"><input id="bpE" placeholder="Email" type="email"><input id="bpP" placeholder="Password (min 6)" type="password"><select id="bpR">${roleOpts('staff')}</select><select id="bpT" style="grid-column:span 2">${teamOpts('')}</select><select id="bpC" style="grid-column:span 2;display:none">${clientOpts('')}</select></div>
      <p style="font-size:12px;color:#6b7684;margin:8px 0 0"><b>Admin</b>: everything, incl. users. <b>Team / Staff</b>: office app + team app; link to a team member to see their own jobs. <b>Customer</b>: only the customer app at <a href="/team/" target="_blank">${location.host}/team</a> – their own jobs, service reports, invoices and support tickets.</p>
      <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:14px"><button class="b" id="bpX">Close</button><button class="b p" id="bpA">➕ Add user</button></div></div>`);
    o.onclick = (e) => { if (e.target === o) o.remove(); };
    o.querySelector('#bpX').onclick = () => o.remove();
    const rSel = o.querySelector('#bpR');
    rSel.onchange = () => { const c = rSel.value === 'customer'; o.querySelector('#bpT').style.display = c ? 'none' : ''; o.querySelector('#bpC').style.display = c ? '' : 'none'; };
    const load = async () => {
      try {
        const { users } = await api('GET', '/api/users');
        o.querySelector('#bpUl').innerHTML = `<table><tr><th>Name</th><th>Email</th><th>Role</th><th>Linked to</th><th></th></tr>${users.map(u => `<tr><td>${esc(u.name)}</td><td>${esc(u.email)}</td><td>${u.id === st.user.id ? `<span class="tag">${u.role}</span>` : `<select data-rl="${u.id}" style="padding:5px 6px;font-size:12px">${roleOpts(u.role)}</select>`} ${u.active ? '' : '<span class="tag off">disabled</span>'}</td><td>${linkSel(u)}</td><td style="white-space:nowrap;text-align:right">${u.id === st.user.id ? '<span style="color:#6b7684;font-size:12px">you</span>' : `<button class="b" data-pw="${u.id}">Reset password</button> <button class="b" data-tg="${u.id}" data-on="${u.active ? 1 : 0}">${u.active ? 'Disable' : 'Enable'}</button> <button class="b d" data-rm="${u.id}">Delete</button>`}</td></tr>`).join('')}</table>`;
      } catch (e) { o.querySelector('#bpUl').textContent = e.message; }
    };
    o.querySelector('#bpUl').onchange = async (e) => {
      const s = e.target.closest('select'); if (!s) return;
      try {
        if (s.dataset.tm) { await api('PATCH', '/api/users/' + s.dataset.tm, { teamId: s.value }); toastIt('Team member linked'); }
        if (s.dataset.cl) { await api('PATCH', '/api/users/' + s.dataset.cl, { clientId: s.value }); toastIt('Client linked'); }
        if (s.dataset.rl) { await api('PATCH', '/api/users/' + s.dataset.rl, { role: s.value }); toastIt('Role changed'); load(); }
      } catch (err) { alert(err.message); load(); }
    };
    o.querySelector('#bpUl').onclick = async (e) => {
      const b = e.target.closest('button'); if (!b) return;
      try {
        if (b.dataset.pw) { const p = prompt('New password for this user (min 6 characters):'); if (!p) return; await api('PATCH', '/api/users/' + b.dataset.pw, { password: p }); toastIt('Password changed'); }
        if (b.dataset.tg) await api('PATCH', '/api/users/' + b.dataset.tg, { active: b.dataset.on !== '1' });
        if (b.dataset.rm) { if (!confirm('Delete this user?')) return; await api('DELETE', '/api/users/' + b.dataset.rm); }
        load();
      } catch (err) { alert(err.message); }
    };
    o.querySelector('#bpA').onclick = async () => {
      const role = rSel.value;
      if (role === 'customer' && !o.querySelector('#bpC').value) return alert('Pick the client this customer login belongs to');
      try { await api('POST', '/api/users', { name: o.querySelector('#bpN').value, email: o.querySelector('#bpE').value, password: o.querySelector('#bpP').value, role, teamId: role === 'customer' ? '' : o.querySelector('#bpT').value, clientId: role === 'customer' ? o.querySelector('#bpC').value : '' }); ['#bpN', '#bpE', '#bpP'].forEach(s => o.querySelector(s).value = ''); toastIt('User added'); load(); }
      catch (err) { alert(err.message); }
    };
    load();
  }
  async function pwUI() {
    const cur = prompt('Current password:'); if (!cur) return;
    const p = prompt('New password (min 6 characters):'); if (!p) return;
    try { await api('POST', '/api/auth/password', { current: cur, password: p }); toastIt('Password changed'); } catch (e) { alert(e.message); }
  }
  async function clearLocal() {
    try { localStorage.removeItem(KEY); localStorage.removeItem(REV); localStorage.removeItem(USR); } catch (e) { }
    await new Promise(r => { try { const q = indexedDB.deleteDatabase('quotepro_media'); q.onsuccess = q.onerror = q.onblocked = () => r(); } catch (e) { r(); } });
  }
  async function logout(expired) {
    st.on = false; localStorage.removeItem(TOK);
    if (!expired) await clearLocal();
    location.reload();
  }
  function loginUI(needsSetup) {
    const o = overlay('bpLogin', `<form class="bx" autocomplete="on"><div class="lg">GL</div><h2>${needsSetup ? 'Create admin account' : 'Sign in'}</h2><p>${needsSetup ? 'First start: create the main admin login. Your data will be saved in MongoDB.' : 'Grouper Logic Biz Pro'}</p>
      ${needsSetup ? '<label>Full name</label><input id="bpLn" required>' : ''}<label>Email</label><input id="bpLe" type="email" autocomplete="username" required><label>Password</label><input id="bpLp" type="password" autocomplete="${needsSetup ? 'new-password' : 'current-password'}" required minlength="6">
      <button type="submit">${needsSetup ? 'Create account' : 'Sign in'}</button><div class="er"></div></form>`);
    const f = o.querySelector('form'), er = o.querySelector('.er'), btn = o.querySelector('button');
    setTimeout(() => (o.querySelector('#bpLn') || o.querySelector('#bpLe')).focus(), 50);
    f.onsubmit = async (e) => {
      e.preventDefault(); er.textContent = ''; btn.disabled = true;
      try {
        const body = { email: o.querySelector('#bpLe').value, password: o.querySelector('#bpLp').value };
        if (needsSetup) body.name = o.querySelector('#bpLn').value;
        const d = await api('POST', needsSetup ? '/api/auth/setup' : '/api/auth/login', body);
        // a different person signing in on this device starts from a clean copy
        const prev = JSON.parse(localStorage.getItem(USR) || 'null');
        if (prev && prev.id !== d.user.id) { await clearLocal(); localStorage.setItem(TOK, d.token); localStorage.setItem(USR, JSON.stringify(d.user)); return location.reload(); }
        if (d.user.role === 'customer') { localStorage.setItem('bizteam_token', d.token); return location.replace('/team/'); }
        st.token = d.token; st.user = d.user;
        localStorage.setItem(TOK, d.token); localStorage.setItem(USR, JSON.stringify(d.user));
        o.remove(); chip(); await start(true);
      } catch (err) { er.textContent = err.message; btn.disabled = false; }
    };
  }

  async function boot() {
    let h;
    try { const r = await fetch('/api/health', { cache: 'no-store' }); h = r.ok ? await r.json() : null; } catch (e) { h = null; }
    if (!h || h.app !== 'bizpro') {
      if (st.token) { // server not reachable right now: keep working offline on this device
        st.user = JSON.parse(localStorage.getItem(USR) || 'null');
        if (h === null && st.user) { const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s); chip(); setStatus('offline', 'Offline – changes stay on this device'); }
      }
      return; // opened as a plain file / claude.ai artifact → browser storage only
    }
    const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s);
    if (!st.token) return loginUI(h.needsSetup);
    try { st.user = (await api('GET', '/api/auth/me')).user; if (st.user.role === 'customer') { localStorage.setItem('bizteam_token', st.token); localStorage.removeItem(TOK); return location.replace('/team/'); } localStorage.setItem(USR, JSON.stringify(st.user)); }
    catch (e) { return; }
    chip();
    try { await start(false); } catch (e) { setStatus('offline'); st.lastErr = e.message; }
  }
  /* ---------- show what the team did in the mobile app on the job page ---------- */
  const fdt = (t) => { if (!t) return ''; const d = new Date(t); return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }) + ' ' + d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }); };
  const mapA = (l) => l && l.lat ? ` <a href="https://maps.google.com/?q=${l.lat},${l.lng}" target="_blank" rel="noopener">📍 map</a>` : '';
  function teamCard() {
    const QPX = window.QPX;
    if (!QPX || QPX.view !== 'jobedit') return;
    const h = document.querySelector('#main .top h1'); if (!h || document.getElementById('bpTeamCard')) return;
    const no = (h.textContent || '').replace(/^\W+/, '').split(' ')[0];
    const j = (QPX.S.jobs || []).find(x => x.no === no); if (!j) return;
    const ph = j.photos || [], vs = j.visits || [];
    const reps = ((QPX.S.psr && QPX.S.psr.reports) || []).filter(r => r.jobId === j.id);
    if (!ph.length && !vs.length && !j.signId && !reps.length) return;
    const col = document.querySelector('#main .jb-ed > div'); if (!col) return;
    const c = document.createElement('div'); c.className = 'card'; c.id = 'bpTeamCard';
    c.innerHTML = `<h3>📱 From the team app</h3>
      ${vs.length ? `<div style="font-size:13px;margin-bottom:10px">${vs.map(v => `<div style="padding:6px 0;border-bottom:1px solid #f0f1f2">👷 <b>${esc(v.name)}</b> — in ${fdt(v.in)}${mapA(v.inLoc)}${v.out ? ` · out ${fdt(v.out)}${mapA(v.outLoc)}` : ' · <i>on site now</i>'}</div>`).join('')}</div>` : ''}
      ${ph.length ? `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:8px">${ph.map(p => `<figure style="margin:0"><img data-mid="${esc(p.id)}" style="width:100%;aspect-ratio:1;object-fit:cover;border-radius:8px;background:#f0f1f2;cursor:pointer"><figcaption style="font-size:11px;color:#6b7684">${esc(p.by || '')} · ${fdt(p.at)}${p.note ? '<br>' + esc(p.note) : ''}</figcaption></figure>`).join('')}</div>` : ''}
      ${j.signId ? `<div style="margin-top:10px;font-size:13px">✍️ Customer sign-off: <b>${esc(j.signName || '')}</b><br><img data-mid="${esc(j.signId)}" style="max-width:220px;height:80px;object-fit:contain;border:1px solid #f0f1f2;border-radius:8px;margin-top:4px"></div>` : ''}
      ${reps.length ? `<div style="margin-top:10px;font-size:13px">🐜 Service reports: ${reps.map(r => `<a href="#" onclick="PSR.edit('${r.id}');return false">No. ${esc(r.serial)}</a> (${esc(r.status)})`).join(', ')}</div>` : ''}`;
    col.appendChild(c);
    c.querySelectorAll('img[data-mid]').forEach(async (im) => {
      const DB = window.INSP && INSP._db; const v = DB ? await DB.get(im.dataset.mid) : '';
      if (v) { im.src = v; im.onclick = () => { const w = window.open(); if (w) w.document.write('<img src="' + v + '" style="max-width:100%">'); }; }
    });
  }
  new MutationObserver(() => setTimeout(teamCard, 0)).observe(document.documentElement, { childList: true, subtree: true });

  window.BPSYNC = { flatten, unflatten, morph, st, push, pull, api };
  if (document.readyState === 'complete') boot(); else window.addEventListener('load', boot);
})();
