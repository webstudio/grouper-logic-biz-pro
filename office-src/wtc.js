/* ================= Water Tank Cleaning Reports (Al Arfa letter format) ================= */
(function () {
'use strict';
const X = window.QPX; if (!X) return;
const { esc, $, $$, toast, download, openModal, closeModal, uid, clone, today, fdate } = X;
const S = () => X.S;
const co = (id) => X.co(id) || S().companies[0];
const key = (s) => String(s || '').toLowerCase().replace(/\s+/g, ' ').trim();
const num = (v) => { const n = parseFloat(String(v == null ? '' : v).replace(/,/g, '')); return isFinite(n) ? n : 0; };
const fmtN = (v) => { const n = num(v); return n % 1 ? n.toLocaleString('en-US', { maximumFractionDigits: 2 }) : n.toLocaleString('en-US'); };
const plainN = (v) => { const n = num(v); return n ? String(Math.round(n * 100) / 100) : ''; };
const DB = () => (window.INSP && INSP._db) || null;
const MEDIA = {};
async function mput(id, v) { MEDIA[id] = v; const d = DB(); if (d) await d.put(id, v).catch(() => { }); }
async function mget(id) { if (!id) return ''; if (MEDIA[id]) return MEDIA[id]; const d = DB(); const v = d ? await d.get(id).catch(() => '') : ''; if (v) MEDIA[id] = v; return v || ''; }
function P() { const s = S(); s.wtc = s.wtc || {}; const p = s.wtc; p.docs = p.docs || []; p.lh = p.lh || {}; return p; }
const defaultCo = () => (S().companies.find(c => c.id === 'alarfa') || S().companies[0]).id;
const BUILTIN = () => window.__WTC_LH || {};

/* ---------- the wording of your report (editable per report) ---------- */
const FREQ = { 'One time': 1, 'Once a Year': 1, 'Twice a Year': 2, 'Every 4 Months': 3, 'Quarterly': 4, 'Every 2 Months': 6, 'Monthly': 12 };
const INTRO = (svc, phone) => `Further to your requirement, we are pleased to submit our quotation for ${svc} for your kind perusal.\n\nHope you find our quotation very reasonable in the light of high standard of professional service we offer. Our works are in accordance with rules & regulations of Dubai Municipality. For further enquiries, feel free to call us on ${phone}.\n\nAssuring you of our best service and attention at all times.`;
const SCOPE = [
  'Our treatment controls the harmful contaminants such as: rust, silt, fungus, moulds, algae and every contaminant coming from the main supply pipe',
  'General report will be issued describing the condition of the tanks checked by AFSMS staff before the execution of the job',
  'Tanks should be quarter full before starting the cleaning process',
  'High-pressure pump will be used to remove all contaminants. Range of water pressure will be between 10-30 psi',
  'Duomax will be used as disinfectant',
  'Fresh water will be used to wash all interior surface of the tank',
  'All waste water will be drained through the manhole',
  'Pipes cleaning are not included in this service. After the completion of the first job, we will re-inspect the tanks as a final check. Your staff are kindly requested to check the tanks directly on completion and sign the service delivery form. The tanks must be covered all year long for better protection'
];
const POINTS = ['Microbiology and Legionella is not included in above mentioned price. For each test AED-100 will be charged separately.'];
const TERMS = [{ k: 'Validity of this quotation', v: '30 days' }, { k: 'Payment Terms', v: 'Immediate after Invoice submission.' }];
const HELP = 'At AL ARFA Pest control & Tanks cleaning Services, we maintain and operate 24 hours Help Desk service in addition to our personalised service provided by the management cadres. Following are the telephone numbers to help us serve you better:';
function defFoot(cid) {
  if (cid === 'alarfa') return 'Tel: +971 52 966 8821  |  +971 4 564 6596     Email: info@alarfapctc.com     Web: www.alarfapctc.com\nOffice No. S-13, Persia Cluster, Building N-12, International City, Dubai, UAE';
  const c = co(cid) || {}; return [[c.phone && 'Tel: ' + c.phone, c.email && 'Email: ' + c.email, c.web && 'Web: ' + c.web].filter(Boolean).join('     '), (c.address || '').replace(/\n/g, ', ')].filter(Boolean).join('\n');
}
function lhOf(cid) {
  const b = BUILTIN()[cid] || {}, u = P().lh[cid] || {};
  return { head: u.headId || (u.noHead ? '' : (b.head ? 'builtin:head' : '')), foot: u.footId || (u.noFoot ? '' : (b.foot ? 'builtin:foot' : '')), signId: u.signId || '',
    signName: u.signName != null ? u.signName : (cid === 'alarfa' ? 'Muhammad Sajjad' : ''), signTitle: u.signTitle != null ? u.signTitle : 'Managing Director – Operations',
    footStyle: u.footStyle || 'simple', footLines: u.footLines != null ? u.footLines : defFoot(cid),
    office: u.office != null ? u.office : (cid === 'alarfa' ? '04 5646596' : (co(cid).phone || '')), mdPhone: u.mdPhone != null ? u.mdPhone : (cid === 'alarfa' ? '0529668821' : ''), prefix: u.prefix || 'AA' };
}
async function lhImg(cid, which) { const v = lhOf(cid)[which]; if (!v) return ''; if (v.startsWith('builtin:')) return (BUILTIN()[cid] || {})[which] || ''; return mget(v); }

const code3 = (n) => (String(n || '').replace(/^(m\/s;?\s*|the\s+)/i, '').replace(/[^A-Za-z]/g, '').slice(0, 3) || 'CLT').toUpperCase();
const nextSeq = () => { const n = P().docs.map(d => +d.seq || 0); return n.length ? Math.max(...n) + 1 : 1; };
const makeRef = (r) => `${lhOf(r.companyId).prefix}/${code3(r.clientName)}/MS/WT${String(r.seq).padStart(4, '0')}/${String(r.date || today()).slice(2, 4)}`;
const cityOf = (c) => [c.city, c.country].filter(Boolean).join(' ') || '';
function blank(clientId) {
  const c = clientId ? (S().clients || []).find(x => x.id === clientId) : null, cid = defaultCo(), L = lhOf(cid);
  const r = { id: uid(), seq: nextSeq(), ref: '', companyId: cid, date: today(), clientId: c ? c.id : '', clientName: c ? c.name + (cityOf(c) ? ', ' + cityOf(c) : '') : '', mob: c ? (c.phone || c.mainPhone || '') : '',
    attention: c ? (c.contact || c.primaryContact || '') : '', subject: 'QUOTATION FOR WATER TANK CLEANING & DISINFECTION SERVICES FOR ', site: '', service: 'Water Tank Cleaning & Disinfection Services',
    intro: INTRO('Water Tank Cleaning & Disinfection Services', L.mdPhone || '…'), scope: SCOPE.slice(),
    tanks: [{ building: '', location: 'Underground', type: 'RCC Tank', capacity: '', qty: '1', freq: 'Twice a Year', rateClean: '', rateYear: '' }],
    showTests: true, tests: [{ building: '', desc: 'Microbiology and Legionella', unit: '100', qtyT: '', freq: 'Quarterly', ratePer: '', rateYear: '' }],
    points: POINTS.slice(), vat: 'VAT 5% will be added at above mentioned price', terms: clone(TERMS), help: HELP, status: 'Draft', sentLog: [], design: P().defDesign || 'classic', createdAt: Date.now(), updatedAt: Date.now() };
  r.ref = makeRef(r); return r;
}
const ofClient = (c) => P().docs.filter(d => d.clientId === c.id || key(d.clientName).startsWith(key(c.name)));
const clientRec = (r) => (S().clients || []).find(c => c.id === r.clientId) || null;
const tankTotals = (r) => r.tanks.reduce((a, t) => ({ c: a.c + num(t.rateClean), y: a.y + num(t.rateYear) }), { c: 0, y: 0 });
const testTotals = (r) => (r.tests || []).reduce((a, t) => ({ q: a.q + num(t.ratePer), y: a.y + num(t.rateYear) }), { q: 0, y: 0 });

/* ---------- styles ---------- */
const css = document.createElement('style');
css.textContent = `
.wt-tbl{width:100%;border-collapse:collapse;font-size:13px}.wt-tbl th{background:#e3f3ea;color:#004d29;font-size:11.5px;text-align:left;padding:6px;border:1px solid #dfe1e3}.wt-tbl td{border:1px solid #e6e8e9;padding:3px}
.wt-tbl input,.wt-tbl select{width:100%;border:0;padding:6px;font:inherit;background:transparent;min-width:0}.wt-tbl input:focus,.wt-tbl select:focus{outline:2px solid var(--g);border-radius:4px;background:#fff}
.wt-tbl .tot td{background:#f8f9f9;font-weight:800;padding:7px 8px}.wt-tbl .x{width:32px;text-align:center}.wt-tbl .x button{border:0;background:none;color:#c0392b;font-size:16px;cursor:pointer}
.wt-li{display:flex;gap:8px;align-items:flex-start;margin-bottom:6px}.wt-li textarea{flex:1;min-height:40px}.wt-li button{border:0;background:none;color:#c0392b;font-size:16px;cursor:pointer;padding:6px}
.wt-dz{display:flex;flex-direction:column;gap:6px}.wt-dz button{text-align:left;border:1.5px solid var(--line);background:#fff;border-radius:10px;padding:8px 11px;cursor:pointer;font:inherit}.wt-dz button b{display:block;font-size:13px}.wt-dz button span{font-size:11.5px;color:var(--mut)}.wt-dz button.on{border-color:var(--g);background:#eef7f1;box-shadow:0 0 0 2px rgba(47,143,78,.15)}.wt-dz small{color:#c9a227}
.wt-ref{font-family:ui-monospace,Menlo,Consolas,monospace;font-weight:700;color:#004d29}
.wt-lh{display:grid;grid-template-columns:1fr;gap:10px}.wt-lh img{max-width:100%;max-height:70px;border:1px solid var(--line);border-radius:8px;background:#fff;display:block}
`;
document.head.appendChild(css);

/* ================= LIST ================= */
const fq = { q: '', client: '', status: '' };
function vList(arg) {
  if (arg && arg.client !== undefined) fq.client = arg.client;
  const L0 = P().docs, m = today().slice(0, 7);
  const val = L0.filter(d => d.status !== 'Rejected').reduce((a, d) => a + tankTotals(d).y + (d.showTests ? testTotals(d).y : 0), 0);
  $('#main').innerHTML = `<div class="top"><h1>💧 Water Tank Cleaning Reports</h1><button class="btn" onclick="WTC.settings()">⚙️ Letterhead & signature</button><button class="btn pri" onclick="WTC.new()">➕ New water tank report</button></div>
  <div class="wrap"><div class="stats"><div class="stat"><span>Reports</span><b>${L0.length}</b></div><div class="stat"><span>This month</span><b>${L0.filter(d => (d.date || '').slice(0, 7) === m).length}</b></div><div class="stat"><span>Accepted</span><b>${L0.filter(d => d.status === 'Accepted').length}</b></div><div class="stat"><span>Yearly value (not rejected)</span><b>${fmtN(val)}</b></div></div>
  <div style="display:flex;gap:10px;margin:14px 0;flex-wrap:wrap"><input class="i" id="wtQ" placeholder="🔍 Search ref, client, site, attention…" style="flex:1;min-width:220px" value="${esc(fq.q)}">
    <select class="i" id="wtC" style="width:auto"><option value="">All clients</option>${[...new Map(L0.map(d => [d.clientId || key(d.clientName), d.clientName])).entries()].sort((a, b) => String(a[1]).localeCompare(String(b[1]))).map(([k, n]) => `<option value="${esc(k)}">${esc(n || '—')}</option>`).join('')}</select>
    <select class="i" id="wtS" style="width:auto"><option value="">All statuses</option>${['Draft', 'Sent', 'Accepted', 'Rejected'].map(s => `<option>${s}</option>`).join('')}</select></div>
  <div id="wtL"></div></div>`;
  $('#wtC').value = fq.client; $('#wtS').value = fq.status;
  const draw = () => {
    const q = key(fq.q);
    const L = L0.filter(d => (!fq.client || d.clientId === fq.client || key(d.clientName) === fq.client) && (!fq.status || d.status === fq.status)
      && (!q || key([d.ref, d.clientName, d.attention, d.subject, d.site, d.tanks.map(t => t.building).join(' ')].join(' ')).includes(q)))
      .sort((a, b) => String(b.date).localeCompare(String(a.date)) || (b.seq || 0) - (a.seq || 0));
    const pill = (s) => `<span class="pill" style="background:${({ Draft: '#fff3d6', Sent: '#eff0f0', Accepted: '#e3f4e9', Rejected: '#fdecea' })[s] || '#f1f2f2'};color:${({ Draft: '#8a5a00', Sent: '#4d5257', Accepted: '#1e7a40', Rejected: '#a3271b' })[s] || '#4d5257'};padding:3px 10px;border-radius:999px;font-size:11.5px;font-weight:700">${esc(s)}</span>`;
    $('#wtL').innerHTML = L.length ? `<table class="list"><thead><tr><th>Ref.</th><th>Date</th><th>Client</th><th>Site / tanks</th><th style="text-align:right">Per clean</th><th style="text-align:right">Per year</th><th>Status</th><th></th></tr></thead><tbody>
      ${L.map(d => { const t = tankTotals(d), cr = clientRec(d); return `<tr><td><a href="#" onclick="WTC.edit('${d.id}');return false" class="wt-ref">${esc(d.ref)}</a></td><td>${fdate(d.date)}</td>
        <td>${cr ? `<a href="#" onclick="CL.edit('${cr.id}');return false" style="color:var(--ink);font-weight:600">${esc(d.clientName)}</a>` : `<b>${esc(d.clientName || '—')}</b>`}<br><small class="muted">${esc(d.attention || '')}</small></td>
        <td>${esc(d.site || d.tanks.map(x => x.building).filter(Boolean).join(', '))}<br><small class="muted">${d.tanks.length} tank row(s) · ${esc(d.tanks.map(x => x.capacity ? fmtN(x.capacity) + ' gal' : '').filter(Boolean).join(', '))}</small></td>
        <td style="text-align:right">${fmtN(t.c)}</td><td style="text-align:right;font-weight:700">${fmtN(t.y + (d.showTests ? testTotals(d).y : 0))}</td><td>${pill(d.status)}</td>
        <td style="white-space:nowrap"><button class="btn sm" onclick="WTC.pdf('${d.id}')" title="PDF">📄</button> <button class="btn sm" onclick="WTC.send('${d.id}')" title="Send">📤</button> <button class="btn sm" onclick="WTC.dup('${d.id}')" title="Duplicate">⧉</button></td></tr>`; }).join('')}</tbody></table>`
      : `<div class="card empty"><div style="font-size:42px">💧</div><p>${L0.length ? 'No reports match these filters.' : 'No water tank cleaning reports yet. Create one for a client — it uses your letter format, scope of works, pricing tables and terms.'}</p><button class="btn pri" onclick="WTC.new()">➕ New water tank report</button></div>`;
  };
  $('#wtQ').oninput = () => { fq.q = $('#wtQ').value; draw(); }; $('#wtC').onchange = () => { fq.client = $('#wtC').value; draw(); }; $('#wtS').onchange = () => { fq.status = $('#wtS').value; draw(); };
  draw();
}

/* ================= EDITOR ================= */
let W = null;
function vEdit(id) {
  const old = P().docs.find(d => d.id === id); if (!old && !W) return X.go('wtc');
  if (old && (!W || W.id !== old.id)) W = clone(old);
  const r = W, isNew = !P().docs.some(d => d.id === r.id);
  const cls = (S().clients || []).slice().sort((a, b) => String(a.name).localeCompare(b.name));
  const freqOpt = (v) => Object.keys(FREQ).map(f => `<option${f === v ? ' selected' : ''}>${f}</option>`).join('') + (v && !FREQ[v] ? `<option selected>${esc(v)}</option>` : '');
  const tt = tankTotals(r), et = testTotals(r);
  $('#main').innerHTML = `<div class="top"><h1>💧 Water tank report <span class="wt-ref">${esc(r.ref)}</span></h1><button class="btn" onclick="QP.go('wtc')">← All reports</button><button class="btn" onclick="WTC.pdfCur()">📄 PDF</button>${!isNew ? `<button class="btn" onclick="WTC.send('${r.id}')">📤 Send</button><button class="btn" onclick="WTC.dup('${r.id}')">⧉ Duplicate</button><button class="btn danger" onclick="WTC.del('${r.id}')">🗑</button>` : ''}<button class="btn pri" onclick="WTC.save()">💾 Save</button></div>
  <div class="wrap"><div class="ps-lay"><div>
    <div class="ps-card"><h3>Letter</h3><div class="grid g3">
      <label class="f">Company<select class="i" data-f="companyId">${S().companies.map(c => `<option value="${c.id}"${c.id === r.companyId ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
      <label class="f">Date<input class="i" type="date" data-f="date" value="${esc(r.date)}"></label>
      <label class="f">Our Ref<div style="display:flex;gap:6px"><input class="i wt-ref" data-f="ref" value="${esc(r.ref)}"><button class="btn sm" title="Make the reference again from the client and number" onclick="WTC.reref()">↻</button></div></label>
      <label class="f" style="grid-column:span 2">Client (M/S)<input class="i" data-f="clientName" list="wtCl" value="${esc(r.clientName)}" placeholder="Company name, city"><datalist id="wtCl">${cls.map(c => `<option value="${esc(c.name + (cityOf(c) ? ', ' + cityOf(c) : ''))}">`).join('')}</datalist></label>
      <label class="f">Mob<input class="i" data-f="mob" value="${esc(r.mob)}"></label>
      <label class="f">Attention<input class="i" data-f="attention" value="${esc(r.attention)}" placeholder="Mr. …"></label>
      <label class="f" style="grid-column:span 2">Site / location<input class="i" data-f="site" value="${esc(r.site)}" placeholder="e.g. Camp 73, Sonapur, Dubai, UAE"></label>
      <label class="f" style="grid-column:span 3">Reference (subject line)<input class="i" data-f="subject" value="${esc(r.subject)}" style="font-weight:700"></label>
      <label class="f" style="grid-column:span 3">Letter text<textarea class="i" data-f="intro" rows="7">${esc(r.intro)}</textarea></label></div></div>

    <div class="ps-card"><h3>Scope of works</h3><div id="wtScope">${r.scope.map((s, i) => `<div class="wt-li"><span style="padding-top:9px;font-weight:800">.</span><textarea class="i" data-l="scope" data-i="${i}" rows="2">${esc(s)}</textarea><button onclick="WTC.rmLine('scope',${i})" title="Remove">✕</button></div>`).join('')}</div><button class="btn sm" onclick="WTC.addLine('scope')">＋ Add line</button></div>

    <div class="ps-card"><h3>Pricing summary – tanks</h3><div style="overflow-x:auto"><table class="wt-tbl"><thead><tr><th>Building name</th><th>Location / description</th><th>Type of tank</th><th>Capacity (gallon)</th><th>Qty</th><th>Frequency</th><th>Rate / clean</th><th>Rate / year</th><th class="x"></th></tr></thead><tbody>
      ${r.tanks.map((t, i) => `<tr><td><input data-t="tanks" data-i="${i}" data-k="building" value="${esc(t.building)}"></td><td><input data-t="tanks" data-i="${i}" data-k="location" value="${esc(t.location)}" list="wtLoc"></td><td><input data-t="tanks" data-i="${i}" data-k="type" value="${esc(t.type)}" list="wtTyp"></td><td><input data-t="tanks" data-i="${i}" data-k="capacity" value="${esc(t.capacity)}" inputmode="decimal"></td><td><input data-t="tanks" data-i="${i}" data-k="qty" value="${esc(t.qty)}" inputmode="decimal" style="width:52px"></td><td><select data-t="tanks" data-i="${i}" data-k="freq">${freqOpt(t.freq)}</select></td><td><input data-t="tanks" data-i="${i}" data-k="rateClean" value="${esc(t.rateClean)}" inputmode="decimal"></td><td><input data-t="tanks" data-i="${i}" data-k="rateYear" value="${esc(t.rateYear)}" inputmode="decimal"></td><td class="x"><button onclick="WTC.rmRow('tanks',${i})">✕</button></td></tr>`).join('')}
      <tr class="tot"><td colspan="6" style="text-align:center">TOTAL</td><td id="wtTc">${fmtN(tt.c)}</td><td id="wtTy">${fmtN(tt.y)}</td><td></td></tr></tbody></table></div>
      <datalist id="wtLoc"><option>Underground</option><option>Overhead / Roof</option><option>Ground level</option></datalist><datalist id="wtTyp"><option>RCC Tank</option><option>GRP Tank</option><option>Plastic Tank</option><option>Steel Tank</option><option>Fiberglass Tank</option></datalist>
      <div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px;flex-wrap:wrap;gap:8px"><button class="btn sm" onclick="WTC.addRow('tanks')">＋ Add tank</button><small class="muted">Rate / year fills itself from rate / clean × frequency – you can type over it.</small></div></div>

    <div class="ps-card"><h3 style="display:flex;justify-content:space-between;align-items:center">Lab tests <label style="font-size:12.5px;font-weight:600;text-transform:none;letter-spacing:0;display:flex;gap:6px;align-items:center"><input type="checkbox" data-f="showTests" ${r.showTests ? 'checked' : ''}> Show in the report</label></h3>
      <div style="overflow-x:auto"><table class="wt-tbl"><thead><tr><th>Building name</th><th>Description</th><th>Unit rate</th><th>Quantity</th><th>Frequency</th><th>Rate / quarter</th><th>Rate / year</th><th class="x"></th></tr></thead><tbody>
      ${(r.tests || []).map((t, i) => `<tr><td><input data-t="tests" data-i="${i}" data-k="building" value="${esc(t.building)}"></td><td><input data-t="tests" data-i="${i}" data-k="desc" value="${esc(t.desc)}"></td><td><input data-t="tests" data-i="${i}" data-k="unit" value="${esc(t.unit)}" inputmode="decimal"></td><td><input data-t="tests" data-i="${i}" data-k="qtyT" value="${esc(t.qtyT)}" inputmode="decimal"></td><td><select data-t="tests" data-i="${i}" data-k="freq">${freqOpt(t.freq)}</select></td><td><input data-t="tests" data-i="${i}" data-k="ratePer" value="${esc(t.ratePer)}" inputmode="decimal"></td><td><input data-t="tests" data-i="${i}" data-k="rateYear" value="${esc(t.rateYear)}" inputmode="decimal"></td><td class="x"><button onclick="WTC.rmRow('tests',${i})">✕</button></td></tr>`).join('')}</tbody></table></div>
      <div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px;flex-wrap:wrap;gap:8px"><button class="btn sm" onclick="WTC.addRow('tests')">＋ Add test row</button><small class="muted">Rate / year = unit rate × quantity; rate / quarter = rate / year ÷ visits per year.</small></div></div>

    <div class="ps-card"><h3>Important points</h3><div id="wtPts">${r.points.map((s, i) => `<div class="wt-li"><textarea class="i" data-l="points" data-i="${i}" rows="2">${esc(s)}</textarea><button onclick="WTC.rmLine('points',${i})">✕</button></div>`).join('')}</div><button class="btn sm" onclick="WTC.addLine('points')">＋ Add point</button>
      <label class="f" style="margin-top:10px">VAT line<input class="i" data-f="vat" value="${esc(r.vat)}"></label></div>

    <div class="ps-card"><h3>Terms & conditions</h3>${r.terms.map((t, i) => `<div class="wt-li"><span style="padding-top:9px;font-weight:800">${i + 1}.</span><input class="i" data-tk="${i}" value="${esc(t.k)}" style="max-width:240px;font-weight:700"><input class="i" data-tv="${i}" value="${esc(t.v)}"><button onclick="WTC.rmTerm(${i})">✕</button></div>`).join('')}<button class="btn sm" onclick="WTC.addTerm()">＋ Add term</button></div>

    <div class="ps-card"><h3>Company stamp</h3>${window.QPSTAMP ? QPSTAMP.toggle(r, co(r.companyId), '[WTC._cur(), null]') : ''}</div>
    <div class="ps-card"><h3>Help desk</h3><textarea class="i" data-f="help" rows="3">${esc(r.help)}</textarea><p class="hint" style="margin:6px 0 0">Head office and Managing Director numbers come from ⚙️ Letterhead & signature.</p></div>
  </div>
  <div class="ps-side"><div class="ps-card"><h3>Status</h3><select class="i" data-f="status">${['Draft', 'Sent', 'Accepted', 'Rejected'].map(s => `<option ${r.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
    <label class="f" style="margin-top:10px">Linked client<select class="i" data-f="clientId"><option value="">— not linked —</option>${cls.map(c => `<option value="${c.id}"${c.id === r.clientId ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
    <div style="margin-top:12px;padding:10px;border-radius:10px;background:#f8f9f9;font-size:13px">Tanks: <b>${fmtN(tt.c)}</b> per clean · <b>${fmtN(tt.y)}</b> per year${r.showTests && (r.tests || []).length ? `<br>Lab tests: <b>${fmtN(et.y)}</b> per year` : ''}<br><span class="muted">Excl. VAT</span></div>
    <button class="btn pri" style="width:100%;margin-top:12px" onclick="WTC.save()">💾 Save report</button><button class="btn" style="width:100%;margin-top:8px" onclick="WTC.savePdf()">📄 Save & PDF</button></div>
    <div class="ps-card"><h3 style="display:flex;justify-content:space-between;align-items:center">🎨 Design <a href="#" onclick="WTC.setDef();return false" style="font-size:11.5px;text-transform:none;letter-spacing:0;color:var(--g)">${designOf(r) === defDesign() ? '★ Default design' : '☆ Make this the default'}</a></h3>
      <div class="wt-dz">${DESIGNS.map(([k, n, d]) => `<button class="${designOf(r) === k ? 'on' : ''}" data-dz="${k}"><b>${esc(n)}${k === defDesign() ? ' <small>★</small>' : ''}</b><span>${esc(d)}</span></button>`).join('')}</div>
      <button class="btn sm" style="width:100%;margin-top:8px" onclick="WTC.pdfCur()">📄 Preview this design (PDF)</button></div>
    <div class="ps-card"><h3>Letterhead</h3><div id="wtLhPv" class="wt-lh"><span class="muted" style="font-size:12.5px">Loading…</span></div><button class="btn sm" style="width:100%;margin-top:10px" onclick="WTC.settings('${r.companyId}')">⚙️ Letterhead & signature</button></div>
    ${(r.sentLog || []).length ? `<div class="ps-card"><h3>Sent</h3>${r.sentLog.map(s => `<div style="font-size:12.5px;padding:3px 0">📤 ${esc(s.via)} · ${new Date(s.at).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</div>`).join('')}</div>` : ''}
  </div></div></div>`;
  // letterhead preview
  (async () => { const h = await lhImg(r.companyId, 'head'), f = await lhImg(r.companyId, 'foot'), L = lhOf(r.companyId), s = L.signId ? await mget(L.signId) : ''; const el = $('#wtLhPv'); if (!el) return;
    el.innerHTML = (h ? `<img src="${h}" alt="Header">` : '<span class="muted" style="font-size:12.5px">No header image – company name and logo are used.</span>') + (L.footStyle === 'image' && f ? `<img src="${f}" alt="Footer">` : `<div style="border-top:2px solid #4aa86b;padding-top:4px;font-size:10.5px;color:#555c64;text-align:center;white-space:pre-line">${esc(L.footLines)}</div>`) + `<div style="font-size:12.5px">${s ? `<img src="${s}" alt="Signature" style="max-height:40px;border:0">` : '<span class="muted">No signature image</span><br>'}<b>${esc(L.signName)}</b><br><span class="muted">${esc(L.signTitle)}</span></div>`; })();
  // bindings
  $$('[data-f]').forEach(el => el.addEventListener(el.type === 'checkbox' || el.tagName === 'SELECT' ? 'change' : 'input', () => {
    const f = el.dataset.f; r[f] = el.type === 'checkbox' ? el.checked : el.value;
    if (f === 'clientId' && el.value) { const c = S().clients.find(x => x.id === el.value); if (c) { r.clientName = c.name + (cityOf(c) ? ', ' + cityOf(c) : ''); if (!r.mob) r.mob = c.phone || c.mainPhone || ''; if (!r.attention) r.attention = c.contact || ''; vEdit(); } }
    if (f === 'clientName') { const c = S().clients.find(x => key(el.value).startsWith(key(x.name)) && x.name); if (c && r.clientId !== c.id) { r.clientId = c.id; if (!r.mob) { r.mob = c.phone || c.mainPhone || ''; const m = $('[data-f="mob"]'); if (m) m.value = r.mob; } if (!r.attention) { r.attention = c.contact || ''; const a = $('[data-f="attention"]'); if (a) a.value = r.attention; } } }
    if (f === 'companyId') vEdit();
  }));
  $$('[data-dz]').forEach(b => b.onclick = () => { r.design = b.dataset.dz; fresh(); });
  $$('[data-l]').forEach(el => el.oninput = () => { r[el.dataset.l][+el.dataset.i] = el.value; });
  $$('[data-tk]').forEach(el => el.oninput = () => { r.terms[+el.dataset.tk].k = el.value; });
  $$('[data-tv]').forEach(el => el.oninput = () => { r.terms[+el.dataset.tv].v = el.value; });
  $$('[data-t]').forEach(el => el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', () => {
    const T = r[el.dataset.t][+el.dataset.i], k = el.dataset.k; T[k] = el.value;
    const times = FREQ[T.freq] || 1;
    const set = (kk, v) => { T[kk] = v; const inp = $(`[data-t="${el.dataset.t}"][data-i="${el.dataset.i}"][data-k="${kk}"]`); if (inp && inp !== el) inp.value = v; };
    if (el.dataset.t === 'tanks' && (k === 'rateClean' || k === 'freq')) set('rateYear', plainN(num(T.rateClean) * times));
    if (el.dataset.t === 'tests' && (k === 'unit' || k === 'qtyT' || k === 'freq')) { const y = num(T.unit) * num(T.qtyT); set('rateYear', plainN(y)); set('ratePer', plainN(y / times)); }
    if (el.dataset.t === 'tests' && k === 'rateYear') set('ratePer', plainN(num(T.rateYear) / times));
    const t = tankTotals(r); if ($('#wtTc')) { $('#wtTc').textContent = fmtN(t.c); $('#wtTy').textContent = fmtN(t.y); }
  }));
}
const fresh = () => { const y = $('#main').scrollTop || window.scrollY; vEdit(); try { $('#main').scrollTop = y; window.scrollTo(0, y); } catch (e) { } };
async function save() {
  const r = W; if (!r) return false;
  if (!r.clientName.trim()) { toast('Enter the client name'); const c = $('[data-f="clientName"]'); c && c.focus(); return false; }
  if (!r.ref.trim()) r.ref = makeRef(r);
  const out = clone(r); out.updatedAt = Date.now();
  const i = P().docs.findIndex(x => x.id === out.id); if (i < 0) P().docs.push(out); else P().docs[i] = out;
  X.save(true); toast('Water tank report ' + out.ref + ' saved'); W = clone(out); vEdit(out.id); return true;
}
function newDoc(clientId) { W = blank(typeof clientId === 'string' ? clientId : ''); X.go('wtcedit'); }
function dup(id) { const o = P().docs.find(d => d.id === id); if (!o) return; const r = clone(o); r.id = uid(); r.seq = nextSeq(); r.date = today(); r.status = 'Draft'; r.sentLog = []; r.ref = makeRef(r); r.createdAt = r.updatedAt = Date.now(); W = r; X.go('wtcedit'); toast('Copy made – save it to keep it'); }
function del(id, sure) {
  const d = P().docs.find(x => x.id === id); if (!d) return;
  if (!sure) return openModal(`<h2>Delete ${esc(d.ref)}?</h2><p>This water tank report will be removed.</p><div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn ghost" onclick="QP.closeModal()">Cancel</button><button class="btn danger" onclick="QP.closeModal();WTC.del('${d.id}',1)">Delete</button></div>`);
  P().docs = P().docs.filter(x => x.id !== id); X.save(true); W = null; toast('Deleted'); X.go('wtc');
}

/* ================= PDF (same layout as your Word report) ================= */
const fileName = (r) => ('Water Tank Cleaning Report ' + r.ref.split('/').filter(Boolean).slice(-2).join('-') + ((r.clientName || '').split(',')[0] ? ' - ' + (r.clientName || '').split(',')[0] : '')).replace(/[\/\\:*?"<>|&]/g, ' ').replace(/\s+/g, ' ').trim() + '.pdf';
const imgSize = (src) => new Promise(res => { const i = new Image(); i.onload = () => res([i.naturalWidth, i.naturalHeight]); i.onerror = () => res([0, 0]); i.src = src; });
/* ---------- report designs ---------- */
const DESIGNS = [
  ['classic', 'Classic Letter', 'Your letterhead, green headings, blue tables'],
  ['modern', 'Modern Band', 'Colour header band, side bars, striped tables'],
  ['corporate', 'Corporate Navy', 'Navy & gold, numbered sections, info boxes'],
  ['minimal', 'Minimal', 'Clean lines, lots of white space, no fills'],
  ['elegant', 'Elegant Serif', 'Serif type, centred headings, soft tables'],
  ['executive', 'Executive Summary', 'Summary boxes and contract value up front']
];
const defDesign = () => P().defDesign || 'classic';
const designOf = (r) => (DESIGNS.some(d => d[0] === r.design) ? r.design : defDesign());
async function buildPDF(r, forceDesign) { const d = await buildPDF0(r, forceDesign); if (window.QPRS) QPRS.append(d, r, 'wtc'); return d; }
async function buildPDF0(r, forceDesign) {
  const D = forceDesign || designOf(r);
  const { jsPDF } = window.jspdf, doc = new jsPDF({ unit: 'mm', format: 'letter' });
  const PW = 215.9, PH = 279.4, L = 22, R = PW - 22, CW = R - L, c = co(r.companyId), LH = lhOf(r.companyId);
  const head = await lhImg(r.companyId, 'head'), foot = await lhImg(r.companyId, 'foot'), sign = LH.signId ? await mget(LH.signId) : '';
  const hs = head ? await imgSize(head) : [0, 0], fs = foot ? await imgSize(foot) : [0, 0];
  const imgFoot = LH.footStyle === 'image' && foot, fLines = String(LH.footLines || '').split('\n').map(x => x.trim()).filter(Boolean);
  const hex = (h) => { h = String(h).replace('#', ''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) || 60); };
  const brand = hex(r.companyId === 'alarfa' ? '#4aa86b' : (c.color || '#2f6f4e'));
  const tint = (col, k) => col.map(v => Math.round(v + (255 - v) * k));
  const dark = brand.map(v => Math.round(v * 0.62)), INK = [33, 37, 41], MUTE = [96, 104, 112], WHITE = [255, 255, 255];
  const NAVY = [0, 105, 56], GOLD = [168, 173, 178];
  const T = {
    classic: { font: 'helvetica', head: 'image', h: 'underline', table: 'grid', th: [200, 203, 206], thTxt: [16, 54, 36], acc: dark, p1: 'letter' },
    modern: { font: 'helvetica', head: 'band', h: 'bar', table: 'striped', th: dark, thTxt: WHITE, acc: dark, p1: 'letter' },
    corporate: { font: 'helvetica', head: 'strip', h: 'numbered', table: 'grid', th: NAVY, thTxt: WHITE, acc: NAVY, acc2: GOLD, p1: 'boxes' },
    minimal: { font: 'helvetica', head: 'text', h: 'caps', table: 'lines', th: null, thTxt: [70, 76, 84], acc: [70, 76, 84], p1: 'letter' },
    elegant: { font: 'times', head: 'image', h: 'centered', table: 'grid', th: tint(brand, 0.82), thTxt: dark, acc: dark, p1: 'letter', body: 11 },
    executive: { font: 'helvetica', head: 'image', h: 'pill', table: 'grid', th: brand, thTxt: WHITE, acc: dark, p1: 'summary' }
  }[D] || {};
  const BODY = T.body || 10, LHT = BODY * 0.3528 * 1.5;
  const logo = X.logoOf(c);
  const headW = CW + 6, imgH = head ? headW * hs[1] / hs[0] : 18;
  const headH = T.head === 'band' ? 26 : T.head === 'text' ? 22 : T.head === 'strip' ? imgH + 11 : imgH;
  const footH = imgFoot ? CW * fs[1] / fs[0] : 8 + fLines.length * 4.2;
  const TOP = (T.head === 'band' ? 0 : 7) + headH + 9, BOT = PH - 6 - footH - 5;
  const font = (b, s, col) => { doc.setFont(T.font, b === 2 ? 'bolditalic' : b === 3 ? 'italic' : b ? 'bold' : 'normal'); doc.setFontSize(s || BODY); doc.setTextColor(...(col || INK)); };
  const addLogo = (x, y, s) => { try { if (logo) doc.addImage(logo, logo.includes('image/png') ? 'PNG' : 'JPEG', x, y, s, s); return !!logo; } catch (e) { return false; } };
  const svc = 'Water Tank Cleaning & Disinfection';
  const frame = () => {
    if (T.head === 'image' || T.head === 'strip') {
      if (head) doc.addImage(head, 'JPEG', L - 3, 7, headW, imgH);
      else { const lg = addLogo(L, 8, 16); font(1, 15, dark); doc.text(c.name || '', L + (lg ? 20 : 0), 18); doc.setDrawColor(...brand); doc.setLineWidth(0.6); doc.line(L, 26, R, 26); }
      if (T.head === 'strip') { const sy = 7 + imgH + 2; doc.setFillColor(...NAVY); doc.rect(L, sy, CW, 8, 'F'); doc.setFillColor(...GOLD); doc.rect(L, sy + 8, CW, 0.8, 'F'); font(1, 9, WHITE); doc.setCharSpace(0.6); doc.text('QUOTATION  ·  ' + svc.toUpperCase(), L + 3, sy + 5.4); doc.setCharSpace(0); font(0, 8.5, WHITE); doc.text(r.ref || '', R - 3, sy + 5.4, { align: 'right' }); }
    } else if (T.head === 'band') {
      doc.setFillColor(...dark); doc.rect(0, 0, PW, 26, 'F'); doc.setFillColor(...brand); doc.rect(0, 26, PW, 1.6, 'F');
      let x = L; if (logo) { doc.setFillColor(...WHITE); doc.circle(L + 7.5, 13, 8, 'F'); if (addLogo(L + 2, 7.5, 11)) x = L + 19; }
      font(1, 15, WHITE); doc.text(c.name || '', x, 12.5); font(0, 8.8, tint(brand, 0.6)); doc.text(svc + ' Services', x, 18.5);
      font(1, 12, WHITE); doc.setCharSpace(1); doc.text('QUOTATION', R, 12, { align: 'right' }); doc.setCharSpace(0); font(0, 8.5, tint(brand, 0.6)); doc.text((r.ref || '') + '   ·   ' + fdate(r.date), R, 18.5, { align: 'right' });
    } else if (T.head === 'text') {
      const lg = addLogo(L, 8, 12); font(1, 13, INK); doc.text(c.name || '', L + (lg ? 15 : 0), 13); font(0, 8.3, MUTE); doc.text(svc + ' Services', L + (lg ? 15 : 0), 18);
      font(0, 8.3, MUTE); doc.text(fdate(r.date), R, 13, { align: 'right' }); doc.text(r.ref || '', R, 18, { align: 'right' });
      doc.setDrawColor(210); doc.setLineWidth(0.2); doc.line(L, 24, R, 24);
    }
    if (imgFoot) doc.addImage(foot, 'JPEG', L, PH - 6 - footH, CW, footH);
    else {
      const fy = PH - 6 - footH + 2;
      if (D === 'minimal') { doc.setDrawColor(215); doc.setLineWidth(0.2); doc.line(L, fy, R, fy); }
      else if (D === 'corporate') { doc.setDrawColor(...NAVY); doc.setLineWidth(0.6); doc.line(L, fy, R, fy); doc.setDrawColor(...GOLD); doc.setLineWidth(0.3); doc.line(L, fy + 1, R, fy + 1); }
      else if (D === 'elegant') { doc.setDrawColor(...brand); doc.setLineWidth(0.25); doc.line(L + 30, fy, R - 30, fy); }
      else { doc.setDrawColor(...brand); doc.setLineWidth(0.5); doc.line(L, fy, R, fy); doc.setDrawColor(205); doc.setLineWidth(0.15); doc.line(L, fy + 0.9, R, fy + 0.9); }
      font(D === 'elegant' ? 3 : 0, 7.8, MUTE);
      fLines.forEach((t, i) => doc.text(t, PW / 2, fy + 5.2 + i * 4.2, { align: 'center', maxWidth: CW }));
      if (D === 'modern') { doc.setFillColor(...dark); doc.rect(0, PH - 3, PW * 0.7, 3, 'F'); doc.setFillColor(...brand); doc.rect(PW * 0.7, PH - 3, PW * 0.3, 3, 'F'); }
    }
    doc.setTextColor(0);
  };
  let y = TOP;
  const newPage = () => { doc.addPage(); frame(); y = TOP; };
  const need = (h) => { if (y + h > BOT) newPage(); };
  const para = (txt, o = {}) => {
    font(o.b, o.s, o.col); const x = o.x || L, w = o.w || (R - x), lh = o.lh || LHT;
    const lines = doc.splitTextToSize(String(txt || '').replace(/\s+/g, ' ').trim(), w);
    lines.forEach((l, i) => { need(lh); const last = i === lines.length - 1; doc.text(l, x, y, (o.just !== false && !last) ? { maxWidth: w, align: 'justify' } : {}); y += lh; });
  };
  const bullet = D === 'minimal' ? '–' : D === 'elegant' ? '◦' : D === 'corporate' ? '■' : '•';
  const item = (mark, txt, o = {}) => {
    const ind = o.ind || 5.5; font(o.b, o.s);
    const lines = doc.splitTextToSize(String(txt || '').replace(/\s+/g, ' ').trim(), CW - ind);
    need(Math.min(lines.length, 2) * LHT);
    if (mark === '■') { doc.setFillColor(...GOLD); doc.rect(L + 0.6, y - 2.4, 1.7, 1.7, 'F'); } else if (mark === '◦') { doc.setDrawColor(...brand); doc.setLineWidth(0.3); doc.circle(L + 1.4, y - 1.3, 0.9, 'S'); } else { font(1, o.s, o.markCol || T.acc); doc.text(mark, L + 0.5, y); }
    font(o.b, o.s);
    lines.forEach((l, i) => { need(LHT); doc.text(l, L + ind, y, i < lines.length - 1 ? { maxWidth: CW - ind, align: 'justify' } : {}); y += LHT; });
    y += o.gap == null ? 1.4 : o.gap;
  };
  let secNo = 0;
  const heading = (t) => {
    need(15); secNo++;
    if (T.h === 'underline') { font(1, 11, dark); doc.text(t, L, y); doc.setDrawColor(...brand); doc.setLineWidth(0.6); doc.line(L, y + 1.8, L + 14, y + 1.8); doc.setDrawColor(228); doc.setLineWidth(0.2); doc.line(L + 14, y + 1.8, R, y + 1.8); y += 8; }
    else if (T.h === 'bar') { doc.setFillColor(...brand); doc.rect(L, y - 4.2, 1.8, 5.6, 'F'); font(1, 11.5, dark); doc.text(t, L + 4.5, y); y += 7.5; }
    else if (T.h === 'numbered') { font(1, 12, GOLD); const n = String(secNo).padStart(2, '0'); doc.text(n, L, y); const nw = doc.getTextWidth(n) + 3; font(1, 10.5, NAVY); doc.setCharSpace(0.5); doc.text(t.toUpperCase(), L + nw, y); doc.setCharSpace(0); doc.setDrawColor(...NAVY); doc.setLineWidth(0.3); doc.line(L, y + 2.2, R, y + 2.2); y += 8.5; }
    else if (T.h === 'caps') { y += 1; font(1, 8.4, [110, 116, 124]); doc.setCharSpace(1.1); doc.text(t.toUpperCase(), L, y); doc.setCharSpace(0); y += 6.5; }
    else if (T.h === 'centered') { font(2, 13.5, dark); const w = doc.getTextWidth(t); doc.text(t, PW / 2, y, { align: 'center' }); doc.setDrawColor(...brand); doc.setLineWidth(0.25); doc.line(PW / 2 - w / 2 - 22, y - 1.4, PW / 2 - w / 2 - 4, y - 1.4); doc.line(PW / 2 + w / 2 + 4, y - 1.4, PW / 2 + w / 2 + 22, y - 1.4); y += 8.5; }
    else if (T.h === 'pill') { font(1, 9.5, WHITE); const w = doc.getTextWidth(t) + 9; doc.setFillColor(...brand); doc.roundedRect(L, y - 4.6, w, 6.6, 3.3, 3.3, 'F'); doc.text(t, L + 4.5, y); doc.setDrawColor(...tint(brand, 0.7)); doc.setLineWidth(0.2); doc.line(L + w + 2, y - 1.3, R, y - 1.3); y += 8; }
  };
  const kv = (lab, val, o = {}) => {
    font(1, BODY); const x = o.x || L, lw = o.lw || 24, w = o.w || (R - x); doc.text(lab, x, y);
    if (o.u) { doc.setDrawColor(...INK); doc.setLineWidth(0.25); doc.line(x, y + 0.9, x + doc.getTextWidth(lab), y + 0.9); }
    font(o.bv ? 1 : 0, BODY); const lines = doc.splitTextToSize(String(val || ''), w - lw);
    lines.forEach((l, i) => { if (i) need(LHT); doc.text(l, x + lw, y); if (i < lines.length - 1) y += LHT; });
    y += o.after == null ? LHT : o.after;
  };
  const tt = tankTotals(r), et = testTotals(r), cur = c.currency || 'AED', yearTotal = tt.y + (r.showTests ? et.y : 0);

  frame();
  /* ---------------- page 1 ---------------- */
  const letterBody = async () => {
    font(0, BODY); doc.text('Dear Sir/Madam,', L, y); y += LHT + 3;
    String(r.intro || '').split(/\n\s*\n/).forEach(pp => { para(pp, { lh: LHT * 1.12 }); y += 3.5; });
    y += 4; need(34);
    font(0, BODY); doc.text('Sincerely Yours,', L, y); y += 3;
    const sy0 = y, stp = window.QPSTAMP ? QPSTAMP.src(r, c) : '';
    if (sign) { const ss = await imgSize(sign); const sh = 11, sw = Math.min(45, sh * ss[0] / (ss[1] || 1)); try { doc.addImage(sign, sign.includes('image/png') ? 'PNG' : 'JPEG', L, y, sw, sh); } catch (e) { } y += sh + 4; } else y += 13;
    font(1, BODY); doc.text(LH.signName || '', L, y); y += LHT; font(0, BODY, MUTE); doc.text(LH.signTitle || '', L, y);
    if (c.name) { y += LHT; doc.text(c.name, L, y); }
    if (stp) QPSTAMP.pdf(doc, stp, L + 98, sy0 + 12, 28);
  };
  const box = (x, yy, w, h, title, rows, col) => {
    doc.setFillColor(...tint(col, 0.92)); doc.setDrawColor(...tint(col, 0.6)); doc.setLineWidth(0.25); doc.roundedRect(x, yy, w, h, 1.5, 1.5, 'FD');
    doc.setFillColor(...col); doc.rect(x, yy, 1.4, h, 'F');
    font(1, 7.8, col); doc.setCharSpace(0.8); doc.text(title.toUpperCase(), x + 5, yy + 6); doc.setCharSpace(0);
    let yy2 = yy + 12; rows.forEach(([k, v, b]) => { if (!v) return; font(0, 8, MUTE); doc.text(k, x + 5, yy2); font(b ? 1 : 0, 9.5, INK); const ls = doc.splitTextToSize(String(v), w - 30); doc.text(ls.slice(0, 2), x + 25, yy2); yy2 += 5.2 * Math.min(2, ls.length); });
  };
  if (T.p1 === 'letter') {
    if (D !== 'minimal') { font(0, BODY); doc.text(fdate(r.date), L, y); y += LHT; kv('Our Ref:', r.ref, { lw: 17, after: LHT + 5 }); }
    kv('M/S:', r.clientName, { lw: 17, bv: 1 });
    if (r.mob) kv('Mob:', r.mob, { lw: 17 });
    y += 5;
    if (r.attention) kv('Attention:', r.attention, { lw: 22, u: D !== 'minimal', after: LHT + 1.5 });
    kv('Reference:', (r.subject || '').toUpperCase(), { lw: 22, u: D !== 'minimal', bv: 1, after: LHT + 7 });
    await letterBody();
  } else if (T.p1 === 'boxes') {
    const bw = (CW - 6) / 2, bh = 32;
    box(L, y - 4, bw, bh, 'Prepared for', [['Company', r.clientName, 1], ['Attention', r.attention], ['Mobile', r.mob]], NAVY);
    box(L + bw + 6, y - 4, bw, bh, 'Quotation details', [['Ref.', r.ref, 1], ['Date', fdate(r.date)], ['Site', r.site]], NAVY);
    y += bh + 6;
    font(1, 8, GOLD); doc.setCharSpace(0.8); doc.text('SUBJECT', L, y); doc.setCharSpace(0); y += 5;
    para((r.subject || '').toUpperCase(), { b: 1, col: NAVY, just: false }); y += 6;
    await letterBody();
  } else if (T.p1 === 'summary') {
    font(1, 19, dark); doc.text('Water Tank Cleaning', L, y + 2); font(0, 12, MUTE); doc.text('& Disinfection Services — Quotation', L, y + 9); y += 18;
    const bw = (CW - 6) / 2, bh = 30;
    box(L, y, bw, bh, 'Client', [['Company', r.clientName, 1], ['Attention', r.attention], ['Mobile', r.mob]], brand);
    box(L + bw + 6, y, bw, bh, 'Quotation', [['Ref.', r.ref, 1], ['Date', fdate(r.date)], ['Site', r.site]], brand);
    y += bh + 6;
    // contract value card
    doc.setFillColor(...dark); doc.roundedRect(L, y, CW, 24, 2, 2, 'F');
    font(0, 8.5, tint(brand, 0.65)); doc.setCharSpace(0.8); doc.text('ANNUAL CONTRACT VALUE', L + 7, y + 8); doc.setCharSpace(0);
    font(1, 20, WHITE); doc.text(cur + ' ' + fmtN(yearTotal), L + 7, y + 18);
    const facts = [['Per cleaning', cur + ' ' + fmtN(tt.c)], ['Tanks', String(r.tanks.length)], ['Frequency', (r.tanks[0] || {}).freq || '—']];
    facts.forEach(([k, v], i) => { const x = L + CW - 3 - (3 - i) * 33; font(0, 7.5, tint(brand, 0.65)); doc.text(k.toUpperCase(), x, y + 9); font(1, 10.5, WHITE); doc.text(v, x, y + 16); });
    font(3, 7.5, tint(brand, 0.65)); doc.text('excl. VAT', L + 7, y + 22); y += 32;
    font(1, BODY); doc.text('Reference:', L, y); font(1, BODY, dark); const ls = doc.splitTextToSize((r.subject || '').toUpperCase(), CW - 22); doc.text(ls, L + 22, y); y += LHT * ls.length + 5;
    await letterBody();
  }

  /* ---------------- scope, pricing, terms, help desk ---------------- */
  newPage();
  heading('Scope of Works');
  r.scope.filter(s => String(s).trim()).forEach(s => item(bullet, s));
  y += 3;
  heading('Pricing Summary');
  const lineMode = T.table === 'lines';
  const tStyle = { theme: lineMode ? 'plain' : T.table === 'striped' ? 'striped' : 'grid', margin: { left: L, right: PW - R, top: TOP, bottom: PH - BOT }, tableWidth: CW,
    styles: { font: T.font, fontSize: T.font === 'times' ? 9.6 : 8.6, cellPadding: { top: 1.9, bottom: 1.9, left: 1.8, right: 1.8 }, lineColor: T.table === 'striped' ? WHITE : [157, 163, 168], lineWidth: lineMode ? 0 : 0.2, textColor: INK, valign: 'middle', overflow: 'linebreak' },
    headStyles: { fillColor: T.th || false, textColor: T.thTxt, fontStyle: 'bold', valign: 'middle', halign: 'center' },
    alternateRowStyles: T.table === 'striped' ? { fillColor: tint(brand, 0.9) } : undefined,
    didDrawCell: lineMode ? (d) => { doc.setDrawColor(d.section === 'head' ? 120 : 220); doc.setLineWidth(d.section === 'head' ? 0.4 : 0.2); doc.line(d.cell.x, d.cell.y + d.cell.height, d.cell.x + d.cell.width, d.cell.y + d.cell.height); } : undefined };
  let pagesBefore = doc.internal.getNumberOfPages();
  const frameNewPages = () => { const n = doc.internal.getNumberOfPages(); for (let p = pagesBefore + 1; p <= n; p++) { doc.setPage(p); frame(); } doc.setPage(n); pagesBefore = n; };
  const R0 = { halign: 'right' }, C0 = { halign: 'center' };
  const totFill = lineMode ? false : T.table === 'striped' ? tint(brand, 0.75) : D === 'corporate' ? tint(GOLD, 0.8) : [242, 243, 244];
  const body1 = r.tanks.map(t => [t.building, t.location, t.type, t.capacity ? fmtN(t.capacity) : '', t.qty, t.freq, fmtN(t.rateClean), fmtN(t.rateYear)]);
  body1.push([{ content: 'TOTAL', colSpan: 6, styles: { halign: 'right', fontStyle: 'bold', fillColor: totFill } }, { content: fmtN(tt.c), styles: { fontStyle: 'bold', halign: 'right', fillColor: totFill } }, { content: fmtN(tt.y), styles: { fontStyle: 'bold', halign: 'right', fillColor: totFill } }]);
  need(30);
  doc.autoTable(Object.assign({}, tStyle, { startY: y, head: [['Building Name', 'Location / Description', 'Type of Tank', 'Capacity (Gallon)', 'Qty', 'Frequency', 'Rate / Clean', 'Rate / Year']], body: body1,
    columnStyles: { 0: { cellWidth: 32, fontStyle: 'bold' }, 1: { cellWidth: 25 }, 2: { cellWidth: 18, ...C0 }, 3: { cellWidth: 20, ...C0 }, 4: { cellWidth: 11, ...C0 }, 5: { cellWidth: 22, ...C0 }, 6: { cellWidth: 21, ...R0 }, 7: { cellWidth: 23, ...R0 } } }));
  frameNewPages(); y = doc.lastAutoTable.finalY + 6;
  if (r.showTests && (r.tests || []).length) {
    need(24); font(1, 9.5, T.acc); doc.text('Laboratory tests', L, y); y += 2.5;
    doc.autoTable(Object.assign({}, tStyle, { startY: y, head: [['Building Name', 'Description', 'Unit Rate', 'Quantity', 'Frequency', 'Rate / Quarter', 'Rate / Year']],
      body: r.tests.map(t => [t.building, t.desc, fmtN(t.unit), t.qtyT, t.freq, fmtN(t.ratePer), { content: fmtN(t.rateYear), styles: { fontStyle: 'bold' } }]),
      columnStyles: { 0: { cellWidth: 32, fontStyle: 'bold' }, 1: { cellWidth: 36 }, 2: { cellWidth: 18, ...R0 }, 3: { cellWidth: 18, ...C0 }, 4: { cellWidth: 24, ...C0 }, 5: { cellWidth: 21, ...R0 }, 6: { cellWidth: 23, ...R0 } } }));
    frameNewPages(); y = doc.lastAutoTable.finalY + 6;
  }
  if (D === 'modern' || D === 'corporate') {
    need(14); const col = D === 'corporate' ? NAVY : dark; doc.setFillColor(...tint(col, 0.9)); doc.roundedRect(R - 78, y - 2, 78, 12, 1.5, 1.5, 'F');
    font(0, 8, MUTE); doc.text('Annual value (excl. VAT)', R - 74, y + 5.6); font(1, 11, col); doc.text(cur + ' ' + fmtN(yearTotal), R - 4, y + 5.8, { align: 'right' }); y += 16;
  } else { font(T.font === 'times' ? 3 : 2, 9, MUTE); need(6); doc.text('All prices are in ' + cur + ' and exclude VAT.', L, y); y += 8; }
  const pts = r.points.filter(s => String(s).trim()).concat(r.vat ? [r.vat] : []);
  if (pts.length) { heading('Important Points'); pts.forEach(s => item(bullet, s)); y += 3; }
  const terms = r.terms.filter(t => t.k || t.v);
  if (terms.length) {
    font(0, BODY); const tH = 14 + terms.reduce((h, t) => h + (doc.splitTextToSize((t.k || '') + ': ' + (t.v || ''), CW - 6).length * LHT) + 1.4, 0);
    need(tH);
    heading('Terms & Conditions');
    terms.forEach((t, i) => {
      const ind = 6, lab = (t.k ? t.k + ': ' : ''); font(1, BODY); const lw = doc.getTextWidth(lab);
      const first = doc.splitTextToSize(t.v || '', CW - ind - lw), restTxt = first.slice(1).join(' '), rest = restTxt ? doc.splitTextToSize(restTxt, CW - ind) : [];
      need(LHT * (1 + rest.length)); font(1, BODY, D === 'corporate' ? GOLD : T.acc); doc.text((i + 1) + '.', L + 0.5, y); font(1, BODY); doc.text(lab, L + ind, y); font(0, BODY); doc.text(first[0] || '', L + ind + lw, y); y += LHT;
      rest.forEach(l => { need(LHT); doc.text(l, L + ind, y); y += LHT; }); y += 1.4;
    });
    y += 3;
  }
  font(0, BODY); need(14 + doc.splitTextToSize(String(r.help || ''), CW).length * LHT * 1.1 + 22);
  heading('Help Desk');
  para(r.help, { lh: LHT * 1.1 }); y += 3;
  const rows = [['Head Office', LH.office], ['Managing Director – Operations', LH.mdPhone]].filter(x => x[1]);
  if (rows.length) {
    need(rows.length * 8 + 2);
    doc.autoTable({ startY: y, margin: { left: L, right: PW - R, top: TOP, bottom: PH - BOT }, tableWidth: 120, theme: 'plain', body: rows.map(([a, b]) => [a, String(b)]),
      styles: { font: T.font, fontSize: BODY, cellPadding: { top: 2, bottom: 2, left: 2, right: 2 }, textColor: INK },
      columnStyles: { 0: { cellWidth: 70 }, 1: { cellWidth: 50, fontStyle: 'bold', textColor: D === 'corporate' ? NAVY : INK } },
      didParseCell: (d) => { if (d.row.index % 2 === 0 && D !== 'minimal') d.cell.styles.fillColor = D === 'corporate' ? tint(NAVY, 0.92) : tint(brand, 0.9); } });
    frameNewPages(); y = doc.lastAutoTable.finalY;
  }
  if (!imgFoot) { const n = doc.internal.getNumberOfPages(); for (let i = 1; i <= n; i++) { doc.setPage(i); doc.setFont(T.font, 'normal'); doc.setFontSize(7.5); doc.setTextColor(140); doc.text('Page ' + i + ' of ' + n, R, PH - (D === 'modern' ? 6 : 5), { align: 'right' }); doc.setTextColor(0); } }
  return doc;
}
async function pdfCur() { const r = W; if (!r) return; try { toast('Building PDF…'); const d = await buildPDF(r); download(d.output('blob'), fileName(r)); } catch (e) { console.error(e); toast('Could not build the PDF: ' + (e && e.message || e)); } }
async function pdf(id) { const r = P().docs.find(x => x.id === id); if (!r) return; try { toast('Building PDF…'); const d = await buildPDF(r); download(d.output('blob'), fileName(r)); } catch (e) { console.error(e); toast('Could not build the PDF: ' + (e && e.message || e)); } }
async function savePdf() { if (await save()) pdf(W.id); }

/* ================= send ================= */
async function send(id) {
  const r = P().docs.find(x => x.id === id); if (!r) return; const c = co(r.companyId), cr = clientRec(r) || {};
  await pdf(id);
  const msg = `Dear ${r.attention || 'Sir/Madam'},\n\nPlease find attached our quotation ${r.ref} for ${(r.subject || '').replace(/^quotation for\s*/i, '').toLowerCase() || 'water tank cleaning & disinfection services'}.\n\nFor any question please call us on ${lhOf(r.companyId).mdPhone || c.phone || ''}.\n\nBest regards,\n${lhOf(r.companyId).signName || ''}\n${c.name}`;
  let ph = String(r.mob || cr.phone || '').replace(/\D/g, ''); if (ph.startsWith('00')) ph = ph.slice(2); if (ph.startsWith('0')) ph = ((c.currency || '') === 'AED' ? '971' : '92') + ph.slice(1);
  openModal(`<h2>Send water tank report</h2><p class="s">The PDF has been downloaded — attach it in WhatsApp or email. The send is recorded on the report.</p><textarea class="i" id="wtMsg" rows="10">${esc(msg)}</textarea>
  <div style="display:flex;gap:10px;margin-top:12px;flex-wrap:wrap"><a class="btn pri" target="_blank" id="wtWa">🟢 WhatsApp${ph ? ' (' + esc(r.mob || cr.phone) + ')' : ''}</a><a class="btn" id="wtMail">✉️ Email${cr.email ? ' (' + esc(cr.email) + ')' : ''}</a><button class="btn ghost" onclick="QP.closeModal()">Close</button></div>`);
  const upd = () => { const m = $('#wtMsg').value; $('#wtWa').href = 'https://wa.me/' + ph + '?text=' + encodeURIComponent(m); $('#wtMail').href = `mailto:${cr.email || ''}?subject=${encodeURIComponent((r.subject || 'Water tank cleaning') + ' – ' + r.ref)}&body=${encodeURIComponent(m)}`; };
  $('#wtMsg').oninput = upd; upd();
  const mark = (via) => { r.sentLog = r.sentLog || []; r.sentLog.unshift({ at: Date.now(), via }); if (r.status === 'Draft') r.status = 'Sent'; r.updatedAt = Date.now(); X.save(true); };
  $('#wtWa').addEventListener('click', () => mark('WhatsApp')); $('#wtMail').addEventListener('click', () => mark('Email'));
}

/* ================= letterhead & signature ================= */
function settings(cid) {
  cid = cid || defaultCo(); const L = lhOf(cid), b = BUILTIN()[cid] || {};
  openModal(`<h2>⚙️ Letterhead & signature</h2><p class="s">Used on water tank cleaning reports.</p>
    <label class="f">Company<select class="i" id="lhCo">${S().companies.map(c => `<option value="${c.id}"${c.id === cid ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
    <div class="grid g2" style="margin-top:6px">
      <div><b style="font-size:13px">Header image</b><div id="lhH" style="margin:6px 0"></div><label class="btn sm">⬆ Upload<input type="file" accept="image/*" hidden id="lhHf"></label> ${b.head ? '<button class="btn sm" id="lhHr">↺ Original</button>' : ''} <button class="btn sm" id="lhHx">✕ None</button></div>
      <div><b style="font-size:13px">Footer</b><select class="i" id="lhFs" style="margin:6px 0"><option value="simple"${L.footStyle !== 'image' ? ' selected' : ''}>Simple text footer (recommended)</option><option value="image"${L.footStyle === 'image' ? ' selected' : ''}>Footer image (graphic)</option></select>
        <div id="lhFsimple"><textarea class="i" id="lhFl" rows="3" style="font-size:12.5px">${esc(L.footLines)}</textarea><small class="muted">One line per row – contact details shown under a thin line, with page numbers.</small></div>
        <div id="lhFimg"><div id="lhF" style="margin:6px 0"></div><label class="btn sm">⬆ Upload<input type="file" accept="image/*" hidden id="lhFf"></label> ${b.foot ? '<button class="btn sm" id="lhFr">↺ Original</button>' : ''} <button class="btn sm" id="lhFx">✕ None</button></div></div>
      <label class="f">Signatory name<input class="i" id="lhSn" value="${esc(L.signName)}"></label><label class="f">Signatory title<input class="i" id="lhSt" value="${esc(L.signTitle)}"></label>
      <div style="grid-column:span 2"><b style="font-size:13px">Signature image</b> <span class="muted" style="font-size:12px">(a photo or scan of the signature, best on white)</span><div id="lhS" style="margin:6px 0"></div><label class="btn sm">⬆ Upload<input type="file" accept="image/*" hidden id="lhSf"></label> <button class="btn sm" id="lhSx">✕ Remove</button></div>
      <label class="f">Head office phone<input class="i" id="lhO" value="${esc(L.office)}"></label><label class="f">Managing Director phone<input class="i" id="lhM" value="${esc(L.mdPhone)}"></label>
      <label class="f">Reference prefix<input class="i" id="lhP" value="${esc(L.prefix)}" placeholder="AA"></label></div>
    <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:16px"><button class="btn ghost" onclick="QP.closeModal()">Cancel</button><button class="btn pri" id="lhOk">Save</button></div>`);
  const st = Object.assign({}, P().lh[cid] || {}), pend = {};
  const show = async () => {
    const im = async (which) => { if (pend[which]) return pend[which]; const v = which === 'sign' ? st.signId : (st[which + 'Id'] || (st['no' + which[0].toUpperCase() + which.slice(1)] ? '' : (b[which] || ''))); return v && !v.startsWith('data:') ? mget(v) : v; };
    for (const [w, id] of [['head', '#lhH'], ['foot', '#lhF'], ['sign', '#lhS']]) { const v = await im(w); $(id).innerHTML = v ? `<img src="${v}" style="max-width:100%;max-height:${w === 'sign' ? 50 : 70}px;border:1px solid var(--line);border-radius:6px;background:#fff">` : '<span class="muted" style="font-size:12.5px">None</span>'; }
  };
  const pick = (inp, w) => { $(inp).onchange = (e) => { const f = e.target.files[0]; if (!f) return; const fr = new FileReader(); fr.onload = () => { pend[w] = fr.result; if (w !== 'sign') delete st['no' + w[0].toUpperCase() + w.slice(1)]; show(); }; fr.readAsDataURL(f); }; };
  pick('#lhHf', 'head'); pick('#lhFf', 'foot'); pick('#lhSf', 'sign');
  if ($('#lhHr')) $('#lhHr').onclick = () => { delete pend.head; delete st.headId; delete st.noHead; show(); };
  if ($('#lhFr')) $('#lhFr').onclick = () => { delete pend.foot; delete st.footId; delete st.noFoot; show(); };
  $('#lhHx').onclick = () => { delete pend.head; delete st.headId; st.noHead = 1; show(); };
  $('#lhFx').onclick = () => { delete pend.foot; delete st.footId; st.noFoot = 1; show(); };
  $('#lhSx').onclick = () => { delete pend.sign; delete st.signId; show(); };
  $('#lhCo').onchange = () => settings($('#lhCo').value);
  const fsw = () => { const im = $('#lhFs').value === 'image'; $('#lhFimg').style.display = im ? '' : 'none'; $('#lhFsimple').style.display = im ? 'none' : ''; }; $('#lhFs').onchange = fsw; fsw();
  $('#lhOk').onclick = async () => {
    for (const w of ['head', 'foot', 'sign']) if (pend[w]) { const id = 'wtc_' + w + '_' + cid + '_' + uid(); await mput(id, pend[w]); st[w === 'sign' ? 'signId' : w + 'Id'] = id; }
    Object.assign(st, { footStyle: $('#lhFs').value, footLines: $('#lhFl').value.trim(), signName: $('#lhSn').value.trim(), signTitle: $('#lhSt').value.trim(), office: $('#lhO').value.trim(), mdPhone: $('#lhM').value.trim(), prefix: $('#lhP').value.trim() || 'AA' });
    P().lh[cid] = st; X.save(true); closeModal(); toast('Letterhead saved'); if (X.view === 'wtcedit') vEdit();
  };
  show();
}

/* ================= client integration ================= */
new MutationObserver(() => {
  if (X.view !== 'cledit') return;
  const nm = ($('[data-c="name"]') || {}).value, c = (S().clients || []).find(x => key(x.name) === key(nm)); if (!c) return;
  const sendBar = $('#main .top .clsend'); if (sendBar && !sendBar.querySelector('.wtHook')) { const b = document.createElement('button'); b.className = 'btn wtHook'; b.innerHTML = '💧 Water tank report'; b.onclick = () => newDoc(c.id); sendBar.appendChild(b); }
  const pane = $('[data-pane="docs"]'); if (pane && !pane.querySelector('.wtDocs')) {
    const L = ofClient(c).sort((a, b) => String(b.date).localeCompare(String(a.date)));
    const div = document.createElement('div'); div.className = 'wtDocs';
    div.innerHTML = `<h4>💧 Water tank cleaning reports (${L.length})</h4>${L.length ? `<table class="list" style="margin-bottom:6px"><thead><tr><th>Ref.</th><th>Date</th><th>Site</th><th style="text-align:right">Per year</th><th>Status</th><th></th></tr></thead><tbody>${L.map(d => `<tr><td><a href="#" onclick="WTC.edit('${d.id}');return false" class="wt-ref">${esc(d.ref)}</a></td><td>${fdate(d.date)}</td><td>${esc(d.site || d.tanks.map(t => t.building).filter(Boolean).join(', '))}</td><td style="text-align:right">${fmtN(tankTotals(d).y)}</td><td>${esc(d.status)}</td><td><button class="btn sm" onclick="WTC.pdf('${d.id}')">📄</button></td></tr>`).join('')}</tbody></table>` : '<p class="hint" style="margin:4px 0 8px">No water tank reports for this client yet.</p>'}
      <button class="btn sm" onclick="WTC.new('${c.id}')">💧 New water tank report</button>`;
    const anchor = pane.querySelector('.psDocs') || pane.querySelector('.ipDocs') || pane.querySelector('.clsend'); if (anchor) pane.insertBefore(div, anchor); else pane.appendChild(div);
  }
}).observe($('#main'), { childList: true, subtree: true });
new MutationObserver(() => {
  const m = $('#clMenu'); if (!m || m.querySelector('.wtM')) return;
  const id = (m.innerHTML.match(/CL\.edit\('([^']+)'\)/) || [])[1]; if (!id) return;
  const ins = m.querySelector('.psM') || [...m.querySelectorAll('a')].find(a => /Service report|[Ii]nspection [Rr]eport/.test(a.textContent));
  const a = document.createElement('a'); a.className = 'wtM'; a.textContent = '💧 Water tank report'; a.onclick = () => newDoc(id);
  if (ins) ins.after(a); else m.appendChild(a);
}).observe(document.body, { childList: true });

/* ================= nav & views ================= */
const after = $('#nav a[data-v="psr"]') || $('#nav a[data-v="clients"]');
if (after) after.insertAdjacentHTML('afterend', '<a data-v="wtc">💧 <span>Water Tank Reports</span></a>');
Object.assign(X.VIEWS, { wtc: vList, wtcedit: (id) => vEdit(id) });
window.WTC = { _cur: () => W, setDef: () => { if (!W) return; P().defDesign = designOf(W); X.save(true); toast('New water tank reports will use ' + DESIGNS.find(d => d[0] === P().defDesign)[1]); fresh(); }, designs: DESIGNS, new: newDoc, edit: (id) => { W = null; X.go('wtcedit', id); }, save, savePdf, del, dup, pdf, pdfCur, send, settings, _build: buildPDF, _P: P,
  addLine: (k) => { W[k].push(''); fresh(); }, rmLine: (k, i) => { W[k].splice(i, 1); fresh(); },
  addRow: (k) => { const T = k === 'tanks' ? { building: (W.tanks[0] || {}).building || '', location: 'Underground', type: 'RCC Tank', capacity: '', qty: '1', freq: 'Twice a Year', rateClean: '', rateYear: '' } : { building: (W.tanks[0] || {}).building || '', desc: 'Microbiology and Legionella', unit: '100', qtyT: '', freq: 'Quarterly', ratePer: '', rateYear: '' }; (W[k] = W[k] || []).push(T); fresh(); },
  rmRow: (k, i) => { W[k].splice(i, 1); fresh(); }, addTerm: () => { W.terms.push({ k: '', v: '' }); fresh(); }, rmTerm: (i) => { W.terms.splice(i, 1); fresh(); },
  reref: () => { W.ref = makeRef(W); const e = $('[data-f="ref"]'); if (e) e.value = W.ref; } };

/* ================= the first report (sample, from your Word format) ================= */
try {
  if (!localStorage.getItem('qp_wtc_seeded')) {
    localStorage.setItem('qp_wtc_seeded', '1');
    if (!P().docs.length) {
      const r = blank(); Object.assign(r, { seq: 144, date: '2026-11-30', clientName: 'Sample Construction Co. (L.L.C), Dubai U.A.E', mob: '+971 50 000 0000', attention: 'Mr. Ahmed', site: 'Camp 73, Sonapur, Dubai, UAE',
        subject: 'QUOTATION FOR WATER TANK CLEANING & DISINFECTION SERVICES FOR CAMP 73, SONAPUR, DUBAI, UAE.', status: 'Sent',
        tanks: [{ building: 'Camp 73, Sonapur', location: 'Underground', type: 'RCC Tank', capacity: '100000', qty: '1', freq: 'Twice a Year', rateClean: '2500', rateYear: '5000' }],
        tests: [{ building: 'Camp 73, Sonapur', desc: 'Microbiology and Legionella', unit: '100', qtyT: '20', freq: 'Quarterly', ratePer: '500', rateYear: '2000' }] });
      r.ref = makeRef(r); P().docs.push(r); X.save(true);
    }
  }
} catch (e) { }
})();
