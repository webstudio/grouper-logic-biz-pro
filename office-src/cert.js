/* ================= QuotePro – Work Completion Certificates ================= */
(function () {
'use strict';
const X = window.QPX; if (!X) return;
const { esc, $, $$, toast, openModal, closeModal, uid, clone, today, fdate } = X;
const S = () => X.S;
const co = (id) => X.co(id) || S().companies[0];
const num = (v) => { const n = parseFloat(String(v).replace(/,/g, '')); return isFinite(n) ? n : 0; };
S().certs = S().certs || [];

/* ---------- settings ---------- */
const DEF = { title: 'WORK COMPLETION CERTIFICATE', jobTypes: ['Pest Control', 'Disinfection', 'Water Tank Cleaning', 'Installation', 'Maintenance'],
  confirm: 'I hereby confirm that the above-mentioned works are completed as per the specifications.', currency: '' };
const set = () => { S().settings.cert = Object.assign(clone(DEF), S().settings.cert || {}); return S().settings.cert; };
const curLabel = (ct) => ct.currency || set().currency || (S().settings.currency || 'Rs.').replace(/\.$/, '');

/* ---------- styles ---------- */
const css = document.createElement('style'); css.id = 'certCss';
css.textContent = `
.wcc{width:210mm;min-height:297mm;background:#fff;color:#1a1a1a;font-family:Arial,Helvetica,sans-serif;font-size:10pt;padding:11mm 12mm;box-sizing:border-box;position:relative}
.wcc .hd{display:grid;grid-template-columns:auto 1fr;gap:5mm;align-items:center;border-bottom:2px solid var(--cc);padding-bottom:3mm}
.wcc .hd img{width:22mm;height:22mm;object-fit:contain}
.wcc .hd h1{margin:0;font-size:24pt;color:var(--cc);line-height:1.05;letter-spacing:-.3px}
.wcc .hd .tg{color:var(--cc);font-size:10.5pt;margin-top:1mm}
.wcc .hd .ct{font-size:8.3pt;margin-top:2mm;color:#333;line-height:1.45}
.wcc .tt{display:flex;justify-content:center;margin:5mm 0 1mm}
.wcc .tt span{background:var(--cc);color:#fff;font-weight:700;letter-spacing:.6px;padding:2mm 6mm;border-radius:2mm;font-size:12pt}
.wcc .no{text-align:right;font-size:11pt;margin-bottom:2mm}.wcc .no b{color:#c0392b;font-size:14pt;letter-spacing:1px;font-family:'Courier New',monospace}
.wcc table{width:100%;border-collapse:collapse;margin-bottom:3mm;table-layout:fixed}
.wcc td,.wcc th{border:1px solid var(--cc);padding:1.6mm 2mm;vertical-align:top;word-wrap:break-word}
.wcc th{font-weight:700;text-align:center;background:var(--ct);font-size:9.5pt}
.wcc td.l{font-weight:700;width:30mm;font-size:9pt;background:var(--ct)}
.wcc td.v{color:#0b3d22;font-size:10pt}
.wcc .cb{display:inline-flex;align-items:center;gap:1.4mm;margin-right:4mm;white-space:nowrap;font-size:9pt}
.wcc .cb i{width:3.4mm;height:3.4mm;border:1px solid #333;display:inline-flex;align-items:center;justify-content:center;font-style:normal;font-size:8pt;font-weight:700;color:#0b3d22}
.wcc .txt{min-height:22mm;white-space:pre-wrap;color:#0b3d22}
.wcc .wk td{height:6.5mm}.wcc .wk td:first-child{width:14mm;text-align:center}
.wcc .tot td{font-weight:700}
.wcc .sg{display:grid;grid-template-columns:1fr 1fr;border:1px solid var(--cc);margin-top:3mm}
.wcc .sg>div{padding:3mm;min-height:32mm;display:flex;flex-direction:column}
.wcc .sg>div+div{border-left:1px solid var(--cc)}
.wcc .sg img{max-height:16mm;max-width:60mm;object-fit:contain;margin:1mm auto 0}
.wcc .sg .ln{border-top:1px solid #333;margin-top:auto;padding-top:1mm;text-align:center;font-weight:700;font-size:9pt}
.wcc .sg .two{display:grid;grid-template-columns:1fr 1fr;gap:4mm;margin-top:auto}
.wcc .rm{font-size:9pt;margin-top:2mm;color:#333}
.wcc .ft{position:absolute;left:12mm;right:12mm;bottom:7mm;font-size:7.5pt;color:#888;text-align:center;border-top:1px solid #ddd;padding-top:1.5mm}
.ce-ed{display:grid;grid-template-columns:minmax(420px,1fr) minmax(400px,1fr);gap:16px;align-items:start}
.ce-pv{position:sticky;top:10px;background:#e9ece9;border-radius:10px;padding:14px;overflow:hidden}
.ce-rows{display:grid;grid-template-columns:1fr 80px 30px;gap:6px;margin-bottom:6px}
.ce-sig{border:1px dashed var(--line);border-radius:8px;min-height:70px;display:flex;align-items:center;justify-content:center;background:#fafcfb;cursor:pointer}
.ce-sig img{max-height:64px;max-width:100%}
.ce-pad{border:1px solid var(--line);border-radius:8px;background:#fff;touch-action:none;width:100%;height:200px;cursor:crosshair}
@media (max-width:1100px){.ce-ed{grid-template-columns:1fr}.ce-pv{position:static}}
@media print{.wcc{min-height:0}}
`;
document.head.appendChild(css);

/* ---------- nav ---------- */
const team = $('#nav a[data-v="team"]');
if (team) team.insertAdjacentHTML('afterend', '<a data-v="certs">📜 <span>Completion Certificates</span></a>');
new MutationObserver(() => { const v = { certs: 'certs', certedit: 'certs' }[X.view]; if (v) $$('#nav a').forEach(a => a.classList.toggle('on', a.dataset.v === v)); }).observe($('#main'), { childList: true });

/* ---------- create ---------- */
function nextNo(c) {
  const y = new Date().getFullYear(), k = 'WCC_' + c.id + '_' + y, ct = S().counters;
  ct[k] = (ct[k] || 0) + 1; return `${c.prefix || c.initials || 'WCC'}-WCC-${y}-${String(ct[k]).padStart(4, '0')}`;
}
const blankCert = (cid) => {
  const c = co(cid), s = set();
  return { id: uid(), no: nextNo(c), companyId: c.id, jobId: '', jobNo: '', date: today(), status: 'Draft',
    client: { name: '', contact: '', address: '', phone: '' }, jobTypes: [], otherType: '', site: '', quoteRef: '',
    startDate: today(), startTime: '', endDate: today(), endTime: '', specs: '',
    manpower: [{ role: '', qty: '' }], materials: [{ name: '', qty: '' }], work: '', total: '', currency: '', remarks: '',
    confirm: s.confirm, customerName: '', customerSign: '', repName: '', repSign: '', createdAt: Date.now(), updatedAt: Date.now() };
};
function fromJob(j) {
  const ct = blankCert(j.companyId), s = set();
  const mem = (id) => S().team.find(m => m.id === id);
  const people = (j.assignees || []).map(mem).filter(Boolean);
  const roles = {}; people.forEach(m => { const r = m.role || 'Technician'; roles[r] = (roles[r] || 0) + 1; });
  const src = j.source ? ({ q: S().quotes, p: S().proposals, i: S().invoices }[j.source.kind] || []).find(d => d.id === j.source.id) : null;
  const cl = j.client || {}, rec = S().clients.find(x => x.id === cl.clientId || (x.name || '').toLowerCase() === (cl.name || '').toLowerCase()) || {};
  const done = (j.tasks || []).filter(t => t.done).map(t => t.text);
  const kind = s.jobTypes.find(t => t.toLowerCase() === String(j.kind || '').toLowerCase());
  Object.assign(ct, {
    jobId: j.id, jobNo: j.no,
    client: { name: cl.name || '', contact: cl.contact || rec.contact || '', address: rec.address || cl.address || '', phone: cl.phone || rec.phone || '' },
    jobTypes: kind ? [kind] : [], otherType: kind || ['Job', 'Project'].includes(j.kind) ? '' : (j.kind || ''),
    site: j.site || cl.address || '', quoteRef: j.source ? j.source.no : '',
    startDate: j.start || today(), endDate: j.completedAt || today(),
    specs: [j.title, j.description].filter(Boolean).join('\n'),
    manpower: Object.keys(roles).length ? Object.entries(roles).map(([role, n]) => ({ role, qty: String(n).padStart(2, '0') })) : [{ role: '', qty: '' }],
    materials: [{ name: '', qty: '' }],
    work: (done.length ? done : (j.tasks || []).map(t => t.text)).join('\n'),
    total: j.budget || (src ? String(Math.round(X.calc(src).grand)) : ''),
    repName: (mem(j.lead) || people[0] || {}).name || ''
  });
  return ct;
}
function forJob(jid) {
  const ex = S().certs.find(c => c.jobId === jid);
  if (ex) return X.go('certedit', ex.id);
  const j = S().jobs.find(x => x.id === jid); if (!j) return;
  const ct = fromJob(j); S().certs.push(ct);
  j.log = j.log || []; j.log.unshift({ at: Date.now(), text: '📜 Completion certificate ' + ct.no + ' created' });
  X.save(true); toast('Certificate ' + ct.no + ' created — check and complete it'); X.go('certedit', ct.id);
}
function promptFor(jid) {
  if (S().certs.some(c => c.jobId === jid)) return;
  const j = S().jobs.find(x => x.id === jid); if (!j) return;
  if (confirm(`Job ${j.no} is completed.\n\nCreate the Work Completion Certificate now?`)) forJob(jid);
}
function newCert() {
  const J = S().jobs.filter(j => !S().certs.some(c => c.jobId === j.id)).sort((a, b) => (b.status === 'Completed') - (a.status === 'Completed') || b.updatedAt - a.updatedAt);
  openModal(`<h2>New completion certificate</h2><p class="s">Pick the job — client, site, team and completed tasks are filled in for you.</p>
  ${J.length ? `<div style="display:flex;flex-direction:column;gap:6px;max-height:50vh;overflow:auto">${J.map(j => { const c = co(j.companyId); return `<a class="btn" onclick="CERT.forJob('${j.id}');QP.closeModal()"><b style="white-space:nowrap;color:${c.color}">${esc(j.no)}</b><span style="flex:1;text-align:left;overflow:hidden;text-overflow:ellipsis">${esc(j.title || '—')} — ${esc(j.client?.name || '')}</span><span class="jb-st ${(j.status || '').split(' ')[0]}">${esc(j.status)}</span></a>`; }).join('')}</div>` : '<p class="muted">All jobs already have a certificate.</p>'}
  <h3 style="margin:16px 0 8px;font-size:13px;color:var(--mut)">…or a blank certificate for</h3><div style="display:flex;flex-wrap:wrap;gap:6px">${S().companies.map(c => `<button class="btn" onclick="CERT.blank('${c.id}')" style="color:${c.color};font-weight:600">${esc(c.name)}</button>`).join('')}</div>
  <div style="text-align:right;margin-top:16px"><button class="btn ghost" onclick="QP.closeModal()">Cancel</button></div>`);
}

/* ---------- the certificate (shared by preview & print) ---------- */
const bx = (on) => `<i>${on ? '✓' : ''}</i>`;
function certHTML(ct) {
  const c = co(ct.companyId), s = set(), cl = ct.client || {};
  const types = s.jobTypes.concat((ct.jobTypes || []).filter(t => !s.jobTypes.includes(t)));
  const mp = ct.manpower || [], mt = ct.materials || [], n = Math.max(3, mp.length, mt.length);
  const W = String(ct.work || '').split('\n').filter(x => x.trim()), wn = Math.max(6, W.length);
  const tint = X.tint(c.color, .9);
  const v = (x) => esc(x || '');
  return `<div class="wcc" style="--cc:${c.color};--ct:${tint}">
  <div class="hd"><img src="${X.logoOf(c)}"><div><h1>${esc(c.name)}</h1>${c.tagline ? `<div class="tg">${esc(c.tagline)}</div>` : ''}
    <div class="ct">${esc(c.address || '')}${c.phone ? ' • Tel/Mob: ' + esc(c.phone) : ''}<br>${c.email ? 'E-mail: ' + esc(c.email) : ''}${c.web ? ' • Website: ' + esc(c.web) : ''}${c.ntn ? ' • NTN/TRN: ' + esc(c.ntn) : ''}</div></div></div>
  <div class="tt"><span>${esc(s.title)}</span></div>
  <div class="no">No. <b>${v(ct.no)}</b></div>
  <table><colgroup><col style="width:30mm"><col><col style="width:30mm"><col></colgroup>
    <tr><td class="l">Date</td><td class="v">${fdate(ct.date)}</td><td class="l">Job No.</td><td class="v">${v(ct.jobNo)}</td></tr>
    <tr><td class="l">Company Name</td><td class="v">${v(cl.name)}</td><td class="l">Contact Person</td><td class="v">${v(cl.contact)}</td></tr>
    <tr><td class="l">Address &amp; P.O. Box</td><td class="v">${v(cl.address).replace(/\n/g, ', ')}</td><td class="l">Contact No.</td><td class="v">${v(cl.phone)}</td></tr>
    <tr><td class="l">Job Type</td><td colspan="3">${types.map(t => `<span class="cb">${bx((ct.jobTypes || []).includes(t))}${esc(t)}</span>`).join('')}<span class="cb">${bx(!!ct.otherType)}Others${ct.otherType ? ': <b style="color:#0b3d22">' + esc(ct.otherType) + '</b>' : ''}</span></td></tr>
    <tr><td class="l">Site Location</td><td class="v">${v(ct.site).replace(/\n/g, ', ')}</td><td class="l">Quotation Ref.</td><td class="v">${v(ct.quoteRef)}</td></tr>
  </table>
  <table><tr><td class="l">Start Date</td><td class="v">${ct.startDate ? fdate(ct.startDate) : ''}</td><td class="l" style="width:24mm">Start Time</td><td class="v">${v(ct.startTime)}</td><td class="l">Completion Date</td><td class="v">${ct.endDate ? fdate(ct.endDate) : ''}</td><td class="l" style="width:24mm">Completion Time</td><td class="v">${v(ct.endTime)}</td></tr></table>
  <table><tr><th>Work Specifications</th></tr><tr><td class="txt">${v(ct.specs)}</td></tr></table>
  <table><tr><th colspan="4">Method of Operation</th></tr><tr><th>Manpower</th><th style="width:20mm">Qty.</th><th>Materials</th><th style="width:24mm">Qty.</th></tr>
    ${Array.from({ length: n }, (_, i) => `<tr><td class="v">${v((mp[i] || {}).role)}&nbsp;</td><td class="v" style="text-align:center">${v((mp[i] || {}).qty)}</td><td class="v">${v((mt[i] || {}).name)}</td><td class="v" style="text-align:center">${v((mt[i] || {}).qty)}</td></tr>`).join('')}</table>
  <table class="wk"><tr><th style="width:14mm">S. No.</th><th>Description of work completed</th></tr>
    ${Array.from({ length: wn }, (_, i) => `<tr><td>${i + 1}.</td><td class="v">${v(W[i])}</td></tr>`).join('')}</table>
  <table class="tot"><tr><td style="width:60mm">TOTAL CHARGES (${esc(curLabel(ct))})</td><td class="v">${num(ct.total) ? esc(X.fmt(ct.total)) : v(ct.total)}</td></tr></table>
  ${ct.remarks ? `<div class="rm"><b>Remarks:</b> ${v(ct.remarks)}</div>` : ''}
  <div class="sg"><div><div style="font-weight:700;font-size:9.5pt">${v(ct.confirm)}</div>${ct.customerSign ? `<img src="${ct.customerSign}">` : '<div style="height:14mm"></div>'}<div class="ln">Customer's Signature${ct.customerName ? '<br><span style="font-weight:400">' + v(ct.customerName) + '</span>' : ''}</div></div>
    <div><div style="flex:1"></div><div class="two"><div style="display:flex;flex-direction:column"><div style="text-align:center;color:#0b3d22;min-height:6mm">${v(ct.repName)}</div><div class="ln">${esc(c.name)} Representative</div></div>
    <div style="display:flex;flex-direction:column">${ct.repSign ? `<img src="${ct.repSign}">` : '<div style="height:6mm"></div>'}<div class="ln">Signature</div></div></div></div></div>
  <div class="ft">${esc(c.name)} • ${v(ct.no)}${ct.jobNo ? ' • Job ' + v(ct.jobNo) : ''}</div></div>`;
}

/* ---------- list ---------- */
let fq = '', fc = '';
function vCerts() {
  const L0 = S().certs;
  $('#main').innerHTML = `<div class="top"><h1>📜 Completion Certificates</h1><button class="btn" onclick="CERT.settings()">⚙️ Certificate settings</button><button class="btn pri" onclick="CERT.new()">➕ New certificate</button></div><div class="wrap">
  <div class="stats"><div class="stat"><span>Certificates</span><b>${L0.length}</b></div><div class="stat"><span>Signed</span><b>${L0.filter(c => c.status === 'Signed').length}</b></div><div class="stat"><span>Draft</span><b>${L0.filter(c => c.status !== 'Signed').length}</b></div><div class="stat"><span>Completed jobs without certificate</span><b>${S().jobs.filter(j => j.status === 'Completed' && !L0.some(c => c.jobId === j.id)).length}</b></div></div>
  <div class="filters" style="display:flex;gap:10px;margin:14px 0"><input class="i" id="ceq" placeholder="🔍 Search certificate #, job #, client, site…" style="flex:1" value="${esc(fq)}"><select class="i" id="cec" style="width:auto"><option value="">All companies</option>${S().companies.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select></div>
  <div id="celst"></div></div>`;
  $('#cec').value = fc;
  const draw = () => {
    fq = $('#ceq').value; fc = $('#cec').value; const f = fq.toLowerCase();
    const L = L0.filter(c => (!fc || c.companyId === fc) && (!f || [c.no, c.jobNo, c.client?.name, c.site, c.quoteRef].join(' ').toLowerCase().includes(f))).sort((a, b) => b.createdAt - a.createdAt);
    $('#celst').innerHTML = L.length ? `<table class="list"><thead><tr><th>Certificate #</th><th>Date</th><th>Company</th><th>Client</th><th>Job #</th><th>Site</th><th>Status</th><th></th></tr></thead><tbody>${L.map(ct => { const c = co(ct.companyId); return `<tr>
      <td><a href="#" onclick="CERT.edit('${ct.id}');return false" style="color:var(--g);font-weight:600">${esc(ct.no)}</a></td><td>${fdate(ct.date)}</td><td style="color:${c.color};font-weight:600">${esc(c.name)}</td><td>${esc(ct.client?.name || '—')}</td>
      <td>${ct.jobId ? `<a href="#" onclick="JOB.edit('${ct.jobId}');return false">${esc(ct.jobNo)}</a>` : '—'}</td><td>${esc((ct.site || '').split('\n')[0])}</td>
      <td><span class="pill" style="${ct.status === 'Signed' ? 'background:#e3f5e9;color:#1d6b3a' : ''}">${ct.status === 'Signed' ? '✓ Signed' : 'Draft'}</span></td>
      <td style="white-space:nowrap"><button class="btn sm" onclick="CERT.edit('${ct.id}')">✏️ Edit</button> <button class="btn sm" onclick="CERT.pdf('${ct.id}')">📄 PDF</button> <button class="btn sm" onclick="CERT.print('${ct.id}')">🖨</button></td></tr>`; }).join('')}</tbody></table>`
      : `<div class="card empty"><div style="font-size:42px">📜</div><p>${L0.length ? 'No certificates match this filter.' : 'When a job is completed, create its Work Completion Certificate — the client signs it, then print it or export it as PDF.'}</p><button class="btn pri" onclick="CERT.new()">➕ New certificate</button></div>`;
  };
  ['#ceq', '#cec'].forEach(s => $(s).addEventListener('input', draw)); draw();
}

/* ---------- editor ---------- */
let cur = null;
function vEdit(id) {
  cur = S().certs.find(c => c.id === id); if (!cur) return X.go('certs');
  const ct = cur, s = set();
  const types = s.jobTypes.concat((ct.jobTypes || []).filter(t => !s.jobTypes.includes(t)));
  const F = (label, f, o = {}) => `<label class="f" ${o.span ? `style="grid-column:span ${o.span}"` : ''}>${label}${o.ta ? `<textarea class="i" data-ce="${f}" rows="${o.rows || 3}" placeholder="${esc(o.ph || '')}">${esc(get(f))}</textarea>` : o.sel ? `<select class="i" data-ce="${f}">${o.sel.map(([a, b]) => `<option value="${esc(a)}" ${get(f) === a ? 'selected' : ''}>${esc(b)}</option>`).join('')}</select>` : `<input class="i" data-ce="${f}" value="${esc(get(f))}" ${o.type ? `type="${o.type}"` : ''} ${o.list ? `list="${o.list}"` : ''} placeholder="${esc(o.ph || '')}">`}</label>`;
  const rows = (arr, k1, k2, ph1, ph2) => `<div id="ce_${arr}">${(ct[arr] || []).map((r, i) => `<div class="ce-rows"><input class="i" data-row="${arr}" data-i="${i}" data-k="${k1}" value="${esc(r[k1])}" placeholder="${ph1}"><input class="i" data-row="${arr}" data-i="${i}" data-k="${k2}" value="${esc(r[k2])}" placeholder="${ph2}"><button class="btn sm ghost" onclick="CERT.delRow('${arr}',${i})">✕</button></div>`).join('')}</div><button class="btn sm" onclick="CERT.addRow('${arr}')">➕ Add row</button>`;
  const sig = (k, label) => `<label class="f">${label}<div class="ce-sig" onclick="CERT.sign('${k}')">${ct[k] ? `<img src="${ct[k]}">` : '<span class="muted">✍ Tap to sign</span>'}</div>${ct[k] ? `<a href="#" style="font-size:12px;color:var(--red)" onclick="CERT.clearSign('${k}');return false">Remove signature</a>` : ''}</label>`;
  $('#main').innerHTML = `<div class="top"><h1>📜 ${esc(ct.no)} <span class="pill" style="vertical-align:middle;${ct.status === 'Signed' ? 'background:#e3f5e9;color:#1d6b3a' : ''}">${ct.status === 'Signed' ? '✓ Signed' : 'Draft'}</span> <small class="muted" style="font-size:12px;font-weight:400">✓ Saved</small></h1>
    <button class="btn" onclick="QP.go('certs')">← All certificates</button>${ct.jobId ? `<button class="btn" onclick="JOB.edit('${ct.jobId}')">🛠 Job ${esc(ct.jobNo)}</button>` : ''}
    <button class="btn" onclick="CERT.print('${ct.id}')">🖨 Print</button><button class="btn pri" onclick="CERT.pdf('${ct.id}')">📄 Export PDF</button><button class="btn" onclick="CERT.share('${ct.id}')">🟢 Send</button><button class="btn danger" onclick="CERT.del('${ct.id}')">🗑</button></div>
  <div class="wrap"><div class="ce-ed"><div style="display:flex;flex-direction:column;gap:14px">
    <div class="card"><h3>Certificate</h3><div class="grid g2">
      ${F('Certificate No.', 'no')}${F('Date', 'date', { type: 'date' })}
      ${F('Company / letterhead', 'companyId', { sel: S().companies.map(c => [c.id, c.name]) })}${F('Job No.', 'jobNo')}
      ${F('Status', 'status', { sel: [['Draft', 'Draft'], ['Signed', 'Signed / Final']] })}${F('Quotation Ref.', 'quoteRef')}</div></div>
    <div class="card"><h3>Client</h3><div class="grid g2">
      ${F('Company name', 'client.name', { list: 'ceCl' })}${F('Contact person', 'client.contact')}
      ${F('Address & P.O. Box', 'client.address', { ta: 1, rows: 2 })}${F('Contact No.', 'client.phone')}
      ${F('Site location', 'site', { ta: 1, rows: 2, span: 2 })}</div><datalist id="ceCl">${S().clients.map(c => `<option value="${esc(c.name)}">`).join('')}</datalist></div>
    <div class="card"><h3>Job type & timing</h3>
      <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px">${types.map(t => `<label style="display:flex;gap:6px;align-items:center;border:1px solid var(--line);border-radius:8px;padding:6px 10px;cursor:pointer"><input type="checkbox" data-jt="${esc(t)}" ${(ct.jobTypes || []).includes(t) ? 'checked' : ''}> ${esc(t)}</label>`).join('')}</div>
      <div class="grid g2">${F('Others (specify)', 'otherType', { ph: 'e.g. Drain cleaning' })}<span></span>
      ${F('Start date', 'startDate', { type: 'date' })}${F('Start time', 'startTime', { type: 'time' })}
      ${F('Completion date', 'endDate', { type: 'date' })}${F('Completion time', 'endTime', { type: 'time' })}</div></div>
    <div class="card"><h3>Work specifications</h3>${F('', 'specs', { ta: 1, rows: 3, ph: 'e.g. Disinfection and sanitization services for factory and labour camp' })}</div>
    <div class="card"><h3>Method of operation</h3><div class="grid g2"><div><b style="font-size:12.5px;color:var(--mut)">MANPOWER / QTY</b>${rows('manpower', 'role', 'qty', 'e.g. Supervisor', 'Qty')}</div>
      <div><b style="font-size:12.5px;color:var(--mut)">MATERIALS / QTY</b>${rows('materials', 'name', 'qty', 'e.g. Nades 2.0', 'e.g. 5 Ltrs')}</div></div></div>
    <div class="card"><h3>Description of work completed</h3>${F('One point per line — they are numbered automatically', 'work', { ta: 1, rows: 7, ph: 'We did disinfection and sanitization treatment at production units 1, 2, 3…' })}</div>
    <div class="card"><h3>Charges & sign-off</h3><div class="grid g2">
      ${F('Total charges', 'total', { ph: 'Leave blank to show empty' })}${F('Currency', 'currency', { ph: curLabel({}) })}
      ${F('Remarks (optional)', 'remarks', { span: 2 })}
      ${F('Confirmation text', 'confirm', { ta: 1, rows: 2, span: 2 })}
      ${F("Customer's name", 'customerName')}${F('Representative name', 'repName', { list: 'ceTm' })}
      ${sig('customerSign', "Customer's signature")}${sig('repSign', 'Representative signature')}</div>
      <datalist id="ceTm">${S().team.map(m => `<option value="${esc(m.name)}">`).join('')}</datalist>
      <p class="hint">Hand the phone or tablet to the client to sign on screen, or print it and sign on paper. Set status to <b>Signed / Final</b> once signed.</p></div>
  </div>
  <div class="ce-pv"><div id="cePv" style="transform-origin:top left"></div></div></div></div>`;
  preview();
}
function get(f) { return String(f.split('.').reduce((o, k) => (o || {})[k], cur) ?? ''); }
let pvT;
function preview() {
  clearTimeout(pvT); pvT = setTimeout(() => {
    const w = $('#cePv'); if (!w || !cur) return;
    w.innerHTML = certHTML(cur);
    const box = w.parentElement, sc = Math.min(1, (box.clientWidth - 28) / (210 * 3.7795));
    w.style.transform = `scale(${sc})`; box.style.height = (w.firstElementChild.offsetHeight * sc + 28) + 'px';
  }, 120);
}
function touch(re) { cur.updatedAt = Date.now(); X.save(); if (re) vEdit(cur.id); else preview(); }
function onInput(e) {
  if (X.view !== 'certedit' || !cur) return;
  const el = e.target, d = el.dataset;
  if (d.ce) {
    if (el.tagName === 'SELECT' && e.type !== 'change') return;
    const p = d.ce.split('.'); let o = cur; while (p.length > 1) { const k = p.shift(); o[k] = o[k] || {}; o = o[k]; } o[p[0]] = el.value;
    if (d.ce === 'client.name') { const m = S().clients.find(c => c.name === el.value); if (m) { cur.client = { name: m.name, contact: m.contact || '', address: m.address || '', phone: m.phone || m.mainPhone || '' }; if (!cur.site) cur.site = (m.sameShip === false ? m.shipTo : m.address) || ''; return touch(true); } }
    if (d.ce === 'status' || d.ce === 'companyId') return touch(true);
    return touch();
  }
  if (d.row) { cur[d.row][+d.i][d.k] = el.value; return touch(); }
  if (d.jt !== undefined && e.type === 'change') { const s = new Set(cur.jobTypes || []); el.checked ? s.add(d.jt) : s.delete(d.jt); cur.jobTypes = [...s]; return touch(); }
}
$('#main').addEventListener('input', onInput); $('#main').addEventListener('change', onInput);

/* ---------- signature pad ---------- */
function sign(k) {
  openModal(`<h2>${k === 'customerSign' ? "Customer's signature" : 'Representative signature'}</h2><p class="s">Sign with finger, stylus or mouse inside the box.</p>
  <canvas class="ce-pad" id="cePad"></canvas>
  <div style="display:flex;gap:10px;justify-content:space-between;margin-top:12px"><button class="btn" id="ceClr">Clear</button><div style="display:flex;gap:10px"><button class="btn ghost" onclick="QP.closeModal()">Cancel</button><button class="btn pri" id="ceOk">Use signature</button></div></div>`);
  const cv = $('#cePad'), r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  cv.width = r.width * dpr; cv.height = r.height * dpr; const x = cv.getContext('2d'); x.scale(dpr, dpr);
  x.lineWidth = 2.4; x.lineCap = x.lineJoin = 'round'; x.strokeStyle = '#0b3d22';
  let draw = false, used = false, lx, ly;
  const pt = (e) => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  cv.onpointerdown = (e) => { draw = true; used = true; [lx, ly] = pt(e); cv.setPointerCapture(e.pointerId); x.beginPath(); x.arc(lx, ly, 1.1, 0, 7); x.fillStyle = '#0b3d22'; x.fill(); };
  cv.onpointermove = (e) => { if (!draw) return; const [nx, ny] = pt(e); x.beginPath(); x.moveTo(lx, ly); x.lineTo(nx, ny); x.stroke(); lx = nx; ly = ny; };
  cv.onpointerup = cv.onpointercancel = () => { draw = false; };
  $('#ceClr').onclick = () => { x.clearRect(0, 0, cv.width, cv.height); used = false; };
  $('#ceOk').onclick = () => {
    if (!used) return alert('Please sign first.');
    // crop to the drawn area
    const id = x.getImageData(0, 0, cv.width, cv.height).data; let x0 = cv.width, y0 = cv.height, x1 = 0, y1 = 0;
    for (let yy = 0; yy < cv.height; yy += 2) for (let xx = 0; xx < cv.width; xx += 2) if (id[(yy * cv.width + xx) * 4 + 3]) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (yy < y0) y0 = yy; if (yy > y1) y1 = yy; }
    const pad = 8 * dpr; x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(cv.width, x1 + pad); y1 = Math.min(cv.height, y1 + pad);
    const o = document.createElement('canvas'); o.width = x1 - x0; o.height = y1 - y0; o.getContext('2d').drawImage(cv, x0, y0, o.width, o.height, 0, 0, o.width, o.height);
    cur[k] = o.toDataURL('image/png'); closeModal(); touch(true); toast('Signature added');
  };
}

/* ---------- print ---------- */
function print(id) {
  const ct = S().certs.find(c => c.id === id); if (!ct) return;
  const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'; document.body.appendChild(f);
  const d = f.contentWindow.document;
  d.open(); d.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(ct.no)}</title><style>${$('#certCss').textContent}@page{size:A4;margin:0}body{margin:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}</style></head><body>${certHTML(ct)}</body></html>`); d.close();
  setTimeout(() => { f.contentWindow.focus(); f.contentWindow.print(); setTimeout(() => f.remove(), 2000); }, 500);
}

/* ---------- PDF ---------- */
function buildPDF(ct) {
  const c = co(ct.companyId), s = set(), cl = ct.client || {};
  const { jsPDF } = window.jspdf; const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const W = 210, M = 12, CW = W - 2 * M, col = X.hex2rgb(c.color), tint = X.hex2rgb(X.tint(c.color, .9)), ink = [10, 97, 55];
  const clean = (t) => String(t ?? '').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/•/g, '-').replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, '');
  const LH = 4.4;
  // header
  let y = 11;
  try { doc.addImage(X.logoOf(c), 'PNG', M, y, 22, 22); } catch (e) { }
  doc.setTextColor(...col); doc.setFont('helvetica', 'bold'); doc.setFontSize(24); doc.text(clean(c.name), M + 27, y + 9);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10.5); if (c.tagline) doc.text(clean(c.tagline), M + 27, y + 15);
  doc.setTextColor(60); doc.setFontSize(8);
  doc.text(doc.splitTextToSize(clean([c.address, c.phone && 'Tel/Mob: ' + c.phone].filter(Boolean).join('  -  ')), CW - 27), M + 27, y + 19.5);
  doc.text(clean([c.email && 'E-mail: ' + c.email, c.web && 'Website: ' + c.web, c.ntn && 'NTN/TRN: ' + c.ntn].filter(Boolean).join('   ')), M + 27, y + 23.5);
  y += 27; doc.setDrawColor(...col); doc.setLineWidth(.7); doc.line(M, y, W - M, y);
  // title
  y += 6; doc.setFontSize(12); doc.setFont('helvetica', 'bold'); const tw = doc.getTextWidth(s.title) + 12;
  doc.setFillColor(...col); doc.roundedRect(W / 2 - tw / 2, y - 5, tw, 8, 1.5, 1.5, 'F'); doc.setTextColor(255); doc.text(clean(s.title), W / 2, y + .6, { align: 'center' });
  y += 9; doc.setFont('courier', 'bold'); doc.setFontSize(13); doc.setTextColor(192, 57, 43); const nw = doc.getTextWidth(clean(ct.no)); doc.text(clean(ct.no), W - M, y, { align: 'right' });
  doc.setFont('helvetica', 'normal'); doc.setFontSize(11); doc.setTextColor(30); doc.text('No.', W - M - nw - 2, y, { align: 'right' });
  y += 3;
  doc.setLineWidth(.25); doc.setDrawColor(...col);
  // generic row of cells: [{w, t, lbl, align}]
  const row = (cells, minH) => {
    doc.setFontSize(9);
    const lines = cells.map(cell => { doc.setFont('helvetica', cell.lbl ? 'bold' : 'normal'); return doc.splitTextToSize(clean(cell.t), cell.w - 3); });
    const h = Math.max(minH || 6.6, ...lines.map(l => l.length * LH + 2.4));
    if (y + h > 285) { doc.addPage(); y = 14; }
    let x = M;
    cells.forEach((cell, i) => {
      if (cell.lbl || cell.head) { doc.setFillColor(...tint); doc.rect(x, y, cell.w, h, 'FD'); } else doc.rect(x, y, cell.w, h);
      doc.setFont('helvetica', cell.lbl || cell.head ? 'bold' : 'normal'); doc.setTextColor(...(cell.lbl || cell.head ? [25, 25, 25] : ink));
      const tx = cell.align === 'center' || cell.head ? x + cell.w / 2 : x + 1.5;
      doc.text(lines[i], tx, y + 4.4, { align: cell.align === 'center' || cell.head ? 'center' : 'left' });
      x += cell.w;
    });
    y += h;
  };
  const L = 30, V = (CW - 2 * L) / 2;
  row([{ w: L, t: 'Date', lbl: 1 }, { w: V, t: fdate(ct.date) }, { w: L, t: 'Job No.', lbl: 1 }, { w: V, t: ct.jobNo }]);
  row([{ w: L, t: 'Company Name', lbl: 1 }, { w: V, t: cl.name }, { w: L, t: 'Contact Person', lbl: 1 }, { w: V, t: cl.contact }]);
  row([{ w: L, t: 'Address & P.O. Box', lbl: 1 }, { w: V, t: String(cl.address || '').replace(/\n/g, ', ') }, { w: L, t: 'Contact No.', lbl: 1 }, { w: V, t: cl.phone }]);
  // job type row with checkboxes
  {
    const types = s.jobTypes.concat((ct.jobTypes || []).filter(t => !s.jobTypes.includes(t))).map(t => [t, (ct.jobTypes || []).includes(t)]).concat([['Others' + (ct.otherType ? ': ' + ct.otherType : ''), !!ct.otherType]]);
    doc.setFontSize(8.6); doc.setFont('helvetica', 'normal');
    let cx = M + L + 2, cy = 0; const pos = [];
    types.forEach(([t, on]) => { const w = doc.getTextWidth(clean(t)) + 9; if (cx + w > W - M) { cx = M + L + 2; cy++; } pos.push([cx, cy, t, on]); cx += w; });
    const h = (cy + 1) * 5.6 + 1.6; if (y + h > 285) { doc.addPage(); y = 14; }
    doc.setFillColor(...tint); doc.rect(M, y, L, h, 'FD'); doc.rect(M + L, y, CW - L, h);
    doc.setFont('helvetica', 'bold'); doc.setTextColor(25); doc.setFontSize(9); doc.text('Job Type', M + 1.5, y + 4.4);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(8.6);
    pos.forEach(([px, py, t, on]) => { const yy = y + 1.6 + py * 5.6; doc.setDrawColor(60); doc.rect(px, yy, 3.4, 3.4); if (on) { doc.setDrawColor(...ink); doc.setLineWidth(.5); doc.line(px + .6, yy + 1.8, px + 1.4, yy + 2.8); doc.line(px + 1.4, yy + 2.8, px + 3, yy + .5); doc.setLineWidth(.25); } doc.setTextColor(on ? 20 : 70); doc.text(clean(t), px + 4.8, yy + 2.9); });
    doc.setDrawColor(...col); y += h;
  }
  row([{ w: L, t: 'Site Location', lbl: 1 }, { w: V, t: String(ct.site || '').replace(/\n/g, ', ') }, { w: L, t: 'Quotation Ref.', lbl: 1 }, { w: V, t: ct.quoteRef }]);
  y += 2.5;
  const q = CW / 8;
  row([{ w: q * 1.05, t: 'Start Date', lbl: 1 }, { w: q * .95, t: ct.startDate ? fdate(ct.startDate) : '' }, { w: q * .95, t: 'Start Time', lbl: 1 }, { w: q * .7, t: ct.startTime }, { w: q * 1.3, t: 'Completion Date', lbl: 1 }, { w: q * .95, t: ct.endDate ? fdate(ct.endDate) : '' }, { w: q * 1.3, t: 'Completion Time', lbl: 1 }, { w: q * .8, t: ct.endTime }]);
  y += 2.5;
  row([{ w: CW, t: 'Work Specifications', head: 1 }]);
  row([{ w: CW, t: ct.specs }], 18);
  y += 2.5;
  row([{ w: CW, t: 'Method of Operation', head: 1 }]);
  const a = CW * .38, b = CW * .1, cc = CW * .38, dd = CW - a - b - cc;
  row([{ w: a, t: 'Manpower', head: 1 }, { w: b, t: 'Qty.', head: 1 }, { w: cc, t: 'Materials', head: 1 }, { w: dd, t: 'Qty.', head: 1 }]);
  const mp = ct.manpower || [], mt = ct.materials || [], n = Math.max(3, mp.length, mt.length);
  for (let i = 0; i < n; i++) row([{ w: a, t: (mp[i] || {}).role }, { w: b, t: (mp[i] || {}).qty, align: 'center' }, { w: cc, t: (mt[i] || {}).name }, { w: dd, t: (mt[i] || {}).qty, align: 'center' }]);
  y += 2.5;
  row([{ w: 14, t: 'S. No.', head: 1 }, { w: CW - 14, t: 'Description of work completed', head: 1 }]);
  const Wk = String(ct.work || '').split('\n').filter(x => x.trim()), wn = Math.max(6, Wk.length);
  for (let i = 0; i < wn; i++) row([{ w: 14, t: (i + 1) + '.', align: 'center' }, { w: CW - 14, t: Wk[i] || '' }]);
  y += 2.5;
  doc.setFontSize(9);
  row([{ w: 62, t: 'TOTAL CHARGES (' + curLabel(ct) + ')', lbl: 1 }, { w: CW - 62, t: num(ct.total) ? X.fmt(ct.total) : (ct.total || '') }]);
  if (ct.remarks) { y += 4; doc.setFontSize(9); doc.setTextColor(40); doc.setFont('helvetica', 'bold'); doc.text('Remarks:', M, y); doc.setFont('helvetica', 'normal'); const l = doc.splitTextToSize(clean(ct.remarks), CW - 18); doc.text(l, M + 16, y); y += l.length * LH - 2; }
  // signatures
  y += 4; const SH = 34; if (y + SH > 287) { doc.addPage(); y = 16; }
  doc.setDrawColor(...col); doc.rect(M, y, CW / 2, SH); doc.rect(M + CW / 2, y, CW / 2, SH);
  doc.setFont('helvetica', 'bold'); doc.setFontSize(8.8); doc.setTextColor(25); doc.text(doc.splitTextToSize(clean(ct.confirm), CW / 2 - 6), M + 3, y + 5);
  const img = (src, x, yy, maxW, maxH) => { try { const p = doc.getImageProperties(src), r = Math.min(maxW / p.width, maxH / p.height); const w = p.width * r, h = p.height * r; doc.addImage(src, 'PNG', x - w / 2, yy + (maxH - h), w, h); } catch (e) { } };
  const ly = y + SH - 8; doc.setDrawColor(60);
  doc.line(M + 8, ly, M + CW / 2 - 8, ly); doc.setFontSize(8.8); doc.text("Customer's Signature", M + CW / 4, ly + 4, { align: 'center' });
  if (ct.customerName) { doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.text(clean(ct.customerName), M + CW / 4, ly + 7.4, { align: 'center' }); }
  if (ct.customerSign) img(ct.customerSign, M + CW / 4, ly - 15, 55, 14);
  const rx = M + CW / 2, q2 = CW / 4;
  doc.setFont('helvetica', 'bold'); doc.setFontSize(8.8);
  doc.line(rx + 4, ly, rx + q2 - 3, ly); doc.line(rx + q2 + 3, ly, rx + CW / 2 - 4, ly);
  doc.text(doc.splitTextToSize(clean(c.name) + ' Representative', q2 - 6), rx + q2 / 2, ly + 4, { align: 'center' }); doc.text('Signature', rx + q2 * 1.5, ly + 4, { align: 'center' });
  if (ct.repName) { doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(...ink); doc.text(clean(ct.repName), rx + q2 / 2, ly - 2, { align: 'center' }); }
  if (ct.repSign) img(ct.repSign, rx + q2 * 1.5, ly - 15, q2 - 8, 14);
  doc.setFontSize(7); doc.setTextColor(150); doc.text(clean(c.name + ' - ' + ct.no + (ct.jobNo ? ' - Job ' + ct.jobNo : '')), W / 2, 292, { align: 'center' });
  return doc;
}
const fileName = (ct) => (ct.no + ' ' + (ct.client?.name || '')).replace(/[^\w\- ]+/g, '').trim() + '.pdf';
function pdf(id) { const ct = S().certs.find(c => c.id === id); if (!ct) return; buildPDF(ct).save(fileName(ct)); toast('PDF exported'); }
function share(id) {
  const ct = S().certs.find(c => c.id === id); const c = co(ct.companyId);
  pdf(id);
  const msg = `Dear ${ct.client?.contact || ct.client?.name || 'Sir/Madam'},\n\nPlease find attached the Work Completion Certificate ${ct.no}${ct.jobNo ? ' for job ' + ct.jobNo : ''}${ct.site ? ' at ' + ct.site.split('\n')[0] : ''}.\nCompletion date: ${ct.endDate ? fdate(ct.endDate) : ''}\n\nRegards,\n${ct.repName || ''}\n${c.name}\n${c.phone || ''}`;
  const rec = S().clients.find(x => (x.name || '').toLowerCase() === (ct.client?.name || '').toLowerCase()) || {};
  const wa = X.waNumber(ct.client?.phone);
  openModal(`<h2>Send certificate</h2><p class="s">The PDF has been downloaded — attach it in WhatsApp or email.</p>
  <textarea class="i" id="ceMsg" rows="9">${esc(msg)}</textarea>
  <div style="display:flex;gap:10px;margin-top:12px;flex-wrap:wrap"><a class="btn pri" target="_blank" id="ceWa">🟢 WhatsApp${wa ? ' (' + esc(ct.client.phone) + ')' : ''}</a><a class="btn" id="ceMail">✉️ Email${rec.email ? ' (' + esc(rec.email) + ')' : ''}</a><span style="flex:1"></span><button class="btn ghost" onclick="QP.closeModal()">Close</button></div>`);
  const upd = () => { const m = $('#ceMsg').value; $('#ceWa').href = 'https://wa.me/' + (wa || '') + '?text=' + encodeURIComponent(m); $('#ceMail').href = `mailto:${rec.email || ''}?${rec.cc ? 'cc=' + encodeURIComponent(rec.cc) + '&' : ''}subject=${encodeURIComponent('Work Completion Certificate ' + ct.no + ' – ' + c.name)}&body=${encodeURIComponent(m)}`; };
  $('#ceMsg').oninput = upd; upd();
}
function settings() {
  const s = set();
  openModal(`<h2>Certificate settings</h2><p class="s">Applies to all completion certificates.</p>
  <label class="f">Certificate title<input class="i" id="csT" value="${esc(s.title)}"></label>
  <label class="f" style="margin-top:10px">Job type tick-boxes (one per line — "Others" is always added)<textarea class="i" id="csJ" rows="6">${esc(s.jobTypes.join('\n'))}</textarea></label>
  <label class="f" style="margin-top:10px">Customer confirmation text<textarea class="i" id="csC" rows="2">${esc(s.confirm)}</textarea></label>
  <label class="f" style="margin-top:10px">Currency for total charges (blank = app currency)<input class="i" id="csCur" value="${esc(s.currency)}" placeholder="e.g. AED"></label>
  <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:14px"><button class="btn ghost" onclick="QP.closeModal()">Cancel</button><button class="btn pri" id="csOk">Save</button></div>`);
  $('#csOk').onclick = () => { Object.assign(s, { title: $('#csT').value.trim() || DEF.title, jobTypes: $('#csJ').value.split('\n').map(x => x.trim()).filter(x => x && x.toLowerCase() !== 'others'), confirm: $('#csC').value.trim(), currency: $('#csCur').value.trim() }); X.save(true); closeModal(); toast('Settings saved'); if (X.view === 'certedit') vEdit(cur.id); else if (X.view === 'certs') vCerts(); };
}

/* ---------- wire up ---------- */
Object.assign(X.VIEWS, { certs: vCerts, certedit: vEdit });
window.CERT = {
  new: newCert, forJob, promptFor, edit: (id) => X.go('certedit', id), pdf, print, share, settings, sign, _build: buildPDF, _html: certHTML,
  blank: (cid) => { const ct = blankCert(cid); S().certs.push(ct); X.save(true); closeModal(); X.go('certedit', ct.id); },
  clearSign: (k) => { cur[k] = ''; touch(true); },
  addRow: (k) => { cur[k].push(k === 'manpower' ? { role: '', qty: '' } : { name: '', qty: '' }); touch(true); },
  delRow: (k, i) => { cur[k].splice(i, 1); if (!cur[k].length) cur[k].push(k === 'manpower' ? { role: '', qty: '' } : { name: '', qty: '' }); touch(true); },
  del: (id) => { const ct = S().certs.find(c => c.id === id); if (ct && confirm('Delete certificate ' + ct.no + '?')) { S().certs = S().certs.filter(c => c.id !== id); X.save(true); X.go('certs'); toast('Certificate deleted'); } }
};
})();
