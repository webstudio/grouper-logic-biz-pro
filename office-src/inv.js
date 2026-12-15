/* ================= QuotePro – Inventory module ================= */
(function () {
'use strict';
const X = window.QPX; if (!X) return;
const { esc, $, $$, toast, download, openModal, closeModal, uid, clone, today, fdate } = X;
const S = () => X.S;
const co = (id) => X.co(id) || S().companies[0];
const num = (v) => { const n = parseFloat(String(v).replace(/,/g, '')); return isFinite(n) ? n : 0; };
const curOfCo = (cid) => co(cid).currency || S().settings.currency || 'Rs.';
const fm = (n, d) => num(n).toLocaleString('en-US', { minimumFractionDigits: d ?? (+S().settings.decimals || 0), maximumFractionDigits: d ?? Math.max(2, +S().settings.decimals || 0) });
const fq = (n) => num(n).toLocaleString('en-US', { maximumFractionDigits: 3 });
const I = () => { const s = S(); s.inv = s.inv || {}; ['items', 'locs', 'moves'].forEach(k => s.inv[k] = s.inv[k] || []); s.inv.cats = s.inv.cats || ['Steel & Pipes', 'Plastic Film & Net', 'Drip & Irrigation', 'Fittings & Hardware', 'Plants & Seeds', 'Fertilizer & Chemicals', 'Tools & Equipment', 'Consumables', 'Other']; return s.inv; };
const UNITS = ['Nos', 'Pcs', 'Kg', 'Ltr', 'Mtr', 'Ft', 'Sq.ft', 'Roll', 'Bag', 'Box', 'Set', 'Bundle', 'Ton', 'Can', 'Bottle', 'Pack'];

/* ---------- styles ---------- */
const css = document.createElement('style');
css.textContent = `
.iv-tabs{display:flex;gap:4px;border-bottom:1px solid var(--line);margin:-4px 0 16px;overflow-x:auto}
.iv-tabs a{padding:10px 14px;cursor:pointer;border-bottom:3px solid transparent;white-space:nowrap;font-weight:600;color:var(--mut)}
.iv-tabs a.on{color:var(--g);border-bottom-color:var(--g)}
.iv-bar{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:12px}
.iv-st{display:inline-block;font-size:11px;font-weight:700;padding:2px 8px;border-radius:9px;white-space:nowrap}
.iv-st.ok{background:#e3f5e9;color:#1d6b3a}.iv-st.low{background:#fff3dc;color:#a76800}.iv-st.out{background:#fdecea;color:#c0392b}
.iv-q{font-weight:700;font-size:14px}.iv-n{text-align:right;white-space:nowrap}
.iv-lines td{padding:4px 4px}.iv-lines input,.iv-lines select{width:100%}
.iv-mv{font-weight:700}.iv-mv.in{color:#1d6b3a}.iv-mv.out{color:#c0392b}.iv-mv.adj{color:#a76800}.iv-mv.xfer{color:#5f666d}
`;
document.head.appendChild(css);

/* ---------- nav ---------- */
const fin = $('#nav a[data-v="finance"]') || $('#nav a[data-v="clients"]');
fin.insertAdjacentHTML('afterend', '<a data-v="inventory">📦 <span>Inventory</span></a>');
new MutationObserver(() => { if (X.view === 'inventory') $$('#nav a').forEach(a => a.classList.toggle('on', a.dataset.v === 'inventory')); }).observe($('#main'), { childList: true });

/* ---------- stores ---------- */
function ensureLocs() {
  let add = false;
  S().companies.forEach(c => { if (!I().locs.some(l => l.companyId === c.id)) { I().locs.push({ id: uid(), companyId: c.id, name: 'Main Store', address: '', isDefault: true }); add = true; } });
  if (add) X.save(true);
}
const locOf = (id) => I().locs.find(l => l.id === id);
const locsFor = (cid) => I().locs.filter(l => l.companyId === cid && !l.closed);
const defLoc = (cid) => { const L = locsFor(cid); return (L.find(l => l.isDefault) || L[0] || {}).id || ''; };
const itemOf = (id) => I().items.find(x => x.id === id);

/* ---------- stock maths ---------- */
const signed = (m, locId) => {
  const q = num(m.qty);
  if (m.type === 'in') return !locId || m.locId === locId ? q : 0;
  if (m.type === 'out') return !locId || m.locId === locId ? -q : 0;
  if (m.type === 'adj') return !locId || m.locId === locId ? q : 0; // signed
  if (m.type === 'xfer') { if (!locId) return 0; return (m.toLocId === locId ? q : 0) - (m.locId === locId ? q : 0); }
  return 0;
};
const movesOf = (itemId) => I().moves.filter(m => m.itemId === itemId);
const qtyOf = (itemId, locId) => movesOf(itemId).reduce((s, m) => s + signed(m, locId), 0);
function avgCost(it) {
  const ins = movesOf(it.id).filter(m => m.type === 'in' && num(m.cost) > 0);
  const q = ins.reduce((s, m) => s + num(m.qty), 0), v = ins.reduce((s, m) => s + num(m.qty) * num(m.cost), 0);
  return q ? v / q : num(it.cost);
}
const status = (it, q) => q <= 0 ? ['out', 'Out of stock'] : (num(it.reorder) && q <= num(it.reorder) ? ['low', 'Low stock'] : ['ok', 'In stock']);
const lowItems = (ids) => I().items.filter(it => !it.inactive && (!ids || ids.includes(it.companyId)) && num(it.reorder) > 0 && qtyOf(it.id) <= num(it.reorder));

/* =================================================================== VIEW */
let st = { tab: 'items', company: '', cat: '', q: '', only: '', mtype: '', item: '' };
const TABS = [['items', '📦 Items & stock'], ['moves', '🔁 Stock movements'], ['locs', '🏬 Stores'], ['rep', '📊 Valuation & reorder']];
function vInv(tab) {
  if (tab) st.tab = tab;
  ensureLocs();
  if (!st.company) st.company = S().companies[0].id;
  $('#main').innerHTML = `<div class="top"><h1>📦 Inventory</h1>
    <button class="btn" onclick="IVM.move('out')">📤 Issue / stock out</button><button class="btn" onclick="IVM.move('in')">📥 Stock in (purchase)</button><button class="btn pri" onclick="IVM.item()">➕ New item</button></div>
  <div class="wrap"><div class="iv-tabs">${TABS.map(([k, l]) => `<a data-t="${k}" class="${st.tab === k ? 'on' : ''}">${l}</a>`).join('')}</div>
  <div class="iv-bar"><select class="i" id="ivCo" style="width:auto">${S().companies.map(c => `<option value="${c.id}" ${c.id === st.company ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select><span id="ivExtra" style="display:contents"></span></div>
  <div id="ivBody"></div></div>`;
  $$('.iv-tabs a').forEach(a => a.onclick = () => { st.tab = a.dataset.t; vInv(); });
  $('#ivCo').onchange = () => { st.company = $('#ivCo').value; st.item = ''; vInv(); };
  ({ items, moves: movesTab, locs: locsTab, rep: report })[st.tab]();
}

/* ---------- items ---------- */
function items() {
  const cur = curOfCo(st.company), L0 = I().items.filter(it => it.companyId === st.company);
  $('#ivExtra').innerHTML = `<select class="i" id="ivCat" style="width:auto"><option value="">All categories</option>${[...new Set(L0.map(i => i.category).filter(Boolean))].map(c => `<option>${esc(c)}</option>`).join('')}</select>
    <select class="i" id="ivOnly" style="width:auto"><option value="">All items</option><option value="low">Low / out of stock</option><option value="inactive">Inactive</option></select>
    <input class="i" id="ivQ" placeholder="🔍 Search name, code, supplier…" style="flex:1;min-width:180px" value="${esc(st.q)}"><button class="btn" onclick="IVM.import()">📥 Import list</button><button class="btn" onclick="IVM.exportItems()">⬇ Excel</button>`;
  $('#ivCat').value = st.cat; $('#ivOnly').value = st.only;
  const draw = () => {
    const f = st.q.toLowerCase();
    const L = L0.filter(it => (st.only === 'inactive' ? it.inactive : !it.inactive) && (!st.cat || it.category === st.cat) && (!f || [it.name, it.code, it.supplier, it.category].join(' ').toLowerCase().includes(f)))
      .map(it => ({ it, q: qtyOf(it.id), ac: avgCost(it) })).filter(o => st.only !== 'low' || status(o.it, o.q)[0] !== 'ok').sort((a, b) => a.it.name.localeCompare(b.it.name));
    const val = L.reduce((s, o) => s + Math.max(0, o.q) * o.ac, 0), low = L.filter(o => status(o.it, o.q)[0] !== 'ok').length;
    $('#ivBody').innerHTML = `<div class="stats" style="margin-bottom:12px"><div class="stat"><span>Items</span><b>${L.length}</b></div><div class="stat"><span>Stock value (at cost)</span><b>${esc(cur + ' ' + fm(val, 0))}</b></div><div class="stat"><span>Low / out of stock</span><b style="${low ? 'color:#c0392b' : ''}">${low}</b></div><div class="stat"><span>Stores</span><b>${locsFor(st.company).length}</b></div></div>`
      + (L.length ? `<table class="list"><thead><tr><th>Code</th><th>Item</th><th>Category</th><th class="iv-n">In stock</th><th>Unit</th><th class="iv-n">Avg cost</th><th class="iv-n">Sale price</th><th class="iv-n">Stock value</th><th>Status</th><th></th></tr></thead><tbody>${L.map(({ it, q, ac }) => { const [sc, sl] = status(it, q); return `<tr>
        <td style="font-size:12px;color:var(--mut)">${esc(it.code || '')}</td><td><a href="#" onclick="IVM.ledger('${it.id}');return false" style="color:var(--g);font-weight:600">${esc(it.name)}</a>${it.supplier ? `<div style="font-size:11.5px;color:var(--mut)">${esc(it.supplier)}</div>` : ''}</td><td style="font-size:12.5px">${esc(it.category || '')}</td>
        <td class="iv-n iv-q" style="${q <= 0 ? 'color:#c0392b' : ''}">${fq(q)}</td><td>${esc(it.unit || '')}</td><td class="iv-n">${fm(ac)}</td><td class="iv-n">${num(it.price) ? fm(it.price) : '—'}</td><td class="iv-n">${fm(Math.max(0, q) * ac, 0)}</td>
        <td><span class="iv-st ${sc}">${sl}</span>${num(it.reorder) ? `<div style="font-size:10.5px;color:var(--mut)">reorder at ${fq(it.reorder)}</div>` : ''}</td>
        <td style="white-space:nowrap"><button class="btn sm" title="Stock in" onclick="IVM.move('in','${it.id}')">📥</button> <button class="btn sm" title="Issue / stock out" onclick="IVM.move('out','${it.id}')">📤</button> <button class="btn sm" title="Item ledger" onclick="IVM.ledger('${it.id}')">📄</button> <button class="btn sm" title="Edit" onclick="IVM.item('${it.id}')">✏️</button></td></tr>`; }).join('')}</tbody></table>`
        : `<div class="card empty"><div style="font-size:42px">📦</div><p>${L0.length ? 'No items match this filter.' : 'Add the materials and products you keep in stock for ' + esc(co(st.company).name) + ' — steel pipes, tunnel film, drip pipe, chemicals, plants…'}</p><button class="btn pri" onclick="IVM.item()">➕ New item</button> <button class="btn" onclick="IVM.import()">📥 Import a list</button></div>`);
  };
  $('#ivCat').onchange = () => { st.cat = $('#ivCat').value; draw(); }; $('#ivOnly').onchange = () => { st.only = $('#ivOnly').value; draw(); };
  $('#ivQ').oninput = () => { st.q = $('#ivQ').value; draw(); };
  draw();
}
function itemForm(id) {
  ensureLocs();
  const old = id && itemOf(id);
  const it = old ? clone(old) : { id: uid(), companyId: st.company || S().companies[0].id, code: '', name: '', category: '', unit: 'Nos', cost: '', price: '', reorder: '', supplier: '', desc: '' };
  const n = I().items.filter(x => x.companyId === it.companyId).length + 1;
  openModal(`<h2>${old ? 'Edit item' : 'New stock item'}</h2><p class="s">${old ? 'Stock quantity changes through stock movements.' : 'Add an opening quantity if you already have this item in stock.'}</p>
  <div class="grid g2"><label class="f">Company<select class="i" id="itCo" ${old && movesOf(it.id).length ? 'disabled' : ''}>${S().companies.map(c => `<option value="${c.id}" ${c.id === it.companyId ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
  <label class="f">Item code / SKU<input class="i" id="itCode" value="${esc(it.code || (old ? '' : (co(it.companyId).prefix || 'IT') + '-' + String(n).padStart(4, '0')))}"></label>
  <label class="f" style="grid-column:span 2">Item name *<input class="i" id="itName" value="${esc(it.name)}" placeholder="e.g. GI Pipe 1.5 inch (20 ft)"></label>
  <label class="f">Category<input class="i" id="itCat" list="itCats" value="${esc(it.category)}"><datalist id="itCats">${I().cats.map(c => `<option value="${esc(c)}">`).join('')}</datalist></label>
  <label class="f">Unit<input class="i" id="itUnit" list="itUnits" value="${esc(it.unit)}"><datalist id="itUnits">${UNITS.map(u => `<option>${u}</option>`).join('')}</datalist></label>
  <label class="f">Purchase cost (per unit)<input class="i" type="number" id="itCost" value="${esc(it.cost)}"></label><label class="f">Sale price (per unit)<input class="i" type="number" id="itPrice" value="${esc(it.price)}"></label>
  <label class="f">Reorder level (alert when stock ≤)<input class="i" type="number" id="itRe" value="${esc(it.reorder)}"></label><label class="f">Main supplier<input class="i" id="itSup" value="${esc(it.supplier)}"></label>
  ${old ? '' : `<label class="f">Opening stock qty<input class="i" type="number" id="itOq" placeholder="0"></label><label class="f">Store<select class="i" id="itLoc">${locsFor(it.companyId).map(l => `<option value="${l.id}">${esc(l.name)}</option>`).join('')}</select></label>`}
  <label class="f" style="grid-column:span 2">Description / specification (used on quotations)<input class="i" id="itDesc" value="${esc(it.desc)}"></label></div>
  ${old ? `<label style="display:flex;gap:6px;align-items:center;margin-top:10px"><input type="checkbox" id="itIn" ${it.inactive ? 'checked' : ''}> Inactive (hide from lists)</label>` : ''}
  <div style="display:flex;gap:10px;justify-content:space-between;margin-top:16px">${old ? `<button class="btn danger" id="itDel">🗑 Delete</button>` : '<span></span>'}<div style="display:flex;gap:10px"><button class="btn ghost" onclick="QP.closeModal()">Cancel</button>${old ? '' : '<button class="btn" id="itMore">Save & add another</button>'}<button class="btn pri" id="itOk">Save item</button></div></div>`);
  const save = (more) => {
    const name = $('#itName').value.trim(); if (!name) return alert('Enter the item name.');
    Object.assign(it, { companyId: $('#itCo').value, code: $('#itCode').value.trim(), name, category: $('#itCat').value.trim(), unit: $('#itUnit').value.trim() || 'Nos', cost: num($('#itCost').value), price: num($('#itPrice').value), reorder: num($('#itRe').value), supplier: $('#itSup').value.trim(), desc: $('#itDesc').value.trim(), inactive: $('#itIn') ? $('#itIn').checked : false });
    if (it.category && !I().cats.includes(it.category)) I().cats.push(it.category);
    const i = I().items.findIndex(x => x.id === it.id); if (i >= 0) I().items[i] = it; else I().items.push(it);
    const oq = $('#itOq') ? num($('#itOq').value) : 0;
    if (!old && oq) I().moves.push({ id: uid(), date: today(), type: 'in', itemId: it.id, locId: $('#itLoc').value || defLoc(it.companyId), qty: oq, cost: it.cost, ref: 'Opening stock', party: '', note: '', createdAt: Date.now() });
    X.save(true); toast('Item saved');
    if (more) { st.company = it.companyId; itemForm(); } else { closeModal(); if (X.view === 'inventory') vInv(); }
  };
  $('#itOk').onclick = () => save(false); if ($('#itMore')) $('#itMore').onclick = () => save(true);
  if ($('#itCo') && !old) $('#itCo').onchange = () => { it.companyId = $('#itCo').value; $('#itLoc').innerHTML = locsFor(it.companyId).map(l => `<option value="${l.id}">${esc(l.name)}</option>`).join(''); };
  if ($('#itDel')) $('#itDel').onclick = () => { if (movesOf(it.id).length && !confirm('This item has stock movements. Delete the item AND its history?')) return; if (!movesOf(it.id).length && !confirm('Delete item?')) return; I().items = I().items.filter(x => x.id !== it.id); I().moves = I().moves.filter(m => m.itemId !== it.id); X.save(true); closeModal(); vInv(); };
  setTimeout(() => $('#itName') && $('#itName').focus(), 50);
}
function importItems() {
  openModal(`<h2>Import items</h2><p class="s">One item per line: <b>Name, Unit, Cost, Sale price, Opening qty, Category</b> — copy from Excel works too. Imported into <b>${esc(co(st.company).name)}</b>.</p>
  <textarea class="i" id="impI" rows="10" placeholder="GI Pipe 1.5 inch (20 ft), Pcs, 4200, 5200, 60, Steel & Pipes&#10;UV Tunnel Film 200 micron, Kg, 650, 780, 500, Plastic Film & Net"></textarea>
  <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:14px"><button class="btn ghost" onclick="QP.closeModal()">Cancel</button><button class="btn pri" id="impOk">Import</button></div>`);
  $('#impOk').onclick = () => {
    let n = 0; const cid = st.company, loc = defLoc(cid);
    $('#impI').value.split('\n').map(l => l.split(/\t|,/).map(x => x.trim())).filter(a => a[0]).forEach(([name, unit, cost, price, oq, cat]) => {
      const ex = I().items.find(x => x.companyId === cid && x.name.toLowerCase() === name.toLowerCase());
      const it = ex || { id: uid(), companyId: cid, code: (co(cid).prefix || 'IT') + '-' + String(I().items.filter(x => x.companyId === cid).length + 1).padStart(4, '0'), name, category: cat || '', unit: unit || 'Nos', cost: num(cost), price: num(price), reorder: 0, supplier: '', desc: '' };
      if (!ex) I().items.push(it); else Object.assign(it, { unit: unit || it.unit, cost: num(cost) || it.cost, price: num(price) || it.price, category: cat || it.category });
      if (num(oq)) I().moves.push({ id: uid(), date: today(), type: 'in', itemId: it.id, locId: loc, qty: num(oq), cost: num(cost), ref: 'Opening stock', createdAt: Date.now() });
      n++;
    });
    X.save(true); closeModal(); vInv('items'); toast(n + ' items imported');
  };
}

/* ---------- stock movement (multi-line) ---------- */
const MT = { in: ['📥 Stock in (purchase / receive)', 'in'], out: ['📤 Issue / stock out', 'out'], adj: ['⚖️ Stock adjustment', 'adj'], xfer: ['🔁 Transfer between stores', 'xfer'] };
function moveForm(type, itemId) {
  ensureLocs();
  const cid = itemId ? itemOf(itemId).companyId : st.company || S().companies[0].id;
  const h = { type, companyId: cid, date: today(), locId: defLoc(cid), toLocId: '', ref: '', party: '', jobId: '', note: '', fin: type === 'in', finStatus: 'paid', finAcc: '' };
  const lines = [{ itemId: itemId || '', qty: '', cost: itemId ? avgCost(itemOf(itemId)) : '' }];
  const draw = () => {
    const IT = I().items.filter(x => x.companyId === h.companyId && !x.inactive).sort((a, b) => a.name.localeCompare(b.name)), L = locsFor(h.companyId);
    const jobs = (S().jobs || []).filter(j => j.companyId === h.companyId && j.status !== 'Cancelled');
    const accs = window.FIN && S().fin ? (S().fin.accounts || []).filter(a => a.companyId === h.companyId && !a.closed) : [];
    const total = lines.reduce((s, l) => s + num(l.qty) * num(l.cost), 0), cur = curOfCo(h.companyId);
    openModal(`<h2>${MT[h.type][0]}</h2><p class="s">${h.type === 'in' ? 'Receive material from a supplier — optionally record the purchase in Finance.' : h.type === 'out' ? 'Issue material to a job / site or sell it — cost is added to job costing.' : h.type === 'adj' ? 'Correct stock after a physical count, damage or loss. Use + to add, − to remove.' : 'Move stock from one store to another.'}</p>
    <div style="display:flex;gap:6px;margin-bottom:12px;flex-wrap:wrap">${Object.entries(MT).map(([k, [l]]) => `<button class="btn sm ${k === h.type ? 'pri' : ''}" data-mt="${k}">${l.split(' (')[0]}</button>`).join('')}</div>
    <div class="grid g3"><label class="f">Company<select class="i" id="mvCo">${S().companies.map(c => `<option value="${c.id}" ${c.id === h.companyId ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
    <label class="f">Date<input class="i" type="date" id="mvDate" value="${h.date}"></label>
    <label class="f">${h.type === 'xfer' ? 'From store' : 'Store'}<select class="i" id="mvLoc">${L.map(l => `<option value="${l.id}" ${l.id === h.locId ? 'selected' : ''}>${esc(l.name)}</option>`).join('')}</select></label>
    ${h.type === 'xfer' ? `<label class="f">To store<select class="i" id="mvTo">${L.filter(l => l.id !== h.locId).map(l => `<option value="${l.id}" ${l.id === h.toLocId ? 'selected' : ''}>${esc(l.name)}</option>`).join('') || '<option value="">— add another store first —</option>'}</select></label>` : ''}
    ${h.type === 'in' ? `<label class="f">Supplier<input class="i" id="mvParty" value="${esc(h.party)}" list="mvSup"><datalist id="mvSup">${[...new Set(I().items.map(x => x.supplier).filter(Boolean))].map(s => `<option value="${esc(s)}">`).join('')}</datalist></label>` : ''}
    ${h.type === 'out' ? `<label class="f">Issued to job / project<select class="i" id="mvJob"><option value="">— None —</option>${jobs.map(j => `<option value="${j.id}" ${j.id === h.jobId ? 'selected' : ''}>${esc(j.no)} – ${esc(j.title || '')}</option>`).join('')}</select></label><label class="f">Issued to / received by<input class="i" id="mvParty" value="${esc(h.party)}" list="mvTm" placeholder="e.g. site supervisor"><datalist id="mvTm">${(S().team || []).map(m => `<option value="${esc(m.name)}">`).join('')}</datalist></label>` : ''}
    <label class="f">${h.type === 'in' ? 'Bill / GRN #' : 'Reference'}<input class="i" id="mvRef" value="${esc(h.ref)}"></label></div>
    <table class="list iv-lines" style="margin-top:12px"><thead><tr><th>Item</th><th style="width:15%">In stock</th><th style="width:15%">${h.type === 'adj' ? 'Qty (+/−)' : 'Quantity'}</th>${h.type === 'in' ? '<th style="width:16%">Unit cost</th><th style="width:15%" class="iv-n">Amount</th>' : ''}<th style="width:34px"></th></tr></thead><tbody>
    ${lines.map((l, i) => { const it = itemOf(l.itemId); const q = it ? qtyOf(it.id, h.locId) : null; return `<tr><td><select class="i" data-ln="${i}" data-k="itemId"><option value="">— choose item —</option>${IT.map(x => `<option value="${x.id}" ${x.id === l.itemId ? 'selected' : ''}>${esc(x.name)}${x.code ? ' (' + esc(x.code) + ')' : ''}</option>`).join('')}</select></td>
      <td style="font-size:12.5px;${q !== null && q <= 0 ? 'color:#c0392b' : ''}">${q === null ? '—' : fq(q) + ' ' + esc(it.unit || '')}</td><td><input class="i" type="number" data-ln="${i}" data-k="qty" value="${esc(l.qty)}"></td>
      ${h.type === 'in' ? `<td><input class="i" type="number" data-ln="${i}" data-k="cost" value="${esc(l.cost)}"></td><td class="iv-n">${fm(num(l.qty) * num(l.cost))}</td>` : ''}<td><button class="btn sm ghost" onclick="IVM._dl(${i})">✕</button></td></tr>`; }).join('')}</tbody></table>
    <div style="display:flex;gap:8px;margin-top:6px;align-items:center"><button class="btn sm" id="mvAdd">➕ Add line</button>${IT.length ? '' : '<span class="muted">No items yet — <a href="#" onclick="IVM.item();return false" style="color:var(--g)">add an item</a>.</span>'}${h.type === 'in' ? `<b style="margin-left:auto">Total: ${esc(cur + ' ' + fm(total))}</b>` : ''}</div>
    ${h.type === 'in' && accs.length ? `<div class="card" style="margin-top:12px;padding:12px;background:#fafcfb"><label style="display:flex;gap:8px;align-items:center;font-weight:600"><input type="checkbox" id="mvFin" ${h.fin ? 'checked' : ''}> Also record this purchase in Finance (expense: Material / Stock)</label>
      <div class="grid g2" style="margin-top:8px;${h.fin ? '' : 'display:none'}" id="mvFinBox"><label class="f">Payment<select class="i" id="mvFs"><option value="paid" ${h.finStatus === 'paid' ? 'selected' : ''}>Paid now</option><option value="unpaid" ${h.finStatus === 'unpaid' ? 'selected' : ''}>Unpaid bill (payable)</option></select></label><label class="f">Paid from account<select class="i" id="mvAcc">${accs.map(a => `<option value="${a.id}" ${a.id === h.finAcc ? 'selected' : ''}>${esc(a.name)}</option>`).join('')}</select></label></div></div>` : ''}
    <label class="f" style="margin-top:10px">Note<input class="i" id="mvNote" value="${esc(h.note)}"></label>
    <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:16px"><button class="btn ghost" onclick="QP.closeModal()">Cancel</button><button class="btn pri" id="mvOk">Save</button></div>`);
    const grab = () => { h.companyId = $('#mvCo').value; h.date = $('#mvDate').value || today(); h.locId = $('#mvLoc').value; if ($('#mvTo')) h.toLocId = $('#mvTo').value; if ($('#mvParty')) h.party = $('#mvParty').value.trim(); if ($('#mvJob')) h.jobId = $('#mvJob').value; h.ref = $('#mvRef').value.trim(); h.note = $('#mvNote').value.trim(); if ($('#mvFin')) { h.fin = $('#mvFin').checked; h.finStatus = $('#mvFs').value; h.finAcc = $('#mvAcc').value; } };
    $$('[data-mt]').forEach(b => b.onclick = () => { grab(); h.type = b.dataset.mt; h.fin = h.type === 'in'; draw(); });
    $('#mvCo').onchange = () => { grab(); h.locId = defLoc(h.companyId); h.toLocId = ''; h.jobId = ''; lines.splice(0, lines.length, { itemId: '', qty: '', cost: '' }); draw(); };
    $('#mvLoc').onchange = () => { grab(); draw(); };
    if ($('#mvFin')) $('#mvFin').onchange = () => { $('#mvFinBox').style.display = $('#mvFin').checked ? '' : 'none'; };
    $$('[data-ln]').forEach(el => el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', () => {
      const l = lines[+el.dataset.ln]; l[el.dataset.k] = el.value;
      if (el.dataset.k === 'itemId') { const it = itemOf(el.value); if (it && h.type === 'in') l.cost = num(it.cost) || avgCost(it); grab(); draw(); }
      else if (h.type === 'in') { const tr = el.closest('tr'); tr.querySelector('.iv-n').textContent = fm(num(l.qty) * num(l.cost)); }
    }));
    $('#mvAdd').onclick = () => { grab(); lines.push({ itemId: '', qty: '', cost: '' }); draw(); };
    window.IVM._dl = (i) => { grab(); lines.splice(i, 1); if (!lines.length) lines.push({ itemId: '', qty: '', cost: '' }); draw(); };
    $('#mvOk').onclick = () => {
      grab();
      const ok = lines.filter(l => l.itemId && num(l.qty));
      if (!ok.length) return alert('Choose at least one item and quantity.');
      if (h.type === 'xfer' && (!h.toLocId || h.toLocId === h.locId)) return alert('Choose a different "to" store.');
      if (h.type === 'out' || h.type === 'xfer') {
        const short = ok.filter(l => num(l.qty) > qtyOf(l.itemId, h.locId));
        if (short.length && !confirm('Not enough stock for: ' + short.map(l => itemOf(l.itemId).name + ' (' + fq(qtyOf(l.itemId, h.locId)) + ' available)').join(', ') + '\n\nSave anyway? Stock will go negative.')) return;
      }
      const batch = uid();
      let txnId = '';
      if (h.type === 'in' && h.fin && window.FIN && S().fin) {
        const amt = ok.reduce((s, l) => s + num(l.qty) * num(l.cost), 0);
        if (amt > 0) { txnId = uid(); S().fin.txns.push({ id: txnId, type: 'expense', date: h.date, companyId: h.companyId, accountId: h.finAcc || FIN.defaultAcc(h.companyId), amount: amt, category: 'Material / Stock', payee: h.party, ref: h.ref, note: 'Stock purchase: ' + ok.map(l => itemOf(l.itemId).name + ' × ' + fq(l.qty)).join(', '), jobId: '', status: h.finStatus, dueDate: h.finStatus === 'unpaid' ? X.addDays(h.date, 30) : '', createdAt: Date.now(), invBatch: batch }); }
      }
      ok.forEach(l => {
        const it = itemOf(l.itemId);
        const m = { id: uid(), batch, date: h.date, type: h.type, itemId: l.itemId, locId: h.locId, qty: num(l.qty), cost: h.type === 'in' ? num(l.cost) : avgCost(it), ref: h.ref, party: h.party, jobId: h.type === 'out' ? h.jobId : '', note: h.note, txnId, createdAt: Date.now() };
        if (h.type === 'xfer') m.toLocId = h.toLocId;
        I().moves.push(m);
        if (h.type === 'in' && num(l.cost)) it.cost = num(l.cost);
      });
      if (h.type === 'out' && h.jobId) { const j = S().jobs.find(x => x.id === h.jobId); if (j) { j.log = j.log || []; j.log.unshift({ at: Date.now(), text: '📦 Material issued: ' + ok.map(l => itemOf(l.itemId).name + ' × ' + fq(l.qty) + ' ' + (itemOf(l.itemId).unit || '')).join(', ') }); } }
      X.save(true); closeModal(); toast(ok.length + ' line(s) saved'); if (X.view === 'inventory') vInv(); else if (X.view === 'jobedit' && window.JOB && h.jobId) JOB.edit(h.jobId);
    };
  };
  draw();
}

/* ---------- movements list ---------- */
const MTL = { in: 'Stock in', out: 'Issued', adj: 'Adjustment', xfer: 'Transfer' };
function movesTab() {
  const cur = curOfCo(st.company);
  $('#ivExtra').innerHTML = `<select class="i" id="ivMt" style="width:auto"><option value="">All movements</option>${Object.entries(MTL).map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select>
    <select class="i" id="ivIt" style="width:auto;max-width:260px"><option value="">All items</option>${I().items.filter(x => x.companyId === st.company).map(x => `<option value="${x.id}">${esc(x.name)}</option>`).join('')}</select>
    <span style="flex:1"></span><button class="btn" onclick="IVM.move('adj')">⚖️ Adjust</button><button class="btn" onclick="IVM.move('xfer')">🔁 Transfer</button><button class="btn" onclick="IVM.exportMoves()">⬇ Excel</button>`;
  $('#ivMt').value = st.mtype; $('#ivIt').value = st.item;
  $('#ivMt').onchange = () => { st.mtype = $('#ivMt').value; movesTab(); }; $('#ivIt').onchange = () => { st.item = $('#ivIt').value; movesTab(); };
  const L = I().moves.filter(m => { const it = itemOf(m.itemId); return it && it.companyId === st.company && (!st.mtype || m.type === st.mtype) && (!st.item || m.itemId === st.item); }).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.createdAt - a.createdAt));
  $('#ivBody').innerHTML = L.length ? `<table class="list"><thead><tr><th>Date</th><th>Type</th><th>Item</th><th class="iv-n">Qty</th><th>Store</th><th>Supplier / issued to</th><th>Job</th><th>Reference</th><th class="iv-n">Value</th><th></th></tr></thead><tbody>${L.slice(0, 400).map(m => { const it = itemOf(m.itemId), j = m.jobId && (S().jobs || []).find(x => x.id === m.jobId); const q = m.type === 'adj' ? num(m.qty) : m.type === 'out' ? -num(m.qty) : num(m.qty); return `<tr>
    <td>${fdate(m.date)}</td><td><span class="iv-mv ${m.type}">${MTL[m.type]}</span></td><td>${esc(it.name)}</td><td class="iv-n iv-mv ${m.type}">${m.type === 'xfer' ? '' : q > 0 ? '+' : ''}${fq(q)} <small style="font-weight:400;color:var(--mut)">${esc(it.unit || '')}</small></td>
    <td style="font-size:12.5px">${esc((locOf(m.locId) || {}).name || '')}${m.type === 'xfer' ? ' → ' + esc((locOf(m.toLocId) || {}).name || '') : ''}</td><td style="font-size:12.5px">${esc(m.party || '')}</td>
    <td style="font-size:12.5px">${j ? `<a href="#" onclick="JOB.edit('${j.id}');return false" style="color:var(--g)">${esc(j.no)}</a>` : ''}</td><td style="font-size:12.5px">${esc(m.ref || '')}${m.txnId ? ' <span class="fn-tag inv" title="Recorded in Finance">💰</span>' : ''}</td>
    <td class="iv-n">${esc(fm(Math.abs(num(m.qty)) * num(m.cost), 0))}</td><td><button class="btn sm ghost" title="Delete movement" onclick="IVM.delMove('${m.id}')">🗑</button></td></tr>`; }).join('')}</tbody></table>`
    : '<div class="card empty">No stock movements yet.</div>';
}
function delMove(id) {
  const m = I().moves.find(x => x.id === id); if (!m) return;
  const sib = I().moves.filter(x => m.batch && x.batch === m.batch);
  if (!confirm('Delete this stock movement?' + (m.txnId ? '\n\nThe linked Finance expense will also be updated.' : ''))) return;
  I().moves = I().moves.filter(x => x.id !== id);
  if (m.txnId && S().fin) { const t = S().fin.txns.find(x => x.id === m.txnId); if (t) { t.amount = num(t.amount) - num(m.qty) * num(m.cost); if (t.amount <= 0.0001 || sib.length <= 1) S().fin.txns = S().fin.txns.filter(x => x.id !== m.txnId); } }
  X.save(true); vInv(); toast('Movement deleted');
}

/* ---------- item ledger ---------- */
function ledger(id) {
  const it = itemOf(id), cur = curOfCo(it.companyId), L = movesOf(id).slice().sort((a, b) => (a.date > b.date ? 1 : a.date < b.date ? -1 : a.createdAt - b.createdAt));
  let bal = 0;
  const rows = L.map(m => { const q = signed(m); bal += q; return { m, q, bal }; });
  const byLoc = locsFor(it.companyId).map(l => [l.name, qtyOf(id, l.id)]).filter(x => x[1]);
  openModal(`<h2>${esc(it.name)}</h2><p class="s">${esc(it.code || '')} • ${esc(co(it.companyId).name)} • In stock <b>${fq(qtyOf(id))} ${esc(it.unit || '')}</b> • Avg cost ${esc(cur + ' ' + fm(avgCost(it)))}${byLoc.length > 1 ? ' • ' + byLoc.map(([n, q]) => esc(n) + ': ' + fq(q)).join(', ') : ''}</p>
  <div style="max-height:58vh;overflow:auto"><table class="list"><thead><tr><th>Date</th><th>Movement</th><th>Details</th><th class="iv-n">In</th><th class="iv-n">Out</th><th class="iv-n">Balance</th></tr></thead><tbody>
  ${rows.slice().reverse().map(r => { const j = r.m.jobId && (S().jobs || []).find(x => x.id === r.m.jobId); return `<tr><td>${fdate(r.m.date)}</td><td><span class="iv-mv ${r.m.type}">${MTL[r.m.type]}</span></td><td style="font-size:12.5px">${esc([r.m.party, j && j.no, r.m.ref, r.m.type === 'xfer' && ((locOf(r.m.locId) || {}).name + ' → ' + (locOf(r.m.toLocId) || {}).name)].filter(Boolean).join(' • '))}</td><td class="iv-n iv-mv in">${r.q > 0 ? fq(r.q) : ''}</td><td class="iv-n iv-mv out">${r.q < 0 ? fq(-r.q) : r.m.type === 'xfer' ? '⇄ ' + fq(r.m.qty) : ''}</td><td class="iv-n"><b>${fq(r.bal)}</b></td></tr>`; }).join('') || '<tr><td colspan="6" class="muted">No movements yet.</td></tr>'}</tbody></table></div>
  <div style="display:flex;gap:8px;justify-content:space-between;margin-top:12px"><div style="display:flex;gap:8px"><button class="btn" onclick="IVM.move('in','${id}')">📥 Stock in</button><button class="btn" onclick="IVM.move('out','${id}')">📤 Issue</button><button class="btn" onclick="IVM.move('adj','${id}')">⚖️ Adjust</button></div><div style="display:flex;gap:8px"><button class="btn" onclick="IVM.item('${id}')">✏️ Edit item</button><button class="btn ghost" onclick="QP.closeModal()">Close</button></div></div>`);
}

/* ---------- stores ---------- */
function locsTab() {
  $('#ivExtra').innerHTML = `<span style="flex:1"></span><button class="btn pri" onclick="IVM.loc()">➕ Add store / warehouse</button>`;
  const L = I().locs.filter(l => l.companyId === st.company), cur = curOfCo(st.company);
  $('#ivBody').innerHTML = `<div class="fn-acc" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:12px">${L.map(l => { const its = I().items.filter(x => x.companyId === st.company).map(x => ({ x, q: qtyOf(x.id, l.id) })).filter(o => o.q); const val = its.reduce((s, o) => s + Math.max(0, o.q) * avgCost(o.x), 0); return `<div class="card" style="${l.closed ? 'opacity:.55' : ''}"><div style="display:flex;justify-content:space-between"><b>🏬 ${esc(l.name)}</b>${l.isDefault ? '<span class="fn-tag">Default</span>' : ''}</div><div style="font-size:12px;color:var(--mut);margin:2px 0 8px">${esc(l.address || co(l.companyId).name)}</div>
    <div style="display:flex;gap:18px"><div><small class="muted">Items in stock</small><br><b style="font-size:18px">${its.filter(o => o.q > 0).length}</b></div><div><small class="muted">Value</small><br><b style="font-size:18px">${esc(cur + ' ' + fm(val, 0))}</b></div></div>
    <div style="margin-top:10px"><button class="btn sm" onclick="IVM.loc('${l.id}')">✏️ Edit</button></div></div>`; }).join('')}</div>`;
}
function locForm(id) {
  const old = id && locOf(id), l = old ? clone(old) : { id: uid(), companyId: st.company, name: '', address: '', isDefault: false };
  openModal(`<h2>${old ? 'Edit store' : 'Add store / warehouse'}</h2><p class="s">${esc(co(l.companyId).name)}</p>
  <div class="grid g2"><label class="f">Name<input class="i" id="lcN" value="${esc(l.name)}" placeholder="e.g. Site Store – Chakwal"></label><label class="f">Address / location<input class="i" id="lcA" value="${esc(l.address)}"></label></div>
  <div style="display:flex;gap:16px;margin-top:10px"><label style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="lcD" ${l.isDefault ? 'checked' : ''}> Default store</label><label style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="lcC" ${l.closed ? 'checked' : ''}> Closed</label></div>
  <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:16px"><button class="btn ghost" onclick="QP.closeModal()">Cancel</button><button class="btn pri" id="lcOk">Save</button></div>`);
  $('#lcOk').onclick = () => { const n = $('#lcN').value.trim(); if (!n) return alert('Enter a name.'); Object.assign(l, { name: n, address: $('#lcA').value.trim(), isDefault: $('#lcD').checked, closed: $('#lcC').checked }); if (l.isDefault) I().locs.forEach(x => { if (x.companyId === l.companyId && x.id !== l.id) x.isDefault = false; }); const i = I().locs.findIndex(x => x.id === l.id); if (i >= 0) I().locs[i] = l; else I().locs.push(l); X.save(true); closeModal(); vInv(); };
}

/* ---------- valuation & reorder ---------- */
function report() {
  const cur = curOfCo(st.company), IT = I().items.filter(x => x.companyId === st.company && !x.inactive).map(x => ({ x, q: qtyOf(x.id), ac: avgCost(x) }));
  const val = IT.reduce((s, o) => s + Math.max(0, o.q) * o.ac, 0), sale = IT.reduce((s, o) => s + Math.max(0, o.q) * num(o.x.price), 0);
  const cats = {}; IT.forEach(o => { const k = o.x.category || 'Uncategorised'; cats[k] = (cats[k] || 0) + Math.max(0, o.q) * o.ac; });
  const low = IT.filter(o => num(o.x.reorder) > 0 && o.q <= num(o.x.reorder));
  const ym = today().slice(0, 7);
  const usage = {}; I().moves.filter(m => m.type === 'out' && m.date.startsWith(ym)).forEach(m => { const it = itemOf(m.itemId); if (it && it.companyId === st.company) usage[it.id] = (usage[it.id] || 0) + num(m.qty) * num(m.cost); });
  const topUse = Object.entries(usage).sort((a, b) => b[1] - a[1]).slice(0, 8);
  $('#ivExtra').innerHTML = `<span style="flex:1"></span><button class="btn" onclick="IVM.exportItems()">⬇ Stock report (Excel)</button>`;
  $('#ivBody').innerHTML = `<div class="stats" style="margin-bottom:14px"><div class="stat"><span>Stock value at cost</span><b>${esc(cur + ' ' + fm(val, 0))}</b></div><div class="stat"><span>Stock value at sale price</span><b>${esc(cur + ' ' + fm(sale, 0))}</b></div><div class="stat"><span>Potential margin</span><b>${esc(cur + ' ' + fm(sale - val, 0))}</b></div><div class="stat"><span>Items to reorder</span><b style="${low.length ? 'color:#c0392b' : ''}">${low.length}</b></div></div>
  <div class="fn-grid" style="display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:14px;align-items:start">
  <div class="card"><h3 style="margin-top:0">⚠️ Reorder list</h3>${low.length ? `<table class="list"><thead><tr><th>Item</th><th class="iv-n">In stock</th><th class="iv-n">Reorder at</th><th>Supplier</th><th></th></tr></thead><tbody>${low.map(o => `<tr><td><b>${esc(o.x.name)}</b></td><td class="iv-n" style="color:#c0392b;font-weight:700">${fq(o.q)} ${esc(o.x.unit || '')}</td><td class="iv-n">${fq(o.x.reorder)}</td><td style="font-size:12.5px">${esc(o.x.supplier || '—')}</td><td><button class="btn sm" onclick="IVM.move('in','${o.x.id}')">📥 Stock in</button></td></tr>`).join('')}</tbody></table>` : '<p class="muted">Nothing to reorder. Set a reorder level on items to get alerts.</p>'}</div>
  <div style="display:flex;flex-direction:column;gap:14px"><div class="card"><h3 style="margin-top:0">Value by category</h3>${Object.entries(cats).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<div class="fn-cat" style="display:flex;gap:8px;align-items:center;margin-bottom:7px;font-size:12.5px"><span style="width:140px">${esc(k)}</span><div style="flex:1;height:8px;background:#eef2ef;border-radius:5px;overflow:hidden"><i style="display:block;height:100%;width:${val ? v / val * 100 : 0}%;background:var(--g)"></i></div><b style="min-width:90px;text-align:right">${esc(fm(v, 0))}</b></div>`).join('') || '<p class="muted">No stock yet.</p>'}</div>
  <div class="card"><h3 style="margin-top:0">Material used this month</h3>${topUse.length ? topUse.map(([id, v]) => `<div style="display:flex;justify-content:space-between;padding:4px 0;font-size:13px;border-bottom:1px solid #eef2ef"><span>${esc(itemOf(id).name)}</span><b>${esc(cur + ' ' + fm(v, 0))}</b></div>`).join('') : '<p class="muted">No material issued this month.</p>'}</div></div></div>`;
}

/* ---------- exports ---------- */
async function exportItems() {
  const c = co(st.company), wb = new ExcelJS.Workbook(), ws = wb.addWorksheet('Stock');
  const locs = locsFor(st.company);
  ws.columns = [{ header: 'Code', width: 12 }, { header: 'Item', width: 34 }, { header: 'Category', width: 18 }, { header: 'Unit', width: 8 }, ...locs.map(l => ({ header: l.name, width: 12 })), { header: 'Total qty', width: 11 }, { header: 'Avg cost', width: 11 }, { header: 'Stock value', width: 14 }, { header: 'Sale price', width: 11 }, { header: 'Reorder at', width: 11 }, { header: 'Status', width: 13 }, { header: 'Supplier', width: 22 }];
  ws.getRow(1).font = { bold: true };
  I().items.filter(x => x.companyId === st.company && !x.inactive).sort((a, b) => a.name.localeCompare(b.name)).forEach(x => { const q = qtyOf(x.id), ac = avgCost(x); ws.addRow([x.code, x.name, x.category, x.unit, ...locs.map(l => qtyOf(x.id, l.id)), q, Math.round(ac * 100) / 100, Math.round(Math.max(0, q) * ac), num(x.price), num(x.reorder), status(x, q)[1], x.supplier]); });
  download(new Blob([await wb.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), `Stock ${c.name} ${today()}.xlsx`);
}
async function exportMoves() {
  const c = co(st.company), wb = new ExcelJS.Workbook(), ws = wb.addWorksheet('Movements');
  ws.columns = [{ header: 'Date', width: 12 }, { header: 'Type', width: 12 }, { header: 'Item', width: 32 }, { header: 'Qty', width: 10 }, { header: 'Unit', width: 8 }, { header: 'Store', width: 18 }, { header: 'To store', width: 18 }, { header: 'Supplier / issued to', width: 24 }, { header: 'Job', width: 18 }, { header: 'Reference', width: 18 }, { header: 'Unit cost', width: 11 }, { header: 'Value', width: 13 }];
  ws.getRow(1).font = { bold: true };
  I().moves.filter(m => (itemOf(m.itemId) || {}).companyId === st.company).sort((a, b) => (a.date > b.date ? 1 : -1)).forEach(m => { const it = itemOf(m.itemId); ws.addRow([m.date, MTL[m.type], it.name, m.type === 'out' ? -num(m.qty) : num(m.qty), it.unit, (locOf(m.locId) || {}).name, (locOf(m.toLocId) || {}).name || '', m.party || '', ((S().jobs || []).find(j => j.id === m.jobId) || {}).no || '', m.ref || '', num(m.cost), Math.round(Math.abs(num(m.qty)) * num(m.cost))]); });
  download(new Blob([await wb.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), `Stock movements ${c.name} ${today()}.xlsx`);
}

/* =================================================================== INTEGRATIONS */
// 1) material cost of a job (used by Finance job costing + job editor)
const jobMaterialCost = (jid) => I().moves.filter(m => m.type === 'out' && m.jobId === jid).reduce((s, m) => s + num(m.qty) * num(m.cost), 0);

// 2) job editor: "Issue material" button + materials list
new MutationObserver(() => {
  if (X.view !== 'jobedit') return;
  const top = $('#main .top'); if (!top || top.querySelector('.ivHook')) return;
  const h1 = top.querySelector('h1'); const j = (S().jobs || []).find(x => h1 && h1.textContent.includes(x.no)); if (!j) return;
  const b = document.createElement('button'); b.className = 'btn ivHook'; b.innerHTML = '📦 Issue material';
  b.onclick = () => { moveForm('out'); setTimeout(() => { const co_ = $('#mvCo'); if (co_ && co_.value !== j.companyId) { co_.value = j.companyId; co_.dispatchEvent(new Event('change')); } setTimeout(() => { const s = $('#mvJob'); if (s) s.value = j.id; }, 30); }, 30); };
  h1.insertAdjacentElement('afterend', b);
  const M = I().moves.filter(m => m.type === 'out' && m.jobId === j.id);
  if (M.length) {
    const cur = curOfCo(j.companyId), col = $('#main .jb-ed > div:last-child');
    if (col) col.insertAdjacentHTML('beforeend', `<div class="card"><h3>📦 Material issued <small class="muted" style="font-weight:400;font-size:12px">${esc(cur + ' ' + fm(jobMaterialCost(j.id), 0))}</small></h3>${M.map(m => { const it = itemOf(m.itemId) || {}; return `<div style="display:flex;justify-content:space-between;font-size:12.5px;padding:4px 0;border-bottom:1px solid #eef2ef"><span>${fdate(m.date)} • ${esc(it.name || '')}</span><b>${fq(m.qty)} ${esc(it.unit || '')}</b></div>`; }).join('')}</div>`);
  }
}).observe($('#main'), { childList: true });

// 3) Finance job costing: add issued material to job costs
new MutationObserver(() => {
  if (X.view !== 'finance') return;
  $$('#fnBody table.list tbody tr').forEach(tr => {
    if (tr.dataset.ivDone) return; const a = tr.querySelector('a[onclick^="JOB.edit"]'); if (!a) return;
    const jid = (a.getAttribute('onclick').match(/'([^']+)'/) || [])[1]; const mc = jid && jobMaterialCost(jid); tr.dataset.ivDone = 1; if (!mc) return;
    const td = tr.children; if (td.length < 8) return;
    const val = num(td[4].textContent), costs = num(td[5].textContent) + mc, pr = val - costs;
    td[5].innerHTML = `${fm(costs, 0)}<div style="font-size:10.5px;font-weight:400;color:var(--mut)">incl. material ${fm(mc, 0)}</div>`;
    td[6].textContent = fm(pr, 0); td[6].className = 'fn-amt ' + (pr >= 0 ? 'fn-pos' : 'fn-neg'); td[7].textContent = val ? Math.round(pr / val * 100) + '%' : '—';
  });
}).observe($('#main'), { childList: true, subtree: true });

// 4) quotations / proposals / invoices: pick a stock item while typing the description
function docCompany() { const s = $('[data-f="companyId"]') || $('[data-p="companyId"]') || $('[data-v="companyId"]'); return s ? s.value : ''; }
function ensureList() {
  const cid = docCompany();
  let dl = $('#ivItemsDl'); if (!dl) { dl = document.createElement('datalist'); dl.id = 'ivItemsDl'; document.body.appendChild(dl); }
  const L = I().items.filter(x => !x.inactive && (!cid || x.companyId === cid));
  dl.innerHTML = L.map(x => `<option value="${esc(x.name)}">${esc([x.code, num(x.price) ? curOfCo(x.companyId) + ' ' + fm(x.price) : '', fq(qtyOf(x.id)) + ' ' + (x.unit || '') + ' in stock'].filter(Boolean).join(' • '))}</option>`).join('');
}
new MutationObserver(() => {
  if (!['edit', 'tedit', 'predit', 'invedit'].includes(X.view) || !I().items.length) return;
  const ins = $$('#main input[data-k="desc"]:not([data-ivl])').filter(el => (el.dataset.i ?? el.dataset.pi ?? el.dataset.vi) !== undefined && !el.closest('tr.head'));
  if (!ins.length) return; ensureList();
  ins.forEach(el => { el.setAttribute('list', 'ivItemsDl'); el.dataset.ivl = 1; });
}).observe($('#main'), { childList: true, subtree: true });
$('#main').addEventListener('change', (e) => {
  const el = e.target; if (!el.dataset || !el.dataset.ivl) return;
  const cid = docCompany(), it = I().items.find(x => x.name === el.value && (!cid || x.companyId === cid)) || I().items.find(x => x.name === el.value); if (!it) return;
  const tr = el.closest('tr'); if (!tr) return;
  const set = (k, v) => { const f = tr.querySelector(`[data-k="${k}"]`); if (f && v !== '' && v !== undefined) { f.value = v; f.dispatchEvent(new Event('input', { bubbles: true })); } };
  set('unit', it.unit); if (num(it.price)) set('rate', it.price);
  const sp = tr.querySelector('[data-k="spec"]'); if (sp && !sp.value && it.desc) set('spec', it.desc);
  toast('Filled from stock: ' + it.name);
});

// 5) dashboard: low stock card
new MutationObserver(() => {
  if (X.view !== 'home' || $('#hmLow')) return;
  const col = $('#main .hm-grid .hm-col:last-child'); if (!col) return;
  const sel = $('#hmScope'); const v = sel ? sel.value : '';
  const ids = v.startsWith('cur:') ? S().companies.filter(c => curOfCo(c.id) === v.slice(4)).map(c => c.id) : v ? [v] : null;
  const L = lowItems(ids);
  col.insertAdjacentHTML('afterbegin', `<div class="hm-card" id="hmLow"><h3>📦 Low stock <span class="n" style="${L.length ? 'background:#fdecea;color:#c0392b' : ''}">${L.length}</span><a onclick="IVM.go('rep')">Inventory →</a></h3>${L.length ? L.slice(0, 6).map(it => { const q = qtyOf(it.id); return `<div class="hm-al ${q <= 0 ? 'red' : 'amb'}" onclick="IVM.ledger('${it.id}')"><span class="ic">${q <= 0 ? '⛔' : '⚠️'}</span><div class="tx">${esc(it.name)}<small>${esc(co(it.companyId).name)} • reorder at ${fq(it.reorder)}</small></div><span class="am">${fq(q)} ${esc(it.unit || '')}</span></div>`; }).join('') + (L.length > 6 ? `<div class="hm-empty">+ ${L.length - 6} more…</div>` : '') : '<div class="hm-empty">All stock above reorder levels.</div>'}</div>`);
}).observe($('#main'), { childList: true, subtree: true });

/* ---------- demo data (live demo only, once) ---------- */
function seedDemo() {
  try { if (localStorage.getItem('qp_inv_seeded') || !localStorage.getItem('qp_demo_seeded')) return; localStorage.setItem('qp_inv_seeded', '1'); } catch (e) { return; }
  if (I().items.length) return; ensureLocs();
  const ids = S().companies.map(c => c.id);
  const add = (cid, name, cat, unit, cost, price, oq, re, sup) => { if (!ids.includes(cid)) return null; const it = { id: uid(), companyId: cid, code: (co(cid).prefix || 'IT') + '-' + String(I().items.filter(x => x.companyId === cid).length + 1).padStart(4, '0'), name, category: cat, unit, cost, price, reorder: re, supplier: sup, desc: '' }; I().items.push(it); if (oq) I().moves.push({ id: uid(), date: X.addDays(today(), -20), type: 'in', itemId: it.id, locId: defLoc(cid), qty: oq, cost, ref: 'Opening stock', createdAt: Date.now() }); return it; };
  const p1 = add('agribusiness', 'GI Pipe 1.5 inch (20 ft)', 'Steel & Pipes', 'Pcs', 4200, 5200, 120, 40, 'Steel Traders Rawalpindi');
  add('agribusiness', 'GI Pipe 1 inch (20 ft)', 'Steel & Pipes', 'Pcs', 2900, 3600, 35, 40, 'Steel Traders Rawalpindi');
  const f1 = add('agribusiness', 'UV Tunnel Film 200 micron', 'Plastic Film & Net', 'Kg', 650, 780, 900, 300, 'Polyfilm Industries');
  add('agribusiness', 'Shade Net 50%', 'Plastic Film & Net', 'Sq.ft', 9, 13, 4000, 1500, 'Polyfilm Industries');
  add('agribusiness', 'Clamps & Fittings Set', 'Fittings & Hardware', 'Set', 1800, 2400, 8, 10, '');
  add('drip', 'Drip Lateral 16mm (Roll 400m)', 'Drip & Irrigation', 'Roll', 9500, 11800, 22, 10, 'Irrigation Supplies Lahore');
  add('drip', 'Disc Filter 2 inch', 'Drip & Irrigation', 'Nos', 14500, 18500, 3, 4, 'Irrigation Supplies Lahore');
  add('haryali', 'Grass – Dhaka (per sq.ft)', 'Plants & Seeds', 'Sq.ft', 18, 35, 2500, 800, 'Nursery');
  add('alarfa', 'Nades 2.0 Disinfectant', 'Fertilizer & Chemicals', 'Ltr', 95, 0, 18, 10, 'Chemical supplier');
  const job = (S().jobs || []).find(j => j.companyId === 'agribusiness');
  if (job && p1 && f1) { const b = uid(); [[p1, 24], [f1, 180]].forEach(([it, q]) => I().moves.push({ id: uid(), batch: b, date: X.addDays(today(), -1), type: 'out', itemId: it.id, locId: defLoc('agribusiness'), qty: q, cost: it.cost, ref: 'Site issue', party: 'Rashid Mehmood', jobId: job.id, createdAt: Date.now() })); }
  X.save(true);
}

/* ---------- wire up ---------- */
Object.assign(X.VIEWS, { inventory: vInv });
window.IVM = { go: (t) => X.go('inventory', t), item: itemForm, move: moveForm, ledger, loc: locForm, delMove, import: importItems, exportItems, exportMoves, _matCost: jobMaterialCost, _low: lowItems, _qty: qtyOf };
window.addEventListener('load', () => setTimeout(() => { try { seedDemo(); if (X.view === 'inventory') vInv(); if (X.view === 'home' && window.HOME) HOME.refresh(); } catch (e) { console.error(e); } }, 650));
})();
