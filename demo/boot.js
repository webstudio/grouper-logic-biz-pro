(function(){var K='bp_demo_menu',b=document.body,v;try{v=localStorage.getItem(K)}catch(e){}
if(v==='hide'||(v===null&&window.innerWidth<=700))b.classList.add('mini');
function set(h){b.classList.toggle('mini',h);try{localStorage.setItem(K,h?'hide':'show')}catch(e){}}
document.getElementById('hide').onclick=function(){set(true)};document.getElementById('show').onclick=function(){set(false)};})();
/* ---- demo server: the real app.js running on an in-browser copy of the database ---- */
const mod = (src) => { const module = { exports: {} }; src(DEMO_MODS.require, module, module.exports); return module.exports; };
const makeDb = mod(FAKEDB_SRC), SRV = mod(APPJS_SRC);
const CFG = { jwtSecret: 'demo-secret-for-the-browser-only-0001', adminName: 'Safdar Abbas', adminEmail: 'admin@demo.com', adminPassword: 'demo123' };
const ACC = { admin: ['admin@demo.com', 'demo123'], tech: ['tech@demo.com', 'demo123'], cust: ['customer@demo.com', 'demo123'], owner: ['owner@demo.com', 'demo123'] };
let DB, APP;
const IDBK = {
  open() { return new Promise((res, rej) => { const r = indexedDB.open('bizpro_demo_server', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); },
  async get(k) { try { const d = await this.open(); return await new Promise(res => { const q = d.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => res(q.result); q.onerror = () => res(undefined); }); } catch (e) { return undefined; } },
  async put(k, v) { try { const d = await this.open(); await new Promise(res => { const t = d.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = res; t.onerror = res; }); } catch (e) { } }
};
let saveT;
function persist() { clearTimeout(saveT); saveT = setTimeout(() => { const o = {}; for (const [n, c] of Object.entries(DB._cs)) o[n] = [...c.m.entries()]; IDBK.put('db', JSON.stringify(o)); }, 400); }
async function loadDb() {
  DB = makeDb();
  const raw = await IDBK.get('db');
  if (raw) { const o = JSON.parse(raw, (k, v) => (typeof v === 'string' && /^\d{4}-\d\d-\d\dT[\d:.]+Z$/.test(v) ? new Date(v) : v)); for (const [n, ents] of Object.entries(o)) { const c = DB.collection(n); ents.forEach(([k, v]) => c.m.set(k, v)); } }
  await SRV.ensureIndexes(DB); await SRV.seedAdmin(DB, CFG); persist();
  APP = SRV.createApp(DB, CFG);
}
window.FAKE = {
  async fetch(url, opts = {}) {
    const u = new URL(String(url), location.href);
    if (!u.pathname.includes('/api/')) return new Response('Not in demo', { status: 404 });
    const path = u.pathname.slice(u.pathname.indexOf('/api/'));
    const headers = {}; const h = opts.headers || {}; (h.forEach ? h.forEach((v, k) => headers[k.toLowerCase()] = v) : Object.entries(h).forEach(([k, v]) => headers[k.toLowerCase()] = v));
    const req = { method: (opts.method || 'GET').toUpperCase(), path, query: Object.fromEntries(u.searchParams), body: opts.body ? JSON.parse(opts.body) : {}, headers, get: (n) => headers[String(n).toLowerCase()], ip: 'demo', params: {} };
    await new Promise(r => setTimeout(r, 25));
    const out = await APP.handle(req);
    if (req.method !== 'GET' || path.startsWith('/api/tickets/')) persist();
    return new Response(JSON.stringify(out.body), { status: out.status, headers: { 'Content-Type': 'application/json' } });
  },
  call: async (m, p, b, tok) => (await (await FAKE.fetch(p, { method: m, headers: Object.assign({ 'Content-Type': 'application/json' }, tok ? { Authorization: 'Bearer ' + tok } : {}), body: b ? JSON.stringify(b) : undefined })).json())
};
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const st = (t) => { const e = document.getElementById('ldT'); if (e) e.textContent = t; };
async function login(k) { return (await FAKE.call('POST', '/api/auth/login', { email: ACC[k][0], password: ACC[k][1] })).token; }
function frame(id, src) { const f = document.getElementById(id); f.src = src; return new Promise(r => f.onload = () => r(f.contentWindow)); }
async function seed(ow, adminTok) {
  st('Adding demo team, jobs and logins…');
  const Q = ow.QPX, S = Q.S, t = Q.today();
  { const a = S.companies.find(c => c.id === 'alarfa'); if (a && window.__ALARFA_LOGO) { a.logo = window.__ALARFA_LOGO; a.color = '#006938'; } }
  if (!S.team.some(m => m.id === 'tm_demo')) S.team.push({ id: 'tm_demo', name: 'Ghulam Murtaza', role: 'Technician', phone: '+971 52 111 2233', email: 'tech@demo.com', companies: [], skills: 'Pest control, rodent control', status: 'Active', color: '#5f666d', joinDate: t, notes: '' });
  const iv = (S.invoices || []).find(v => v.state !== 'Draft' && v.client && v.client.name);
  const cl = (iv && S.clients.find(c => c.name.toLowerCase() === iv.client.name.toLowerCase())) || S.clients[0];
  const co = S.companies.find(c => c.id === 'alarfa') || S.companies[0];
  const other = S.clients.find(c => c.id !== cl.id) || cl;
  const job = (id, no, c, title, day, extra) => Object.assign({ id, no, companyId: co.id, kind: 'Job', title, client: { clientId: c.id, name: c.name, contact: c.contact || '', phone: c.phone || c.mainPhone || '+971 50 123 4567', address: c.address || '' }, site: c.shipTo || c.address || 'Al Quoz Industrial Area 3, Dubai', source: null, assignees: ['tm_demo'], lead: 'tm_demo', priority: 'Normal', status: 'Assigned', start: day, due: day, progress: 0, budget: '', description: '', tasks: [], log: [{ at: Date.now(), text: 'Job created' }], createdAt: Date.now(), updatedAt: Date.now() }, extra);
  if (!S.jobs.some(j => j.id === 'jd1')) S.jobs.push(job('jd1', (co.prefix || 'PC') + '-JOB-2026-0101', cl, 'Monthly pest control – December visit', t, { description: 'General pest control + rodent control for all areas. Check and refill bait stations. Customer reported ants near the pantry.', tasks: [{ id: 'k1', text: 'Inspect all areas and bait stations', done: false, who: '' }, { id: 'k2', text: 'Gel bait in kitchen and pantry', done: false, who: '' }, { id: 'k3', text: 'Get customer sign-off', done: false, who: '' }] }));
  if (!S.jobs.some(j => j.id === 'jd2')) S.jobs.push(job('jd2', (co.prefix || 'PC') + '-JOB-2026-0102', other, 'Bed bugs treatment – Villa 7', Q.addDays(t, 1), { priority: 'High', description: 'Two rounds of treatment, second visit after 14 days.' }));
  const ago = (n) => Q.addDays(t, -n), at = (n, h) => new Date(ago(n) + 'T' + String(h).padStart(2, '0') + ':00:00').getTime();
  if (!S.jobs.some(j => j.id === 'jd3')) S.jobs.push(job('jd3', (co.prefix || 'PC') + '-JOB-2026-0095', cl, 'Water tank cleaning – 2 tanks', ago(3), { status: 'Completed', completedAt: ago(3), progress: 100, tasks: [{ id: 'q1', text: 'Drain and clean both tanks', done: true, who: 'tm_demo' }, { id: 'q2', text: 'Disinfect with Duomax', done: true, who: 'tm_demo' }], visits: [{ id: 'v3', memberId: 'tm_demo', name: 'Ghulam Murtaza', in: at(3, 9), out: at(3, 12) }], signName: 'Mr. Bilal' }));
  if (!S.jobs.some(j => j.id === 'jd4')) S.jobs.push(job('jd4', (co.prefix || 'PC') + '-JOB-2026-0098', other, 'Rodent control – follow-up', ago(1), { status: 'Completed', completedAt: ago(1), progress: 100, tasks: [{ id: 'r1', text: 'Check and refill bait stations', done: true, who: 'tm_demo' }], visits: [{ id: 'v4', memberId: 'tm_demo', name: 'Ghulam Murtaza', in: at(1, 14), out: at(1, 15) }] }));
  if (!S.jobs.some(j => j.id === 'jd5')) S.jobs.push(job('jd5', (co.prefix || 'PC') + '-JOB-2026-0103', other, 'Termite inspection', Q.addDays(t, 5), { due: Q.addDays(t, 6), tasks: [{ id: 's1', text: 'Inspect wooden doors and frames', done: false, who: 'tm_demo' }, { id: 's2', text: 'Drill and inject affected areas', done: false, who: '' }] }));
  { const j1 = S.jobs.find(j => j.id === 'jd1'); if (j1) j1.tasks.forEach((x, i) => { if (i < 2) x.who = 'tm_demo'; }); }
  { // inspection report, water tank report and completion certificates for the demo customer
    const C = { clientId: cl.id, name: cl.name, contact: cl.contact || 'Mr. Bilal', phone: cl.phone || '+971 50 123 4567', address: cl.address || '' }, site = cl.shipTo || cl.address || 'Al Quoz Industrial Area 3, Dubai';
    const m0 = t.slice(0, 7) + '-01', mEnd = Q.addDays(Q.addDays(m0, 32).slice(0, 7) + '-01', -1);
    S.insp = S.insp || { reports: [], tpls: [] }; S.insp.reports = S.insp.reports || [];
    if (!S.insp.reports.some(r => r.id === 'ins_demo')) S.insp.reports.push({ id: 'ins_demo', no: (co.prefix || 'AA') + '-INS-2026-0012', companyId: co.id, tplId: 'pest-monthly', status: 'Sent', date: t, createdAt: Date.now(), updatedAt: Date.now(), client: C, accountName: cl.name, site: 'Main warehouse & staff camp', serviceType: 'Pest Control', reportTitle: 'Monthly Report', infoService: 'General pest control', periodFrom: m0, periodTo: mEnd, providerName: co.name, managerName: 'Muhammad Sajjad', providerContact: (co.phone || '04 5646596') + ' (' + (co.email || 'info@alarfapctc.com') + ')', lengthOfService: '2 Years & 3 Months', coverColor: '#70ad47', barColor: '#006938', captionColor: '#c6e0b4', defaultCaption: 'General pest control treatment as per SOW', coverId: '', clientLogoId: '', photos: [],
      staff: [{ name: 'Ghulam Murtaza', role: 'Technician' }, { name: 'Mohammad Nasir', role: 'Supervisor' }],
      sections: [{ type: 'bar', title: '1. Executive Summary:', text: '' }, { type: 'sub', title: 'INTRODUCTION', text: 'This inspection report gives the pest control and rodent control activities carried out by {company} at {site} during {month} **{year}.**' },
        { type: 'sub', title: 'ACTUAL ACTIVITIES DONE.', text: '1. General pest control treatment for common areas, kitchen and stores.\n2. Rodent bait stations checked and refilled (18 stations).\n3. Gel bait applied in the pantry and staff rooms.' },
        { type: 'sub', title: 'FINDINGS.', text: 'Low cockroach activity in the kitchen drain area. No rodent activity found this month. Garbage area kept clean.' },
        { type: 'sub', title: 'DEPLOYMENT DETAILS.', text: 'Staff deployed for this site:\n{staff}' },
        { type: 'bar', title: 'GENERAL RECOMMENDATIONS', text: '1. Keep drains covered at night.\n2. Store food items 15 cm above the floor.\n3. Close gaps under doors.' }, { type: 'signoff' }],
      prepared: { name: 'Muhammad Sajjad', position: 'Manager Operations', date: t, signId: '' }, approval: { label: 'Approved by: ({client} Representative)', name: '', position: '', date: '', signId: '' }, sentLog: [] });
    S.wtc = S.wtc || { docs: [], lh: {} }; S.wtc.docs = S.wtc.docs || [];
    if (!S.wtc.docs.some(r => r.id === 'wtc_demo')) S.wtc.docs.push({ id: 'wtc_demo', seq: 151, ref: 'AA/' + cl.name.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase() + '/MS/WT0151/' + t.slice(2, 4), companyId: co.id, date: ago(3), clientId: cl.id, clientName: cl.name, mob: C.phone, attention: C.contact, subject: 'QUOTATION FOR WATER TANK CLEANING & DISINFECTION SERVICES FOR ', site: 'MAIN WAREHOUSE', service: 'Water Tank Cleaning & Disinfection Services',
      intro: 'Dear Sir,\nWith reference to your enquiry, we are pleased to submit our offer for Water Tank Cleaning & Disinfection Services. Our team uses approved chemicals and pressure jet machines (10-30 psi).',
      scope: ['Our treatment controls harmful contaminants such as rust, silt, fungus, moulds and algae', 'A report on the condition of the tanks is issued before the job', 'Tanks should be quarter full before cleaning starts', 'Tanks are disinfected with approved chlorine solution and rinsed'],
      tanks: [{ building: 'Main warehouse', location: 'Underground', type: 'RCC Tank', capacity: '25000', qty: '1', freq: 'Twice a Year', rateClean: '1200', rateYear: '2400' }, { building: 'Staff camp', location: 'Roof', type: 'GRP Tank', capacity: '5000', qty: '2', freq: 'Twice a Year', rateClean: '600', rateYear: '1200' }],
      showTests: true, tests: [{ building: 'All tanks', desc: 'Microbiology and Legionella', unit: '100', qtyT: '3', freq: 'Quarterly', ratePer: '300', rateYear: '1200' }],
      points: ['Microbiology and Legionella tests are charged separately at AED 100 per test.'], vat: 'VAT 5% will be added to the above prices', terms: [{ k: 'Validity of this quotation', v: '30 days' }, { k: 'Payment terms', v: 'Immediately after invoice submission.' }], help: 'We run a 24-hour help desk. Office: 04 5646596.', status: 'Sent', sentLog: [], design: 'classic', createdAt: Date.now(), updatedAt: Date.now() });
    const cert = (id, no, j, signed) => ({ id, no, companyId: co.id, jobId: j.id, jobNo: j.no, date: j.completedAt || t, status: signed ? 'Signed' : 'Draft', client: C, jobTypes: [], otherType: j.title, site, quoteRef: '', startDate: j.start, startTime: '09:00', endDate: j.completedAt || j.due, endTime: '12:00', specs: j.title, manpower: [{ role: 'Technician', qty: '01' }, { role: 'Helper', qty: '01' }], materials: [{ name: 'Duomax disinfectant', qty: '2 L' }], work: (j.tasks || []).map(x => x.text).join('\n'), total: '', currency: '', remarks: '', confirm: 'We confirm that the above work was completed to our satisfaction.', customerName: signed ? 'Mr. Bilal' : '', customerSign: '', repName: 'Ghulam Murtaza', repSign: '', createdAt: Date.now(), updatedAt: Date.now() });
    S.certs = S.certs || [];
    const j3 = S.jobs.find(j => j.id === 'jd3'); if (j3 && !S.certs.some(c => c.id === 'cc_demo')) S.certs.push(cert('cc_demo', (co.prefix || 'AA') + '-CC-2026-0031', j3, false));
  }
  const rep = (S.psr && S.psr.reports || []).find(r => r.status !== 'Draft'); if (rep) { rep.client = { clientId: cl.id, name: cl.name }; rep.jobId = rep.jobId || ''; if (!rep.submittedBy) Object.assign(rep, { via: 'team-app', techName: 'Ghulam Murtaza', submittedBy: { userId: '', name: 'Ghulam Murtaza', memberId: 'tm_demo' }, submittedAt: Date.now() - 2 * 3600e3, submitLog: [{ at: Date.now() - 2 * 3600e3, by: 'Ghulam Murtaza', act: 'Completed' }] }); }
  Q.save(true);
  for (let i = 0; i < 40 && (ow.BPSYNC.st.dirty || ow.BPSYNC.st.pushing || ow.BPSYNC.st.status !== 'synced'); i++) await sleep(250);
  await sleep(1500);
  await FAKE.call('POST', '/api/users', { name: 'Ghulam Murtaza', email: ACC.tech[0], password: ACC.tech[1], role: 'staff', teamId: 'tm_demo' }, adminTok);
  await FAKE.call('POST', '/api/users', { name: 'Mr ' + ((cl.contact || 'Customer').replace(/^(mr|ms|mrs)\.?\s*/i, '').split(' ')[0]), email: ACC.cust[0], password: ACC.cust[1], role: 'customer', clientId: cl.id }, adminTok);
  const ct = await login('cust');
  const tk = await FAKE.call('POST', '/api/tickets', { subject: 'Ants seen in the pantry again', category: 'Re-treatment', priority: 'High', jobId: 'jd1', jobNo: (co.prefix || 'PC') + '-JOB-2026-0101', message: 'Hello, after the last visit we still see small ants near the pantry shelves. Can the technician check this during the next visit?' }, ct);
  await FAKE.call('PATCH', '/api/tickets/' + tk.ticket.id, { assigneeId: (await FAKE.call('GET', '/api/staff-users', null, adminTok)).users.find(u => u.name === 'Ghulam Murtaza').id }, adminTok);
  await FAKE.call('POST', '/api/tickets/' + tk.ticket.id + '/messages', { text: 'Thanks for letting us know. Ghulam is visiting today and will treat the pantry as well, free of charge.' }, adminTok);
  localStorage.setItem('bizdemo_seeded', '1');
}
async function start() {
  try {
    st('Starting the demo server…'); await loadDb();
    const first = !localStorage.getItem('bizdemo_seeded');
    if (first) {
      localStorage.removeItem('quotepro_v1');
      const t = await login('admin'); localStorage.setItem('bizpro_token', t);
    }
    st('Opening the office web app…');
    const ow = await frame('fOffice', 'office.html');
    for (let i = 0; i < 160 && !(ow.BPSYNC && ow.BPSYNC.st.on && ow.BPSYNC.st.status === 'synced' && !ow.BPSYNC.st.dirty); i++) await sleep(250);
    if (first) await seed(ow, localStorage.getItem('bizpro_token'));
    try { const a = ow.QPX.S.companies.find(c => c.id === 'alarfa'); if (a && !a.logo && window.__ALARFA_LOGO) { a.logo = window.__ALARFA_LOGO; ow.QPX.save(true); } } catch (e) { }
    if (!localStorage.getItem('bizteam_token_T')) localStorage.setItem('bizteam_token_T', await login('tech'));
    if (!localStorage.getItem('bizteam_token_C')) localStorage.setItem('bizteam_token_C', await login('cust'));
    if (!localStorage.getItem('bizteam_token_O')) {
      let ot = ''; try { ot = await login('owner'); } catch (e) { }
      if (!ot) { try { await FAKE.call('POST', '/api/users', { name: 'Safdar Abbas (Owner)', email: ACC.owner[0], password: ACC.owner[1], role: 'owner' }, localStorage.getItem('bizpro_token')); ot = await login('owner'); } catch (e) { console.warn('owner login', e); } }
      if (ot) localStorage.setItem('bizteam_token_O', ot);
    }
    st('Opening the phone apps…');
    await Promise.all([frame('fTeam', 'team.html'), frame('fCust', 'customer.html'), frame('fOwn', 'owner.html')]);
    if (first) try { ow.QPX.go('home'); } catch (e) { }
    document.getElementById('ld').remove();
  } catch (e) { st('Could not start the demo: ' + e.message); console.error(e); }
}
function tab(v) {
  document.querySelectorAll('nav.t button').forEach(b => b.classList.toggle('on', b.dataset.v === v));
  document.body.dataset.v = v;
  try { history.replaceState(null, '', '#' + v); } catch (e) { }
}
document.querySelectorAll('nav.t button').forEach(b => b.onclick = () => tab(b.dataset.v));
document.getElementById('rst').onclick = async () => {
  if (document.getElementById('rst').dataset.sure !== '1') { document.getElementById('rst').dataset.sure = '1'; document.getElementById('rst').textContent = 'Click again to reset'; return; }
  try { localStorage.clear(); } catch (e) { }
  for (const n of ['bizpro_demo_server', 'quotepro_media', 'bizpro_team_T', 'bizpro_team_C', 'bizpro_team_O']) await new Promise(r => { const q = indexedDB.deleteDatabase(n); q.onsuccess = q.onerror = q.onblocked = () => r(); });
  location.reload();
};
tab(['office', 'owner', 'team', 'customer', 'both'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'office');
start();
/* ---- downloads from the apps inside this page: the click happens here, on the page that may save files ---- */
let dlNS = null;
const getNS = async () => { if (dlNS) return dlNS; try { dlNS = window.claude && window.claude.use ? await window.claude.use('downloads') : null; } catch (e) { dlNS = null; } return dlNS; };
window.__demoSave = (data, name) => new Promise((resolve, reject) => {
  const o = document.createElement('div');
  o.style.cssText = 'position:fixed;inset:0;z-index:50;background:rgba(10,20,35,.5);display:flex;align-items:center;justify-content:center;padding:16px';
  o.innerHTML = '<div style="background:#fff;border-radius:14px;padding:22px;max-width:420px;width:100%;box-shadow:0 20px 60px rgba(0,0,0,.3);font:15px/1.45 system-ui,sans-serif;color:#172b21"><div style="font-size:30px">📄</div><h3 style="margin:6px 0 4px;font-size:17px">Your file is ready</h3><p id="dlN" style="margin:0 0 14px;color:#63696f;font-size:13px;word-break:break-word"></p><p id="dlE" style="margin:0 0 10px;color:#c0392b;font-size:13px"></p><div style="display:flex;gap:8px;justify-content:flex-end"><button id="dlX" style="border:1px solid #d9dcde;background:#fff;border-radius:9px;padding:10px 14px;cursor:pointer;font:inherit">Cancel</button><button id="dlGo" style="border:0;background:#1f7a46;color:#fff;border-radius:9px;padding:10px 16px;cursor:pointer;font:inherit;font-weight:700">⬇ Download</button></div></div>';
  o.querySelector('#dlN').textContent = name + ' · ' + Math.max(1, Math.round((data.size || data.byteLength || 0) / 1024)) + ' KB';
  document.body.appendChild(o);
  const done = () => o.remove();
  o.querySelector('#dlX').onclick = () => { done(); resolve({ status: 'declined' }); };
  o.querySelector('#dlGo').onclick = async () => {
    const ns = await getNS();
    if (!ns) { o.querySelector('#dlE').textContent = 'Downloads are not available in this view. Open the demo in a web browser on a computer.'; return; }
    try {
      const buf = data.arrayBuffer ? await data.arrayBuffer() : data;
      await ns.save({ filename: name, data: new Blob([buf]) });
      done(); resolve({ status: 'saved' });
    } catch (e) {
      if (e && e.code === 'declined') { done(); resolve({ status: 'declined' }); return; }
      o.querySelector('#dlE').textContent = 'Could not save the file (' + ((e && (e.code || e.message)) || 'error') + '). Try again.';
    }
  };
  setTimeout(() => o.querySelector('#dlGo').focus(), 30);
});
getNS();
