/* ================= QuotePro – Inspection Reports (client service reports) ================= */
(function () {
'use strict';
const X = window.QPX; if (!X) return;
const { esc, $, $$, toast, openModal, closeModal, uid, clone, today, fdate, addDays } = X;
const S = () => X.S;
const co = (id) => X.co(id) || S().companies[0];
const num = (v) => { const n = parseFloat(String(v).replace(/,/g, '')); return isFinite(n) ? n : 0; };
const key = (s) => String(s || '').trim().toLowerCase();
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MS = MONTHS.map(m => m.slice(0, 3));
const dmy = (d) => { if (!d) return ''; const [y, m, dd] = d.split('-'); return `${dd}-${MS[+m - 1]}-${y}`; };
const P = () => { const s = S(); s.insp = s.insp || {}; s.insp.reports = s.insp.reports || []; s.insp.tpls = s.insp.tpls && s.insp.tpls.length ? s.insp.tpls : [clone(DEFAULT_TPL)]; return s.insp; };

/* ---------------- media store (IndexedDB – photos are too big for localStorage) ---------------- */
const MEDIA = {};
const DB = {
  p: null,
  open() { return this.p || (this.p = new Promise((res, rej) => { const r = indexedDB.open('quotepro_media', 1); r.onupgradeneeded = () => r.result.createObjectStore('m'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); })); },
  async tx(mode, fn) { const d = await this.open(); return new Promise((res, rej) => { const t = d.transaction('m', mode), st = t.objectStore('m'); const out = fn(st); t.oncomplete = () => res(out && out.result); t.onerror = () => rej(t.error); }); },
  put(id, v) { MEDIA[id] = v; return this.tx('readwrite', s => s.put(v, id)); },
  async get(id) { if (!id) return ''; if (MEDIA[id]) return MEDIA[id]; try { const v = await this.tx('readonly', s => s.get(id)); if (v) MEDIA[id] = v; return v || ''; } catch (e) { return ''; } },
  del(id) { delete MEDIA[id]; return this.tx('readwrite', s => s.delete(id)).catch(() => { }); },
  async all() { const d = await this.open(); return new Promise((res) => { const out = {}; const t = d.transaction('m', 'readonly'); const c = t.objectStore('m').openCursor(); c.onsuccess = () => { const cur = c.result; if (cur) { out[cur.key] = cur.value; cur.continue(); } }; t.oncomplete = () => res(out); t.onerror = () => res(out); }); }
};
const preload = (ids) => Promise.all([...new Set(ids.filter(Boolean))].map(id => DB.get(id)));
function fileToImg(file, max = 1400, q = 0.74, png) {
  return new Promise((res, rej) => {
    const fr = new FileReader(); fr.onerror = rej;
    fr.onload = () => { const im = new Image(); im.onerror = rej; im.onload = () => { const r = Math.min(1, max / Math.max(im.width, im.height)); const cv = document.createElement('canvas'); cv.width = Math.round(im.width * r); cv.height = Math.round(im.height * r); const cx = cv.getContext('2d'); if (!png) { cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); } cx.drawImage(im, 0, 0, cv.width, cv.height); res({ data: cv.toDataURL(png ? 'image/png' : 'image/jpeg', q), w: cv.width, h: cv.height }); }; im.src = fr.result; };
    fr.readAsDataURL(file);
  });
}
const pick = (multiple, accept = 'image/*') => new Promise(res => { const i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.multiple = !!multiple; i.onchange = () => res([...i.files]); i.click(); });
function raster(src, size = 320) { // svg logos -> png for PDF
  return new Promise(res => { if (!src || !/^data:image\/svg/.test(src)) return res(src); const im = new Image(); im.onload = () => { const cv = document.createElement('canvas'); cv.width = cv.height = size; cv.getContext('2d').drawImage(im, 0, 0, size, size); res(cv.toDataURL('image/png')); }; im.onerror = () => res(''); im.src = src; });
}
const imgSize = (src) => new Promise(res => { if (!src) return res({ w: 1, h: 1 }); const im = new Image(); im.onload = () => res({ w: im.width, h: im.height }); im.onerror = () => res({ w: 1, h: 1 }); im.src = src; });

/* ---------------- default template (from the Discovery Gardens monthly report) ---------------- */
const DEFAULT_TPL = {
  id: 'pest-monthly', name: 'Pest Control – Monthly Report', serviceType: 'Pest Control', reportTitle: 'Monthly Report', infoService: 'General pest control',
  coverColor: '#70ad47', barColor: '#006938', captionColor: '#c6e0b4', defaultCaption: 'General Pest control Treatment activity as per SOW',
  prepPosition: 'Manager Operations', approvalLabel: 'Approved by: ({client} Representative)',
  sections: [
    { type: 'bar', title: '1. Executive Summary:', text: '' },
    { type: 'sub', title: 'INTRODUCTION', text: 'The purpose of this inspection report is to provide detailed information on pest control and Rodent control activities carried out by {company} during the month of {month} **{year}.** Reactive maintenance tasks were completed on urgent basis.' },
    { type: 'sub', title: 'PLANNED ACTIVITIES.', text: 'Integrated Pest Management (IPM) Program Against general public health pests (e.g. insects and other arthropods, rodents and others)\n1. General Pest Control Treatment for Building Common Areas – Twice a year.\n2. Monthly Pest Control treatment at Garbage rooms.\n3. Reactive Pest Control Treatment for Building Common Areas – As required' },
    { type: 'break' },
    { type: 'sub', title: 'ACTUAL ACTIVITIES DONE.', text: 'Integrated Pest Management (IPM) Program Against general public health pests (e.g. insects and other arthropods, rodents and others).\n1. General Pest Control Treatment for Building Common Areas – Twice a year.\n2. Monthly Pest Control treatment at Garbage rooms.\n3. Reactive Pest Control Treatment for Building Common Areas – As required' },
    { type: 'sub', title: 'DEPLOYMENT DETAILS.', text: 'The current staff numbers are matching the agreed contract and are therefore adequate. There were no major cases of illness reported. The total staff numbers are as below:\n{staff}' },
    { type: 'photos', title: 'Photos of the Tasks carried out at {site}' },
    { type: 'bar', title: 'GENERAL RECOMMENDATIONS FOR PEST CONTROL ACTIVITY', text: '', newPage: true },
    { type: 'sub', title: 'Preparation- Before Pest Control Treatment:', text: '1. Inform the pest control operator if you have any particular pest problem\n2. Pets and Birds should be removed from premises during Treatment.\n3. Floor area around the skirting boards should be clear\n4. Premises in general should be in clean and tidy state\n5. Water tanks should be covered and aerator pump turned off.' },
    { type: 'sub', title: 'After Pest Control Treatment:', text: '1. Areas treated not to be entered before minimum 3-4 hours after treatment.\n2. Air out premises before re-entry after times set by technicians.\n3. Asthmatic people should not enter treated area before minimum of 3-4 hours.\n4. Clean premises only 12 hours after treatment to allow the chemicals to dry and leave residual effect.\n5. If necessary excess chemicals may be mopped with a dry cloth or paper towels. These should be disposed off.\n6. All food utensils should be washed before re-using.\n7. Pets and birds to be returned to the premises minimum 3-4 hours after the Treatment\n8. If you have any queries, please ask our technicians, they are trained to help you.' },
    { type: 'signoff' }
  ]
};
const STYPES = [['bar', 'Heading bar (navy)'], ['sub', 'Sub-heading + text'], ['text', 'Text only'], ['photos', 'Photos grid'], ['break', '— Page break —'], ['signoff', 'Prepared / Approved signatures']];

/* ---------------- styles ---------------- */
const css = document.createElement('style'); css.id = 'inspCss';
css.textContent = `
.ip-pages{display:flex;flex-direction:column;gap:14px;align-items:center}
.ip-pg{width:210mm;min-height:297mm;background:#fff;box-shadow:0 2px 12px rgba(0,0,0,.12);padding:9mm;box-sizing:border-box;position:relative;display:flex;flex-direction:column;font-family:Calibri,Carlito,Arial,sans-serif;color:#111;font-size:11.5pt;page-break-after:always}
.ip-pg .in{border:1px solid #333;flex:1;display:flex;flex-direction:column;padding:9mm 10mm 0}
.ip-pg .body{flex:1}
.ip-pg .ft{display:flex;justify-content:space-between;align-items:flex-end;padding:4mm 0 3mm}
.ip-pg .ft img{width:20mm;height:20mm;object-fit:contain}.ip-pg .ft .pn{font-size:9pt;margin-top:1mm}
.ip-cv{border:2px solid #333;padding:2mm;margin-bottom:6mm}.ip-cv div{color:#fff;text-align:center;font-weight:700;font-size:23pt;line-height:1.08;padding:4mm 4mm 7mm;font-family:'Century Gothic',Futura,Arial,sans-serif}
.ip-cvimg{width:100%;height:120mm;object-fit:cover;display:block;background:#eef2ef}
.ip-sub{font-weight:700;font-size:15pt;margin-top:7mm;line-height:1.45;font-family:'Century Gothic',Futura,Arial,sans-serif}
.ip-info{width:100%;border-collapse:collapse;font-size:10pt;font-weight:700;margin-bottom:6mm}.ip-info td{border:1px solid #333;padding:1.4mm 2mm;vertical-align:top;width:50%}.ip-info td span{display:block;margin-bottom:3mm}
.ip-bar{color:#fff;font-weight:700;font-size:13pt;padding:2.4mm 4mm;margin:2mm 0 4mm}
.ip-h{font-weight:700;margin:4mm 0 2mm}.ip-t{white-space:pre-line;line-height:1.7;padding-left:5mm;margin-bottom:2mm}
.ip-ph{width:100%;border-collapse:collapse;table-layout:fixed}.ip-ph td{border:1px solid #333;padding:1.5mm;text-align:center;vertical-align:middle}
.ip-ph .cap{text-align:left;font-size:10pt;padding:1mm 2mm}.ip-ph .cap span{display:block;padding:.6mm 1.5mm}
.ip-ph img{max-width:100%;height:80mm;object-fit:contain}
.ip-sg{font-size:11pt;line-height:2.2}.ip-sg b{display:block;margin-top:8mm}.ip-sg table td{padding-right:12mm;vertical-align:middle}.ip-sg img{height:13mm;vertical-align:middle}
.ip-ed{display:grid;grid-template-columns:minmax(440px,1fr) minmax(380px,1fr);gap:16px;align-items:start}
.ip-pv{position:sticky;top:10px;background:#e3e7e4;border-radius:10px;padding:12px;max-height:calc(100vh - 110px);overflow:auto}
.ip-sec{border:1px solid var(--line);border-radius:8px;padding:10px;margin-bottom:8px;background:#fff}
.ip-sec .h{display:flex;gap:6px;align-items:center;margin-bottom:6px}
.ip-phs{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:10px}
.ip-phs .p{border:1px solid var(--line);border-radius:8px;overflow:hidden;background:#fff}.ip-phs img{width:100%;height:100px;object-fit:cover;display:block;background:#eee}
.ip-phs .p input{border:0;border-top:1px solid var(--line);width:100%;font-size:11px;padding:5px;box-sizing:border-box}
.ip-phs .p .a{display:flex;justify-content:space-between;padding:2px 4px;font-size:12px}.ip-phs .p .a button{border:0;background:none;cursor:pointer;padding:2px 4px}
.ip-upl{border:2px dashed var(--line);border-radius:8px;padding:14px;text-align:center;cursor:pointer;color:var(--mut);background:#fafcfb}.ip-upl:hover{border-color:var(--g);color:var(--g)}
.ip-logo{display:flex;gap:10px;align-items:center}.ip-logo img{width:56px;height:56px;object-fit:contain;border:1px solid var(--line);border-radius:6px;background:#fff}
.ip-st{font-size:11px;font-weight:700;padding:2px 9px;border-radius:9px;background:#eef2ef}.ip-st.Final{background:#eff0f0;color:#5f666d}.ip-st.Sent{background:#fff3dc;color:#a76800}.ip-st.Approved{background:#e3f5e9;color:#1d6b3a}
@media (max-width:1100px){.ip-ed{grid-template-columns:1fr}.ip-pv{position:static;max-height:none}}
@media print{.ip-pg{box-shadow:none;margin:0}}
`;
document.head.appendChild(css);

/* ---------------- nav ---------------- */
const cl = $('#nav a[data-v="clients"]');
if (cl) cl.insertAdjacentHTML('afterend', '<a data-v="insp">🔍 <span>Inspection Reports</span></a>');
new MutationObserver(() => { if (['insp', 'inspedit', 'insptpl'].includes(X.view)) $$('#nav a').forEach(a => a.classList.toggle('on', a.dataset.v === 'insp')); }).observe($('#main'), { childList: true });

/* ---------------- helpers ---------------- */
const clientRec = (r) => S().clients.find(c => (r.client?.clientId && c.id === r.client.clientId) || key(c.name) === key(r.client?.name));
function nextNo(c) { const y = new Date().getFullYear(), k = 'INS_' + c.id + '_' + y, ct = S().counters; ct[k] = (ct[k] || 0) + 1; return `${c.prefix || c.initials || 'IR'}-INS-${y}-${String(ct[k]).padStart(4, '0')}`; }
function vars(r) {
  const c = co(r.companyId), d = r.periodFrom || today();
  const staff = (r.staff || []).filter(s => s.name).map((s, i) => `• ${String(i + 1).padStart(2, '0')} ${s.name}${s.role ? ' (' + s.role + ')' : ''}`).join('\n');
  return { company: c.name, client: r.client?.name || r.accountName || '', account: r.accountName || '', site: r.site || '', month: MONTHS[+d.slice(5, 7) - 1], year: d.slice(0, 4), period: dmy(r.periodFrom) + ' to ' + dmy(r.periodTo), service: r.serviceType || '', staff };
}
const fill = (t, v) => String(t || '').replace(/\{(\w+)\}/g, (m, k) => v[k] !== undefined ? v[k] : m);
const mdB = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
function monthRange(d) { const y = +d.slice(0, 4), m = +d.slice(5, 7) - 1; const last = new Date(y, m + 1, 0).getDate(); return [`${y}-${String(m + 1).padStart(2, '0')}-01`, `${y}-${String(m + 1).padStart(2, '0')}-${String(last).padStart(2, '0')}`]; }
function lengthOfService(cl) { if (!cl || !cl.serviceSince) return ''; const a = new Date(cl.serviceSince), b = new Date(); let m = (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth(); if (m < 0) m = 0; return `${Math.floor(m / 12)} Years & ${m % 12} Months`; }

/* ---------------- create ---------------- */
function newReport(opts) {
  opts = opts || {};
  const tpl = P().tpls.find(t => t.id === opts.tplId) || P().tpls[0];
  const c = co(opts.companyId || (S().companies.find(x => x.id === 'alarfa') || S().companies[0]).id);
  const clr = opts.clientId ? S().clients.find(x => x.id === opts.clientId) : null;
  const [a, b] = monthRange(opts.month || today());
  const mgr = S().team.find(m => /manager/i.test(m.role || '') && (!m.companies || !m.companies.length || m.companies.includes(c.id)));
  const r = {
    id: uid(), no: nextNo(c), companyId: c.id, tplId: tpl.id, status: 'Draft', date: today(), createdAt: Date.now(), updatedAt: Date.now(),
    client: clr ? { clientId: clr.id, name: clr.name, contact: clr.contact || '', phone: clr.phone || '', email: clr.email || '', cc: clr.cc || '' } : { name: '' },
    accountName: clr ? clr.name : '', site: clr ? (clr.site || (clr.sameShip === false ? (clr.shipTo || '').split('\n')[0] : '')) : '',
    serviceType: tpl.serviceType, reportTitle: tpl.reportTitle, infoService: tpl.infoService, periodFrom: a, periodTo: b,
    providerName: c.name, managerName: (mgr || {}).name || '', providerContact: [c.phone && c.phone.split('/')[0].trim(), c.email && '(' + c.email + ')'].filter(Boolean).join(' '), lengthOfService: lengthOfService(clr),
    coverColor: tpl.coverColor, barColor: tpl.barColor, captionColor: tpl.captionColor, defaultCaption: tpl.defaultCaption,
    coverId: '', clientLogoId: clr && clr.logoId || '', photos: [], staff: [], sections: clone(tpl.sections),
    prepared: { name: (mgr || {}).name || '', position: tpl.prepPosition, date: today(), signId: '' },
    approval: { label: tpl.approvalLabel, name: '', position: '', date: '', signId: '' }, sentLog: []
  };
  if (clr && clr.reportCoverId) r.coverId = clr.reportCoverId;
  P().reports.push(r); X.save(true); X.go('inspedit', r.id);
}
function newPicker(clientId) {
  const C = S().clients.filter(c => !c.inactive).sort((a, b) => a.name.localeCompare(b.name));
  openModal(`<h2>New inspection report</h2><p class="s">Pick the client and month — the report is filled from the template and the client's last report.</p>
  <div class="grid g2"><label class="f">Client<select class="i" id="nrC"><option value="">— choose client —</option>${C.map(c => `<option value="${c.id}" ${c.id === clientId ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
  <label class="f">Report month<input class="i" type="month" id="nrM" value="${today().slice(0, 7)}"></label>
  <label class="f">Company (submitted by)<select class="i" id="nrCo">${S().companies.map(c => `<option value="${c.id}" ${c.id === 'alarfa' ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
  <label class="f">Template<select class="i" id="nrT">${P().tpls.map(t => `<option value="${t.id}">${esc(t.name)}</option>`).join('')}</select></label></div>
  <p class="hint" id="nrHint"></p>
  <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:14px"><button class="btn ghost" onclick="QP.closeModal()">Cancel</button><button class="btn pri" id="nrOk">Create report</button></div>`);
  const hint = () => { const last = latestFor($('#nrC').value); $('#nrHint').innerHTML = last ? `✓ Will copy staff, site, logos, sections and sign-off from <b>${esc(last.no)}</b> (${dmy(last.periodFrom)}) — photos start empty.` : ''; };
  $('#nrC').onchange = hint; hint();
  $('#nrOk').onclick = () => {
    const cid = $('#nrC').value; if (!cid) return alert('Choose the client.');
    const last = latestFor(cid), m = $('#nrM').value + '-01';
    closeModal();
    if (last) return nextFrom(last, m, $('#nrCo').value);
    newReport({ clientId: cid, month: m, companyId: $('#nrCo').value, tplId: $('#nrT').value });
  };
}
const latestFor = (clientId) => P().reports.filter(r => r.client?.clientId === clientId).sort((a, b) => (a.periodFrom < b.periodFrom ? 1 : -1))[0];
function nextFrom(src, monthDate, companyId, silent) {
  const r = clone(src), c = co(companyId || src.companyId);
  const m = monthDate || addDays(src.periodTo || today(), 1);
  const [a, b] = monthRange(m);
  Object.assign(r, { id: uid(), no: nextNo(c), companyId: c.id, status: 'Draft', date: today(), periodFrom: a, periodTo: b, photos: [], sentLog: [], createdAt: Date.now(), updatedAt: Date.now() });
  r.prepared = Object.assign({}, r.prepared, { date: today() }); r.approval = Object.assign({}, r.approval, { name: '', position: '', date: '', signId: '' });
  const cr = clientRec(r); if (cr) r.lengthOfService = lengthOfService(cr) || r.lengthOfService;
  P().reports.push(r); X.save(true); if (!silent) X.go('inspedit', r.id); return r;
}
function bulk() {
  const by = {}; P().reports.forEach(r => { const k = r.client?.clientId || key(r.client?.name); if (!by[k] || by[k].periodFrom < r.periodFrom) by[k] = r; });
  const L = Object.values(by).sort((a, b) => (a.client?.name || '').localeCompare(b.client?.name || ''));
  const nm = today().slice(0, 7);
  openModal(`<h2>Create this month's reports</h2><p class="s">Makes a new draft for each ticked client from their last report — same site, staff, logos, text and sign-off; new period; photos empty.</p>
  <label class="f" style="max-width:220px">Report month<input class="i" type="month" id="bkM" value="${nm}"></label>
  ${L.length ? `<div style="max-height:46vh;overflow:auto;margin-top:10px">${L.map(r => { const has = P().reports.some(x => (x.client?.clientId || key(x.client?.name)) === (r.client?.clientId || key(r.client?.name)) && x.periodFrom.slice(0, 7) === nm); return `<label style="display:flex;gap:10px;align-items:center;padding:8px;border-bottom:1px solid #eef2ef"><input type="checkbox" class="bkC" value="${r.id}" ${has ? '' : 'checked'}><span style="flex:1"><b>${esc(r.client?.name || '—')}</b>${r.site ? ' – ' + esc(r.site) : ''}<br><small class="muted">last: ${esc(r.no)} • ${dmy(r.periodFrom)}</small></span>${has ? '<span class="ip-st">already has this month</span>' : ''}</label>`; }).join('')}</div>` : '<p class="muted">No reports yet — create the first report for each client with “New report”.</p>'}
  <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:14px"><button class="btn ghost" onclick="QP.closeModal()">Cancel</button>${L.length ? '<button class="btn pri" id="bkOk">Create drafts</button>' : ''}</div>`);
  if ($('#bkOk')) $('#bkOk').onclick = () => {
    const ids = $$('.bkC').filter(x => x.checked).map(x => x.value); if (!ids.length) return alert('Tick at least one client.');
    ids.forEach(id => nextFrom(P().reports.find(r => r.id === id), $('#bkM').value + '-01', null, true));
    closeModal(); toast(ids.length + ' draft report(s) created — add this month\'s photos'); fq.status = 'Draft'; X.go('insp');
  };
}

/* ---------------- HTML rendering (preview + print) ---------------- */
function pagesHTML(r) {
  const c = co(r.companyId), v = vars(r), compLogo = X.logoOf(c), cliLogo = MEDIA[r.clientLogoId] || '';
  let n = 0;
  const page = (inner) => `<div class="ip-pg"><div class="in"><div class="body">${inner}</div><div class="ft"><div>${compLogo ? `<img src="${compLogo}">` : ''}<div class="pn">${++n}</div></div>${cliLogo ? `<img src="${cliLogo}">` : '<span></span>'}</div></div></div>`;
  const out = [];
  // cover
  out.push(page(`<div class="ip-cv"><div style="background:${r.coverColor}">${esc(r.accountName)}${r.site ? '– ' + esc(r.site) : ''}<br>${esc(r.serviceType)}<br><span style="font-size:22pt;display:inline-block;margin-top:3mm">${esc(r.reportTitle)}</span></div></div>
    ${r.coverId && MEDIA[r.coverId] ? `<img class="ip-cvimg" src="${MEDIA[r.coverId]}">` : '<div class="ip-cvimg" style="display:flex;align-items:center;justify-content:center;color:#99a">Cover photo</div>'}
    <div class="ip-sub">Submitted By,<br>${esc(c.name).toUpperCase().replace(' & TANKS CLEANING SERVICES', ' & Tanks Cleaning Services')}</div>`));
  // body flow
  let cur = `<table class="ip-info"><tr><td><span>Account Name</span>${esc(r.accountName)}</td><td><span>Report Period(dd/mm/yy---dd/mm/yy)</span>${esc(v.period)}</td></tr>
    <tr><td><span>Service Provider Name</span>${esc(r.providerName)}</td><td><span>Supplier's Account Manager's Name</span>${esc(r.managerName)}</td></tr>
    <tr><td><span>Type of Service</span>${esc(r.infoService)}</td><td><span>Supplier's phone Number /Email Address</span>${esc(r.providerContact)}</td></tr>
    <tr><td colspan="2"><span style="margin-bottom:0">Length of Service to Date (Pls specify in Year &amp; Months –E.g. 5 Years &amp; 0 Months)</span>${esc(r.lengthOfService)}</td></tr></table>`;
  const flush = () => { if (cur.trim()) out.push(page(cur)); cur = ''; };
  (r.sections || []).forEach(s => {
    if (s.type === 'break') return flush();
    if (s.newPage) flush();
    if (s.type === 'bar') cur += `<div class="ip-bar" style="background:${r.barColor}">${esc(fill(s.title, v))}</div>${s.text ? `<div class="ip-t">${mdB(fill(s.text, v))}</div>` : ''}`;
    else if (s.type === 'sub') cur += `${s.title ? `<div class="ip-h">${esc(fill(s.title, v))}</div>` : ''}<div class="ip-t">${mdB(fill(s.text, v))}</div>`;
    else if (s.type === 'text') cur += `<div class="ip-t" style="padding-left:0">${mdB(fill(s.text, v))}</div>`;
    else if (s.type === 'photos') {
      flush();
      const ph = r.photos || [];
      if (!ph.length) { out.push(page(`<div class="ip-bar" style="background:${r.barColor}">${esc(fill(s.title, v))}</div><p style="color:#999;text-align:center;margin-top:30mm">No photos added yet</p>`)); return; }
      for (let i = 0; i < ph.length; i += 4) {
        const grp = ph.slice(i, i + 4), rows = [];
        for (let k = 0; k < grp.length; k += 2) rows.push(grp.slice(k, k + 2));
        out.push(page(`${i === 0 ? `<div class="ip-bar" style="background:${r.barColor}">${esc(fill(s.title, v))}</div>` : '<div style="height:6mm"></div>'}<table class="ip-ph">${rows.map(rw => `<tr>${rw.map(p => `<td class="cap"><span style="background:${r.captionColor}">${esc(p.caption || r.defaultCaption)}</span></td>`).join('')}${rw.length < 2 ? '<td class="cap"></td>' : ''}</tr><tr>${rw.map(p => `<td>${MEDIA[p.id] ? `<img src="${MEDIA[p.id]}">` : '…'}</td>`).join('')}${rw.length < 2 ? '<td></td>' : ''}</tr>`).join('')}</table>`));
      }
    }
    else if (s.type === 'signoff') {
      flush();
      const sg = (id) => id && MEDIA[id] ? `<img src="${MEDIA[id]}">` : '';
      const pr = r.prepared || {}, ap = r.approval || {};
      out.push(page(`<div class="ip-sg"><b>Prepared and submitted by:</b><table><tr><td>Name:</td><td>${esc(pr.name)}</td></tr><tr><td>Position:</td><td>${esc(pr.position)}</td></tr><tr><td>Date:</td><td>${pr.date ? esc(pr.date.split('-').reverse().join('/')) : ''}</td></tr><tr><td>Signature:</td><td>${sg(pr.signId)}</td></tr></table>
        <b style="margin-top:22mm">${esc(fill(ap.label, v))}</b><table><tr><td>Name:</td><td>${esc(ap.name)}</td></tr><tr><td>Position:</td><td>${esc(ap.position)}</td></tr><tr><td>Date:</td><td>${ap.date ? esc(ap.date.split('-').reverse().join('/')) : ''}</td></tr><tr><td>Signature:</td><td>${sg(ap.signId)}</td></tr></table></div>`));
    }
  });
  flush();
  return out.join('');
}
const mediaIds = (r) => [r.coverId, r.clientLogoId, r.prepared?.signId, r.approval?.signId, ...(r.photos || []).map(p => p.id)];

/* ---------------- PDF ---------------- */
async function buildPDF(r) {
  await preload(mediaIds(r));
  const c = co(r.companyId), v = vars(r);
  const { jsPDF } = window.jspdf; const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const W = 210, H = 297, BX = 10, BY = 10, BW = 190, BH = 277, L = 22, R = 188, TOP = 22, BOT = 252;
  const hex = X.hex2rgb, cover = hex(r.coverColor || '#70ad47'), bar = hex(r.barColor || '#006938'), cap = hex(r.captionColor || '#c6e0b4');
  const clean = (s) => String(s ?? '').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/•/g, '•').replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF•]/g, '');
  const compLogo = await raster(X.logoOf(c)), cliLogo = await raster(MEDIA[r.clientLogoId] || '');
  const fmtOf = (d) => /^data:image\/jpe?g/.test(d) ? 'JPEG' : 'PNG';
  const putImg = async (d, x, y, w, h, center) => { if (!d) return; try { const s = await imgSize(d); const k = Math.min(w / s.w, h / s.h); const iw = s.w * k, ih = s.h * k; doc.addImage(d, fmtOf(d), center ? x + (w - iw) / 2 : x, center ? y + (h - ih) / 2 : y, iw, ih); } catch (e) { } };
  let page = 0, y = TOP;
  const frame = async () => { page++; doc.setDrawColor(40); doc.setLineWidth(.3); doc.rect(BX, BY, BW, BH); await putImg(compLogo, 20, 258, 20, 20, true); await putImg(cliLogo, 170, 258, 20, 20, true); doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(30); doc.text(String(page), 20, 283); };
  const newPage = async () => { doc.addPage(); await frame(); y = TOP; };
  const ensure = async (h) => { if (y + h > BOT) await newPage(); };
  // text with **bold** segments, wrapped
  const rich = async (text, x, width, size = 11, lh = 6.2) => {
    doc.setFontSize(size);
    for (const raw of String(text).split('\n')) {
      const line = clean(raw);
      if (!line.trim()) { y += lh * .6; continue; }
      const m = line.match(/^(\s*(?:\d+\.|•|-)\s+)(.*)$/), pre = m ? m[1] : '', body = m ? m[2] : line;
      doc.setFont('helvetica', 'normal'); const pw = pre ? doc.getTextWidth(pre + ' ') : 0;
      // split into words keeping bold markers
      const parts = body.split(/(\*\*.+?\*\*)/).filter(Boolean).flatMap(seg => { const b = /^\*\*.+\*\*$/.test(seg); return seg.replace(/^\*\*|\*\*$/g, '').split(/(\s+)/).filter(w => w !== '').map(w => ({ w, b })); });
      let lines = [[]], cx = 0;
      parts.forEach(p => { doc.setFont('helvetica', p.b ? 'bold' : 'normal'); const ww = doc.getTextWidth(p.w); if (cx + ww > width - pw && cx > 0 && p.w.trim()) { lines.push([]); cx = 0; if (!p.w.trim()) return; } lines[lines.length - 1].push(p); cx += ww; });
      for (let li = 0; li < lines.length; li++) {
        await ensure(lh);
        let xx = x + pw; if (li === 0 && pre) { doc.setFont('helvetica', 'normal'); doc.text(pre.trim(), x, y); }
        for (const p of lines[li]) { doc.setFont('helvetica', p.b ? 'bold' : 'normal'); if (li > 0 && xx === x + pw && !p.w.trim()) continue; doc.text(p.w, xx, y); xx += doc.getTextWidth(p.w); }
        y += lh;
      }
    }
  };
  // ---- cover
  await frame();
  doc.setDrawColor(30); doc.setLineWidth(.6); doc.rect(L - 2, 16, R - L + 4, 50); doc.setFillColor(...cover); doc.rect(L, 18, R - L, 46, 'F');
  doc.setTextColor(255); doc.setFont('helvetica', 'bold');
  const t1 = clean(r.accountName + (r.site ? '- ' + r.site : ''));
  let fs = 22; doc.setFontSize(fs); while (fs > 14 && doc.getTextWidth(t1) > R - L - 8) { fs -= .5; doc.setFontSize(fs); }
  doc.text(t1, W / 2, 30, { align: 'center' }); doc.setFontSize(21); doc.text(clean(r.serviceType), W / 2, 40, { align: 'center' }); doc.setFontSize(21); doc.text(clean(r.reportTitle), W / 2, 55, { align: 'center' });
  if (r.coverId && MEDIA[r.coverId]) { try { const s = await imgSize(MEDIA[r.coverId]); const bw = R - L + 4, bh = 115, k = Math.max(bw / s.w, bh / s.h); // cover-crop via clip
    doc.saveGraphicsState && doc.saveGraphicsState(); doc.rect(L - 2, 72, bw, bh, null); doc.clip && doc.clip(); doc.discardPath && doc.discardPath();
    doc.addImage(MEDIA[r.coverId], fmtOf(MEDIA[r.coverId]), L - 2 + (bw - s.w * k) / 2, 72 + (bh - s.h * k) / 2, s.w * k, s.h * k); doc.restoreGraphicsState && doc.restoreGraphicsState(); } catch (e) { } }
  doc.setTextColor(20); doc.setFont('helvetica', 'bold'); doc.setFontSize(16); doc.text('Submitted By,', L, 202);
  doc.text(doc.splitTextToSize(clean(c.name.toUpperCase().replace(' & TANKS CLEANING SERVICES', ' & Tanks Cleaning Services')), R - L), L, 212);
  // ---- info table + sections
  await newPage();
  doc.autoTable({ startY: y - 4, margin: { left: L - 2, right: W - R - 2 }, theme: 'grid', styles: { fontSize: 9.5, fontStyle: 'bold', textColor: 15, lineColor: [40, 40, 40], lineWidth: .25, cellPadding: { top: 1.2, bottom: 1.2, left: 1.6, right: 1.6 } },
    body: [[`Account Name\n\n${clean(r.accountName)}`, `Report Period(dd/mm/yy---dd/mm/yy)\n\n${clean(v.period)}`], [`Service Provider Name\n\n${clean(r.providerName)}`, `Supplier's Account Manager's Name\n\n${clean(r.managerName)}`], [`Type of Service\n\n${clean(r.infoService)}`, `Supplier's phone Number /Email Address\n\n${clean(r.providerContact)}`], [{ content: `Length of Service to Date (Pls specify in Year & Months -E.g. 5 Years & 0 Months)\n${clean(r.lengthOfService)}`, colSpan: 2 }]],
    columnStyles: { 0: { cellWidth: (R - L + 4) * .58 } } });
  y = doc.lastAutoTable.finalY + 9;
  const barH = async (title) => { await ensure(16); doc.setFillColor(...bar); doc.rect(L - 2, y - 5.5, R - L + 2, 10, 'F'); doc.setTextColor(255); doc.setFont('helvetica', 'bold'); doc.setFontSize(12.5); doc.text(clean(title), L + 2, y + 1.2); doc.setTextColor(20); y += 12; };
  for (const s of (r.sections || [])) {
    if (s.type === 'break') { await newPage(); continue; }
    if (s.newPage && y > TOP + 2) await newPage();
    if (s.type === 'bar') { await barH(fill(s.title, v)); if (s.text) await rich(fill(s.text, v), L + 2, R - L - 2); }
    else if (s.type === 'sub') { if (s.title) { await ensure(14); doc.setFont('helvetica', 'bold'); doc.setFontSize(11); doc.text(clean(fill(s.title, v)), L, y); y += 7.5; } await rich(fill(s.text, v), L + 4, R - L - 4); y += 3; }
    else if (s.type === 'text') { await rich(fill(s.text, v), L, R - L); y += 3; }
    else if (s.type === 'photos') {
      if (y > TOP + 2) await newPage();
      await barH(fill(s.title, v));
      const ph = r.photos || [], cw = (R - L + 2) / 2, capH = 8, imgH = 98;
      if (!ph.length) { doc.setFont('helvetica', 'italic'); doc.setFontSize(10); doc.setTextColor(150); doc.text('No photos added', W / 2, y + 20, { align: 'center' }); doc.setTextColor(20); y += 30; continue; }
      for (let i = 0; i < ph.length; i += 2) {
        if (y + capH + imgH > BOT + 2) { await newPage(); y = TOP + 4; }
        for (let k = 0; k < 2; k++) {
          const p = ph[i + k], x = L - 1 + k * cw;
          doc.setDrawColor(40); doc.setLineWidth(.25); doc.rect(x, y - 4, cw, capH); doc.rect(x, y - 4 + capH, cw, imgH);
          if (!p) continue;
          doc.setFillColor(...cap); const ct = clean(p.caption || r.defaultCaption); doc.setFont('helvetica', 'normal'); doc.setFontSize(9.4); const tw = Math.min(cw - 4, doc.getTextWidth(ct) + 3);
          doc.rect(x + 1.5, y - 2.6, tw, 5.2, 'F'); doc.setTextColor(20); doc.text(doc.splitTextToSize(ct, cw - 5)[0], x + 3, y + 1.1);
          await putImg(MEDIA[p.id], x + 3, y - 4 + capH + 3, cw - 6, imgH - 6, true);
        }
        y += capH + imgH;
      }
      y += 6;
    }
    else if (s.type === 'signoff') {
      await newPage(); y += 14;
      const pr = r.prepared || {}, ap = r.approval || {};
      const block = async (title, o) => { doc.setFont('helvetica', 'bold'); doc.setFontSize(11); doc.setTextColor(20); doc.text(clean(title), L, y); y += 9; doc.setFont('helvetica', 'normal');
        for (const [k, val] of [['Name:', o.name], ['Position:', o.position], ['Date:', o.date ? o.date.split('-').reverse().join('/') : '']]) { doc.text(k, L, y); doc.text(clean(val || ''), L + 30, y); y += 9; }
        doc.text('Signature:', L, y); if (o.signId && MEDIA[o.signId]) await putImg(MEDIA[o.signId], L + 30, y - 8, 45, 13); y += 9; };
      await block('Prepared and submitted by:', pr); y += 26; await block(fill(ap.label, v), ap);
    }
  }
  return doc;
}
const fileName = (r) => (r.accountName + ' ' + (r.site || '') + ' ' + r.reportTitle + ' ' + MONTHS[+r.periodFrom.slice(5, 7) - 1] + '-' + r.periodFrom.slice(0, 4)).replace(/[^\w\- ]+/g, ' ').replace(/\s+/g, ' ').trim() + '.pdf';
async function pdf(id) { const r = P().reports.find(x => x.id === id); toast('Building PDF…'); const d = await buildPDF(r); d.save(fileName(r)); }
async function print(id) {
  const r = P().reports.find(x => x.id === id); await preload(mediaIds(r));
  const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'; document.body.appendChild(f);
  const d = f.contentWindow.document; d.open(); d.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(r.no)}</title><style>${$('#inspCss').textContent}@page{size:A4;margin:0}body{margin:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}.ip-pg{margin:0;box-shadow:none;height:297mm}</style></head><body>${pagesHTML(r)}</body></html>`); d.close();
  setTimeout(() => { f.contentWindow.focus(); f.contentWindow.print(); setTimeout(() => f.remove(), 2000); }, 700);
}
async function send(id) {
  const r = P().reports.find(x => x.id === id), c = co(r.companyId), cr = clientRec(r) || {};
  await pdf(id);
  const msg = `Dear ${r.client?.contact || cr.contact || 'Sir/Madam'},\n\nPlease find attached the ${r.serviceType} ${r.reportTitle} for ${r.accountName}${r.site ? ' – ' + r.site : ''} for the period ${vars(r).period}.\n\nKindly review and sign the approval section.\n\nRegards,\n${r.prepared?.name || ''}\n${r.prepared?.position || ''}\n${c.name}\n${c.phone || ''}`;
  const wa = X.waNumber(r.client?.phone || cr.phone || '');
  openModal(`<h2>Send report to client</h2><p class="s">The PDF has been downloaded — attach it in WhatsApp or email. The send is recorded in the client's history.</p>
  <textarea class="i" id="ipMsg" rows="10">${esc(msg)}</textarea>
  <div style="display:flex;gap:10px;margin-top:12px;flex-wrap:wrap"><a class="btn pri" target="_blank" id="ipWa">🟢 WhatsApp${wa ? ' (' + esc(r.client?.phone || cr.phone) + ')' : ''}</a><a class="btn" id="ipMail">✉️ Email${cr.email ? ' (' + esc(cr.email) + ')' : ''}</a><span style="flex:1"></span><button class="btn ghost" onclick="QP.closeModal()">Close</button></div>`);
  const upd = () => { const m = $('#ipMsg').value; $('#ipWa').href = 'https://wa.me/' + (wa || '') + '?text=' + encodeURIComponent(m); $('#ipMail').href = `mailto:${cr.email || ''}?${cr.cc ? 'cc=' + encodeURIComponent(cr.cc) + '&' : ''}subject=${encodeURIComponent(r.serviceType + ' ' + r.reportTitle + ' – ' + r.accountName + ' – ' + MONTHS[+r.periodFrom.slice(5, 7) - 1] + ' ' + r.periodFrom.slice(0, 4))}&body=${encodeURIComponent(m)}`; };
  $('#ipMsg').oninput = upd; upd();
  const mark = (via) => { r.sentLog = r.sentLog || []; r.sentLog.unshift({ at: Date.now(), via }); if (r.status === 'Draft' || r.status === 'Final') r.status = 'Sent'; r.updatedAt = Date.now(); X.save(true); };
  $('#ipWa').addEventListener('click', () => mark('WhatsApp')); $('#ipMail').addEventListener('click', () => mark('Email'));
}

/* ---------------- list ---------------- */
let fq = { q: '', client: '', status: '', company: '' };
function vList(arg) {
  if (arg && arg.client !== undefined) fq.client = arg.client;
  const L0 = P().reports;
  $('#main').innerHTML = `<div class="top"><h1>🔍 Inspection Reports</h1><button class="btn" onclick="INSP.tpls()">📝 Report templates</button><button class="btn" onclick="INSP.bulk()">📅 Create this month's reports</button><button class="btn pri" onclick="INSP.new()">➕ New report</button></div>
  <div class="wrap"><div class="stats"><div class="stat"><span>Reports</span><b>${L0.length}</b></div><div class="stat"><span>This month</span><b>${L0.filter(r => r.periodFrom.slice(0, 7) === today().slice(0, 7)).length}</b></div><div class="stat"><span>Drafts</span><b>${L0.filter(r => r.status === 'Draft').length}</b></div><div class="stat"><span>Sent / approved</span><b>${L0.filter(r => ['Sent', 'Approved'].includes(r.status)).length}</b></div></div>
  <div class="filters" style="display:flex;gap:10px;margin:14px 0;flex-wrap:wrap"><input class="i" id="ipQ" placeholder="🔍 Search report #, client, site…" style="flex:1;min-width:200px" value="${esc(fq.q)}">
    <select class="i" id="ipC" style="width:auto"><option value="">All clients</option>${[...new Map(L0.map(r => [r.client?.clientId || r.client?.name, r.client?.name])).entries()].map(([k, n]) => `<option value="${esc(k)}">${esc(n || '—')}</option>`).join('')}</select>
    <select class="i" id="ipS" style="width:auto"><option value="">All statuses</option>${['Draft', 'Final', 'Sent', 'Approved'].map(s => `<option>${s}</option>`).join('')}</select></div><div id="ipL"></div></div>`;
  $('#ipC').value = fq.client; $('#ipS').value = fq.status;
  const draw = () => {
    fq.q = $('#ipQ').value; fq.client = $('#ipC').value; fq.status = $('#ipS').value; const f = key(fq.q);
    const L = L0.filter(r => (!fq.client || (r.client?.clientId || r.client?.name) === fq.client) && (!fq.status || r.status === fq.status) && (!f || [r.no, r.accountName, r.site, r.client?.name, r.serviceType].join(' ').toLowerCase().includes(f))).sort((a, b) => (a.periodFrom < b.periodFrom ? 1 : a.periodFrom > b.periodFrom ? -1 : b.createdAt - a.createdAt));
    $('#ipL').innerHTML = L.length ? `<table class="list"><thead><tr><th>Report #</th><th>Period</th><th>Client / account</th><th>Site</th><th>Service</th><th>Photos</th><th>Status</th><th>Sent</th><th></th></tr></thead><tbody>${L.map(r => `<tr>
      <td><a href="#" onclick="INSP.edit('${r.id}');return false" style="color:var(--g);font-weight:600">${esc(r.no)}</a><div style="font-size:11px;color:var(--mut)">${esc(co(r.companyId).name)}</div></td><td>${MONTHS[+r.periodFrom.slice(5, 7) - 1]} ${r.periodFrom.slice(0, 4)}</td>
      <td>${clientRec(r) ? `<a href="#" onclick="CL.edit('${clientRec(r).id}');return false" style="color:var(--ink)">${esc(r.client?.name || r.accountName)}</a>` : esc(r.client?.name || r.accountName || '—')}</td><td>${esc(r.site || '')}</td><td>${esc(r.serviceType)} – ${esc(r.reportTitle)}</td><td>${(r.photos || []).length}</td>
      <td><span class="ip-st ${r.status}">${r.status}</span></td><td style="font-size:12px">${r.sentLog && r.sentLog[0] ? fdate(new Date(r.sentLog[0].at).toISOString().slice(0, 10)) + ' • ' + esc(r.sentLog[0].via) : '—'}</td>
      <td style="white-space:nowrap"><button class="btn sm" onclick="INSP.edit('${r.id}')">✏️ Edit</button> <button class="btn sm" onclick="INSP.pdf('${r.id}')">📄 PDF</button> <button class="btn sm" onclick="INSP.send('${r.id}')">🟢 Send</button> <button class="btn sm" title="Next month's report from this one" onclick="INSP.next('${r.id}')">⏭</button></td></tr>`).join('')}</tbody></table>`
      : `<div class="card empty"><div style="font-size:42px">🔍</div><p>${L0.length ? 'No reports match this filter.' : 'Create monthly inspection / service reports for your clients — cover photo, executive summary, activities, staff, photos, recommendations and sign-off — then send the PDF to the client.'}</p><button class="btn pri" onclick="INSP.new()">➕ New report</button></div>`;
  };
  ['#ipQ', '#ipC', '#ipS'].forEach(s => $(s).addEventListener('input', draw)); draw();
}

/* ---------------- editor (report or template) ---------------- */
let cur = null, isTpl = false;
async function vEdit(id, tplMode) {
  isTpl = !!tplMode;
  cur = isTpl ? P().tpls.find(t => t.id === id) : P().reports.find(r => r.id === id);
  if (!cur) return X.go('insp');
  if (!isTpl) await preload(mediaIds(cur));
  render();
}
function F(label, path, o = {}) {
  const val = path.split('.').reduce((a, k) => (a || {})[k], cur) ?? '';
  return `<label class="f" ${o.span ? `style="grid-column:span ${o.span}"` : ''}>${label}${o.ta ? `<textarea class="i" data-ip="${path}" rows="${o.rows || 3}" placeholder="${esc(o.ph || '')}">${esc(val)}</textarea>` : o.sel ? `<select class="i" data-ip="${path}">${o.sel.map(([a, b]) => `<option value="${esc(a)}" ${String(val) === String(a) ? 'selected' : ''}>${esc(b)}</option>`).join('')}</select>` : `<input class="i" data-ip="${path}" value="${esc(val)}" ${o.type ? `type="${o.type}"` : ''} ${o.list ? `list="${o.list}"` : ''} placeholder="${esc(o.ph || '')}">`}</label>`;
}
function render() {
  const r = cur;
  const secs = (r.sections || []).map((s, i) => `<div class="ip-sec"><div class="h"><select class="i" data-sx="${i}" data-k="type" style="width:auto">${STYPES.map(([a, b]) => `<option value="${a}" ${s.type === a ? 'selected' : ''}>${b}</option>`).join('')}</select>
      ${['bar', 'sub', 'photos'].includes(s.type) ? `<input class="i" data-sx="${i}" data-k="title" value="${esc(s.title || '')}" placeholder="Heading" style="font-weight:700;flex:1">` : '<span style="flex:1"></span>'}
      ${s.type === 'bar' ? `<label style="font-size:12px;white-space:nowrap;display:flex;gap:4px;align-items:center"><input type="checkbox" data-sx="${i}" data-k="newPage" ${s.newPage ? 'checked' : ''}> new page</label>` : ''}
      <button class="btn sm ghost" onclick="INSP.sec('up',${i})">▲</button><button class="btn sm ghost" onclick="INSP.sec('down',${i})">▼</button><button class="btn sm ghost" onclick="INSP.sec('del',${i})">✕</button></div>
      ${['bar', 'sub', 'text'].includes(s.type) ? `<textarea class="i" data-sx="${i}" data-k="text" rows="${Math.min(10, Math.max(2, String(s.text || '').split('\n').length + 1))}" placeholder="${s.type === 'bar' ? 'Optional text under the bar' : 'Text — one point per line. **bold**. Placeholders: {company} {client} {site} {month} {year} {period} {staff}'}">${esc(s.text || '')}</textarea>` : ''}</div>`).join('');
  const phs = isTpl ? '' : (r.photos || []).map((p, i) => `<div class="p"><img src="${MEDIA[p.id] || ''}"><input data-ph="${i}" value="${esc(p.caption || '')}" placeholder="${esc(r.defaultCaption)}"><div class="a"><button onclick="INSP.ph('left',${i})" title="Move left">◀</button><span style="color:var(--mut)">${i + 1}</span><button onclick="INSP.ph('right',${i})" title="Move right">▶</button><button onclick="INSP.ph('del',${i})" title="Remove">🗑</button></div></div>`).join('');
  const cr = isTpl ? null : clientRec(r);
  $('#main').innerHTML = `<div class="top"><h1>${isTpl ? '📝 Template: ' + esc(r.name) : '🔍 ' + esc(r.no) + ` <span class="ip-st ${r.status}" style="vertical-align:middle">${r.status}</span>`} <small class="muted" style="font-size:12px;font-weight:400">✓ Saved</small></h1>
    <button class="btn" onclick="QP.go('insp')">← All reports</button>${isTpl ? `<button class="btn danger" onclick="INSP.delTpl('${r.id}')">🗑</button>` : `${cr ? `<button class="btn" onclick="CL.edit('${cr.id}')">👤 Client</button>` : ''}<button class="btn" onclick="INSP.print('${r.id}')">🖨 Print</button><button class="btn" onclick="INSP.pdf('${r.id}')">📄 PDF</button><button class="btn pri" onclick="INSP.send('${r.id}')">🟢 Send to client</button><button class="btn" onclick="INSP.next('${r.id}')">⏭ Next month</button><button class="btn danger" onclick="INSP.del('${r.id}')">🗑</button>`}</div>
  <div class="wrap"><div class="ip-ed"><div style="display:flex;flex-direction:column;gap:14px">
  ${isTpl ? `<div class="card"><h3>Template</h3><div class="grid g2">${F('Template name', 'name')}${F('Type of service (cover)', 'serviceType')}${F('Report title (cover)', 'reportTitle')}${F('Type of service (details table)', 'infoService')}${F('Default photo caption', 'defaultCaption', { span: 2 })}${F('Prepared-by position', 'prepPosition')}${F('Approval heading', 'approvalLabel')}
    ${F('Cover box colour', 'coverColor', { type: 'color' })}${F('Heading bar colour', 'barColor', { type: 'color' })}${F('Photo caption colour', 'captionColor', { type: 'color' })}</div></div>` : `
  <div class="card"><h3>Report details</h3><div class="grid g2">
    ${F('Client', 'client.name', { list: 'ipCl', ph: 'Pick a saved client' })}${F('Status', 'status', { sel: [['Draft', 'Draft'], ['Final', 'Final (ready to send)'], ['Sent', 'Sent to client'], ['Approved', 'Approved / signed by client']] })}
    ${F('Account name (cover & table)', 'accountName')}${F('Site / community', 'site', { ph: 'e.g. Discovery Gardens' })}
    ${F('Period from', 'periodFrom', { type: 'date' })}${F('Period to', 'periodTo', { type: 'date' })}
    ${F('Type of service (cover)', 'serviceType')}${F('Report title (cover)', 'reportTitle')}
    ${F('Company (submitted by)', 'companyId', { sel: S().companies.map(c => [c.id, c.name]) })}${F('Report #', 'no')}</div>
    <datalist id="ipCl">${S().clients.map(c => `<option value="${esc(c.name)}">`).join('')}</datalist>
    <p class="hint" style="margin-bottom:0">${cr ? `👤 Linked to client <a href="#" onclick="CL.edit('${cr.id}');return false" style="color:var(--g)">${esc(cr.name)}</a> — saved in the client's records.` : 'Pick a saved client to link the report to their records.'}</p></div>
  <div class="card"><h3>Details table</h3><div class="grid g2">
    ${F('Service provider name', 'providerName')}${F("Supplier's account manager", 'managerName', { list: 'ipTm' })}
    ${F('Type of service', 'infoService')}${F("Supplier's phone / email", 'providerContact')}
    ${F('Length of service to date', 'lengthOfService', { span: 2, ph: 'e.g. 5 Years & 0 Months' })}</div>
    <datalist id="ipTm">${S().team.map(m => `<option value="${esc(m.name)}">`).join('')}</datalist></div>
  <div class="card"><h3>Cover photo & logos</h3><div class="grid g2">
    <div><b style="font-size:12.5px">Cover photo</b><div class="ip-upl" onclick="INSP.img('coverId')" style="margin-top:6px">${r.coverId && MEDIA[r.coverId] ? `<img src="${MEDIA[r.coverId]}" style="max-width:100%;max-height:120px;border-radius:6px">` : '📷 Upload cover photo'}</div></div>
    <div><b style="font-size:12.5px">Client logo (bottom-right of every page)</b><div class="ip-logo" style="margin-top:6px">${r.clientLogoId && MEDIA[r.clientLogoId] ? `<img src="${MEDIA[r.clientLogoId]}">` : ''}<button class="btn sm" onclick="INSP.img('clientLogoId')">⬆ Upload logo</button>${r.clientLogoId ? `<button class="btn sm ghost" onclick="INSP.clr('clientLogoId')">Remove</button>` : ''}</div>
    <p class="hint">Your company logo (bottom-left) comes from Companies / Letterheads. The cover photo and client logo are remembered for this client's next reports.</p></div></div></div>
  <div class="card"><h3>Deployment — staff <small class="muted" style="font-weight:400;font-size:12px">fills {staff}</small></h3>
    ${(r.staff || []).map((s, i) => `<div style="display:grid;grid-template-columns:1fr 1fr 34px;gap:6px;margin-bottom:6px"><input class="i" data-st="${i}" data-k="name" value="${esc(s.name)}" list="ipTm" placeholder="Name"><input class="i" data-st="${i}" data-k="role" value="${esc(s.role || '')}" placeholder="Role e.g. Supervisor"><button class="btn sm ghost" onclick="INSP.staff('del',${i})">✕</button></div>`).join('')}
    <div style="display:flex;gap:8px"><button class="btn sm" onclick="INSP.staff('add')">➕ Add person</button>${S().team.length ? '<button class="btn sm" onclick="INSP.staff(\'team\')">👷 Pick from team</button>' : ''}</div></div>
  <div class="card"><h3>Photos of the tasks <small class="muted" style="font-weight:400;font-size:12px">${(r.photos || []).length} photo(s) • 4 per page</small></h3>
    ${F('Default caption', 'defaultCaption')}
    <div class="ip-phs" style="margin-top:10px">${phs}<div class="ip-upl" onclick="INSP.addPhotos()" style="display:flex;align-items:center;justify-content:center;min-height:120px">📷 Add photos<br><small>(select many)</small></div></div></div>`}
  <div class="card"><h3>Report sections</h3>${secs}<div style="display:flex;gap:8px;flex-wrap:wrap"><select class="i" id="ipAddT" style="width:auto">${STYPES.map(([a, b]) => `<option value="${a}">${b}</option>`).join('')}</select><button class="btn sm" onclick="INSP.sec('add')">➕ Add section</button>${isTpl ? '' : `<button class="btn sm ghost" onclick="INSP.sec('reset')">↺ Reset from template</button>`}</div></div>
  ${isTpl ? '' : `<div class="card"><h3>Sign-off</h3><div class="grid g2">
    ${F('Prepared by – name', 'prepared.name', { list: 'ipTm' })}${F('Position', 'prepared.position')}${F('Date', 'prepared.date', { type: 'date' })}
    <label class="f">Signature<div class="ip-logo">${r.prepared?.signId && MEDIA[r.prepared.signId] ? `<img src="${MEDIA[r.prepared.signId]}" style="width:110px">` : ''}<button class="btn sm" onclick="INSP.sign('prepared')">✍ Sign</button><button class="btn sm" onclick="INSP.img('prepared.signId')">⬆ Upload</button></div></label>
    ${F('Approval heading', 'approval.label', { span: 2 })}${F('Approved by – name', 'approval.name')}${F('Position', 'approval.position')}${F('Date', 'approval.date', { type: 'date' })}
    <label class="f">Client signature<div class="ip-logo">${r.approval?.signId && MEDIA[r.approval.signId] ? `<img src="${MEDIA[r.approval.signId]}" style="width:110px">` : ''}<button class="btn sm" onclick="INSP.sign('approval')">✍ Sign</button></div></label></div>
    <p class="hint">Leave the approval empty — the client signs it. When they return it signed, fill it in and set status to Approved.</p></div>
  ${(r.sentLog || []).length ? `<div class="card"><h3>Sent history</h3>${r.sentLog.map(l => `<div style="font-size:13px;padding:3px 0">📤 ${new Date(l.at).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })} — ${esc(l.via)}</div>`).join('')}</div>` : ''}`}
  </div>${isTpl ? '<div class="ip-pv"><p class="muted">Templates are used when you create a new report. Placeholders like {company}, {site}, {month}, {year}, {staff} are filled in automatically.</p></div>' : '<div class="ip-pv"><div id="ipPv" style="transform-origin:top left"></div></div>'}</div></div>`;
  preview();
}
let pvT;
function preview() {
  if (isTpl) return; clearTimeout(pvT);
  pvT = setTimeout(() => { const w = $('#ipPv'); if (!w || !cur) return; w.innerHTML = `<div class="ip-pages">${pagesHTML(cur)}</div>`; const box = w.parentElement, sc = Math.min(1, (box.clientWidth - 24) / (210 * 3.7795)); w.style.transform = `scale(${sc})`; w.style.width = (210 * 3.7795) + 'px'; w.style.height = (w.firstElementChild.offsetHeight * sc) + 'px'; }, 150);
}
const touch = (re) => { cur.updatedAt = Date.now(); X.save(); if (re) render(); else preview(); };
function onInput(e) {
  if (!['inspedit', 'insptpl'].includes(X.view) || !cur) return;
  const el = e.target, d = el.dataset;
  if (d.ip) {
    if (el.tagName === 'SELECT' && e.type !== 'change') return;
    const p = d.ip.split('.'); let o = cur; while (p.length > 1) { const k = p.shift(); o[k] = o[k] || {}; o = o[k]; } o[p[0]] = el.value;
    if (d.ip === 'client.name') {
      const m = S().clients.find(c => key(c.name) === key(el.value));
      if (m) { cur.client = { clientId: m.id, name: m.name, contact: m.contact || '', phone: m.phone || '', email: m.email || '', cc: m.cc || '' }; if (!cur.accountName) cur.accountName = m.name; if (!cur.clientLogoId && m.logoId) cur.clientLogoId = m.logoId; if (!cur.coverId && m.reportCoverId) cur.coverId = m.reportCoverId; if (!cur.lengthOfService) cur.lengthOfService = lengthOfService(m); preload(mediaIds(cur)).then(() => touch(true)); return; }
      else if (cur.client) cur.client.clientId = '';
    }
    if (d.ip === 'periodFrom' && el.value && e.type === 'change') { const [, b] = monthRange(el.value); if (!cur.periodTo || cur.periodTo < el.value) { cur.periodTo = b; return touch(true); } }
    if (['status', 'companyId'].includes(d.ip)) return touch(true);
    return touch();
  }
  if (d.sx !== undefined) {
    const s = cur.sections[+d.sx]; if (!s) return;
    if (el.type === 'checkbox') { if (e.type !== 'change') return; s[d.k] = el.checked; return touch(); }
    if (el.tagName === 'SELECT') { if (e.type !== 'change') return; s[d.k] = el.value; return touch(true); }
    s[d.k] = el.value; return touch();
  }
  if (d.st !== undefined) { cur.staff[+d.st][d.k] = el.value; return touch(); }
  if (d.ph !== undefined) { cur.photos[+d.ph].caption = el.value; return touch(); }
}
$('#main').addEventListener('input', onInput); $('#main').addEventListener('change', onInput);

async function setImg(path) {
  const [f] = await pick(false); if (!f) return;
  const isLogo = /Logo|sign/i.test(path);
  const im = await fileToImg(f, isLogo ? 500 : 1600, .78, isLogo);
  const id = 'm_' + uid(); await DB.put(id, im.data);
  const p = path.split('.'); let o = cur; while (p.length > 1) o = o[p.shift()]; o[p[0]] = id;
  const cr = clientRec(cur); if (cr) { if (path === 'clientLogoId') cr.logoId = id; if (path === 'coverId') cr.reportCoverId = id; }
  touch(true); toast('Image added');
}
async function addPhotos() {
  const files = await pick(true); if (!files.length) return;
  toast(`Adding ${files.length} photo(s)…`);
  for (const f of files) { try { const im = await fileToImg(f, 1280, .72); const id = 'm_' + uid(); await DB.put(id, im.data); cur.photos.push({ id, caption: '' }); } catch (e) { } }
  touch(true); toast(files.length + ' photo(s) added');
}
function photoOp(op, i) {
  const L = cur.photos;
  if (op === 'del') { if (!confirm('Remove this photo?')) return; L.splice(i, 1); }
  if (op === 'left' && i > 0) [L[i - 1], L[i]] = [L[i], L[i - 1]];
  if (op === 'right' && i < L.length - 1) [L[i + 1], L[i]] = [L[i], L[i + 1]];
  touch(true);
}
function secOp(op, i) {
  const L = cur.sections;
  if (op === 'add') { const at = L.findIndex(s => s.type === 'signoff'); L.splice(at >= 0 ? at : L.length, 0, { type: $('#ipAddT').value, title: '', text: '' }); }
  if (op === 'del') { if (!confirm('Remove this section?')) return; L.splice(i, 1); }
  if (op === 'up' && i > 0) [L[i - 1], L[i]] = [L[i], L[i - 1]];
  if (op === 'down' && i < L.length - 1) [L[i + 1], L[i]] = [L[i], L[i + 1]];
  if (op === 'reset') { const t = P().tpls.find(x => x.id === cur.tplId) || P().tpls[0]; if (!confirm('Replace all sections with the template "' + t.name + '"?')) return; cur.sections = clone(t.sections); }
  touch(true);
}
function staffOp(op, i) {
  cur.staff = cur.staff || [];
  if (op === 'add') cur.staff.push({ name: '', role: '' });
  if (op === 'del') cur.staff.splice(i, 1);
  if (op === 'team') {
    return openModal(`<h2>Pick staff from team</h2><div style="max-height:50vh;overflow:auto">${S().team.map(m => `<label style="display:flex;gap:10px;align-items:center;padding:7px;border-bottom:1px solid #eef2ef"><input type="checkbox" class="ipTm" value="${m.id}" ${cur.staff.some(s => s.name === m.name) ? 'checked' : ''}><b style="flex:1">${esc(m.name)}</b><small class="muted">${esc(m.role || '')}</small></label>`).join('')}</div>
    <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:12px"><button class="btn ghost" onclick="QP.closeModal()">Cancel</button><button class="btn pri" id="ipTmOk">Use selected</button></div>`), $('#ipTmOk').onclick = () => { const sel = $$('.ipTm').filter(x => x.checked).map(x => S().team.find(m => m.id === x.value)); const keep = cur.staff.filter(s => !S().team.some(m => m.name === s.name)); cur.staff = keep.concat(sel.map(m => ({ name: m.name, role: m.role || '' }))).filter(s => s.name); closeModal(); touch(true); };
  }
  touch(true);
}
function sign(which) {
  openModal(`<h2>${which === 'prepared' ? 'Your signature' : "Client's signature"}</h2><p class="s">Sign with finger, stylus or mouse.</p><canvas id="ipPad" style="border:1px solid var(--line);border-radius:8px;width:100%;height:200px;touch-action:none;background:#fff"></canvas>
  <div style="display:flex;gap:10px;justify-content:space-between;margin-top:12px"><button class="btn" id="ipClr">Clear</button><div style="display:flex;gap:10px"><button class="btn ghost" onclick="QP.closeModal()">Cancel</button><button class="btn pri" id="ipSOk">Use signature</button></div></div>`);
  const cv = $('#ipPad'), b = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = b.width * dpr; cv.height = b.height * dpr; const x = cv.getContext('2d'); x.scale(dpr, dpr); x.lineWidth = 2.4; x.lineCap = x.lineJoin = 'round'; x.strokeStyle = '#0b3d22';
  let dn = false, used = false, lx, ly; const pt = (e) => { const r2 = cv.getBoundingClientRect(); return [e.clientX - r2.left, e.clientY - r2.top]; };
  cv.onpointerdown = (e) => { dn = used = true; [lx, ly] = pt(e); cv.setPointerCapture(e.pointerId); }; cv.onpointermove = (e) => { if (!dn) return; const [a, c2] = pt(e); x.beginPath(); x.moveTo(lx, ly); x.lineTo(a, c2); x.stroke(); lx = a; ly = c2; }; cv.onpointerup = () => { dn = false; };
  $('#ipClr').onclick = () => { x.clearRect(0, 0, cv.width, cv.height); used = false; };
  $('#ipSOk').onclick = async () => { if (!used) return alert('Please sign first.'); const id = 'm_' + uid(); await DB.put(id, cv.toDataURL('image/png')); cur[which] = cur[which] || {}; cur[which].signId = id; if (which === 'prepared') S().settings.inspSign = { name: cur.prepared.name, id }; closeModal(); touch(true); };
}

/* ---------------- templates ---------------- */
function tplList() {
  openModal(`<h2>Report templates</h2><p class="s">The starting text for new reports. Edit them any time — existing reports are not changed.</p>
  ${P().tpls.map(t => `<div style="display:flex;gap:10px;align-items:center;padding:9px;border:1px solid var(--line);border-radius:8px;margin-bottom:6px"><b style="flex:1">${esc(t.name)}</b><small class="muted">${t.sections.length} sections</small><button class="btn sm" onclick="QP.closeModal();QP.go('insptpl','${t.id}')">✏️ Edit</button><button class="btn sm" onclick="INSP.dupTpl('${t.id}')">⧉ Copy</button></div>`).join('')}
  <div style="display:flex;gap:10px;justify-content:space-between;margin-top:12px"><button class="btn" onclick="INSP.dupTpl('pest-monthly', true)">➕ New template</button><button class="btn ghost" onclick="QP.closeModal()">Close</button></div>`);
}
function dupTpl(id, blank) {
  const t = clone(P().tpls.find(x => x.id === id) || DEFAULT_TPL); t.id = uid(); t.name = blank ? 'New report template' : t.name + ' (copy)';
  if (blank) { t.serviceType = 'Service'; t.reportTitle = 'Inspection Report'; t.sections = [{ type: 'bar', title: '1. Executive Summary:', text: '' }, { type: 'sub', title: 'INTRODUCTION', text: 'This report summarises the work carried out by {company} at {site} during {month} {year}.' }, { type: 'photos', title: 'Photos of the work at {site}' }, { type: 'signoff' }]; }
  P().tpls.push(t); X.save(true); closeModal(); X.go('insptpl', t.id);
}

/* ---------------- client card integration ---------------- */
const reportsOfClient = (c) => P().reports.filter(r => r.client?.clientId === c.id || key(r.client?.name) === key(c.name));
new MutationObserver(() => {
  if (X.view !== 'cledit') return;
  const nm = ($('[data-c="name"]') || {}).value, c = S().clients.find(x => key(x.name) === key(nm)); if (!c) return;
  const send = $('#main .top .clsend'); if (send && !send.querySelector('.ipHook')) { const b = document.createElement('button'); b.className = 'btn ipHook'; b.innerHTML = '🔍 Inspection report'; b.onclick = () => newPicker(c.id); send.appendChild(b); }
  const pane = $('[data-pane="docs"]'); if (pane && !pane.querySelector('.ipDocs')) {
    const L = reportsOfClient(c).sort((a, b) => (a.periodFrom < b.periodFrom ? 1 : -1));
    const div = document.createElement('div'); div.className = 'ipDocs';
    div.innerHTML = `<h4>🔍 Inspection reports (${L.length})</h4>${L.length ? `<table class="list" style="margin-bottom:6px"><thead><tr><th>Report #</th><th>Period</th><th>Site</th><th>Status</th><th>Sent</th><th></th></tr></thead><tbody>${L.map(r => `<tr><td><b>${esc(r.no)}</b></td><td>${MONTHS[+r.periodFrom.slice(5, 7) - 1]} ${r.periodFrom.slice(0, 4)}</td><td>${esc(r.site || '')}</td><td><span class="ip-st ${r.status}">${r.status}</span></td><td style="font-size:12px">${r.sentLog && r.sentLog[0] ? new Date(r.sentLog[0].at).toLocaleDateString('en-GB') + ' • ' + esc(r.sentLog[0].via) : '—'}</td><td style="white-space:nowrap"><button class="btn sm" onclick="INSP.edit('${r.id}')">✏️ Edit</button> <button class="btn sm" onclick="INSP.pdf('${r.id}')">📄 PDF</button> <button class="btn sm" onclick="INSP.send('${r.id}')">🟢 Send</button></td></tr>`).join('')}</tbody></table>` : '<p class="clmini">None yet.</p>'}
      <button class="btn sm" onclick="INSP.new('${c.id}')">🔍 New inspection report</button>`;
    const btns = pane.querySelector('.clsend'); if (btns) pane.insertBefore(div, btns); else pane.appendChild(div);
  }
}).observe($('#main'), { childList: true, subtree: true });

/* ---------------- backup: include photos ---------------- */
if (window.QP && QP.backup) {
  QP.backup = async function () {
    const m = await DB.all().catch(() => ({}));
    S().settings.lastBackup = Date.now(); X.save(true);
    const data = Object.assign({}, S(), { media: m });
    X.download(new Blob([JSON.stringify(data)], { type: 'application/json' }), `QuotePro_Backup_${today()}.json`);
    toast('Backup downloaded' + (Object.keys(m).length ? ` (incl. ${Object.keys(m).length} photos/images)` : ''));
  };
}

/* ---------------- demo (live demo only, once) ---------------- */
async function seedDemo() {
  try { if (localStorage.getItem('qp_insp_seeded') || !localStorage.getItem('qp_demo_seeded')) return; localStorage.setItem('qp_insp_seeded', '1'); } catch (e) { return; }
  if (P().reports.length || !S().companies.some(c => c.id === 'alarfa')) return;
  let cl = S().clients.find(c => /nakheel/i.test(c.name));
  if (!cl) { cl = { id: uid(), name: 'NAKHEEL (Discovery Garden)', contact: 'Facilities Manager', phone: '+971 4 390 3333', email: 'facilities@example.ae', address: 'Discovery Gardens, Dubai, UAE', site: 'Discovery Gardens', currency: 'AED', subscribed: true, serviceSince: X.addDays(today(), -365 * 5 - 2), sameShip: true }; S().clients.push(cl); }
  const [a] = monthRange(X.addDays(today().slice(0, 8) + '01', -1));
  const tpl = P().tpls[0], c = co('alarfa');
  const r = { id: uid(), no: nextNo(c), companyId: 'alarfa', tplId: tpl.id, status: 'Sent', date: today(), createdAt: Date.now(), updatedAt: Date.now(), client: { clientId: cl.id, name: cl.name, phone: cl.phone, email: cl.email }, accountName: 'NAKHEEL (Discovery Garden)', site: 'Discovery Gardens',
    serviceType: 'Pest Control', reportTitle: 'Monthly Report', infoService: 'General pest control', periodFrom: a, periodTo: monthRange(a)[1], providerName: c.name, managerName: 'Muhammad Sajjad', providerContact: '04-5646596 (sajjad@alarfapctc.com)', lengthOfService: '5 YEARS',
    coverColor: tpl.coverColor, barColor: tpl.barColor, captionColor: tpl.captionColor, defaultCaption: tpl.defaultCaption, coverId: '', clientLogoId: '', photos: [], staff: [{ name: 'Mohammad Nasir', role: 'Supervisor' }, { name: 'Murtaza', role: 'Team leader' }], sections: clone(tpl.sections),
    prepared: { name: 'Muhammad Sajjad', position: 'Manager Operations', date: today(), signId: '' }, approval: { label: tpl.approvalLabel.replace('{client}', 'Nakheel PJSC'), name: '', position: '', date: '', signId: '' }, sentLog: [{ at: Date.now() - 864e5 * 3, via: 'Email' }] };
  P().reports.push(r); X.save(true);
}

/* ---------------- wire up ---------------- */
Object.assign(X.VIEWS, { insp: vList, inspedit: (id) => vEdit(id), insptpl: (id) => vEdit(id, true) });
window.INSP = {
  new: (clientId) => newPicker(clientId), bulk, edit: (id) => X.go('inspedit', id), pdf, print, send, tpls: tplList, dupTpl,
  next: (id) => { const r = P().reports.find(x => x.id === id); nextFrom(r); toast('Next month\'s draft created — add the new photos'); },
  del: (id) => { const r = P().reports.find(x => x.id === id); if (!r || !confirm('Delete report ' + r.no + '?')) return; P().reports = P().reports.filter(x => x.id !== id); X.save(true); X.go('insp'); },
  delTpl: (id) => { if (P().tpls.length < 2) return alert('Keep at least one template.'); if (!confirm('Delete this template?')) return; P().tpls = P().tpls.filter(t => t.id !== id); X.save(true); X.go('insp'); },
  img: setImg, clr: (k) => { cur[k] = ''; touch(true); }, addPhotos, ph: photoOp, sec: secOp, staff: staffOp, sign,
  _putMedia: async (m) => { for (const [k, v] of Object.entries(m || {})) await DB.put(k, v); }, _build: buildPDF, _db: DB
};
window.addEventListener('load', () => setTimeout(() => { seedDemo().then(() => { if (X.view === 'insp') vList(); }).catch(e => console.error(e)); }, 700));
})();
