/* ---- tiny stand-ins for the Node modules app.js uses, so the real server code runs in the browser ---- */
const DEMO_MODS = {};
(function () {
  function expressShim() {
    const layers = [];
    const toRe = (p) => p instanceof RegExp ? p : new RegExp('^' + p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\\:(\w+)|:(\w+)/g, (m, a, b) => '(?<' + (a || b) + '>[^/]+)') + '$');
    const app = {
      disable() { }, set() { },
      use(a, ...fns) { if (typeof a === 'function') fns.unshift(a), a = ''; fns.forEach(fn => layers.push({ use: true, prefix: a, fn })); },
      listen() { },
      async handle(req) {
        return new Promise((resolve) => {
          const res = { statusCode: 200, status(c) { this.statusCode = c; return this; }, set() { return this; }, json(o) { resolve({ status: this.statusCode, body: o }); }, sendFile() { resolve({ status: 404, body: { error: 'Not in demo' } }); } };
          let i = 0, err = null;
          const next = (e) => {
            if (e) err = e;
            while (i < layers.length) {
              const L = layers[i++];
              if (err ? L.fn.length !== 4 : L.fn.length === 4) continue;
              if (L.use) { if (L.prefix && !req.path.startsWith(L.prefix)) continue; }
              else { if (L.method !== req.method) continue; const m = L.re.exec(req.path); if (!m) continue; req.params = Object.assign({}, m.groups || {}); Object.keys(req.params).forEach(k => req.params[k] = decodeURIComponent(req.params[k])); }
              try { const r = err ? L.fn(err, req, res, next) : L.fn(req, res, next); if (r && r.catch) r.catch(next); } catch (x) { next(x); }
              return;
            }
            resolve({ status: err ? 500 : 404, body: { error: err ? String(err.message || err) : 'Not found' } });
          };
          next();
        });
      }
    };
    ['get', 'post', 'put', 'patch', 'delete'].forEach(m => app[m] = (p, ...fns) => {
      // chain handlers of one route into one layer
      const re = toRe(p);
      const fn = (req, res, next) => { let k = 0; const step = (e) => { if (e) return next(e); const f = fns[k++]; if (!f) return next(); try { const r = f(req, res, step); if (r && r.catch) r.catch(next); } catch (x) { next(x); } }; step(); };
      layers.push({ method: m.toUpperCase(), re, fn });
    });
    return app;
  }
  const express = Object.assign(expressShim, { json: () => (q, s, n) => n(), static: () => (q, s, n) => n() });
  const enc = (o) => btoa(unescape(encodeURIComponent(JSON.stringify(o))));
  const dec = (s) => JSON.parse(decodeURIComponent(escape(atob(s))));
  DEMO_MODS.express = express;
  DEMO_MODS.compression = () => (q, s, n) => n();
  DEMO_MODS.jsonwebtoken = { sign: (p, sec) => 'demo.' + enc(p) + '.' + enc(sec.slice(0, 6)), verify: (t, sec) => { const [a, b, c] = String(t).split('.'); if (a !== 'demo' || dec(c) !== sec.slice(0, 6)) throw new Error('bad token'); return dec(b); } };
  DEMO_MODS.bcryptjs = { hash: async (p) => 'demo$' + p, compare: async (p, h) => h === 'demo$' + p };
  DEMO_MODS.path = { join: (...a) => a.join('/') };
  DEMO_MODS.crypto = { randomUUID: () => (self.crypto && crypto.randomUUID) ? crypto.randomUUID() : 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2) };
  DEMO_MODS.require = (n) => { if (!(n in DEMO_MODS)) throw new Error('module ' + n); return DEMO_MODS[n]; };
})();
