/* ================= QuotePro – Client records (QuickBooks-style customer card) ================= */
(function () {
'use strict';
const X = window.QPX; if (!X) return;
const { esc, $, $$, toast, download, openModal, closeModal, uid, clone, today, fdate, calc, money } = X;
const S = () => X.S;
const num = (v) => { const n = parseFloat(String(v).replace(/,/g, '')); return isFinite(n) ? n : 0; };

/* ---------- styles ---------- */
const css = document.createElement('style');
css.textContent = `
.clhead{display:grid;grid-template-columns:2fr 1fr 1fr;gap:16px;align-items:end;margin-bottom:14px}
.clhead .lbl{font-size:11px;letter-spacing:.6px;color:var(--mut);font-weight:600;text-transform:uppercase;margin-bottom:5px}
.clhead .bal{font-size:20px;font-weight:700;color:var(--g)}
.clx{display:grid;grid-template-columns:190px 1fr;gap:14px;align-items:start}
.cltabs{display:flex;flex-direction:column;background:#fff;border:1px solid var(--line);border-radius:10px;overflow:hidden}
.cltabs a{padding:11px 14px;cursor:pointer;border-left:3px solid transparent;font-size:13.5px;border-bottom:1px solid #eef2ef}
.cltabs a:last-child{border-bottom:0}
.cltabs a:hover{background:#fafcfb}
.cltabs a.on{background:var(--g2);border-left-color:var(--g);font-weight:600;color:var(--g)}
.clpane{display:none}.clpane.on{display:block}
.clpane h4{margin:18px 0 10px;font-size:12px;letter-spacing:.6px;color:var(--mut);text-transform:uppercase}
.clpane h4:first-child{margin-top:0}
.clname{display:grid;grid-template-columns:110px 1fr 70px 1fr;gap:8px}
.clrows{display:grid;grid-template-columns:1fr 1fr;gap:8px 22px}
.clrow{display:grid;grid-template-columns:130px 1fr;gap:8px;align-items:center}
.clrow span{font-size:12.5px;color:var(--mut)}
.claddr{display:grid;grid-template-columns:1fr auto 1fr;gap:12px;align-items:center}
.claddr textarea{min-height:110px}
.clfoot{display:flex;gap:10px;align-items:center;margin-top:14px;flex-wrap:wrap}
.clfoot .sp{flex:1}
.clsend{display:flex;gap:8px;flex-wrap:wrap}
.clmini{font-size:12px;color:var(--mut)}
.cltag{display:inline-block;font-size:10.5px;padding:1px 7px;border-radius:10px;background:#fdecea;color:var(--red);font-weight:600;margin-left:6px}
.clacts{display:flex;gap:4px;white-space:nowrap}
@media (max-width:900px){.clhead,.clx,.clrows,.claddr{grid-template-columns:1fr}.clname{grid-template-columns:90px 1fr 60px 1fr}}
`;
document.head.appendChild(css);

/* ---------- options ---------- */
const SAL = ['', 'Mr.', 'Ms.', 'Mrs.', 'Dr.', 'Eng.', 'Prof.', 'Haji', 'Malik', 'Ch.', 'Sheikh', 'Rana', 'Sardar'];
const CUR = ['PKR', 'AED', 'USD', 'SAR', 'QAR', 'OMR', 'EUR', 'GBP'];
const TERMS = [['', '— Select —'], ['receipt', 'Due on receipt'], ['net7', 'Net 7'], ['net15', 'Net 15'], ['net30', 'Net 30'], ['net45', 'Net 45'], ['net60', 'Net 60'], ['advance', '100% Advance'], ['50adv', '50% Advance, 50% on completion']];
const TAXL = ['TRN', 'NTN', 'STRN', 'VAT No.', 'GST No.', 'CNIC', 'CR No.'];
const TAXCODE = ['', 'Taxable', 'Zero-rated', 'Exempt', 'Out of scope'];
const TYPES = ['', 'Individual / Farmer', 'Agriculture / Farm', 'Corporate', 'Government', 'NGO', 'Contractor', 'Retail', 'Wholesale / Dealer', 'Education', 'Hospitality', 'Other'];
const SOURCES = ['', 'Referral', 'Website', 'Facebook', 'Instagram', 'WhatsApp', 'Google', 'Walk-in', 'Exhibition', 'Repeat client', 'Other'];
const JOBST = ['None', 'Pending', 'Awarded', 'In progress', 'Closed', 'Not awarded'];
const DELIV = ['', 'WhatsApp', 'Email', 'WhatsApp + Email', 'Print / By hand'];

/* ---------- helpers ---------- */
const key = (s) => String(s || '').trim().toLowerCase();
const fullName = (c) => [c.salutation, c.firstName, c.mi, c.lastName].map(x => String(x || '').trim()).filter(Boolean).join(' ');
function docsOf(c) {
  const m = (x) => x.client && ((c.id && x.client.clientId === c.id) || (c.name && key(x.client.name) === key(c.name)));
  return { q: S().quotes.filter(m), p: (S().proposals || []).filter(m), i: (S().invoices || []).filter(m) };
}
const invInfo = (v) => (window.INV && INV._info) ? INV._info(v) : { t: calc(v), bal: calc(v).grand, st: v.state || '' };
function balanceOf(c) {
  const open = docsOf(c).i.reduce((s, v) => { const x = invInfo(v); return (x.st === 'Draft' || x.st === 'Cancelled') ? s : s + Math.max(0, x.bal); }, 0);
  return open + num(c.openingBal);
}
/* bring older, simpler client records into the full shape */
function normalize(c) {
  const w = Object.assign({ salutation: '', firstName: '', mi: '', lastName: '', jobTitle: '', mainPhone: '', workPhone: '', phone: '', fax: '', email: '', cc: '', website: '', other1: '',
    address: '', shipTo: '', sameShip: true, currency: 'PKR', accountNo: '', terms: '', creditLimit: '', payMethod: '',
    delivery: '', openingBal: '', openingDate: '', trn: '', trnLabel: 'TRN', taxCode: '', taxPct: '', taxCountry: '', type: '', rep: '', source: '', notes: '',
    jobStatus: 'None', jobType: '', jobStart: '', jobEnd: '', jobProjEnd: '', jobDesc: '', subscribed: true, inactive: false }, c);
  if (w.contact && fullName(w) !== w.contact) { // contact edited elsewhere (e.g. on a quotation) – re-split it
    let parts = w.contact.trim().split(/\s+/), sal = '';
    if (SAL.includes(parts[0])) sal = parts.shift();
    w.salutation = sal; w.firstName = parts.shift() || ''; w.lastName = parts.join(' '); w.mi = '';
  }
  return w;
}

/* ---------- pending client: "New quotation / proposal / invoice for this client" ---------- */
let pending = null;
function startFor(kind, id) {
  const c = S().clients.find(x => x.id === id); if (!c) return;
  if (c.inactive && !confirm(c.name + ' is marked inactive. Create a document anyway?')) return;
  pending = { c, at: Date.now() };
  if (kind === 'q') X.go('new'); else if (kind === 'p') PR.new(); else INV.new();
  toast('Choose company & format — ' + c.name + ' will be filled in');
}
function applyPending(list, view) {
  if (!pending || Date.now() - pending.at > 10 * 60e3) { pending = null; return; }
  const c = pending.c; pending = null;
  const d = list[list.length - 1]; if (!d) return;
  d.client = X.clientDoc(c);
  if (view === 'invedit') {
    if (/^net\d+$/.test(c.terms || '')) { d.dueDays = +c.terms.slice(3); d.dueDate = ''; }
    else if (c.terms === 'receipt' || c.terms === 'advance') { d.dueDays = 0; d.dueDate = ''; }
  }
  X.save(true); X.go(view, d.id);
}
const wrap = (obj, fn, after) => { const o = obj[fn]; obj[fn] = function () { const r = o.apply(this, arguments); after(); return r; }; };
wrap(window.QP, 'create', () => applyPending(S().quotes, 'edit'));
if (window.PR) wrap(window.PR, 'create', () => applyPending(S().proposals, 'predit'));
if (window.INV) {
  wrap(window.INV, 'create', () => applyPending(S().invoices, 'invedit'));
  ['fromQuote', 'fromProposal'].forEach(f => { const o = INV[f]; INV[f] = function () { pending = null; return o.apply(this, arguments); }; });
}
{ const o = QP.closeModal; QP.closeModal = function () { pending = null; return o.apply(this, arguments); }; }
$('#nav').addEventListener('click', () => { pending = null; }, true);

/* ---------- list ---------- */
let flt = { q: '', st: 'active', type: '' };
function vClients() {
  const all = S().clients;
  const act = all.filter(c => !c.inactive), subs = all.filter(c => c.subscribed !== false && !c.inactive).length;
  const recv = all.reduce((s, c) => s + balanceOf(c), 0);
  $('#main').innerHTML = `<div class="top"><h1>👥 Clients</h1><button class="btn" onclick="CL.exportCsv()">⬇ Export</button><button class="btn" onclick="QP.importClients()">📥 Import list</button><button class="btn pri" onclick="CL.edit('new')">➕ New client</button></div><div class="wrap">
  <div class="stats"><div class="stat"><span>Total clients</span><b>${all.length}</b></div><div class="stat"><span>Active</span><b>${act.length}</b></div><div class="stat"><span>Receivable (open invoices)</span><b>${esc(money(recv))}</b></div><div class="stat"><span>📰 Newsletter subscribers</span><b>${subs}</b></div></div>
  <div class="filters" style="display:flex;gap:10px;margin:14px 0"><input class="i" id="clq" placeholder="🔍 Search name, contact, phone, email, TRN…" style="flex:1" value="${esc(flt.q)}">
    <select class="i" id="clst" style="width:auto"><option value="active">Active clients</option><option value="inactive">Inactive</option><option value="all">All clients</option></select>
    <select class="i" id="clty" style="width:auto"><option value="">All types</option>${TYPES.filter(Boolean).map(t => `<option>${esc(t)}</option>`).join('')}</select></div>
  <div id="cllst"></div></div>`;
  $('#clst').value = flt.st; $('#clty').value = flt.type;
  const draw = () => {
    flt = { q: $('#clq').value, st: $('#clst').value, type: $('#clty').value };
    const f = key(flt.q);
    const L = all.filter(c => (flt.st === 'all' || (flt.st === 'inactive') === !!c.inactive) && (!flt.type || c.type === flt.type)
      && (!f || [c.name, c.contact, c.phone, c.mainPhone, c.workPhone, c.email, c.cc, c.trn, c.address].join(' ').toLowerCase().includes(f)));
    $('#cllst').innerHTML = L.length ? `<table class="list"><thead><tr><th>Client / Company</th><th>Phone / WhatsApp</th><th>Email</th><th>TRN / Tax ID</th><th title="Quotations / Proposals / Invoices">Q / P / I</th><th style="text-align:right">Balance</th><th title="Receives newsletters">📰</th><th>Create & send</th><th></th></tr></thead><tbody>${L.map(c => {
      const d = docsOf(c), b = balanceOf(c), i = all.indexOf(c);
      return `<tr><td><a href="#" onclick="CL.edit('${c.id}');return false" style="color:var(--g);font-weight:600">${esc(c.name)}</a>${c.inactive ? '<span class="cltag">Inactive</span>' : ''}<div class="clmini">${esc(c.contact || '')}${c.jobTitle ? ' • ' + esc(c.jobTitle) : ''}</div></td>
      <td>${esc(c.phone || c.mainPhone || c.workPhone || '—')}</td><td>${esc(c.email || '—')}</td><td>${c.trn ? esc((c.trnLabel || 'TRN') + ' ' + c.trn) : '<span class="clmini">—</span>'}</td>
      <td>${d.q.length} / ${d.p.length} / ${d.i.length}</td><td style="text-align:right;white-space:nowrap;${b > 0 ? 'font-weight:600' : 'color:var(--mut)'}">${esc(money(b))}</td>
      <td style="text-align:center"><input type="checkbox" ${c.subscribed !== false ? 'checked' : ''} onchange="QP.setCl(${i},'subscribed',this.checked)"></td>
      <td><div class="clacts"><button class="btn sm" title="New quotation for this client" onclick="CL.start('q','${c.id}')">📋 Quote</button><button class="btn sm" title="New proposal for this client" onclick="CL.start('p','${c.id}')">📑 Proposal</button><button class="btn sm" title="New invoice for this client" onclick="CL.start('i','${c.id}')">🧾 Invoice</button></div></td>
      <td class="clacts"><button class="btn sm" onclick="CL.edit('${c.id}')">✏️ Edit</button><button class="btn sm danger" title="Delete" onclick="CL.del('${c.id}')">🗑</button></td></tr>`;
    }).join('')}</tbody></table>`
      : `<div class="card empty"><div style="font-size:42px">👥</div><p>${all.length ? 'No clients match this filter.' : 'No clients yet. Add your first client, or they are saved automatically when you export a quotation.'}</p><button class="btn pri" onclick="CL.edit('new')">➕ New client</button></div>`;
  };
  ['#clq', '#clst', '#clty'].forEach(s => $(s).addEventListener('input', draw));
  draw();
}

/* ---------- edit form ---------- */
let w = null, isNew = false, tab = 'addr';
function vEdit(id) {
  isNew = id === 'new';
  const src = isNew ? { id: uid(), name: '' } : S().clients.find(c => c.id === id);
  if (!src) return X.go('clients');
  w = normalize(clone(src));
  render();
}
const I = (k, o = {}) => `<input class="i" data-c="${k}" value="${esc(w[k] ?? '')}" ${o.type ? `type="${o.type}"` : ''} ${o.ph ? `placeholder="${esc(o.ph)}"` : ''} ${o.list ? `list="${o.list}"` : ''}>`;
const SEL = (k, opts) => `<select class="i" data-c="${k}">${opts.map(o => { const [v, l] = Array.isArray(o) ? o : [o, o || '—']; return `<option value="${esc(v)}" ${String(w[k] ?? '') === String(v) ? 'selected' : ''}>${esc(l)}</option>`; }).join('')}</select>`;
const TA = (k, rows = 3, ph = '') => `<textarea class="i" data-c="${k}" rows="${rows}" placeholder="${esc(ph)}">${esc(w[k] ?? '')}</textarea>`;
const CHK = (k, label) => `<label style="display:flex;gap:7px;align-items:center;cursor:pointer"><input type="checkbox" data-c="${k}" ${w[k] ? 'checked' : ''}> ${label}</label>`;
const L = (label, inner, span) => `<label class="f" ${span ? `style="grid-column:span ${span}"` : ''}>${label}${inner}</label>`;
const R = (label, inner) => `<div class="clrow"><span>${label}</span>${inner}</div>`;

function render() {
  const methods = ((S().settings.inv && S().settings.inv.methods) || ['Bank Transfer', 'Cash', 'Cheque', 'JazzCash', 'Easypaisa', 'Online / IBFT']);
  const d = isNew ? { q: [], p: [], i: [] } : docsOf(w);
  const nDocs = d.q.length + d.p.length + d.i.length;
  const tabs = [['addr', 'Address Info'], ['pay', 'Payment Settings'], ['tax', 'Sales Tax Settings'], ['add', 'Additional Info'], ['job', 'Job Info'], ['docs', `Documents (${nDocs})`]];
  $('#main').innerHTML = `<div class="top"><h1>👥 ${isNew ? 'New Client' : 'Edit Client'}</h1>
    <button class="btn" onclick="CL.back()">← All clients</button>
    ${isNew ? '' : `<div class="clsend"><button class="btn" onclick="CL.saveThen('q')">📋 New Quotation</button><button class="btn" onclick="CL.saveThen('p')">📑 New Proposal</button><button class="btn" onclick="CL.saveThen('i')">🧾 New Invoice</button></div>`}
    <button class="btn pri" onclick="CL.save()">💾 Save client</button></div><div class="wrap">
  <div class="card clhead">
    <div><div class="lbl">Customer / Company name *</div>${I('name', { ph: 'e.g. A B M Technical Services' })}</div>
    <div><div class="lbl">Current balance</div><div class="bal">${esc(money(isNew ? num(w.openingBal) : balanceOf(w)))}</div><div class="clmini">Open invoices + opening balance</div></div>
    <div><div class="lbl">Currency</div>${SEL('currency', CUR)}</div>
  </div>
  <div class="clx">
    <div class="cltabs">${tabs.map(([k, l]) => `<a data-tab="${k}" class="${tab === k ? 'on' : ''}">${l}</a>`).join('')}</div>
    <div>
    <div class="card clpane ${tab === 'addr' ? 'on' : ''}" data-pane="addr">
      <h4>Contact person</h4>
      <div class="clname">${L('Title', SEL('salutation', SAL))}${L('First name', I('firstName'))}${L('M.I.', I('mi'))}${L('Last name', I('lastName'))}</div>
      <div class="grid g2" style="margin-top:8px">${L('Job title', I('jobTitle', { ph: 'e.g. Procurement Manager' }))}${L('Company name on documents', `<input class="i" value="${esc(w.name)}" disabled title="Same as Customer / Company name above">`)}</div>
      <h4>Phone & email</h4>
      <div class="clrows">
        <div style="display:flex;flex-direction:column;gap:8px">${R('Main Phone', I('mainPhone'))}${R('Work Phone', I('workPhone'))}${R('Mobile / WhatsApp', I('phone', { ph: '+971 55 202 9757' }))}${R('Fax', I('fax'))}</div>
        <div style="display:flex;flex-direction:column;gap:8px">${R('Main Email', I('email', { type: 'email' }))}${R('CC Email', I('cc', { type: 'email' }))}${R('Website', I('website', { ph: 'www.example.com' }))}${R('Other 1', I('other1'))}</div>
      </div>
      <h4>Address details</h4>
      <div class="claddr">
        ${L('Invoice / Bill To', TA('address', 5, 'Company name\nOffice / building, street\nArea, City, Country'))}
        <button class="btn" type="button" onclick="CL.copyAddr()" title="Copy Bill To into Ship To">Copy »</button>
        ${L('Ship To', TA('shipTo', 5, 'Site / delivery address'))}
      </div>
      <div style="margin-top:8px">${CHK('sameShip', 'Ship To is the same as Bill To (default shipping address)')}</div>
    </div>
    <div class="card clpane ${tab === 'pay' ? 'on' : ''}" data-pane="pay">
      <div class="grid g2">${L('Account no.', I('accountNo', { ph: 'Your reference for this client' }))}${L('Payment terms', SEL('terms', TERMS))}
      ${L('Credit limit', I('creditLimit', { type: 'number' }))}${L('Preferred payment method', SEL('payMethod', [''].concat(methods)))}
      ${L('Preferred delivery method', SEL('delivery', DELIV))}<span></span>
      ${L('Opening balance', I('openingBal', { type: 'number', ph: '0' }))}${L('Opening balance as of', I('openingDate', { type: 'date' }))}</div>
      <p class="hint">Payment terms like "Net 30" set the invoice due date automatically when you create an invoice for this client.</p>
    </div>
    <div class="card clpane ${tab === 'tax' ? 'on' : ''}" data-pane="tax">
      <div class="grid g2">${L('Tax ID type', SEL('trnLabel', TAXL))}${L('Tax registration no.', I('trn', { ph: 'e.g. 100527448300003' }))}
      ${L('Tax code', SEL('taxCode', TAXCODE))}${L('Default tax %', I('taxPct', { type: 'number', ph: 'e.g. 5' }))}
      ${L('Tax country', I('taxCountry', { ph: 'e.g. UAE / Pakistan' }))}</div>
      <p class="hint">The tax number prints under the client's address on quotations, proposals and invoices — e.g. "TRN # 100527448300003".</p>
    </div>
    <div class="card clpane ${tab === 'add' ? 'on' : ''}" data-pane="add">
      <div class="grid g2">${L('Customer type', SEL('type', TYPES))}${L('Sales rep', I('rep'))}${L('Source (how they found you)', SEL('source', SOURCES))}<span></span>
      ${L('Notes', TA('notes', 4), 2)}</div>
      <div style="margin-top:10px">${CHK('subscribed', '📰 Receives newsletters')}</div>
    </div>
    <div class="card clpane ${tab === 'job' ? 'on' : ''}" data-pane="job">
      <div class="grid g2">${L('Job status', SEL('jobStatus', JOBST))}${L('Job type', I('jobType', { ph: 'e.g. Tunnel farming – 2 acres' }))}
      ${L('Start date', I('jobStart', { type: 'date' }))}${L('Projected end', I('jobProjEnd', { type: 'date' }))}${L('End date', I('jobEnd', { type: 'date' }))}<span></span>
      ${L('Job description', TA('jobDesc', 4), 2)}</div>
    </div>
    <div class="card clpane ${tab === 'docs' ? 'on' : ''}" data-pane="docs">${docsPane(d)}</div>
    </div>
  </div>
  <div class="clfoot">${CHK('inactive', 'Client is inactive')}<span class="sp"></span>
    ${isNew ? '' : '<button class="btn danger" onclick="CL.del(\'' + w.id + '\')">🗑 Delete</button>'}
    <button class="btn ghost" onclick="CL.back()">Cancel</button><button class="btn pri" onclick="CL.save()">💾 Save client</button></div>
  </div>`;
  $$('.cltabs a').forEach(a => a.onclick = () => { tab = a.dataset.tab; $$('.cltabs a').forEach(x => x.classList.toggle('on', x === a)); $$('.clpane').forEach(p => p.classList.toggle('on', p.dataset.pane === tab)); });
}
function onInput(e) {
  const el = e.target; if (X.view !== 'cledit' || !el.dataset || !el.dataset.c || !w) return;
  const k = el.dataset.c;
  w[k] = el.type === 'checkbox' ? el.checked : el.value;
  if (k === 'name') { const x = $('.clpane input[disabled]'); if (x) x.value = el.value; }
  if ((k === 'address' && w.sameShip) || (k === 'sameShip' && w.sameShip)) { w.shipTo = w.address; const s = $('[data-c="shipTo"]'); if (s) s.value = w.shipTo; }
  if (k === 'shipTo' && w.shipTo !== w.address && w.sameShip) { w.sameShip = false; const s = $('[data-c="sameShip"]'); if (s) s.checked = false; }
}
function docsPane(d) {
  if (isNew) return '<p class="muted">Save the client first — then all their quotations, proposals and invoices appear here.</p>';
  const tbl = (title, rows, kind, cols) => `<h4>${title} (${rows.length})</h4>${rows.length ? `<table class="list" style="margin-bottom:6px"><thead><tr><th>No.</th><th>Date</th><th>Subject</th><th style="text-align:right">Amount</th><th>Status</th><th></th></tr></thead><tbody>${rows.slice().sort((a, b) => (a.date < b.date ? 1 : -1)).map(x => { const c = cols(x); return `<tr><td><b>${esc(x.no)}</b></td><td>${fdate(x.date)}</td><td>${esc(x.subject || x.title || '—')}</td><td style="text-align:right;white-space:nowrap">${esc(money(c.amt))}</td><td><span class="pill">${esc(c.st)}</span></td><td><button class="btn sm" onclick="${kind}">Open &amp; send</button></td></tr>`.replace('${ID}', x.id); }).join('')}</tbody></table>` : '<p class="clmini">None yet.</p>'}`;
  return tbl('📋 Quotations', d.q, "QP.go('edit','${ID}')", (x) => ({ amt: calc(x).grand, st: x.status || 'Draft' }))
    + tbl('📑 Proposals', d.p, "PR.edit('${ID}')", (x) => ({ amt: calc(x).grand, st: x.status || 'Draft' }))
    + tbl('🧾 Invoices', d.i, "INV.edit('${ID}')", (x) => { const f = invInfo(x); return { amt: f.t.grand, st: f.st + (f.bal > 0 && f.st !== 'Draft' && f.st !== 'Cancelled' ? ' • due ' + money(f.bal) : '') }; })
    + `<div class="clsend" style="margin-top:14px"><button class="btn pri" onclick="CL.saveThen('q')">📋 New Quotation</button><button class="btn pri" onclick="CL.saveThen('p')">📑 New Proposal</button><button class="btn pri" onclick="CL.saveThen('i')">🧾 New Invoice</button></div>
      <p class="hint">Open any document and use <b>Share / Send</b> to send it by WhatsApp or email — the client's mobile, main email and CC email are filled in.</p>`;
}
function saveClient() {
  if (!w) return false;
  w.name = String(w.name || '').trim();
  if (!w.name) { alert('Please enter the customer / company name.'); const n = $('[data-c="name"]'); if (n) n.focus(); return false; }
  const dup = S().clients.find(c => c.id !== w.id && key(c.name) === key(w.name));
  if (dup) { alert('Another client is already saved as "' + dup.name + '". Please use a different name.'); return false; }
  w.contact = fullName(w);
  if (w.sameShip) w.shipTo = w.address;
  const i = S().clients.findIndex(c => c.id === w.id);
  const rec = clone(w); rec.updatedAt = Date.now();
  if (i >= 0) S().clients[i] = rec; else { rec.createdAt = Date.now(); S().clients.unshift(rec); }
  isNew = false; X.save(true); toast('Client saved'); return true;
}

/* ---------- export ---------- */
function exportCsv() {
  const cols = [['name', 'Company'], ['contact', 'Contact person'], ['jobTitle', 'Job title'], ['mainPhone', 'Main phone'], ['workPhone', 'Work phone'], ['phone', 'Mobile / WhatsApp'], ['fax', 'Fax'],
    ['email', 'Main email'], ['cc', 'CC email'], ['website', 'Website'], ['other1', 'Other 1'], ['address', 'Bill to'], ['shipTo', 'Ship to'], ['currency', 'Currency'], ['terms', 'Payment terms'],
    ['creditLimit', 'Credit limit'], ['trnLabel', 'Tax ID type'], ['trn', 'Tax ID'], ['type', 'Customer type'], ['jobStatus', 'Job status'], ['inactive', 'Inactive']];
  const q = (v) => '"' + String(v ?? '').replace(/"/g, '""') + '"';
  const rows = [cols.map(c => q(c[1])).concat(q('Balance')).join(',')].concat(S().clients.map(c => cols.map(([k]) => q(k === 'inactive' ? (c[k] ? 'Yes' : '') : c[k])).concat(q(balanceOf(c))).join(',')));
  download(new Blob(['﻿' + rows.join('\r\n')], { type: 'text/csv' }), 'Clients ' + today() + '.csv');
}

/* ---------- wire up ---------- */
Object.assign(X.VIEWS, { clients: vClients, cledit: vEdit });
QP.addClient = () => X.go('cledit', 'new');
window.CL = {
  edit: (id) => { tab = 'addr'; X.go('cledit', id); },
  back: () => { w = null; X.go('clients'); },
  save: () => { if (saveClient()) render(); },
  saveThen: (kind) => { if (saveClient()) startFor(kind, w.id); },
  start: startFor,
  copyAddr: () => { w.shipTo = w.address; w.sameShip = false; const s = $('[data-c="shipTo"]'); if (s) s.value = w.shipTo; const c = $('[data-c="sameShip"]'); if (c) c.checked = false; },
  del: (id) => {
    const c = S().clients.find(x => x.id === id); if (!c) return;
    const d = docsOf(c), n = d.q.length + d.p.length + d.i.length;
    if (!confirm('Delete client "' + c.name + '"?' + (n ? '\n\nTheir ' + n + ' document(s) are kept — only the client record is removed.' : ''))) return;
    S().clients.splice(S().clients.indexOf(c), 1); X.save(true); w = null; X.go('clients'); toast('Client deleted');
  },
  exportCsv
};
// keep the Clients menu item highlighted while editing a client
$('#main').addEventListener('input', onInput); $('#main').addEventListener('change', onInput);
const mark = () => { if (X.view === 'cledit') $$('#nav a').forEach(a => a.classList.toggle('on', a.dataset.v === 'clients')); };
new MutationObserver(mark).observe($('#main'), { childList: true });
if (X.view === 'clients') X.go('clients');
})();
