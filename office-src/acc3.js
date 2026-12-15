/* ================= QuotePro – Accounting stage 3: VAT return, bank reconciliation, year-end closing ================= */
(function () {
'use strict';
const X = window.QPX, C = window.ACC; if (!X || !C) return;
const { esc, $, $$, toast, download, openModal, closeModal, uid, clone, today, fdate } = X;
const S = () => X.S, A = C._A, fm = C._fm, r2 = C._r2, st = C._st;
const co = (id) => X.co(id) || S().companies[0];
const num = (v) => { const n = parseFloat(String(v).replace(/,/g, '')); return isFinite(n) ? n : 0; };
const curOfCo = (cid) => co(cid).currency || S().settings.currency || 'Rs.';
const isoD = (x) => new Date(x.getTime() - x.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const addD = (d, n) => isoD(new Date(new Date(d + 'T00:00:00').getTime() + n * 864e5));
const fz = (v) => Math.abs(num(v)) < 0.005 ? '' : fm(v);
const fname = (s) => s.replace(/[\/\\:*?"<>|&–]/g, ' ').replace(/\s+/g, ' ').trim();
const Z = () => { const a = A(); a.vat = a.vat || {}; a.vatReturns = a.vatReturns || []; a.recons = a.recons || []; a.closings = a.closings || []; a.locks = a.locks || {}; return a; };
const one = () => { const sc = C._scope(); return sc.ids[0]; }; // stage-3 screens work per company
const css = document.createElement('style');
css.textContent = `.vt td,.vt th{padding:7px 10px;border-bottom:1px solid #eef2ef;font-size:13px}.vt{width:100%;border-collapse:collapse;background:#fff;border:1px solid var(--line)}
.vt th{background:#f4f7f5;font-size:11.5px;text-transform:uppercase;color:#5a6b60;text-align:left}.vt td.b{width:46px;font-weight:700;color:var(--g)}.vt tr.sec td{background:#eef6f0;font-weight:800;color:#224434}
.vt input{width:110px;text-align:right;padding:5px 7px}.vt tr.vtot td{font-weight:800;border-top:2px solid var(--g);background:#f8fbf9}
.rc-row td{padding:6px 10px}.rc-row.on{background:#f1f9f3}.rc-sum{position:sticky;bottom:0;background:#fff;border:1px solid var(--line);border-radius:10px;padding:12px 16px;display:flex;gap:26px;flex-wrap:wrap;align-items:center;box-shadow:0 -4px 16px rgba(0,0,0,.05);margin-top:12px}
.rc-sum div small{display:block;color:var(--mut);font-size:11.5px}.rc-sum div b{font-size:17px}`;
document.head.appendChild(css);

/* ============ VAT RETURN (UAE FTA – VAT 201) ============ */
const EMIRATES = ['Abu Dhabi', 'Dubai', 'Sharjah', 'Ajman', 'Umm Al Quwain', 'Ras Al Khaimah', 'Fujairah'];
const vset = (cid) => { const z = Z(); z.vat[cid] = z.vat[cid] || { emirate: 'Dubai', stagger: 1, freq: 'q' }; return z.vat[cid]; };
function vatPeriods(cid) {
  const v = vset(cid), out = [], now = new Date(), step = v.freq === 'm' ? 1 : 3;
  let d = new Date(now.getFullYear(), now.getMonth(), 1);
  if (step === 3) { while (((d.getMonth() + 1 - v.stagger) % 3 + 3) % 3) d.setMonth(d.getMonth() - 1); }
  for (let i = 0; i < 10; i++) { const s = new Date(d.getFullYear(), d.getMonth() - i * step, 1), e = new Date(s.getFullYear(), s.getMonth() + step, 0); out.push([isoD(s), isoD(e)]); }
  return out;
}
function vatData(cid, from, to) {
  const E = C._post([cid]), out = { sales: 0, salesVat: 0, zero: 0, purch: 0, purchVat: 0, cnNet: 0, cnVat: 0, noVatSales: [], noVatExp: [] };
  const rate = num(co(cid).taxPct);
  E.forEach(e => {
    if (e.date < from || e.date > to) return;
    e.lines.forEach(l => {
      if (l.vat === 'out') { if (e.src === 'credit') { out.cnNet += -num(l.net); out.cnVat += l.dr - l.cr; } else { out.sales += num(l.net); out.salesVat += l.cr - l.dr; } }
      if (l.vat === 'in') { out.purch += num(l.net); out.purchVat += l.dr - l.cr; }
    });
  });
  /* zero-rated / no-VAT sales invoices, and finance records without VAT */
  (S().invoices || []).filter(v => v.companyId === cid && v.state !== 'Draft' && v.state !== 'Cancelled' && v.date >= from && v.date <= to).forEach(v => { const t = X.calc(v); if (!t.tax && t.after) out.zero += t.after; });
  ((S().fin && S().fin.txns) || []).filter(t => t.companyId === cid && t.date >= from && t.date <= to && !num(t.vat)).forEach(t => {
    if (t.type === 'expense' && !t.noVat) out.noVatExp.push(t);
    if (t.type === 'income' && C._catAcc('inc', t.category) === C._sys('SALES') && !t.noVat) out.noVatSales.push(t);
  });
  Object.keys(out).forEach(k => { if (typeof out[k] === 'number') out[k] = r2(out[k]); });
  out.rate = rate; return out;
}
let vt = { period: '', adj: {} };
function vatBoxes(cid, from, to, d, adj) {
  const v = vset(cid), a = (k) => num(adj[k]);
  const em = EMIRATES.map((e, i) => ({ box: '1' + 'abcdefg'[i], label: 'Standard rated supplies in ' + e, amt: e === v.emirate ? r2(d.sales - d.cnNet) : 0, vat: e === v.emirate ? r2(d.salesVat - d.cnVat) : 0 }));
  em.forEach(b => { b.amt = r2(b.amt + a(b.box + 'a')); b.vat = r2(b.vat + a(b.box + 'v')); });
  const rows = em.concat([
    { box: '2', label: 'Tax refunds provided to tourists under the Tax Refunds for Tourists Scheme', amt: a('2a'), vat: a('2v') },
    { box: '3', label: 'Supplies subject to the reverse charge provisions', amt: a('3a'), vat: a('3v') },
    { box: '4', label: 'Zero rated supplies', amt: r2(d.zero + a('4a')), vat: null },
    { box: '5', label: 'Exempt supplies', amt: a('5a'), vat: null },
    { box: '6', label: 'Goods imported into the UAE', amt: a('6a'), vat: a('6v') },
    { box: '7', label: 'Adjustments to goods imported into the UAE', amt: a('7a'), vat: a('7v') }]);
  const b8a = r2(rows.reduce((s, r) => s + num(r.amt), 0)), b8v = r2(rows.reduce((s, r) => s + num(r.vat), 0));
  const exp = [{ box: '9', label: 'Standard rated expenses', amt: r2(d.purch + a('9a')), vat: r2(d.purchVat + a('9v')) }, { box: '10', label: 'Supplies subject to the reverse charge provisions', amt: a('10a'), vat: a('10v') }];
  const b11a = r2(exp.reduce((s, r) => s + r.amt, 0)), b11v = r2(exp.reduce((s, r) => s + r.vat, 0));
  return { rows, exp, b8a, b8v, b11a, b11v, b12: b8v, b13: b11v, b14: r2(b8v - b11v) };
}
function vatBody() {
  const sc0 = C._scope(); if (sc0.ids.length > 1) st.scope = sc0.ids[0];
  const cid = one(), c = co(cid), v = vset(cid), P = vatPeriods(cid);
  if (!vt.period || !P.some(p => p.join('|') === vt.period) && !vt.period.startsWith('c|')) vt.period = (P[1] || P[0]).join('|');
  const [from, to] = vt.period.startsWith('c|') ? vt.period.slice(2).split('|') : vt.period.split('|');
  const filed = Z().vatReturns.find(r => r.companyId === cid && r.from === from && r.to === to);
  const adj = filed ? filed.adj || {} : (vt.adj[cid + from] = vt.adj[cid + from] || {});
  const d = vatData(cid, from, to), B = filed ? filed.boxes : vatBoxes(cid, from, to, d, adj);
  const inp = (k, val) => filed ? `<b>${fz(val)}</b>` : `<input class="i" data-adj="${k}" value="${adj[k] || ''}" placeholder="0.00" title="Manual adjustment">`;
  const row = (r) => `<tr><td class="b">${r.box}</td><td>${esc(r.label)}</td><td class="ac-n">${fm(r.amt)}</td><td class="ac-n">${r.vat === null ? '—' : fm(r.vat)}</td><td class="ac-n">${r.vat === null ? inp(r.box + 'a', 0) : inp(r.box + 'v', 0)}</td></tr>`;
  C._setLast({ title: 'VAT return (VAT 201)', sc: { ids: [cid], label: c.name, cur: curOfCo(cid) }, sub: fdate(from) + ' – ' + fdate(to) + (c.ntn ? ' | TRN ' + c.ntn : ''), cols: ['Box', 'Description', 'Amount', 'VAT'],
    rows: [{ k: 'h', c: ['', 'VAT on sales and all other outputs', '', ''] }].concat(B.rows.map(r => ({ c: [r.box, r.label, r.amt, r.vat === null ? '' : r.vat] }))).concat([{ k: 't', c: ['8', 'Totals', B.b8a, B.b8v] }, { k: 'h', c: ['', 'VAT on expenses and all other inputs', '', ''] }])
      .concat(B.exp.map(r => ({ c: [r.box, r.label, r.amt, r.vat] }))).concat([{ k: 't', c: ['11', 'Totals', B.b11a, B.b11v] }, { k: 'h', c: ['', 'Net VAT due', '', ''] }, { c: ['12', 'Total value of due tax for the period', '', B.b12] }, { c: ['13', 'Total value of recoverable tax for the period', '', B.b13] }, { k: 'gt', c: ['14', B.b14 >= 0 ? 'Payable tax for the period' : 'Refundable tax for the period', '', Math.abs(B.b14)] }]) });
  const opts = P.map(p => `<option value="${p.join('|')}" ${vt.period === p.join('|') ? 'selected' : ''}>${fdate(p[0])} – ${fdate(p[1])}${Z().vatReturns.some(r => r.companyId === cid && r.from === p[0] && r.to === p[1]) ? ' ✓ filed' : ''}</option>`).join('');
  $('#acBody').innerHTML = C._bar({ extra: `<select class="i" id="vtP">${opts}<option value="custom" ${vt.period.startsWith('c|') ? 'selected' : ''}>Custom dates…</option></select>${vt.period.startsWith('c|') ? `<input class="i" type="date" id="vtF" value="${from}"><input class="i" type="date" id="vtT" value="${to}">` : ''}<button class="btn" onclick="ACC.vatSettings()">⚙️ VAT settings</button>` }) + `
  ${!num(c.taxPct) ? `<div class="ac-help" style="margin-bottom:12px">⚠ <b>${esc(c.name)}</b> has no VAT rate set (Companies → tax %). The UAE VAT return is meant for VAT-registered companies such as Al Arfa.</div>` : ''}
  <div class="ac-kpi"><div class="stat"><span>Output VAT (box 12)</span><b>${esc(curOfCo(cid))} ${fm(B.b12)}</b><small>sales ${fm(B.b8a)}</small></div><div class="stat"><span>Input VAT (box 13)</span><b>${esc(curOfCo(cid))} ${fm(B.b13)}</b><small>expenses ${fm(B.b11a)}</small></div>
  <div class="stat"><span>${B.b14 >= 0 ? 'Payable to FTA (box 14)' : 'Refundable (box 14)'}</span><b style="color:${B.b14 > 0 ? '#c0392b' : '#1d6b3a'}">${esc(curOfCo(cid))} ${fm(Math.abs(B.b14))}</b><small>TRN ${esc(c.ntn || '— not set')} • ${esc(v.emirate)}</small></div>
  <div class="stat"><span>Status</span><b style="font-size:15px">${filed ? `<span class="ac-ok y">✓ Filed ${fdate(filed.filedOn)}</span>` : '<span class="ac-ok n">Not filed</span>'}</b><small>${filed ? (filed.paidJe ? 'Payment recorded ' + esc(filed.paidJe) : 'payment not recorded yet') + (filed.ref ? ' • ' + esc(filed.ref) : '') : 'due ' + fdate(addD(to, 28))}</small></div></div>
  <div style="display:grid;grid-template-columns:minmax(0,1fr);gap:14px;max-width:1100px">
  <div><table class="vt"><thead><tr><th style="width:52px">Box</th><th>Description</th><th class="ac-n" style="width:140px">Amount (AED)</th><th class="ac-n" style="width:120px">VAT (AED)</th><th class="ac-n" style="width:140px">Adjustment</th></tr></thead><tbody>
    <tr class="sec"><td></td><td colspan="4">VAT on sales and all other outputs</td></tr>${B.rows.map(row).join('')}<tr class="vtot"><td class="b">8</td><td>Totals</td><td class="ac-n">${fm(B.b8a)}</td><td class="ac-n">${fm(B.b8v)}</td><td></td></tr>
    <tr class="sec"><td></td><td colspan="4">VAT on expenses and all other inputs</td></tr>${B.exp.map(row).join('')}<tr class="vtot"><td class="b">11</td><td>Totals</td><td class="ac-n">${fm(B.b11a)}</td><td class="ac-n">${fm(B.b11v)}</td><td></td></tr>
    <tr class="sec"><td></td><td colspan="4">Net VAT due</td></tr><tr><td class="b">12</td><td>Total value of due tax for the period</td><td></td><td class="ac-n">${fm(B.b12)}</td><td></td></tr><tr><td class="b">13</td><td>Total value of recoverable tax for the period</td><td></td><td class="ac-n">${fm(B.b13)}</td><td></td></tr>
    <tr class="vtot"><td class="b">14</td><td>${B.b14 >= 0 ? 'Payable tax for the period' : 'Refundable tax for the period'}</td><td></td><td class="ac-n">${fm(Math.abs(B.b14))}</td><td></td></tr></tbody></table>
    <div style="display:flex;gap:10px;margin-top:12px;flex-wrap:wrap">${filed ? `<button class="btn" onclick="ACC.vatUnfile('${filed.id}')">↺ Re-open return</button>${!filed.paidJe && B.b14 ? `<button class="btn pri" onclick="ACC.vatPay('${filed.id}')">💳 Record ${B.b14 > 0 ? 'payment to' : 'refund from'} FTA</button>` : ''}` : `<button class="btn pri" onclick="ACC.vatFile()">✓ Mark as filed & lock period</button>`}<button class="btn" onclick="ACC.exportP()">⬇ PDF</button><button class="btn" onclick="ACC.exportX()">⬇ Excel</button></div>
    <p class="muted" style="font-size:12px;margin-top:8px">Box 1 uses issued invoices, finance income with VAT and credit notes (shown in ${esc(v.emirate)}). Box 9 uses supplier bills and expenses with VAT entered. Use the adjustment column for anything recorded elsewhere. Check the figures before you submit them on the FTA portal (EmaraTax).</p></div>
  <div>${filed ? '<div class="ac-help">This return is filed — its figures are frozen, and the period is locked.</div>' : reviewHtml(d, cid)}</div></div>`;
  C._wire();
  $('#vtP').onchange = () => { const x = $('#vtP').value; vt.period = x === 'custom' ? 'c|' + from + '|' + to : x; C._body(); };
  ['#vtF', '#vtT'].forEach(id => { const el = $(id); if (el) el.onchange = () => { vt.period = 'c|' + $('#vtF').value + '|' + $('#vtT').value; C._body(); }; });
  $$('[data-adj]').forEach(i => i.onchange = () => { adj[i.dataset.adj] = r2(i.value) || ''; C._body(); });
  $$('[data-vtx]').forEach(i => i.onchange = () => { const t = S().fin.txns.find(x => x.id === i.dataset.vtx); if (!t) return; if (C._locked(t.companyId, t.date)) return toast('Locked period'); t.vat = r2(i.value) || ''; X.save(true); C._body(); });
  $$('[data-vt5]').forEach(b => b.onclick = () => { const t = S().fin.txns.find(x => x.id === b.dataset.vt5); if (!t) return; if (C._locked(t.companyId, t.date)) return toast('Locked period'); t.vat = r2(num(t.amount) * d.rate / (100 + d.rate)); X.save(true); C._body(); });
  $$('[data-vtn]').forEach(b => b.onclick = () => { const t = S().fin.txns.find(x => x.id === b.dataset.vtn); if (t) { t.noVat = 1; X.save(true); C._body(); } });
}
function reviewHtml(d, cid) {
  const L = d.noVatExp.concat(d.noVatSales).sort((a, b) => String(a.date).localeCompare(String(b.date)));
  if (!L.length) return '<div class="ac-help">✓ Every Finance income and expense in this period has VAT entered or is marked "no VAT".</div>';
  return `<div class="card" style="padding:0"><div style="padding:12px 14px"><b>Review records without VAT (${L.length})</b><p class="muted" style="font-size:12.5px;margin:4px 0 0">These Finance entries have no VAT amount. If the bill or receipt included ${d.rate || 5}% VAT, press <b>${d.rate || 5}%</b> (the VAT inside the total is worked out) or type the VAT. Mark "No VAT" for salaries, rent, government fees, etc.</p></div>
  <table class="ac-st" style="border:0;border-radius:0"><tbody>${L.slice(0, 80).map(t => `<tr><td style="font-size:12.5px">${fdate(t.date)}<br><span class="ac-src ${t.type === 'income' ? 'invoice' : ''}">${t.type === 'income' ? 'Cash sale' : esc(t.category || 'Expense')}</span></td><td style="font-size:12.5px">${esc(t.payee || '')}<br><b>${fm(t.amount)}</b></td>
    <td style="white-space:nowrap"><input class="i" data-vtx="${t.id}" placeholder="VAT" style="width:80px;padding:5px 7px;text-align:right"> <button class="btn sm" data-vt5="${t.id}">${d.rate || 5}%</button> <button class="btn sm ghost" data-vtn="${t.id}">No VAT</button></td></tr>`).join('')}</tbody></table>${L.length > 80 ? '<p class="muted" style="padding:8px 14px">Showing 80 — mark these first.</p>' : ''}</div>`;
}
function vatSettings() {
  const cid = one(), v = vset(cid), c = co(cid);
  openModal(`<h2>VAT settings – ${esc(c.name)}</h2><p class="s">TRN and VAT rate are edited under Companies / Letterheads.</p>
  <div class="grid g3"><label class="f">Place of supply (emirate)<select class="i" id="vsE">${EMIRATES.map(e => `<option ${e === v.emirate ? 'selected' : ''}>${e}</option>`).join('')}</select></label>
  <label class="f">Return frequency<select class="i" id="vsF"><option value="q" ${v.freq !== 'm' ? 'selected' : ''}>Quarterly</option><option value="m" ${v.freq === 'm' ? 'selected' : ''}>Monthly</option></select></label>
  <label class="f">Quarters start in<select class="i" id="vsS">${[1, 2, 3].map(m => `<option value="${m}" ${+v.stagger === m ? 'selected' : ''}>${['Jan / Apr / Jul / Oct', 'Feb / May / Aug / Nov', 'Mar / Jun / Sep / Dec'][m - 1]}</option>`).join('')}</select></label></div>
  <p class="muted" style="font-size:12.5px">TRN: <b>${esc(c.ntn || 'not set')}</b> • VAT rate: <b>${num(c.taxPct)}%</b></p>
  <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:16px"><button class="btn ghost" onclick="QP.closeModal()">Cancel</button><button class="btn pri" id="vsOk">Save</button></div>`);
  $('#vsOk').onclick = () => { Object.assign(v, { emirate: $('#vsE').value, freq: $('#vsF').value, stagger: +$('#vsS').value }); vt.period = ''; X.save(true); closeModal(); C._body(); };
}
function curPeriod() { const cid = one(); const p = vt.period.startsWith('c|') ? vt.period.slice(2).split('|') : vt.period.split('|'); return [cid, p[0], p[1]]; }
function vatFile() {
  const [cid, from, to] = curPeriod(), d = vatData(cid, from, to), adj = vt.adj[cid + from] || {}, B = vatBoxes(cid, from, to, d, adj);
  openModal(`<h2>Mark VAT return as filed</h2><p class="s">${esc(co(cid).name)} • ${fdate(from)} – ${fdate(to)} • ${B.b14 >= 0 ? 'payable' : 'refundable'} AED ${fm(Math.abs(B.b14))}</p>
  <label class="f">FTA submission reference (optional)<input class="i" id="vfR"></label>
  <label style="display:flex;gap:8px;align-items:center;margin-top:8px"><input type="checkbox" id="vfL" checked> Lock the books up to ${fdate(to)} so filed figures cannot change</label>
  <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:16px"><button class="btn ghost" onclick="QP.closeModal()">Cancel</button><button class="btn pri" id="vfOk">✓ Mark as filed</button></div>`);
  $('#vfOk').onclick = () => {
    Z().vatReturns.push({ id: uid(), companyId: cid, from, to, boxes: B, adj: clone(adj), ref: $('#vfR').value.trim(), filedOn: today(), createdAt: Date.now() });
    if ($('#vfL').checked) setLock(cid, to, 'VAT return ' + fdate(from) + ' – ' + fdate(to));
    X.save(true); closeModal(); toast('VAT return marked as filed'); C._body();
  };
}
function vatUnfile(id) {
  const r = Z().vatReturns.find(x => x.id === id); if (!r) return;
  if (r.paidJe && A().journals.some(j => j.no === r.paidJe)) return toast('Delete the payment journal ' + r.paidJe + ' first (Journal entries)');
  if (!confirm('Re-open this VAT return? Its frozen figures are removed and recalculated from the books.')) return;
  Z().vatReturns = Z().vatReturns.filter(x => x.id !== id); X.save(true); C._body();
}
function vatPay(id) {
  const r = Z().vatReturns.find(x => x.id === id); if (!r) return; const B = r.boxes, accs = ((S().fin && S().fin.accounts) || []).filter(a => a.companyId === r.companyId && !a.closed);
  openModal(`<h2>${B.b14 > 0 ? 'Pay VAT to FTA' : 'VAT refund from FTA'}</h2><p class="s">Clears output VAT ${fm(B.b12)} and input VAT ${fm(B.b13)} for ${fdate(r.from)} – ${fdate(r.to)}.</p>
  <div class="grid g2"><label class="f">Date<input class="i" type="date" id="vpD" value="${today()}"></label><label class="f">${B.b14 > 0 ? 'Paid from' : 'Received into'}<select class="i" id="vpA">${accs.map(a => `<option value="${a.id}" ${a.isDefault ? 'selected' : ''}>${esc(a.name)}</option>`).join('')}</select></label></div>
  <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:16px"><button class="btn ghost" onclick="QP.closeModal()">Cancel</button><button class="btn pri" id="vpOk">Record</button></div>`);
  $('#vpOk').onclick = () => {
    const d = $('#vpD').value || today(); if (!$('#vpA').value) return toast('Add a bank account in Finance first'); if (C._locked(r.companyId, d)) return toast('That date is locked — pick a later date');
    const no = (() => { const a = A(); a.counters.je = (a.counters.je || 0) + 1; return 'JE-' + String(a.counters.je).padStart(4, '0'); })();
    const lines = [{ acc: C._sys('VATOUT'), memo: 'Output VAT', dr: B.b12, cr: 0 }, { acc: C._sys('VATIN'), memo: 'Input VAT', dr: 0, cr: B.b13 }];
    lines.push(B.b14 > 0 ? { acc: 'fa:' + $('#vpA').value, memo: 'Paid to FTA', dr: 0, cr: B.b14 } : { acc: 'fa:' + $('#vpA').value, memo: 'Refund from FTA', dr: -B.b14, cr: 0 });
    A().journals.push({ id: uid(), no, companyId: r.companyId, date: d, memo: 'VAT return ' + fdate(r.from) + ' – ' + fdate(r.to) + (B.b14 > 0 ? ' – payment to FTA' : ' – refund from FTA'), lines, vatRet: r.id, createdAt: Date.now() });
    r.paidJe = no; X.save(true); closeModal(); toast('Recorded as ' + no); C._body();
  };
}

/* ============ BANK RECONCILIATION ============ */
let rc = { acc: '', date: '', bal: '', ticks: null };
function recBody() {
  const sc0 = C._scope(); if (sc0.ids.length > 1) st.scope = sc0.ids[0];
  const cid = one(), accs = ((S().fin && S().fin.accounts) || []).filter(a => a.companyId === cid);
  if (!accs.length) { $('#acBody').innerHTML = C._bar({}) + '<div class="card empty">This company has no cash or bank accounts yet — add them in Finance → Accounts.</div>'; return C._wire(); }
  if (!accs.some(a => a.id === rc.acc)) { rc.acc = (accs.find(a => a.type === 'Bank') || accs[0]).id; rc.ticks = null; }
  const gl = 'fa:' + rc.acc, hist = Z().recons.filter(r => r.accId === rc.acc).sort((a, b) => String(a.date).localeCompare(String(b.date))), lastR = hist[hist.length - 1];
  const done = new Set(hist.flatMap(r => r.cleared)); rc.date = rc.date || today();
  const E = C._post([cid]), items = [];
  E.forEach(e => e.lines.forEach((l, i) => { if (l.a !== gl) return; const key = e.uid + ':' + i; if (done.has(key)) return; if (e.date > rc.date) return; items.push({ key, e, amt: r2(l.dr - l.cr) }); }));
  items.sort((a, b) => String(a.e.date).localeCompare(String(b.e.date)));
  if (!rc.ticks) rc.ticks = new Set();
  const start = lastR ? num(lastR.endBal) : 0;
  const cl = r2(start + items.filter(x => rc.ticks.has(x.key)).reduce((s, x) => s + x.amt, 0)), diff = r2(num(rc.bal) - cl);
  const bookBal = (() => { const b = C._bal(E, '', rc.date).get(gl) || { dr: 0, cr: 0 }; return r2(b.dr - b.cr); })();
  const dep = items.filter(x => x.amt > 0), wd = items.filter(x => x.amt < 0);
  const tbl = (L, title) => `<div><b style="display:block;margin:4px 0 8px">${title} <span class="muted" style="font-weight:400">(${L.length})</span></b><table class="ac-st"><thead><tr><th style="width:34px"><input type="checkbox" data-all="${title}" ${L.length && L.every(x => rc.ticks.has(x.key)) ? 'checked' : ''}></th><th style="width:90px">Date</th><th>Details</th><th class="ac-n">Amount</th></tr></thead><tbody>
    ${L.map(x => `<tr class="rc-row ${rc.ticks.has(x.key) ? 'on' : ''}"><td><input type="checkbox" data-k="${esc(x.key)}" ${rc.ticks.has(x.key) ? 'checked' : ''}></td><td>${fdate(x.e.date)}</td><td style="font-size:12.5px">${esc(x.e.memo)}${x.e.ref ? ' · ' + esc(x.e.ref) : ''}${x.e.party ? '<br><span class="muted">' + esc(x.e.party) + '</span>' : ''}</td><td class="ac-n">${fm(Math.abs(x.amt))}</td></tr>`).join('') || '<tr><td colspan="4" class="muted">Nothing outstanding.</td></tr>'}</tbody></table></div>`;
  C._setLast({ title: 'Bank reconciliation – ' + (accs.find(a => a.id === rc.acc) || {}).name, sc: { ids: [cid], label: co(cid).name, cur: curOfCo(cid) }, sub: 'Statement date ' + fdate(rc.date), cols: ['Date', 'Details', 'Status', 'Amount'],
    rows: [{ k: 'h', c: ['', 'Last reconciled balance', '', start] }].concat(items.map(x => ({ c: [fdate(x.e.date), x.e.memo + (x.e.ref ? ' ' + x.e.ref : ''), rc.ticks.has(x.key) ? 'Cleared' : 'Outstanding', x.amt] }))).concat([{ k: 't', c: ['', 'Cleared balance', '', cl] }, { k: 't', c: ['', 'Statement balance', '', num(rc.bal)] }, { k: 'gt', c: ['', 'Difference', '', diff] }, { c: ['', 'Balance in books', '', bookBal] }]) });
  $('#acBody').innerHTML = C._bar({ extra: `<select class="i" id="rcA">${accs.map(a => `<option value="${a.id}" ${a.id === rc.acc ? 'selected' : ''}>${esc(a.name)} (${esc(a.type)})</option>`).join('')}</select>
    <label class="muted" style="display:flex;gap:6px;align-items:center">Statement date <input class="i" type="date" id="rcD" value="${rc.date}"></label>
    <label class="muted" style="display:flex;gap:6px;align-items:center">Statement ending balance <input class="i" id="rcB" type="number" step="0.01" value="${rc.bal}" style="width:140px"></label>` }) + `
  <div class="ac-grid">${tbl(dep, 'Deposits & money in')}${tbl(wd, 'Payments & money out')}</div>
  <div class="rc-sum"><div><small>Last reconciled</small><b>${fm(start)}</b><small>${lastR ? fdate(lastR.date) : 'never'}</small></div><div><small>Cleared balance</small><b>${fm(cl)}</b></div><div><small>Statement balance</small><b>${rc.bal === '' ? '—' : fm(rc.bal)}</b></div>
    <div><small>Difference</small><b style="color:${Math.abs(diff) < 0.005 ? '#1d6b3a' : '#c0392b'}">${fm(diff)}</b></div><div><small>Balance in books</small><b>${fm(bookBal)}</b></div><span style="flex:1"></span>
    <button class="btn" onclick="ACC.recCharge()">➕ Bank charge / interest</button><button class="btn pri" id="rcOk" ${rc.bal === '' || Math.abs(diff) >= 0.005 || !rc.ticks.size && !lastR && !num(rc.bal) ? 'disabled' : ''}>✓ Finish reconciliation</button></div>
  ${hist.length ? `<div class="card" style="margin-top:14px"><b>Reconciliation history</b><table class="ac-st" style="margin-top:8px"><thead><tr><th>Statement date</th><th class="ac-n">Ending balance</th><th>Items cleared</th><th>Done on</th><th></th></tr></thead><tbody>${hist.slice().reverse().map((r, i) => `<tr><td>${fdate(r.date)}</td><td class="ac-n">${fm(r.endBal)}</td><td>${r.cleared.length}</td><td>${fdate(r.doneOn)}</td><td>${i === 0 ? `<button class="btn sm" onclick="ACC.recUndo('${r.id}')">↺ Undo</button>` : ''}</td></tr>`).join('')}</tbody></table></div>` : ''}
  <p class="muted" style="font-size:12px;margin-top:8px">Tick each item that appears on your bank statement up to the statement date. When the difference is 0.00, finish — cleared items will not show again. Missing items (bank charges, profit, direct debits) can be added with “Bank charge / interest”.</p>`;
  C._wire();
  $('#rcA').onchange = () => { rc.acc = $('#rcA').value; rc.ticks = null; rc.bal = ''; C._body(); };
  $('#rcD').onchange = () => { rc.date = $('#rcD').value; C._body(); };
  $('#rcB').onchange = () => { rc.bal = $('#rcB').value; C._body(); };
  $$('[data-k]').forEach(c => c.onchange = () => { c.checked ? rc.ticks.add(c.dataset.k) : rc.ticks.delete(c.dataset.k); C._body(); });
  $$('[data-all]').forEach(c => c.onchange = () => { const L = c.dataset.all.startsWith('Dep') ? dep : wd; L.forEach(x => c.checked ? rc.ticks.add(x.key) : rc.ticks.delete(x.key)); C._body(); });
  const ok = $('#rcOk'); if (ok) ok.onclick = () => { Z().recons.push({ id: uid(), accId: rc.acc, companyId: cid, date: rc.date, endBal: r2(rc.bal), cleared: [...rc.ticks], doneOn: today(), createdAt: Date.now() }); rc.ticks = null; rc.bal = ''; X.save(true); toast('Reconciliation saved'); C._body(); };
}
function recUndo(id) { if (!confirm('Undo this reconciliation? Its items become outstanding again.')) return; Z().recons = Z().recons.filter(r => r.id !== id); rc.ticks = null; X.save(true); C._body(); }
function recCharge() {
  const cid = one(), cats = (S().fin.cats || {});
  openModal(`<h2>Bank charge or interest</h2><p class="s">Adds a Finance entry on ${esc(((S().fin.accounts || []).find(a => a.id === rc.acc) || {}).name || '')}.</p>
  <div class="grid g3"><label class="f">Type<select class="i" id="bcT"><option value="expense">Bank charge (money out)</option><option value="income">Interest / profit (money in)</option></select></label><label class="f">Date<input class="i" type="date" id="bcD" value="${rc.date || today()}"></label><label class="f">Amount<input class="i" type="number" step="0.01" id="bcA"></label></div>
  <label class="f">Note<input class="i" id="bcN" placeholder="e.g. Monthly account fee"></label>
  <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:16px"><button class="btn ghost" onclick="QP.closeModal()">Cancel</button><button class="btn pri" id="bcOk">Add</button></div>`);
  $('#bcOk').onclick = () => {
    const a = r2($('#bcA').value), d = $('#bcD').value || today(), t = $('#bcT').value; if (a <= 0) return toast('Enter the amount'); if (C._locked(cid, d)) return toast('Locked period');
    const id = uid(); S().fin.txns.push({ id, type: t, date: d, companyId: cid, accountId: rc.acc, amount: a, category: t === 'expense' ? 'Bank Charges' : 'Other Income', payee: 'Bank', ref: '', note: $('#bcN').value.trim(), status: 'paid', noVat: 1, createdAt: Date.now() });
    if (rc.ticks) rc.ticks.add('txn:' + id + ':' + (t === 'expense' ? 1 : 0));
    X.save(true); closeModal(); toast('Added'); C._body();
  };
}

/* ============ YEAR-END CLOSING & PERIOD LOCK ============ */
function setLock(cid, date, why) { const z = Z(); if (!z.locks[cid] || date > z.locks[cid]) { z.locks[cid] = date; z.lockLog = z.lockLog || []; z.lockLog.push({ companyId: cid, date, why, on: today() }); } }
function snapshot(cid, upto) { const E = C._post([cid]), b = C._bal(E, '', upto), o = {}; b.forEach((v, k) => { const n = r2(v.dr - v.cr); if (Math.abs(n) >= 0.005) o[k] = n; }); return o; }
function changedSince(cl) { if (!cl.snap) return []; const now = snapshot(cl.companyId, cl.fyEnd), keys = new Set(Object.keys(now).concat(Object.keys(cl.snap))), out = []; keys.forEach(k => { const d = r2((now[k] || 0) - (cl.snap[k] || 0)); if (Math.abs(d) >= 0.005) out.push([k, d]); }); return out; }
function closeBody() {
  const sc0 = C._scope(); if (sc0.ids.length > 1) st.scope = sc0.ids[0];
  const cid = one(), c = co(cid), z = Z(), lock = z.locks[cid] || '', E = C._post([cid]);
  const first = E.length ? E[0].date : today(), fy0 = C._fyStart(first), cur = C._fyStart(today()), years = [];
  for (let s = fy0; s <= cur; s = String(+s.slice(0, 4) + 1) + s.slice(4)) { const e = addD(String(+s.slice(0, 4) + 1) + s.slice(4), -1); years.push([s, e]); if (years.length > 15) break; }
  const rows = years.reverse().map(([s, e]) => { const p = C._pl(E, s, e), cl = z.closings.find(x => x.companyId === cid && x.fyEnd === e); return { s, e, p, cl, ch: cl ? changedSince(cl) : [] }; });
  C._setLast({ title: 'Financial years & closing', sc: { ids: [cid], label: c.name, cur: curOfCo(cid) }, sub: 'Books locked up to ' + (lock ? fdate(lock) : '—'), cols: ['Financial year', 'Income', 'Expenses', 'Net profit', 'Status'],
    rows: rows.map(r => ({ c: [fdate(r.s) + ' – ' + fdate(r.e), r2(r.p.ti + r.p.to), r2(r.p.tc + r.p.te), r.p.net, r.cl ? 'Closed ' + fdate(r.cl.closedOn) : r.e < today() ? 'Open' : 'Current year'] })) });
  $('#acBody').innerHTML = C._bar({}) + `
  <div class="ac-kpi" style="grid-template-columns:repeat(3,1fr)"><div class="stat"><span>Books locked up to</span><b>${lock ? fdate(lock) : 'Not locked'}</b><small>no changes allowed on or before this date</small></div>
    <div class="stat"><span>Financial year</span><b>${new Date(2000, (A().fyStart || 1) - 1, 1).toLocaleString('en', { month: 'long' })} – ${new Date(2000, (A().fyStart || 1) + 10, 1).toLocaleString('en', { month: 'long' })}</b><small>change under Chart of accounts → Settings</small></div>
    <div class="stat"><span>Lock date</span><b style="font-size:14px;display:flex;gap:8px;align-items:center"><input class="i" type="date" id="lkD" value="${lock}" style="width:auto;padding:5px 8px"><button class="btn sm pri" id="lkOk">Set</button>${lock ? '<button class="btn sm" id="lkX">Remove</button>' : ''}</b><small>e.g. lock each month after it is reviewed</small></div></div>
  <table class="ac-st"><thead><tr><th>Financial year</th><th class="ac-n">Income</th><th class="ac-n">Costs & expenses</th><th class="ac-n">Net profit</th><th>Status</th><th></th></tr></thead><tbody>
  ${rows.map(r => `<tr><td><b>${fdate(r.s)} – ${fdate(r.e)}</b></td><td class="ac-n">${fm(r.p.ti + r.p.to)}</td><td class="ac-n">${fm(r.p.tc + r.p.te)}</td><td class="ac-n" style="font-weight:700;color:${r.p.net < 0 ? '#c0392b' : '#1d6b3a'}">${fm(r.p.net)}</td>
    <td>${r.cl ? `<span class="ac-ok y">✓ Closed ${fdate(r.cl.closedOn)}</span>${r.ch.length ? `<br><span class="ac-ok n" style="margin-top:4px" title="${esc(r.ch.map(([k, d]) => (C._acc(k) ? C._acc(k).code + ' ' + C._acc(k).name : k) + ': ' + fm(d)).join('\n'))}">⚠ ${r.ch.length} account(s) changed after closing</span>` : ''}` : r.e < today() ? '<span class="ac-ok n">Open</span>' : '<span class="muted">Current year</span>'}</td>
    <td style="white-space:nowrap">${r.cl ? `<button class="btn sm" onclick="ACC.reopenYear('${r.cl.id}')">↺ Re-open</button>` : r.e < today() ? `<button class="btn sm pri" onclick="ACC.closeYear('${r.s}','${r.e}')">🔒 Close year</button>` : ''}</td></tr>`).join('')}</tbody></table>
  <div class="ac-help" style="margin-top:12px"><b>What closing a year does</b><br>• Checks the books balance and saves a snapshot of every account at the year end.<br>• Moves the year's profit or loss into <b>Retained earnings</b> on the balance sheet. The next year's profit & loss starts from zero.<br>• Locks every date up to the year end, so journal entries, bills, credit notes and VAT returns there cannot be changed. Invoices, Finance records and stock dated in a locked period show a warning. If any of them change afterwards, this page flags the accounts that differ from the snapshot.<br>• You can re-open a year if you really need to correct it.</div>`;
  C._wire();
  $('#lkOk').onclick = () => { const d = $('#lkD').value; if (!d) return toast('Pick a date'); Z().locks[cid] = d; (Z().lockLog = Z().lockLog || []).push({ companyId: cid, date: d, why: 'Manual lock', on: today() }); X.save(true); toast('Books locked up to ' + fdate(d)); C._body(); };
  const lx = $('#lkX'); if (lx) lx.onclick = () => { if (!confirm('Remove the lock? Closed periods can then be changed.')) return; delete Z().locks[cid]; X.save(true); C._body(); };
}
function closeYear(s, e) {
  const cid = one(), E = C._post([cid]), tb = C._tb(E, e), p = C._pl(E, s, e), bs = C._bs(E, e);
  if (Math.abs(tb.dr - tb.cr) >= 0.01 || Math.abs(bs.diff) >= 0.01) return toast('The books do not balance at ' + fdate(e) + ' — fix that first');
  openModal(`<h2>Close financial year</h2><p class="s">${esc(co(cid).name)} • ${fdate(s)} – ${fdate(e)}</p>
  <table class="ac-st"><tbody><tr><td>Income</td><td class="ac-n">${fm(p.ti + p.to)}</td></tr><tr><td>Costs & expenses</td><td class="ac-n">${fm(p.tc + p.te)}</td></tr><tr class="gt"><td>${p.net < 0 ? 'Net loss' : 'Net profit'} moved to retained earnings</td><td class="ac-n">${fm(p.net)}</td></tr></tbody></table>
  <p class="muted" style="font-size:12.5px;margin-top:10px">Everything dated on or before ${fdate(e)} will be locked.</p>
  <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:16px"><button class="btn ghost" onclick="QP.closeModal()">Cancel</button><button class="btn pri" id="cyOk">🔒 Close year</button></div>`);
  $('#cyOk').onclick = () => { Z().closings.push({ id: uid(), companyId: cid, fyStart: s, fyEnd: e, net: p.net, snap: snapshot(cid, e), closedOn: today(), createdAt: Date.now() }); setLock(cid, e, 'Year-end closing'); X.save(true); closeModal(); toast('Year closed and locked'); C._body(); };
}
function reopenYear(id) {
  const z = Z(), cl = z.closings.find(x => x.id === id); if (!cl) return;
  if (!confirm('Re-open the financial year ending ' + fdate(cl.fyEnd) + '? The lock moves back to the previous closed year.')) return;
  z.closings = z.closings.filter(x => x.id !== id);
  const prev = z.closings.filter(x => x.companyId === cl.companyId).map(x => x.fyEnd).sort().pop();
  if (z.locks[cl.companyId] && z.locks[cl.companyId] >= cl.fyStart) { if (prev) z.locks[cl.companyId] = prev; else delete z.locks[cl.companyId]; }
  X.save(true); toast('Year re-opened'); C._body();
}

/* ---------- lock warnings in other modules ---------- */
const warnIf = (cid, date, what) => { if (C._locked(cid, date)) { toast('⚠ This ' + what + ' is dated ' + fdate(date) + ', inside closed books (locked up to ' + fdate(Z().locks[cid]) + ')'); return true; } return false; };
if (window.FIN) {
  const ot = FIN.tx, od = FIN.delTx;
  FIN.tx = function (type, id) { const t = id && (S().fin.txns || []).find(x => x.id === id); if (t) warnIf(t.companyId, t.date, 'record'); return ot.apply(this, arguments); };
  if (od) FIN.delTx = function (id) { const t = (S().fin.txns || []).find(x => x.id === id); if (t && C._locked(t.companyId, t.date)) return toast('Cannot delete — this record is in closed books'); return od.apply(this, arguments); };
}
if (window.INV) {
  const oe = INV.edit, odl = INV.del;
  INV.edit = function (id) { const v = (S().invoices || []).find(x => x.id === id); if (v) warnIf(v.companyId, v.date, 'invoice'); return oe.apply(this, arguments); };
  if (odl) INV.del = function (id) { const v = (S().invoices || []).find(x => x.id === id); if (v && C._locked(v.companyId, v.date)) return toast('Cannot delete — this invoice is in closed books'); return odl.apply(this, arguments); };
}
if (window.IVM && IVM.delMove) { const om = IVM.delMove; IVM.delMove = function (id) { const m = (S().inv.moves || []).find(x => x.id === id), it = m && (S().inv.items || []).find(i => i.id === m.itemId); if (m && it && C._locked(it.companyId, m.date)) return toast('Cannot delete — this movement is in closed books'); return om.apply(this, arguments); }; }

/* ---------- register ---------- */
C._BODY.vat = vatBody; C._BODY.rec = recBody; C._BODY.close = closeBody;
C._EXTRA.push(['vat', '🧾 VAT return'], ['rec', '🏧 Bank reconciliation'], ['close', '🔒 Year-end & lock']);
C._REPORTS.push('vat', 'rec', 'close');
const NEW = [['acct_vat', '🧾', 'VAT return (UAE)', 'vat'], ['acct_rec', '🏧', 'Bank reconciliation', 'rec'], ['acct_close', '🔒', 'Year-end & lock', 'close']];
const before = $('#nav a[data-v="acct_je"]'), last = $('#nav a[data-v="acct_pl"]');
if (before) before.insertAdjacentHTML('beforebegin', NEW.slice(0, 2).map(([v, ic, l]) => `<a data-v="${v}">${ic} <span>${l}</span></a>`).join(''));
if (last) last.insertAdjacentHTML('afterend', NEW.slice(2).map(([v, ic, l]) => `<a data-v="${v}">${ic} <span>${l}</span></a>`).join(''));
NEW.forEach(n => { C._NAVS.push(n); X.VIEWS[n[0]] = () => { if (n[3] === 'vat' || n[3] === 'rec' || n[3] === 'close') { const sc = C._scope(); if (sc.ids.length > 1) { const al = sc.ids.includes('alarfa') ? 'alarfa' : sc.ids[0]; st.scope = al; } if (n[3] === 'vat' && st.scope !== 'alarfa' && !num(co(sc.ids[0]).taxPct) && S().companies.some(c => c.id === 'alarfa')) st.scope = 'alarfa'; } C._view(n[3]); }; });
Object.assign(window.ACC, { vatSettings, vatFile, vatUnfile, vatPay, recUndo, recCharge, closeYear, reopenYear, _vat: vatData, _vatBoxes: vatBoxes });
})();
