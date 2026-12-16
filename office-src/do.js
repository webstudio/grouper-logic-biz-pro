/* ================= Delivery Orders – client module, letterhead PDF, live preview, delivered-by / received-by signatures ================= */
(function () {
'use strict';
const X = window.QPX; if (!X) return;
const { esc, $, $$, toast, download, openModal, closeModal, uid, clone, today, fdate } = X;
const S = () => X.S;
const co = (id) => X.co(id) || S().companies[0];
const key = (s) => String(s || '').toLowerCase().replace(/\s+/g, ' ').trim();
function P() { const s = S(); s.dos = s.dos || {}; s.dos.docs = s.dos.docs || []; return s.dos; }
const nextSeq = () => { const n = P().docs.map(d => +d.seq || 0); return n.length ? Math.max(...n) + 1 : 1; };
const STATES = ['Draft', 'Dispatched', 'Delivered', 'Cancelled'];
const DES = [['classic', 'Classic', 'Bordered table, company colour header'], ['modern', 'Modern', 'Title band, light rows, cards']];
const defs = () => { const s = S().settings; s.designs = s.designs || {}; return s.designs; };
const designOf = (r) => (r && r.design) || defs().do || 'classic';
const dmy = (d) => { if (!d) return ''; const [y, m, dd] = String(d).slice(0, 10).split('-'); return `${dd}/${m}/${y}`; };
const clientRec = (r) => (S().clients || []).find(c => c.id === r.clientId) || null;
const known = () => new Set((S().clients || []).map(x => x.id));
const docOf = (v, c) => { const cl = v.client || {}; if (cl.clientId && known().has(cl.clientId)) return cl.clientId === c.id; return cl.clientId === c.id || key(cl.name) === key(c.name); };
const ofClient = (c) => P().docs.filter(d => d.clientId === c.id || (!d.clientId && key(d.clientName) === key(c.name)));
const fileName = (r) => ('Delivery Order ' + r.no + (r.clientName ? ' - ' + r.clientName : '')).replace(/[\/\\:*?"<>|&]/g, ' ').replace(/\s+/g, ' ').trim() + '.pdf';
const addrOf = (c) => c.addr || [1, 2, 3, 4, 5].map(i => c['ship' + i] || c['bill' + i]).filter(Boolean).filter(l => key(l) !== key(c.name)).join(', ') || c.address || '';

function blank(clientId) {
  const c = (S().clients || []).find(x => x.id === clientId) || {}, seq = nextSeq(), d = today();
  const cid = (S().settings && S().settings.defaultCompany) || S().companies[0].id;
  return { id: uid(), seq, no: 'DO-' + d.slice(0, 4) + '-' + String(seq).padStart(4, '0'), companyId: cid, status: 'Draft', date: d, deliveryDate: d, design: defs().do || 'classic',
    clientId: c.id || '', clientName: c.name || '', contact: c.contact || c.primaryContact || '', phone: c.phone || c.mainPhone || '', address: addrOf(c), location: c.location || '',
    ref: '', srcType: '', srcId: '', srcNo: '', vehicle: '', driver: '', driverPhone: '', deliveredBy: '',
    items: [{ id: uid(), desc: '', spec: '', unit: 'Nos', qty: 1, del: 1, remarks: '' }], showOrdered: true, showRemarks: true,
    notes: 'Received the above goods in good order and condition.', dlv: { name: '', sig: '' }, recv: { name: c.contact || '', date: '', sig: '' },
    signs: [], sentLog: [], createdAt: Date.now(), updatedAt: Date.now() };
}

const css = document.createElement('style');
css.textContent = `.do-lay{grid-template-columns:minmax(0,1fr) 400px!important}@media(max-width:1100px){.do-lay{grid-template-columns:1fr!important}.do-lay .ps-side{position:static}}.do-lay .ps-side{max-height:calc(100vh - 24px);overflow:auto}
.do-it{width:100%;border-collapse:separate;border-spacing:0 6px}.do-it th{font-size:11px;text-transform:uppercase;letter-spacing:.5px;color:#6b7378;text-align:left;padding:0 4px}.do-it td{padding:0 4px;vertical-align:top}.do-it input,.do-it textarea{font-size:13px}.do-it textarea{min-height:38px;resize:vertical}
.do-it td.n{width:28px;font-weight:700;color:#6b7378;padding-top:10px;text-align:center}.do-it .x{border:1px solid var(--line);background:#fff;border-radius:8px;width:30px;height:34px;cursor:pointer}
.do-pick{display:grid;grid-template-columns:1fr 1fr;gap:8px}.do-pick button{background:#fff;border:1.5px solid var(--line);border-radius:10px;padding:7px;text-align:left;cursor:pointer;font:inherit}.do-pick button.on{border-color:var(--g,#006938);box-shadow:0 0 0 3px rgba(0,105,56,.14)}.do-pick b{display:block;font-size:12.5px}.do-pick small{display:block;font-size:10.5px;color:#6b7378}
.do-th{display:block;height:44px;border-radius:5px;margin-bottom:6px;position:relative;overflow:hidden;border:1px solid #d9ddda;background:#fff}.do-th.classic:before{content:'';position:absolute;left:8%;right:8%;top:40%;height:14%;background:#006938}.do-th.classic:after{content:'';position:absolute;left:8%;right:8%;top:54%;height:32%;background:repeating-linear-gradient(#fff 0 5px,#c9d3cc 5px 6px);border:1px solid #9aa}
.do-th.modern:before{content:'';position:absolute;left:0;right:0;top:0;height:30%;background:#006938}.do-th.modern:after{content:'';position:absolute;left:8%;right:8%;top:44%;height:42%;background:repeating-linear-gradient(#eef3f0 0 6px,#fff 6px 12px)}
.do-pv{background:#e9ece9;border-radius:10px;padding:8px;max-height:64vh;overflow:auto}.do-pv canvas{width:100%;display:block;background:#fff;box-shadow:0 1px 4px rgba(0,0,0,.18);margin-bottom:8px}
.do-sig{height:64px;border:1px dashed #b9c2bd;border-radius:8px;display:flex;align-items:center;justify-content:center;background:#fff;margin-top:6px}.do-sig img{max-height:58px;max-width:100%}
.pill.Dispatched{background:#fff4dc;color:#8a5a00}.pill.Delivered{background:#e3f3ea;color:#006938}.pill.Cancelled{background:#f3f4f4;color:#777}`;
document.head.appendChild(css);

/* ================= list ================= */
const fq = { q: '', st: '' };
function vList() {
  const L0 = P().docs, m = today().slice(0, 7);
  $('#main').innerHTML = `<div class="top"><h1>🚚 Delivery Orders</h1><button class="btn pri" onclick="DO.new()">➕ New delivery order</button></div>
  <div class="wrap"><div class="stats"><div class="stat"><span>Delivery orders</span><b>${L0.length}</b></div><div class="stat"><span>This month</span><b>${L0.filter(d => (d.date || '').slice(0, 7) === m).length}</b></div><div class="stat"><span>Out for delivery</span><b>${L0.filter(d => d.status === 'Dispatched').length}</b></div><div class="stat"><span>Delivered</span><b>${L0.filter(d => d.status === 'Delivered').length}</b></div></div>
  <div style="display:flex;gap:10px;margin:14px 0"><input class="i" id="doQ" placeholder="🔍 Search DO no., client, LPO, invoice, driver…" value="${esc(fq.q)}" style="flex:1"><select class="i" id="doS" style="width:180px"><option value="">All statuses</option>${STATES.map(s => `<option ${fq.st === s ? 'selected' : ''}>${s}</option>`).join('')}</select></div><div id="doL"></div></div>`;
  const draw = () => {
    const q = key(fq.q), L = L0.filter(d => (!fq.st || d.status === fq.st) && (!q || key([d.no, d.clientName, d.ref, d.srcNo, d.driver, d.vehicle].join(' ')).includes(q))).sort((a, b) => String(b.date).localeCompare(String(a.date)) || (b.seq || 0) - (a.seq || 0));
    $('#doL').innerHTML = L.length ? `<table class="list"><thead><tr><th>DO no.</th><th>Date</th><th>Client</th><th>Ref.</th><th>Items</th><th>Driver / vehicle</th><th>Status</th><th></th></tr></thead><tbody>${L.map(d => { const cr = clientRec(d); return `<tr>
      <td><a href="#" onclick="DO.edit('${d.id}');return false" style="font-weight:700;color:var(--ink)">${esc(d.no)}</a></td><td>${fdate(d.deliveryDate || d.date)}</td>
      <td>${cr ? `<a href="#" onclick="CL.edit('${cr.id}');return false" style="color:var(--ink);font-weight:600">${esc(d.clientName)}</a>` : `<b>${esc(d.clientName || '—')}</b>`}<br><small class="muted">${esc(d.location || d.address || '')}</small></td>
      <td>${esc([d.ref && 'LPO ' + d.ref, d.srcNo].filter(Boolean).join(' · '))}</td><td>${(d.items || []).filter(x => x.desc).length}</td><td>${esc([d.driver, d.vehicle].filter(Boolean).join(' · '))}</td>
      <td><span class="pill ${esc(d.status)}">${esc(d.status)}</span></td><td style="white-space:nowrap"><button class="btn sm" onclick="DO.pdf('${d.id}')" title="PDF">📄</button> <button class="btn sm" onclick="DO.send('${d.id}')" title="Send">📤</button> <button class="btn sm" onclick="DO.dup('${d.id}')" title="Copy">⧉</button> <button class="btn sm ghost" onclick="DO.del('${d.id}')" title="Delete">🗑</button></td></tr>`; }).join('')}</tbody></table>`
      : `<div class="card empty"><div style="font-size:42px">🚚</div><p>${L0.length ? 'No delivery orders match.' : 'No delivery orders yet. Make one from the client page, or copy the items from a quotation or invoice.'}</p>${L0.length ? '' : '<button class="btn pri" onclick="DO.new()">➕ New delivery order</button>'}</div>`;
  };
  $('#doQ').oninput = () => { fq.q = $('#doQ').value; draw(); }; $('#doS').onchange = () => { fq.st = $('#doS').value; draw(); }; draw();
}

/* ================= editor ================= */
let W = null;
function sources(r) {
  const c = clientRec(r) || { id: r.clientId, name: r.clientName }; if (!c.name) return [];
  const q = (S().quotes || []).filter(v => docOf(v, c)).map(v => ({ t: 'quote', id: v.id, no: v.no, date: v.date, label: 'Quotation ' + v.no, v }));
  const i = (S().invoices || []).filter(v => v.state !== 'Cancelled' && docOf(v, c)).map(v => ({ t: 'invoice', id: v.id, no: v.no, date: v.date, label: (v._doc && v._doc.title || 'Invoice') + ' ' + v.no, v }));
  return i.concat(q).sort((a, b) => String(b.date).localeCompare(String(a.date)));
}
function vEdit(id) {
  const old = P().docs.find(d => d.id === id); if (!old && !W) return X.go('dos');
  if (old && (!W || W.id !== old.id)) W = clone(old);
  const r = W, isNew = !P().docs.some(d => d.id === r.id), cls = (S().clients || []).slice().sort((a, b) => String(a.name).localeCompare(b.name)), src = sources(r);
  const F = (l, f, o = {}) => `<label class="f"${o.span ? ` style="grid-column:span ${o.span}"` : ''}>${l}<input class="i"${o.type ? ` type="${o.type}"` : ''} data-f="${f}" value="${esc(r[f] ?? '')}"${o.ph ? ` placeholder="${esc(o.ph)}"` : ''}></label>`;
  const sigBox = (w, t) => `<div><b style="font-size:13px">${t}</b><div class="grid g2" style="margin-top:6px"><label class="f">Name<input class="i" data-sg="${w}:name" value="${esc(r[w].name || '')}"></label>${w === 'recv' ? `<label class="f">Date received<input class="i" type="date" data-sg="recv:date" value="${esc(r.recv.date || '')}"></label>` : '<span></span>'}</div>
      <div class="do-sig">${r[w].sig ? `<img src="${r[w].sig}">` : `<span class="muted" style="font-size:12px">${w === 'recv' ? 'Signed on delivery – here, by the driver in the team app, or by the client in the customer app' : 'Sign here, or the driver signs in the team app'}</span>`}</div>
      <div style="display:flex;gap:6px;margin-top:6px"><button class="btn sm" data-sigd="${w}">✍️ Sign</button><label class="btn sm">⬆ Upload<input type="file" accept="image/*" hidden data-sigu="${w}"></label>${r[w].sig ? `<button class="btn sm ghost" data-sigx="${w}">✕</button>` : ''}</div></div>`;
  $('#main').innerHTML = `<div class="top"><h1>🚚 Delivery order <span class="wt-ref">${esc(r.no)}</span></h1><button class="btn" onclick="QP.go('dos')">← All delivery orders</button><button class="btn" onclick="DO.pdfCur()">📄 PDF</button>${!isNew ? `<button class="btn" onclick="DO.send('${r.id}')">📤 Send</button>` : ''}<button class="btn pri" onclick="DO.save()">💾 Save</button></div>
  <div class="wrap"><div class="ps-lay do-lay"><div>
    <div class="ps-card"><h3>Delivery order</h3><div class="grid g3">
      <label class="f">Company<select class="i" data-f="companyId">${S().companies.map(c => `<option value="${c.id}"${c.id === r.companyId ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
      ${F('DO no.', 'no')}${F('DO date', 'date', { type: 'date' })}${F('Delivery date', 'deliveryDate', { type: 'date' })}${F('LPO / PO / reference no.', 'ref')}
      <label class="f">Copy items from<select class="i" id="doSrc"><option value="">${src.length ? '— choose a quotation or invoice —' : 'No quotations or invoices for this client'}</option>${src.map(x => `<option value="${x.t}:${x.id}"${r.srcId === x.id ? ' selected' : ''}>${esc(x.label)} · ${fdate(x.date)}</option>`).join('')}</select></label></div></div>
    <div class="ps-card"><h3>Deliver to</h3><div class="grid g3">
      <label class="f" style="grid-column:span 2">Client<select class="i" data-f="clientId"><option value="">— choose client —</option>${cls.map(c => `<option value="${c.id}"${c.id === r.clientId ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>${F('Contact person', 'contact')}
      ${F('Client name on the DO', 'clientName', { span: 2 })}${F('Phone', 'phone')}${F('Delivery address', 'address', { span: 2 })}${F('Location / area', 'location')}</div></div>
    <div class="ps-card"><h3>Transport</h3><div class="grid g3">${F('Vehicle no.', 'vehicle', { ph: 'e.g. DXB L 12345' })}${F('Driver name', 'driver')}${F('Driver phone', 'driverPhone')}${F('Delivered by (company / person)', 'deliveredBy', { span: 3, ph: co(r.companyId).name })}</div></div>
    <div class="ps-card"><h3 style="display:flex;justify-content:space-between;align-items:center">Items <span style="display:flex;gap:12px;text-transform:none;letter-spacing:0;font-weight:500;font-size:12.5px"><label><input type="checkbox" data-chk="showOrdered" ${r.showOrdered !== false ? 'checked' : ''}> Ordered qty column</label><label><input type="checkbox" data-chk="showRemarks" ${r.showRemarks !== false ? 'checked' : ''}> Remarks column</label></span></h3>
      <table class="do-it"><thead><tr><th></th><th>Description</th><th style="width:90px">Unit</th><th style="width:80px">Ordered</th><th style="width:80px">Delivered</th><th style="width:150px">Remarks</th><th></th></tr></thead><tbody>
      ${r.items.map((x, i) => `<tr><td class="n">${i + 1}</td><td><textarea class="i" rows="1" data-it="${i}:desc" placeholder="Item / material description">${esc(x.desc || '')}</textarea>${x.spec ? `<input class="i" data-it="${i}:spec" value="${esc(x.spec)}" style="margin-top:4px;font-size:12px;color:#555">` : ''}</td>
        <td><input class="i" data-it="${i}:unit" value="${esc(x.unit || '')}" list="doUnits"></td><td><input class="i" type="number" step="any" data-it="${i}:qty" value="${esc(x.qty ?? '')}"></td><td><input class="i" type="number" step="any" data-it="${i}:del" value="${esc(x.del ?? '')}"></td>
        <td><input class="i" data-it="${i}:remarks" value="${esc(x.remarks || '')}"></td><td><button class="x" data-ix="${i}" title="Remove">✕</button></td></tr>`).join('')}</tbody></table>
      <datalist id="doUnits">${['Nos', 'Pcs', 'Set', 'Box', 'Carton', 'Bag', 'Roll', 'Kg', 'Ltr', 'Mtr', 'Sq.m', 'Lot', 'Job', 'Treatment'].map(u => `<option>${u}</option>`).join('')}</datalist>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:4px"><button class="btn sm" data-iadd>＋ Add item</button><button class="btn sm" data-iall title="Delivered = ordered for every item">✔ Delivered = ordered</button></div></div>
    <div class="ps-card"><h3>Notes &amp; sign-off</h3><label class="f">Note above the signatures<textarea class="i" rows="2" data-f="notes">${esc(r.notes || '')}</textarea></label>
      <div class="grid g2" style="margin-top:12px">${sigBox('dlv', 'Delivered by')}${sigBox('recv', 'Received by')}</div>${window.QPSTAMP ? QPSTAMP.toggle(r, co(r.companyId), '[DO._cur(), DO.queue]') : ''}</div>
  </div>
  <div class="ps-side"><div class="ps-card"><h3 style="display:flex;justify-content:space-between;align-items:center">🎨 Layout <a id="doDef" style="font-size:11.5px;font-weight:600;color:var(--g);cursor:pointer;text-transform:none;letter-spacing:0">${designOf(r) === (defs().do || 'classic') ? '★ Default layout' : '☆ Make this the default'}</a></h3>
      <div class="do-pick">${DES.map(([k, nm, s]) => `<button type="button" class="${k === designOf(r) ? 'on' : ''}" data-ds="${k}"><i class="do-th ${k}"></i><b>${nm}</b><small>${s}</small></button>`).join('')}</div>
      <div style="display:flex;justify-content:space-between;align-items:center;margin:12px 0 6px"><b style="font-size:12.5px">👁 Live preview <small class="muted" id="doPvN" style="font-weight:500"></small></b><button class="btn sm" id="doFullB">🔍 Full preview</button></div>
      <div class="do-pv" id="doPv"></div></div>
    <div class="ps-card"><h3>Status</h3><select class="i" data-f="status">${STATES.map(s => `<option ${r.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
      <button class="btn pri" style="width:100%;margin-top:12px" onclick="DO.save()">💾 Save delivery order</button><button class="btn" style="width:100%;margin-top:8px" onclick="DO.savePdf()">📄 Save & PDF</button></div>
    ${(r.sentLog || []).length ? `<div class="ps-card"><h3>Sent</h3>${r.sentLog.map(s => `<div style="font-size:12.5px;padding:3px 0">📤 ${esc(s.via)} · ${new Date(s.at).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</div>`).join('')}</div>` : ''}
  </div></div></div>`;
  $$('[data-f]').forEach(el => el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', () => {
    const f = el.dataset.f; r[f] = el.value;
    if (f === 'clientId' && el.value) { const c = S().clients.find(x => x.id === el.value); if (c) { Object.assign(r, { clientName: c.name, contact: c.contact || c.primaryContact || r.contact, phone: c.phone || c.mainPhone || r.phone, address: addrOf(c) || r.address, location: c.location || r.location, srcType: '', srcId: '', srcNo: '' }); r.recv.name = r.recv.name || c.contact || ''; return fresh(); } }
    if (f === 'status' && el.value === 'Delivered' && !r.recv.date) r.recv.date = today();
    queue();
  }));
  $$('[data-chk]').forEach(el => el.onchange = () => { r[el.dataset.chk] = el.checked; queue(); });
  $$('[data-it]').forEach(el => el.oninput = () => { const [i, k] = el.dataset.it.split(':'); r.items[+i][k] = (k === 'qty' || k === 'del') ? (el.value === '' ? '' : +el.value) : el.value; queue(); });
  $$('[data-ix]').forEach(b => b.onclick = () => { r.items.splice(+b.dataset.ix, 1); if (!r.items.length) r.items.push({ id: uid(), desc: '', unit: 'Nos', qty: 1, del: 1, remarks: '' }); fresh(); });
  $('[data-iadd]').onclick = () => { r.items.push({ id: uid(), desc: '', unit: 'Nos', qty: 1, del: 1, remarks: '' }); fresh(); };
  $('[data-iall]').onclick = () => { r.items.forEach(x => x.del = x.qty); fresh(); };
  $('#doSrc').onchange = () => {
    const [t, id] = $('#doSrc').value.split(':'); if (!id) return; const x = sources(r).find(s => s.id === id); if (!x) return;
    const L = (x.v.items || []).filter(i => (i.type || 'item') === 'item' && (i.desc || i.building));
    if (r.items.some(i => i.desc) && !confirm('Replace the items with the ' + L.length + ' item(s) of ' + x.label + '?')) { $('#doSrc').value = r.srcId ? r.srcType + ':' + r.srcId : ''; return; }
    r.items = L.map(i => ({ id: uid(), desc: [i.building && i.desc && !String(i.desc).includes(i.building) ? i.building + ' – ' : '', i.desc || i.building].join(''), spec: i.spec || '', unit: i.unit || 'Nos', qty: +i.qty || 1, del: +i.qty || 1, remarks: '' }));
    Object.assign(r, { srcType: t, srcId: id, srcNo: x.label, ref: r.ref || x.v.lpo || x.v.po || x.v.ref || '' }); toast(L.length + ' item(s) copied from ' + x.label); fresh();
  };
  $$('[data-sg]').forEach(el => el.oninput = () => { const [w, k] = el.dataset.sg.split(':'); r[w][k] = el.value; queue(); });
  $$('[data-sigx]').forEach(b => b.onclick = () => { r[b.dataset.sigx].sig = ''; fresh(); });
  $$('[data-sigu]').forEach(el => el.onchange = async () => { const f = el.files[0]; if (!f) return; const fr = new FileReader(); fr.onload = () => { r[el.dataset.sigu].sig = fr.result; fresh(); }; fr.readAsDataURL(f); });
  $$('[data-sigd]').forEach(b => b.onclick = () => pad(b.dataset.sigd === 'dlv' ? 'Delivered by' : 'Received by', (img) => { r[b.dataset.sigd].sig = img; if (b.dataset.sigd === 'recv' && !r.recv.date) r.recv.date = today(); fresh(); }));
  $$('[data-ds]').forEach(b => b.onclick = () => { r.design = b.dataset.ds; $$('[data-ds]').forEach(x => x.classList.toggle('on', x === b)); $('#doDef').textContent = r.design === (defs().do || 'classic') ? '★ Default layout' : '☆ Make this the default'; draw(); });
  $('#doDef').onclick = () => { defs().do = designOf(r); X.save(true); $('#doDef').textContent = '★ Default layout'; toast('New delivery orders will use this layout'); };
  $('#doFullB').onclick = full;
  draw();
}
const fresh = () => { const y = $('#main').scrollTop || window.scrollY; vEdit(); try { $('#main').scrollTop = y; window.scrollTo(0, y); } catch (e) { } };
function pad(title, cb) {
  openModal(`<h2>✍️ ${esc(title)}</h2><p class="s">Sign with the mouse, a touch screen or a pen.</p><div style="border:1.5px dashed #9cc9b0;border-radius:10px;background:#fff"><canvas id="doPad" style="width:100%;height:170px;display:block;touch-action:none;cursor:crosshair"></canvas></div>
    <div style="display:flex;gap:10px;margin-top:12px"><button class="btn" id="doPadX">Clear</button><span style="flex:1"></span><button class="btn ghost" onclick="QP.closeModal()">Cancel</button><button class="btn pri" id="doPadOk">Use this signature</button></div>`);
  const cv = $('#doPad'), b = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = b.width * dpr; cv.height = b.height * dpr;
  const g = cv.getContext('2d'); g.scale(dpr, dpr); g.lineWidth = 2.4; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#0b2a6b';
  let on = false, used = false, last = null; const pt = (e) => { const q = cv.getBoundingClientRect(); return [e.clientX - q.left, e.clientY - q.top]; };
  cv.onpointerdown = (e) => { on = used = true; last = pt(e); cv.setPointerCapture(e.pointerId); };
  cv.onpointermove = (e) => { if (!on) return; const p = pt(e); g.beginPath(); g.moveTo(...last); g.lineTo(...p); g.stroke(); last = p; };
  cv.onpointerup = cv.onpointercancel = () => { on = false; };
  $('#doPadX').onclick = () => { g.clearRect(0, 0, cv.width, cv.height); used = false; };
  $('#doPadOk').onclick = () => { if (!used) return toast('Please sign in the box first'); closeModal(); cb(cv.toDataURL('image/png')); };
}
function save() {
  const r = W; if (!r) return false;
  if (!String(r.clientName || '').trim()) { toast('Choose the client'); return false; }
  r.items = r.items.filter(x => String(x.desc || '').trim() || (P().docs.length === 0 && false)); if (!r.items.length) { r.items.push({ id: uid(), desc: '', unit: 'Nos', qty: 1, del: 1, remarks: '' }); toast('Add at least one item'); fresh(); return false; }
  if (r.status === 'Delivered' && !r.deliveredAt) r.deliveredAt = Date.now();
  const out = clone(r); out.updatedAt = Date.now();
  const i = P().docs.findIndex(x => x.id === out.id); if (i < 0) P().docs.push(out); else P().docs[i] = out;
  X.save(true); toast('Delivery order ' + out.no + ' saved'); W = clone(out); vEdit(out.id); return true;
}
function newDoc(clientId, src) { W = blank(typeof clientId === 'string' ? clientId : ''); X.go('doedit'); if (src) setTimeout(() => { const s = $('#doSrc'); if (s) { s.value = src; s.onchange(); } }, 60); }
function dup(id) { const o = P().docs.find(d => d.id === id); if (!o) return; const r = clone(o), b = blank(o.clientId); Object.assign(r, { id: b.id, seq: b.seq, no: b.no, date: today(), deliveryDate: today(), status: 'Draft', deliveredAt: 0, signs: [], signsRemoved: [], sentLog: [], dlv: { name: o.dlv.name, sig: '' }, recv: { name: o.recv.name, date: '', sig: '' }, createdAt: Date.now(), updatedAt: Date.now() }); W = r; X.go('doedit'); toast('Copied – check the quantities'); }
function del(id) { const r = P().docs.find(x => x.id === id); if (!r || !confirm('Delete delivery order ' + r.no + '?')) return; P().docs = P().docs.filter(x => x.id !== id); X.save(true); vList(); }

/* ================= PDF (jsPDF – the preview draws the same commands) ================= */
function build(doc, r) {
  const c = co(r.companyId), d = designOf(r), M = 15, W0 = 210, H0 = 297, CW = W0 - 2 * M;
  const rgb = (h) => X.hex2rgb ? X.hex2rgb(h) : [0, 105, 56], main = rgb(c.color || '#006938'), tint = main.map(v => Math.round(v + (255 - v) * .9));
  const clean = (t) => String(t ?? '').replace(/[–—]/g, '-').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/•/g, '•').replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF•]/g, '');
  const logo = X.logoOf(c), QS = window.QPRS ? QPRS.list(r) : [];
  const dSig = r.dlv.sig || ((QS.find(s => /driver|deliver/i.test(s.role || '')) || {}).img || '');
  const rS = QS.find(s => /receiv|customer|client/i.test(s.role || '')) || {};
  const rSig = r.recv.sig || rS.img || '', rName = r.recv.name || rS.name || '', rDate = r.recv.date || (rS.at ? new Date(rS.at).toISOString().slice(0, 10) : '');
  const head = (first) => {
    if (window.QPLH) QPLH.header(doc, c, { M, W: W0, logo, ly: 11, ls: 19, nx: M + 23, ny: 19.5, ty: 25, tsz: 8.3, cy: 14, barY: 33, bars: [[33, 1.6], [35.2, .6, 'acc']], clean, ct: [c.phone && 'Ph: ' + c.phone, c.email, c.web, c.ntn && (c.taxIdLabel || 'NTN') + ': ' + c.ntn].filter(Boolean) });
    if (!first) { doc.setFont('helvetica', 'bold'); doc.setFontSize(10); doc.setTextColor(...main); doc.text(clean('DELIVERY ORDER ' + r.no + ' (continued)'), M, 44); return 49; }
    return 0;
  };
  // columns
  const cols = [['#', 9, 'c'], ['DESCRIPTION', 0, 'l'], ['UNIT', 18, 'c']].concat(r.showOrdered !== false ? [['ORDERED', 20, 'c']] : []).concat([['DELIVERED', 22, 'c']]).concat(r.showRemarks !== false ? [['REMARKS', 32, 'l']] : []);
  cols[1][1] = CW - cols.reduce((s, x) => s + x[1], 0);
  const qf = (v) => v === '' || v == null ? '' : String(+(+v).toFixed(3));
  doc.setFontSize(9);
  const rows = r.items.filter(x => String(x.desc || '').trim()).map((x, i) => {
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9.2); const dl = doc.splitTextToSize(clean(x.desc), cols[1][1] - 4);
    doc.setFontSize(7.8); const sl = x.spec ? doc.splitTextToSize(clean(x.spec), cols[1][1] - 4) : [];
    const rl = r.showRemarks !== false && x.remarks ? (doc.setFontSize(8.2), doc.splitTextToSize(clean(x.remarks), 28)) : [];
    const h = Math.max(dl.length * 4.1 + sl.length * 3.4, rl.length * 3.6) + 4.2;
    return { x, i, dl, sl, rl, h: Math.max(h, 8) };
  });
  const FOOT = 18, SIGN = 52; let pages = [], total = 1;
  const plan = (start) => { pages = []; let y0 = start, cur = []; rows.forEach((w) => { if (y0 + w.h > H0 - FOOT - 4 && cur.length) { pages.push(cur); cur = []; y0 = 57; } cur.push(w); y0 += w.h; }); pages.push(cur); doc.setFontSize(9); const nl = r.notes ? doc.splitTextToSize(clean(r.notes), CW).length * 4.2 + 3 : 0; total = pages.length + (y0 + 8 + nl + SIGN > H0 - FOOT ? 1 : 0); };
  const foot = (n) => {
    doc.setDrawColor(...main); doc.setLineWidth(.4); doc.line(M, H0 - 15, W0 - M, H0 - 15);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(7.4); doc.setTextColor(110);
    doc.text(clean([c.address, c.phone, c.email].filter(Boolean).join('  |  ')), M, H0 - 10, { maxWidth: CW - 30 });
    doc.text('Page ' + n + ' of ' + total, W0 - M, H0 - 10, { align: 'right' });
  };
  const thead = (y) => {
    let x = M; const hh = 8;
    if (d === 'classic') { doc.setFillColor(...main); doc.rect(M, y, CW, hh, 'F'); doc.setTextColor(255); }
    else { doc.setFillColor(...tint); doc.rect(M, y, CW, hh, 'F'); doc.setDrawColor(...main); doc.setLineWidth(.5); doc.line(M, y + hh, W0 - M, y + hh); doc.setTextColor(...main); }
    doc.setFont('helvetica', 'bold'); doc.setFontSize(8);
    cols.forEach(([t, w, a]) => { doc.text(t, a === 'c' ? x + w / 2 : x + 2, y + 5.3, a === 'c' ? { align: 'center' } : {}); x += w; });
    return y + hh;
  };
  const row = (w, y, zebra) => {
    let x = M; const { h } = w;
    if (d === 'modern' && zebra) { doc.setFillColor(247, 249, 248); doc.rect(M, y, CW, h, 'F'); }
    doc.setTextColor(30);
    cols.forEach(([t, cw, a], k) => {
      doc.setFont('helvetica', 'normal'); doc.setFontSize(9.2);
      if (k === 0) doc.text(String(w.i + 1), x + cw / 2, y + 5.3, { align: 'center' });
      else if (t === 'DESCRIPTION') { doc.text(w.dl, x + 2, y + 5.3); if (w.sl.length) { doc.setFontSize(7.8); doc.setTextColor(110); doc.text(w.sl, x + 2, y + 5.3 + w.dl.length * 4.1); doc.setTextColor(30); } }
      else if (t === 'UNIT') doc.text(clean(w.x.unit || ''), x + cw / 2, y + 5.3, { align: 'center' });
      else if (t === 'ORDERED') doc.text(qf(w.x.qty), x + cw / 2, y + 5.3, { align: 'center' });
      else if (t === 'DELIVERED') { doc.setFont('helvetica', 'bold'); const short = w.x.del !== '' && w.x.qty !== '' && +w.x.del < +w.x.qty; if (short) doc.setTextColor(176, 96, 0); doc.text(qf(w.x.del), x + cw / 2, y + 5.3, { align: 'center' }); doc.setTextColor(30); }
      else if (t === 'REMARKS') { doc.setFontSize(8.2); doc.text(w.rl, x + 2, y + 5.3); }
      x += cw;
    });
    doc.setDrawColor(d === 'classic' ? 120 : 220); doc.setLineWidth(d === 'classic' ? .25 : .2);
    if (d === 'classic') { let xx = M; doc.rect(M, y, CW, h); cols.forEach(([, cw], k) => { if (k) doc.line(xx, y, xx, y + h); xx += cw; }); }
    else doc.line(M, y + h, W0 - M, y + h);
    return y + h;
  };
  // page 1 top
  head(true);
  if (d === 'modern') { doc.setFillColor(...main); doc.rect(M, 41, CW, 13, 'F'); doc.setTextColor(255); doc.setFont('helvetica', 'bold'); doc.setFontSize(17); doc.text('DELIVERY ORDER', M + 5, 50); doc.setFontSize(9.5); doc.text(clean(r.no), W0 - M - 5, 46.5, { align: 'right' }); doc.setFont('helvetica', 'normal'); doc.setFontSize(8.4); doc.text(clean('Date ' + dmy(r.date)), W0 - M - 5, 51, { align: 'right' }); }
  else { doc.setTextColor(...main); doc.setFont('helvetica', 'bold'); doc.setFontSize(20); doc.text('DELIVERY ORDER', M, 50); }
  // meta (right) – classic: table; modern: under band
  const meta = [['DO No.', r.no], ['DO Date', dmy(r.date)], ['Delivery date', dmy(r.deliveryDate)], r.ref && ['LPO / Ref.', r.ref], r.srcNo && ['Against', r.srcNo]].filter(Boolean);
  let by = 60;
  if (d === 'classic') {
    const mx = W0 - M - 74; let my = 41; doc.setLineWidth(.25); doc.setDrawColor(120);
    meta.forEach(([k, v]) => { doc.setFillColor(...tint); doc.rect(mx, my, 28, 6, 'FD'); doc.rect(mx + 28, my, 46, 6); doc.setFont('helvetica', 'bold'); doc.setFontSize(8); doc.setTextColor(...main); doc.text(k, mx + 2, my + 4.1); doc.setFont('helvetica', 'normal'); doc.setTextColor(30); doc.text(clean(v).slice(0, 34), mx + 30, my + 4.1); my += 6; });
    by = Math.max(60, my + 5);
  } else {
    let mx = M; const w = CW / meta.length; meta.forEach(([k, v]) => { doc.setFont('helvetica', 'bold'); doc.setFontSize(7); doc.setTextColor(120); doc.text(k.toUpperCase(), mx, 60); doc.setFont('helvetica', 'bold'); doc.setFontSize(9.4); doc.setTextColor(30); let t = clean(v); while (t.length > 3 && doc.getTextWidth(t) > w - 3) t = t.slice(0, -2).trimEnd() + '…'; doc.text(t, mx, 65); mx += w; });
    by = 71;
  }
  // deliver-to and transport boxes
  const bw = (CW - 6) / 2, L1 = [r.clientName, r.contact && 'Attn: ' + r.contact, r.phone && 'Ph: ' + r.phone, r.address, r.location].filter(Boolean), L2 = [['Vehicle no.', r.vehicle], ['Driver', r.driver], ['Driver phone', r.driverPhone], ['Delivered by', r.deliveredBy || c.name]].filter(x => x[1]);
  doc.setFontSize(8.8); const l1 = []; L1.forEach((t, i) => { doc.setFont('helvetica', i === 0 ? 'bold' : 'normal'); doc.splitTextToSize(clean(t), bw - 8).forEach(s => l1.push([s, i === 0])); });
  doc.setFont('helvetica', 'bold'); doc.setFontSize(9); const L2w = L2.map(([k, v]) => [k, doc.splitTextToSize(clean(v), bw - 33)]);
  const l2h = L2w.reduce((t, [, ls]) => t + ls.length * 4.1 + 0.8, 0);
  const bh = Math.max(l1.length * 4.3, l2h) + 13;
  [[M, 'DELIVER TO'], [M + bw + 6, 'TRANSPORT']].forEach(([x, t]) => {
    if (d === 'classic') { doc.setDrawColor(120); doc.setLineWidth(.25); doc.rect(x, by, bw, bh); doc.setFillColor(...main); doc.rect(x, by, bw, 6.5, 'F'); doc.setTextColor(255); }
    else { doc.setFillColor(247, 249, 248); doc.rect(x, by, bw, bh, 'F'); doc.setFillColor(...main); doc.rect(x, by, 1.4, bh, 'F'); doc.setTextColor(...main); }
    doc.setFont('helvetica', 'bold'); doc.setFontSize(8.2); doc.text(t, x + 4, by + 4.6);
  });
  let ty = by + 11.5; doc.setTextColor(30); l1.forEach(([s, b]) => { doc.setFont('helvetica', b ? 'bold' : 'normal'); doc.setFontSize(b ? 9.6 : 8.8); doc.text(s, M + 4, ty); ty += 4.3; });
  ty = by + 11.5; L2w.forEach(([k, ls]) => { doc.setFont('helvetica', 'normal'); doc.setFontSize(8.2); doc.setTextColor(110); doc.text(k, M + bw + 10, ty); doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor(30); doc.text(ls, M + bw + 38, ty); ty += ls.length * 4.1 + 0.8; });
  if (!L2.length) { doc.setFont('helvetica', 'normal'); doc.setFontSize(8.4); doc.setTextColor(150); doc.text('-', M + bw + 10, by + 11.5); }
  // items
  let y = thead(by + bh + 6); plan(y);
  pages.forEach((pg, pi) => {
    if (pi > 0) { foot(pi); doc.addPage(); y = thead(head(false)); }
    pg.forEach((w, k) => { y = row(w, y, k % 2 === 1); });
  });
  // totals line
  const tq = r.items.reduce((s, x) => s + (+x.qty || 0), 0), td = r.items.reduce((s, x) => s + (+x.del || 0), 0);
  doc.setFont('helvetica', 'bold'); doc.setFontSize(8.6); doc.setTextColor(...main);
  doc.text(clean(`Total items: ${rows.length}` + (r.showOrdered !== false ? `   ·   Ordered: ${qf(tq)}` : '') + `   ·   Delivered: ${qf(td)}`), W0 - M, y + 5, { align: 'right' }); y += 8;
  // sign-off
  doc.setFont('helvetica', 'italic'); doc.setFontSize(9); const nlh = r.notes ? doc.splitTextToSize(clean(r.notes), CW).length * 4.2 + 3 : 0;
  if (y + nlh + SIGN > H0 - FOOT) { foot(pages.length); doc.addPage(); head(false); y = 52; }
  if (r.notes) { doc.setFont('helvetica', 'italic'); doc.setFontSize(9); doc.setTextColor(60); const nl = doc.splitTextToSize(clean(r.notes), CW); doc.text(nl, M, y + 3); y += nl.length * 4.2 + 3; }
  const sw = (CW - 8) / 2, stp = window.QPSTAMP ? QPSTAMP.src(r, c) : '';
  [[M, 'DELIVERED BY', dSig, r.dlv.name || r.driver, ''], [M + sw + 8, 'RECEIVED BY', rSig, rName, rDate]].forEach(([x, t, sig, nm, dt]) => {
    if (d === 'classic') { doc.setDrawColor(120); doc.setLineWidth(.25); doc.rect(x, y, sw, SIGN - 6); } else { doc.setDrawColor(215); doc.setLineWidth(.3); doc.rect(x, y, sw, SIGN - 6); doc.setFillColor(...main); doc.rect(x, y, sw, 1.2, 'F'); }
    doc.setFont('helvetica', 'bold'); doc.setFontSize(8.4); doc.setTextColor(...main); doc.text(t, x + 4, y + 6);
    if (sig) try { doc.addImage(sig, /png/i.test(sig.slice(0, 30)) ? 'PNG' : 'JPEG', x + 4, y + 8, Math.min(60, sw - 8), 18); } catch (e) { }
    doc.setDrawColor(160); doc.line(x + 4, y + 28, x + sw - 4, y + 28);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(8.4); doc.setTextColor(60);
    doc.text(clean('Name: ' + (nm || '')), x + 4, y + 33); doc.text(clean('Date: ' + (dt ? dmy(dt) : '')), x + 4, y + 38);
    doc.text(t === 'RECEIVED BY' ? 'Signature & stamp' : (stp ? 'Signature & stamp' : 'Signature'), x + sw - 4, y + 33, { align: 'right' });
    if (t === 'DELIVERED BY' && stp) QPSTAMP.pdf(doc, stp, x + sw - 20, y + 15.5, 25);
  });
  foot(total);
  return doc;
}
async function buildPDF(r) {
  const { jsPDF } = window.jspdf, doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
  if (window.QPLH && QPLH.ready) await QPLH.ready;
  build(doc, r); if (window.QPRS) QPRS.append(doc, r, 'do'); return doc;
}
/* ---------- preview: same drawing on canvases ---------- */
let tmr = null, seq = 0;
async function canvases(r, px) { const doc = new QPCDoc({ format: 'a4' }); if (window.QPLH && QPLH.ready) await QPLH.ready; build(doc, r); if (window.QPRS) QPRS.append(doc, r, 'do'); return doc.render(px); }
async function draw() {
  const r = W, box = $('#doPv'); if (!r || !box || !window.QPCDoc) return; const my = ++seq;
  try { const cv = await canvases(r, Math.max(2.5, (box.clientWidth - 18) * 2 / 210)); if (my !== seq) return; box.replaceChildren(...cv); const n = $('#doPvN'); if (n) n.textContent = cv.length + ' page' + (cv.length > 1 ? 's' : ''); }
  catch (e) { console.error(e); box.innerHTML = '<div class="muted" style="padding:14px;font-size:12.5px">Could not draw the preview: ' + esc(e.message || e) + '</div>'; }
}
const queue = () => { clearTimeout(tmr); tmr = setTimeout(draw, 400); };
async function full() {
  const r = W; if (!r) return;
  openModal(`<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:10px"><h2 style="margin:0">Preview – delivery order ${esc(r.no)}</h2><div style="display:flex;gap:8px"><button class="btn" onclick="DO.pdfCur()">📄 PDF</button><button class="btn" onclick="QP.closeModal()">Close</button></div></div><div id="doFull" class="do-pv" style="max-height:76vh;padding:14px"></div>`);
  const m = $('.modal'); if (m) m.style.maxWidth = '900px';
  const box = $('#doFull'); box.replaceChildren(...await canvases(r, 6)); $$('#doFull canvas').forEach(c => { c.style.maxWidth = '794px'; c.style.margin = '0 auto 14px'; });
}
async function pdfOf(r) { try { toast('Building PDF…'); const d = await buildPDF(r); download(d.output('blob'), fileName(r)); return true; } catch (e) { console.error(e); toast('Could not build the PDF: ' + (e && e.message || e)); return false; } }
const pdfCur = () => W && pdfOf(W);
const pdf = (id) => { const r = P().docs.find(x => x.id === id); return r && pdfOf(r); };
async function savePdf() { if (save()) pdf(W.id); }

/* ================= send ================= */
async function send(id) {
  const r = P().docs.find(x => x.id === id); if (!r) return; const c = co(r.companyId), cr = clientRec(r) || {};
  const n = r.items.filter(x => x.desc).length;
  const msg = `Dear ${r.contact || 'Sir/Madam'},\n\nPlease find attached Delivery Order ${r.no}${r.ref ? ' (LPO ' + r.ref + ')' : ''} for ${n} item(s), delivery on ${dmy(r.deliveryDate || r.date)}${r.address ? ' at ' + r.address : ''}.${r.driver ? `\nDriver: ${r.driver}${r.driverPhone ? ' (' + r.driverPhone + ')' : ''}${r.vehicle ? ', vehicle ' + r.vehicle : ''}.` : ''}\n\nKindly sign and stamp the delivery order on receipt of the goods.\n\nRegards,\n${c.name}\n${c.phone || ''}`;
  const ph = X.waNumber ? X.waNumber(r.phone || cr.phone || cr.mainPhone || '') : String(r.phone || '').replace(/\D/g, '');
  openModal(`<h2>Send delivery order</h2><p class="s">The PDF is being made — attach it in WhatsApp or email. The send is recorded on the delivery order.</p><textarea class="i" id="doMsg" rows="11">${esc(msg)}</textarea>
  <div style="display:flex;gap:10px;margin-top:12px;flex-wrap:wrap"><a class="btn pri" target="_blank" id="doWa">🟢 WhatsApp${ph ? ' (' + esc(r.phone || cr.phone) + ')' : ''}</a><a class="btn" id="doMail">✉️ Email${cr.email ? ' (' + esc(cr.email) + ')' : ''}</a><button class="btn ghost" onclick="QP.closeModal()" style="margin-left:auto">Close</button></div>`);
  const upd = () => { const m = $('#doMsg').value; $('#doWa').href = 'https://wa.me/' + ph + '?text=' + encodeURIComponent(m); $('#doMail').href = `mailto:${cr.email || ''}?subject=${encodeURIComponent('Delivery Order ' + r.no + ' – ' + c.name)}&body=${encodeURIComponent(m)}`; };
  $('#doMsg').oninput = upd; upd();
  const mark = (via) => { r.sentLog = r.sentLog || []; r.sentLog.unshift({ at: Date.now(), via }); r.updatedAt = Date.now(); X.save(true); };
  $('#doWa').addEventListener('click', () => mark('WhatsApp')); $('#doMail').addEventListener('click', () => mark('Email'));
  await pdf(id);
}

/* ================= client page, client menu, invoice page, nav ================= */
new MutationObserver(() => {
  if (X.view !== 'cledit') return;
  const nm = ($('[data-c="name"]') || {}).value, c = (S().clients || []).find(x => key(x.name) === key(nm)); if (!c) return;
  const bar = $('#main .top .clsend'); if (bar && !bar.querySelector('.doHook')) { const b = document.createElement('button'); b.className = 'btn doHook'; b.innerHTML = '🚚 Delivery order'; b.onclick = () => newDoc(c.id); bar.appendChild(b); }
  const pane = $('[data-pane="docs"]'); if (pane && !pane.querySelector('.doDocs')) {
    const L = ofClient(c).sort((a, b) => String(b.date).localeCompare(String(a.date)));
    const div = document.createElement('div'); div.className = 'doDocs';
    div.innerHTML = `<h4>🚚 Delivery orders (${L.length})</h4>${L.length ? `<table class="list" style="margin-bottom:6px"><thead><tr><th>DO no.</th><th>Delivery date</th><th>Ref.</th><th>Items</th><th>Status</th><th></th></tr></thead><tbody>${L.map(d => `<tr><td><a href="#" onclick="DO.edit('${d.id}');return false" style="font-weight:700;color:var(--ink)">${esc(d.no)}</a></td><td>${fdate(d.deliveryDate || d.date)}</td><td>${esc([d.ref && 'LPO ' + d.ref, d.srcNo].filter(Boolean).join(' · '))}</td><td>${(d.items || []).filter(x => x.desc).length}</td><td><span class="pill ${esc(d.status)}">${esc(d.status)}</span></td><td style="white-space:nowrap"><button class="btn sm" onclick="DO.pdf('${d.id}')">📄</button> <button class="btn sm" onclick="DO.send('${d.id}')">📤</button></td></tr>`).join('')}</tbody></table>` : '<p class="muted" style="font-size:13px;margin:4px 0 8px">No delivery orders for this client yet.</p>'}
      <button class="btn sm" onclick="DO.new('${c.id}')">🚚 New delivery order</button>`;
    const first = pane.firstElementChild && pane.firstElementChild.nextElementSibling; const anchor = pane.querySelector('.siDocs') || pane.querySelector('.dsDocs') || pane.querySelector('.clsend'); if (anchor) pane.insertBefore(div, anchor); else pane.appendChild(div);
  }
}).observe($('#main'), { childList: true, subtree: true });
new MutationObserver(() => {
  const m = $('#clMenu'); if (!m || m.querySelector('.doM')) return;
  const id = (m.innerHTML.match(/CL\.edit\('([^']+)'\)/) || [])[1]; if (!id) return;
  const a = document.createElement('a'); a.className = 'doM'; a.textContent = '🚚 Delivery order'; a.onclick = () => { m.remove(); newDoc(id); };
  const ins = m.querySelector('.siM') || m.querySelector('.dsM'); if (ins) ins.after(a); else m.appendChild(a);
}).observe(document.body, { childList: true });
const after = $('#nav a[data-v="invoices"]') || $('#nav a[data-v="clients"]');
if (after) after.insertAdjacentHTML('afterend', '<a data-v="dos">🚚 <span>Delivery Orders</span></a>');
Object.assign(X.VIEWS, { dos: vList, doedit: (id) => vEdit(id) });
window.DO = { _cur: () => W, _P: P, new: newDoc, edit: (id) => { W = null; X.go('doedit', id); }, save, savePdf, pdf, pdfCur, send, dup, del, _build: buildPDF, queue, fromDoc: (clientId, t, id) => newDoc(clientId, t + ':' + id) };
})();
