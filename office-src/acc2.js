/* ================= QuotePro – Accounting stage 2: customer statements, vendors, credit notes ================= */
(function () {
'use strict';
const X = window.QPX, C = window.ACC; if (!X || !C) return;
const { esc, $, $$, toast, download, openModal, closeModal, uid, clone, today, fdate } = X;
const S = () => X.S, A = C._A, fm = C._fm, r2 = C._r2;
const co = (id) => X.co(id) || S().companies[0];
const num = (v) => { const n = parseFloat(String(v).replace(/,/g, '')); return isFinite(n) ? n : 0; };
const curOfCo = (cid) => co(cid).currency || S().settings.currency || 'Rs.';
const st = C._st; st.client = st.client || ''; st.sup = st.sup || ''; st.stFrom = st.stFrom || ''; st.bal = st.bal || 'due';
const P = () => { const a = A(); a.suppliers = a.suppliers || []; a.bills = a.bills || []; a.creditNotes = a.creditNotes || []; return a; };
const isoD = (x) => new Date(x.getTime() - x.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const addD = (d, n) => isoD(new Date(new Date(d + 'T00:00:00').getTime() + n * 864e5));
const daysBetween = (a, b) => Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 864e5);
const nextNo = (k, pre) => { const a = A(); a.counters[k] = (a.counters[k] || 0) + 1; return pre + String(a.counters[k]).padStart(4, '0'); };
const clientOf = (id) => (S().clients || []).find(c => c.id === id);
const supOf = (id) => P().suppliers.find(s => s.id === id);
const norm = (s) => String(s || '').toLowerCase().replace(/\s+/g, ' ').trim();
function waLink(phone, text, cid) {
  let d = String(phone || '').replace(/\D/g, ''); if (d.startsWith('00')) d = d.slice(2);
  if (d.startsWith('0')) d = (curOfCo(cid) === 'AED' ? '971' : '92') + d.slice(1);
  return 'https://wa.me/' + d + '?text=' + encodeURIComponent(text);
}
const addrOf = (c) => [c.bill1, c.bill2, c.bill3, c.bill4, c.bill5].filter(Boolean).join(', ') || c.address || '';

/* ---------- sub-ledgers ---------- */
const AGE = [['Current', -1e9, 0], ['1–30 days', 1, 30], ['31–60 days', 31, 60], ['61–90 days', 61, 90], ['Over 90 days', 91, 1e9]];
function dueFor(e) {
  if (e.src === 'invoice') { const v = (S().invoices || []).find(x => x.id === e.srcId); if (v) return v.dueDate || X.addDays(v.date, v.dueDays || 0); }
  if (e.src === 'bill') { const b = P().bills.find(x => x.id === e.srcId); if (b && b.dueDate) return b.dueDate; }
  if (e.src === 'txn') { const t = (S().fin.txns || []).find(x => x.id === e.srcId); if (t && t.dueDate) return t.dueDate; }
  return e.date;
}
/* party ledger: kind 'c' (customer, AR, debit-positive) or 's' (vendor, AP, credit-positive) */
function partyLines(E, kind, party) {
  const acct = C._sys(kind === 'c' ? 'AR' : 'AP'), nm = norm(party.name), out = [];
  // an id that no longer belongs to any client (client re-imported, deleted and added again, merged) falls back to the name, like the client page does
  const ids = new Set(((kind === 'c' ? X.S.clients : (X.S.acct && X.S.acct.suppliers)) || []).map(x => x && x.id));
  E.forEach(e => {
    const pid = kind === 'c' ? e.clientId : e.supplierId;
    const mine = pid && ids.has(pid) ? pid === party.id : (pid === party.id || norm(e.party) === nm);
    if (!mine) return;
    e.lines.forEach(l => { if (l.a !== acct) return; const amt = kind === 'c' ? l.dr - l.cr : l.cr - l.dr; if (Math.abs(amt) >= 0.005) out.push({ e, amt: r2(amt), due: dueFor(e) }); });
  });
  return out.sort((a, b) => String(a.e.date).localeCompare(String(b.e.date)) || (b.amt - a.amt));
}
function aging(lines, asOf) {
  const items = lines.filter(x => x.e.date <= asOf), deb = items.filter(x => x.amt > 0).map(x => ({ d: x.due, v: x.amt }));
  let cred = -items.filter(x => x.amt < 0).reduce((s, x) => s + x.amt, 0);
  deb.sort((a, b) => a.d.localeCompare(b.d)); deb.forEach(x => { const u = Math.min(x.v, cred); x.v -= u; cred -= u; });
  const b = AGE.map(() => 0); deb.forEach(x => { if (x.v < 0.005) return; const od = daysBetween(x.d, asOf); const i = AGE.findIndex(([, lo, hi]) => od >= lo && od <= hi); b[i < 0 ? 0 : i] += x.v; });
  if (cred > 0.005) b[0] -= cred; // unapplied credit
  return b.map(r2);
}
const balOf = (lines, asOf) => r2(lines.filter(x => x.e.date <= asOf).reduce((s, x) => s + x.amt, 0));

/* ---------- PDF statement ---------- */
function statementPdf(kind, party, cid, from, to, E) {
  const L = partyLines(E, kind, party), c = co(cid), cur = curOfCo(cid);
  const open = balOf(L.filter(x => x.e.date < from), '9999'), inP = L.filter(x => x.e.date >= from && x.e.date <= to), ag = aging(L, to), close = balOf(L, to);
  const { jsPDF } = window.jspdf, doc = new jsPDF({ unit: 'mm', format: 'a4' }), W = 210, M = 14, col = X.hex2rgb(c.color || '#1d6b3a');
  const clean = (s) => String(s ?? '').replace(/[–—]/g, '-').replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, '').trim();
  doc.setFillColor(...col); doc.rect(0, 0, W, 30, 'F');
  let lx = M; try { const lg = c.logo; if (lg && /^data:image\/(png|jpe?g)/.test(lg)) { doc.addImage(lg, lg.includes('png') ? 'PNG' : 'JPEG', M, 5, 20, 20); lx = M + 24; } } catch (e) { }
  doc.setTextColor(255); doc.setFont('helvetica', 'bold'); doc.setFontSize(clean(c.name).length > 40 ? 12 : 15); doc.text(clean(c.name), lx, 12);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.text(doc.splitTextToSize(clean([c.address, c.phone, c.email].filter(Boolean).join('  |  ')), W - lx - M), lx, 18);
  if (c.ntn) doc.text(clean((c.taxIdLabel || 'TRN') + ': ' + c.ntn), lx, 26);
  doc.setTextColor(30); doc.setFont('helvetica', 'bold'); doc.setFontSize(16); doc.text(kind === 'c' ? 'STATEMENT OF ACCOUNT' : 'SUPPLIER STATEMENT', M, 42);
  doc.setFontSize(9.5); doc.setFont('helvetica', 'normal'); doc.text('Period: ' + fdate(from) + ' to ' + fdate(to), W - M, 42, { align: 'right' });
  doc.setFont('helvetica', 'bold'); doc.text(kind === 'c' ? 'Customer' : 'Vendor', M, 51); doc.setFont('helvetica', 'normal');
  const info = [party.company && party.company !== party.name ? party.company : '', kind === 'c' ? addrOf(party) : party.address, party.phone || party.mainPhone, party.email, party.trn ? (party.trnLabel || 'TRN') + ': ' + party.trn : ''].filter(Boolean).map(clean);
  doc.setFont('helvetica', 'bold'); doc.text(clean(party.name), M, 56); doc.setFont('helvetica', 'normal'); doc.setFontSize(8.8);
  let y = 61; info.forEach(t => { doc.splitTextToSize(t, 110).forEach(s => { doc.text(s, M, y); y += 4.3; }); });
  doc.setFillColor(244, 247, 245); doc.roundedRect(W - M - 62, 48, 62, 22, 2, 2, 'F'); doc.setFontSize(8.5); doc.setTextColor(90); doc.text(kind === 'c' ? 'Balance due' : 'Balance payable', W - M - 58, 55);
  doc.setFontSize(15); doc.setTextColor(...col); doc.setFont('helvetica', 'bold'); doc.text(cur + ' ' + fm(close), W - M - 58, 64);
  doc.setTextColor(30); doc.setFont('helvetica', 'normal');
  let run = open; const body = [['', '', 'Opening balance', '', '', fm(open)]];
  inP.forEach(x => { run += x.amt; body.push([fdate(x.e.date), clean(x.e.ref || ''), clean(x.e.memo), x.amt > 0 ? fm(x.amt) : '', x.amt < 0 ? fm(-x.amt) : '', fm(run)]); });
  const td = inP.filter(x => x.amt > 0).reduce((s, x) => s + x.amt, 0), tc = -inP.filter(x => x.amt < 0).reduce((s, x) => s + x.amt, 0);
  body.push(['', '', 'Closing balance', fm(td), fm(tc), fm(close)]);
  const hd = kind === 'c' ? ['Date', 'Reference', 'Details', 'Invoiced', 'Paid / credit', 'Balance'] : ['Date', 'Reference', 'Details', 'Paid', 'Billed', 'Balance'];
  if (kind === 's') body.forEach(r => { const t = r[3]; r[3] = r[4]; r[4] = t; });
  doc.autoTable({ startY: Math.max(y + 4, 76), margin: { left: M, right: M, bottom: 16 }, head: [hd], body, theme: 'grid',
    styles: { fontSize: 8.6, cellPadding: 1.8, lineColor: [225, 230, 226], lineWidth: .1 }, headStyles: { fillColor: col, textColor: 255 },
    columnStyles: { 0: { cellWidth: 22 }, 1: { cellWidth: 30 }, 3: { halign: 'right', cellWidth: 24 }, 4: { halign: 'right', cellWidth: 24 }, 5: { halign: 'right', cellWidth: 26 } },
    didParseCell: (d) => { if (d.section === 'body' && (d.row.index === 0 || d.row.index === body.length - 1)) { d.cell.styles.fontStyle = 'bold'; d.cell.styles.fillColor = [244, 247, 245]; } } });
  let y2 = doc.lastAutoTable.finalY + 8; if (y2 > 255) { doc.addPage(); y2 = 20; }
  doc.setFont('helvetica', 'bold'); doc.setFontSize(9.5); doc.text('Ageing of balance as of ' + fdate(to), M, y2);
  doc.autoTable({ startY: y2 + 2, margin: { left: M, right: M }, head: [AGE.map(a => a[0].replace('–', '-')).concat(['Total'])], body: [ag.map(fm).concat([fm(close)])], theme: 'grid',
    styles: { fontSize: 8.6, halign: 'right', lineColor: [225, 230, 226], lineWidth: .1 }, headStyles: { fillColor: [244, 247, 245], textColor: 60, halign: 'right' } });
  let y3 = doc.lastAutoTable.finalY + 8;
  if (kind === 'c' && c.bank && (c.bank.account || c.bank.iban)) { doc.setFont('helvetica', 'bold'); doc.text('Bank details', M, y3); doc.setFont('helvetica', 'normal'); doc.setFontSize(8.6); [c.bank.title, c.bank.bank, c.bank.account ? 'A/C: ' + c.bank.account : '', c.bank.iban ? 'IBAN: ' + c.bank.iban : ''].filter(Boolean).forEach((t, i) => doc.text(clean(t), M, y3 + 5 + i * 4.3)); }
  const n = doc.getNumberOfPages(); for (let i = 1; i <= n; i++) { doc.setPage(i); doc.setFontSize(7.8); doc.setTextColor(140); doc.text('Please report any discrepancy within 15 days. Generated ' + fdate(today()) + ' - Page ' + i + ' of ' + n, W / 2, 290, { align: 'center' }); }
  return { doc, close, cur, name: (kind === 'c' ? 'Statement ' : 'Vendor statement ') + party.name + ' ' + to };
}
const fname = (s) => s.replace(/[\/\\:*?"<>|&–]/g, ' ').replace(/\s+/g, ' ').trim();

/* ---------- customer statements tab ---------- */
function stmRange() { const to = C._asOf(); const from = st.stFrom || addD(to, -89); return [from, to]; }
C._BODY.stm = function () {
  const sc = C._scope(), E = C._post(sc.ids), [from, to] = stmRange();
  if (st.client) return custStatement(sc, E, from, to);
  const q = norm(st.q), rows = [];
  (S().clients || []).forEach(c => {
    if (q && !norm([c.name, c.company, c.phone, c.email].join(' ')).includes(q)) return;
    const L = partyLines(E, 'c', c); if (!L.length) return;
    const bal = balOf(L, to); if (st.bal === 'due' && Math.abs(bal) < 0.005) return; if (st.bal === 'od' && aging(L, to).slice(1).reduce((s, v) => s + v, 0) < 0.005) return;
    rows.push({ c, bal, ag: aging(L, to), last: L[L.length - 1].e.date });
  });
  rows.sort((a, b) => b.bal - a.bal);
  const tot = AGE.map((_, i) => r2(rows.reduce((s, r) => s + r.ag[i], 0))), tb = r2(rows.reduce((s, r) => s + r.bal, 0));
  C._setLast({ title: 'Customer balances (receivables ageing)', sc, sub: 'As of ' + fdate(to), cols: ['Customer'].concat(AGE.map(a => a[0])).concat(['Balance']),
    rows: rows.map(r => ({ c: [r.c.name].concat(r.ag).concat([r.bal]) })).concat([{ k: 'gt', c: ['Total'].concat(tot).concat([tb]) }]) });
  $('#acBody').innerHTML = C._bar({ asOf: 1, extra: `<select class="i" id="acBal"><option value="due" ${st.bal === 'due' ? 'selected' : ''}>With a balance</option><option value="od" ${st.bal === 'od' ? 'selected' : ''}>Overdue only</option><option value="all" ${st.bal === 'all' ? 'selected' : ''}>All with activity</option></select><input class="i" id="acQ" placeholder="🔍 Search customer" value="${esc(st.q || '')}">` }) + `
  <div class="ac-kpi" style="grid-template-columns:repeat(6,1fr)">${AGE.map((a, i) => `<div class="stat"><span>${a[0]}</span><b style="font-size:16px${i > 2 && tot[i] > 0 ? ';color:#c0392b' : ''}">${fm(tot[i])}</b></div>`).join('')}<div class="stat"><span>Total receivable</span><b style="font-size:16px">${esc(sc.cur)} ${fm(tb)}</b><small>${rows.length} customers</small></div></div>
  ${rows.length ? `<table class="ac-st"><thead><tr><th>Customer</th>${AGE.map(a => `<th class="ac-n">${a[0]}</th>`).join('')}<th class="ac-n">Balance</th><th></th></tr></thead><tbody>
  ${rows.slice(0, 500).map(r => `<tr class="lk" onclick="ACC.stm('${r.c.id}')"><td><b>${esc(r.c.name)}</b>${r.c.phone ? '<br><small class="muted">' + esc(r.c.phone) + '</small>' : ''}</td>${r.ag.map((v, i) => `<td class="ac-n" style="${i > 1 && v > 0 ? 'color:#c0392b' : ''}">${Math.abs(v) >= 0.005 ? fm(v) : ''}</td>`).join('')}<td class="ac-n"><b>${fm(r.bal)}</b></td><td style="white-space:nowrap"><button class="btn sm" onclick="event.stopPropagation();ACC.stmPdf('${r.c.id}')" title="PDF">📄</button> <button class="btn sm" onclick="event.stopPropagation();ACC.stmWa('${r.c.id}')" title="WhatsApp">💬</button></td></tr>`).join('')}
  <tr class="gt"><td>Total</td>${tot.map(v => `<td class="ac-n">${fm(v)}</td>`).join('')}<td class="ac-n">${fm(tb)}</td><td></td></tr></tbody></table>` : '<div class="card empty">No customers with a balance in this company.</div>'}`;
  C._wire(); const b = $('#acBal'); if (b) b.onchange = () => { st.bal = b.value; C._body(); };
};
function custStatement(sc, E, from, to) {
  const c = clientOf(st.client); if (!c) { st.client = ''; return C._BODY.stm(); }
  const L = partyLines(E, 'c', c), open = balOf(L.filter(x => x.e.date < from), '9999'), inP = L.filter(x => x.e.date >= from && x.e.date <= to), ag = aging(L, to), close = balOf(L, to);
  let run = open; const rows = inP.map(x => { run += x.amt; return { x, run: r2(run) }; });
  C._setLast({ title: 'Statement – ' + c.name, sc, sub: fdate(from) + ' – ' + fdate(to), cols: ['Date', 'Reference', 'Details', 'Debit', 'Credit', 'Balance'],
    rows: [{ k: 'h', c: ['', '', 'Opening balance', '', '', open] }].concat(rows.map(r => ({ c: [fdate(r.x.e.date), r.x.e.ref || '', r.x.e.memo, r.x.amt > 0 ? r.x.amt : '', r.x.amt < 0 ? -r.x.amt : '', r.run] }))).concat([{ k: 'gt', c: ['', '', 'Closing balance', '', '', close] }]) });
  $('#acBody').innerHTML = C._bar({ asOf: 1, extra: `<label class="muted" style="display:flex;gap:6px;align-items:center">From <input class="i" type="date" id="acSF" value="${from}"></label>` }) + `
  <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:12px"><button class="btn" onclick="ACC.stm('')">← All customers</button><h2 style="margin:0;font-size:19px;flex:1">${esc(c.name)}</h2>
    ${window.CSTM ? `<button class="btn pri" onclick="CSTM.open('${c.id}')">📒 Monthly & payment schedule</button>` : ''}<button class="btn" onclick="ACC.stmPdf('${c.id}')">📄 PDF</button><button class="btn" onclick="ACC.stmWa('${c.id}')">💬 WhatsApp</button><button class="btn" onclick="ACC.stmMail('${c.id}')">✉️ Email</button><button class="btn" onclick="ACC.cnNew('${c.id}')">↩️ Credit note</button></div>
  <div class="ac-kpi" style="grid-template-columns:repeat(6,1fr)">${AGE.map((a, i) => `<div class="stat"><span>${a[0]}</span><b style="font-size:16px${i > 1 && ag[i] > 0 ? ';color:#c0392b' : ''}">${fm(ag[i])}</b></div>`).join('')}<div class="stat"><span>Balance due</span><b style="font-size:16px">${esc(sc.cur)} ${fm(close)}</b><small>${[c.phone, c.email].filter(Boolean).map(esc).join(' • ')}</small></div></div>
  <table class="ac-st"><thead><tr><th style="width:95px">Date</th><th style="width:120px">Reference</th><th>Details</th><th class="ac-n">Debit</th><th class="ac-n">Credit</th><th class="ac-n">Balance</th></tr></thead><tbody>
  <tr class="h"><td></td><td></td><td>Opening balance</td><td></td><td></td><td class="ac-n">${fm(open)}</td></tr>
  ${rows.map(r => `<tr class="lk" onclick="ACC.src('${r.x.e.src}','${r.x.e.srcId}')"><td>${fdate(r.x.e.date)}</td><td><span class="ac-src ${r.x.e.src}">${C._SRC[r.x.e.src] || ''}</span> ${esc(r.x.e.ref || '')}</td><td>${esc(r.x.e.memo)}</td><td class="ac-n">${r.x.amt > 0 ? fm(r.x.amt) : ''}</td><td class="ac-n">${r.x.amt < 0 ? fm(-r.x.amt) : ''}</td><td class="ac-n">${fm(r.run)}</td></tr>`).join('') || '<tr><td colspan="6" class="muted">No transactions in this period.</td></tr>'}
  <tr class="gt"><td></td><td></td><td>Closing balance</td><td></td><td></td><td class="ac-n">${fm(close)}</td></tr></tbody></table>`;
  C._wire(); const f = $('#acSF'); if (f) f.onchange = () => { st.stFrom = f.value; C._body(); };
}
function stmDoc(id) { const c = clientOf(id), sc = C._scope(), [from, to] = stmRange(); return statementPdf('c', c, sc.ids[0], from, to, C._post(sc.ids)); }
function stmPdf(id) { const r = stmDoc(id); download(r.doc.output('blob'), fname(r.name) + '.pdf'); return r; }
function stmMsg(id) { const c = clientOf(id), sc = C._scope(), r = stmDoc(id), cc = co(sc.ids[0]); return { c, r, text: `Dear ${c.primaryContact || c.firstName || c.name},\n\nPlease find your statement of account with ${cc.name} as of ${fdate(C._asOf())}.\n\nBalance due: ${r.cur} ${fm(r.close)}\n\nKindly arrange the payment at your earliest convenience. If you have already paid, please ignore this message.\n\nRegards,\n${cc.name}${cc.phone ? '\n' + cc.phone : ''}` }; }
function stmWa(id) { const m = stmMsg(id); if (window.QPSEND) { const ph = m.c.phone || m.c.mainPhone || m.c.workPhone, d = (/wa\.me\/(\d*)/.exec(ph ? waLink(ph, '', C._scope().ids[0]) : '') || [])[1] || ''; return QPSEND.whatsapp({ phone: d, text: m.text, blob: m.r.doc.output('blob'), name: fname(m.r.name) + '.pdf' }); } download(m.r.doc.output('blob'), fname(m.r.name) + '.pdf'); const ph = m.c.phone || m.c.mainPhone || m.c.workPhone; if (!ph) return toast('PDF downloaded — this customer has no mobile number saved'); window.open(waLink(ph, m.text + '\n\n(Statement PDF attached)', C._scope().ids[0]), '_blank'); toast('PDF downloaded — attach it in WhatsApp'); }
function stmMail(id) { const m = stmMsg(id); download(m.r.doc.output('blob'), fname(m.r.name) + '.pdf'); const to = m.c.email || ''; location.href = 'mailto:' + encodeURIComponent(to) + (m.c.cc ? '?cc=' + encodeURIComponent(m.c.cc) + '&' : '?') + 'subject=' + encodeURIComponent('Statement of account – ' + co(C._scope().ids[0]).name) + '&body=' + encodeURIComponent(m.text); toast('PDF downloaded — attach it to the email'); }

/* ---------- vendors ---------- */
C._BODY.sup = function () {
  const sc = C._scope(), E = C._post(sc.ids), to = C._asOf();
  if (st.sup) return supDetail(sc, E, to);
  const q = norm(st.q);
  /* vendors from Finance payees that are not yet in the list */
  const known = new Set(P().suppliers.map(s => norm(s.name)));
  const payees = [...new Set(((S().fin && S().fin.txns) || []).filter(t => t.type === 'expense' && t.payee && sc.ids.includes(t.companyId) && !known.has(norm(t.payee))).map(t => t.payee.trim()))];
  const rows = P().suppliers.filter(s => !q || norm([s.name, s.contact, s.phone, s.email].join(' ')).includes(q)).map(s => { const L = partyLines(E, 's', s); return { s, L, bal: balOf(L, to), ag: aging(L, to) }; });
  rows.sort((a, b) => b.bal - a.bal || a.s.name.localeCompare(b.s.name));
  const tot = r2(rows.reduce((s, r) => s + r.bal, 0)), od = r2(rows.reduce((s, r) => s + r.ag.slice(1).reduce((x, v) => x + v, 0), 0));
  const openBills = P().bills.filter(b => sc.ids.includes(b.companyId) && !b.void && billBal(b) > 0.005);
  C._setLast({ title: 'Vendor balances (payables)', sc, sub: 'As of ' + fdate(to), cols: ['Vendor'].concat(AGE.map(a => a[0])).concat(['Balance']),
    rows: rows.filter(r => Math.abs(r.bal) >= 0.005).map(r => ({ c: [r.s.name].concat(r.ag).concat([r.bal]) })).concat([{ k: 'gt', c: ['Total'].concat(AGE.map((_, i) => r2(rows.reduce((s, r) => s + r.ag[i], 0)))).concat([tot]) }]) });
  $('#acBody').innerHTML = C._bar({ asOf: 1, extra: `<input class="i" id="acQ" placeholder="🔍 Search vendor" value="${esc(st.q || '')}"><button class="btn" onclick="ACC.supEdit()">➕ Vendor</button><button class="btn pri" onclick="ACC.bill()">🧾 New bill</button>` }) + `
  <div class="ac-kpi"><div class="stat"><span>Total payable</span><b>${esc(sc.cur)} ${fm(tot)}</b><small>${rows.filter(r => r.bal > 0.005).length} vendors</small></div><div class="stat"><span>Overdue</span><b style="color:${od > 0 ? '#c0392b' : 'inherit'}">${esc(sc.cur)} ${fm(od)}</b></div><div class="stat"><span>Open bills</span><b>${openBills.length}</b><small>entered here</small></div><div class="stat"><span>Vendors</span><b>${P().suppliers.length}</b><small>shared by all companies</small></div></div>
  ${payees.length ? `<div class="ac-help" style="margin-bottom:12px">Found <b>${payees.length}</b> payee${payees.length > 1 ? 's' : ''} in Finance that are not vendors yet (${payees.slice(0, 6).map(esc).join(', ')}${payees.length > 6 ? '…' : ''}). <a href="#" style="color:var(--g);font-weight:700" onclick="ACC.supImport();return false">Add them as vendors</a> — their Finance bills will then appear in their ledgers.</div>` : ''}
  ${rows.length ? `<table class="ac-st"><thead><tr><th>Vendor</th><th>Contact</th>${AGE.slice(0, 2).map(a => `<th class="ac-n">${a[0]}</th>`).join('')}<th class="ac-n">Over 30 days</th><th class="ac-n">Balance</th><th></th></tr></thead><tbody>
  ${rows.map(r => `<tr class="lk" onclick="ACC.sup('${r.s.id}')"><td><b>${esc(r.s.name)}</b>${r.s.trn ? '<br><small class="muted">TRN ' + esc(r.s.trn) + '</small>' : ''}</td><td style="font-size:12.5px">${[r.s.contact, r.s.phone, r.s.email].filter(Boolean).map(esc).join('<br>')}</td><td class="ac-n">${r.ag[0] ? fm(r.ag[0]) : ''}</td><td class="ac-n">${r.ag[1] ? fm(r.ag[1]) : ''}</td><td class="ac-n" style="color:#c0392b">${r.ag.slice(2).reduce((s, v) => s + v, 0) ? fm(r.ag.slice(2).reduce((s, v) => s + v, 0)) : ''}</td><td class="ac-n"><b>${fm(r.bal)}</b></td>
    <td style="white-space:nowrap"><button class="btn sm" onclick="event.stopPropagation();ACC.bill(null,'${r.s.id}')" title="New bill">🧾</button> <button class="btn sm" onclick="event.stopPropagation();ACC.supEdit('${r.s.id}')" title="Edit">✏️</button></td></tr>`).join('')}</tbody></table>` :
  `<div class="card empty">No vendors yet.<br><br>Add vendors, enter their bills (with VAT), pay them in full or in part, and print vendor statements.<br><br><button class="btn pri" onclick="ACC.supEdit()">➕ Add vendor</button></div>`}`;
  C._wire();
};
const billTot = (b) => num(b.amount), billPaid = (b) => (b.payments || []).reduce((s, p) => s + num(p.amount), 0), billBal = (b) => r2(billTot(b) - billPaid(b));
function supDetail(sc, E, to) {
  const s = supOf(st.sup); if (!s) { st.sup = ''; return C._BODY.sup(); }
  const L = partyLines(E, 's', s), from = st.stFrom || '2000-01-01', ag = aging(L, to), bal = balOf(L, to);
  const open = balOf(L.filter(x => x.e.date < from), '9999'); let run = open;
  const rows = L.filter(x => x.e.date >= from && x.e.date <= to).map(x => { run += x.amt; return { x, run: r2(run) }; });
  const bills = P().bills.filter(b => b.supplierId === s.id && sc.ids.includes(b.companyId)).sort((a, b) => String(b.date).localeCompare(String(a.date)));
  C._setLast({ title: 'Vendor ledger – ' + s.name, sc, sub: (st.stFrom ? fdate(from) + ' – ' : 'Up to ') + fdate(to), cols: ['Date', 'Reference', 'Details', 'Paid', 'Billed', 'Balance'],
    rows: [{ k: 'h', c: ['', '', 'Opening balance', '', '', open] }].concat(rows.map(r => ({ c: [fdate(r.x.e.date), r.x.e.ref || '', r.x.e.memo, r.x.amt < 0 ? -r.x.amt : '', r.x.amt > 0 ? r.x.amt : '', r.run] }))).concat([{ k: 'gt', c: ['', '', 'Balance payable', '', '', bal] }]) });
  $('#acBody').innerHTML = C._bar({ asOf: 1 }) + `
  <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:12px"><button class="btn" onclick="ACC.sup('')">← All vendors</button><h2 style="margin:0;font-size:19px;flex:1">${esc(s.name)}</h2>
    <button class="btn" onclick="ACC.supEdit('${s.id}')">✏️ Edit</button><button class="btn" onclick="ACC.supPdf('${s.id}')">📄 Statement PDF</button><button class="btn pri" onclick="ACC.bill(null,'${s.id}')">🧾 New bill</button></div>
  <div class="ac-kpi" style="grid-template-columns:repeat(6,1fr)">${AGE.map((a, i) => `<div class="stat"><span>${a[0]}</span><b style="font-size:16px${i > 1 && ag[i] > 0 ? ';color:#c0392b' : ''}">${fm(ag[i])}</b></div>`).join('')}<div class="stat"><span>Balance payable</span><b style="font-size:16px">${esc(sc.cur)} ${fm(bal)}</b><small>${[s.phone, s.email].filter(Boolean).map(esc).join(' • ')}</small></div></div>
  <div class="ac-grid" style="grid-template-columns:1fr 1.25fr">
  <div><b style="display:block;margin-bottom:8px">Bills</b>${bills.length ? `<table class="ac-st"><thead><tr><th>Bill</th><th>Due</th><th class="ac-n">Total</th><th class="ac-n">Balance</th><th></th></tr></thead><tbody>${bills.map(b => { const bb = billBal(b), od = !b.void && bb > 0 && (b.dueDate || b.date) < today(); return `<tr style="${b.void ? 'opacity:.5' : ''}"><td class="lk" onclick="ACC.bill('${b.id}')"><b>${esc(b.no || '—')}</b><br><small class="muted">${fdate(b.date)}${b.void ? ' • VOID' : ''}</small></td><td class="${od ? 'fn-neg' : ''}">${b.dueDate ? fdate(b.dueDate) : ''}</td><td class="ac-n">${fm(billTot(b))}</td><td class="ac-n"><b>${bb > 0.005 ? fm(bb) : '<span style="color:#1d6b3a">Paid</span>'}</b></td><td>${!b.void && bb > 0.005 ? `<button class="btn sm pri" onclick="ACC.payBill('${b.id}')">Pay</button>` : ''}</td></tr>`; }).join('')}</tbody></table>` : '<div class="card empty" style="padding:20px">No bills entered here. Unpaid bills recorded in Finance for this payee also show in the ledger.</div>'}</div>
  <div><b style="display:block;margin-bottom:8px">Ledger</b><table class="ac-st"><thead><tr><th style="width:90px">Date</th><th>Details</th><th class="ac-n">Paid</th><th class="ac-n">Billed</th><th class="ac-n">Balance</th></tr></thead><tbody>
  ${open ? `<tr class="h"><td></td><td>Opening balance</td><td></td><td></td><td class="ac-n">${fm(open)}</td></tr>` : ''}
  ${rows.map(r => `<tr class="lk" onclick="ACC.src('${r.x.e.src}','${r.x.e.srcId}')"><td>${fdate(r.x.e.date)}</td><td>${esc(r.x.e.memo)}${r.x.e.ref ? ' · ' + esc(r.x.e.ref) : ''}</td><td class="ac-n">${r.x.amt < 0 ? fm(-r.x.amt) : ''}</td><td class="ac-n">${r.x.amt > 0 ? fm(r.x.amt) : ''}</td><td class="ac-n">${fm(r.run)}</td></tr>`).join('') || '<tr><td colspan="5" class="muted">No transactions yet.</td></tr>'}
  <tr class="gt"><td></td><td>Balance payable</td><td></td><td></td><td class="ac-n">${fm(bal)}</td></tr></tbody></table></div></div>`;
  C._wire();
}
function supEdit(id) {
  const old = id ? supOf(id) : null, s = old ? clone(old) : { name: '', contact: '', phone: '', email: '', trn: '', address: '', terms: 30, companyId: C._scope().ids[0], openingBal: '', openingDate: '', notes: '' };
  const F = (k, l, t) => `<label class="f">${l}<input class="i" id="sp_${k}" ${t ? `type="${t}"` : ''} value="${esc(s[k] ?? '')}"></label>`;
  openModal(`<h2>${old ? 'Edit vendor' : 'New vendor'}</h2><p class="s">Vendors are shared by all your companies.</p>
  ${F('name', 'Vendor name *')}<div class="grid g2">${F('contact', 'Contact person')}${F('phone', 'Phone / WhatsApp')}${F('email', 'Email', 'email')}${F('trn', 'TRN / NTN')}</div>${F('address', 'Address')}
  <div class="grid g3">${F('terms', 'Payment terms (days)', 'number')}<label class="f">Opening balance belongs to<select class="i" id="sp_companyId">${S().companies.map(c => `<option value="${c.id}" ${c.id === s.companyId ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>${F('openingBal', 'Opening balance owed', 'number')}</div>
  <div class="grid g2">${F('openingDate', 'Opening balance as of', 'date')}${F('notes', 'Notes')}</div>
  <div style="display:flex;gap:10px;justify-content:space-between;margin-top:16px"><div>${old ? '<button class="btn" style="color:#c0392b" id="spDel">🗑 Delete</button>' : ''}</div><div style="display:flex;gap:10px"><button class="btn ghost" onclick="QP.closeModal()">Cancel</button><button class="btn pri" id="spOk">Save vendor</button></div></div>`);
  $('#spOk').onclick = () => {
    const v = {}; ['name', 'contact', 'phone', 'email', 'trn', 'address', 'terms', 'companyId', 'openingBal', 'openingDate', 'notes'].forEach(k => v[k] = $('#sp_' + k).value.trim());
    if (!v.name) return toast('Enter the vendor name');
    if (P().suppliers.some(x => norm(x.name) === norm(v.name) && x.id !== (old && old.id))) return toast('A vendor with this name already exists');
    if (old) Object.assign(old, v); else P().suppliers.push(Object.assign({ id: uid(), createdAt: Date.now() }, v));
    X.save(true); closeModal(); toast('Vendor saved'); if ($('#acBody')) C._body();
  };
  if (old) $('#spDel').onclick = () => { if (P().bills.some(b => b.supplierId === old.id)) return toast('This vendor has bills — delete or void them first'); if (!confirm('Delete vendor ' + old.name + '?')) return; P().suppliers = P().suppliers.filter(x => x.id !== old.id); st.sup = ''; X.save(true); closeModal(); C._body(); };
}
function supImport() {
  const sc = C._scope(), known = new Set(P().suppliers.map(s => norm(s.name))); let n = 0;
  ((S().fin && S().fin.txns) || []).filter(t => t.type === 'expense' && t.payee && sc.ids.includes(t.companyId)).forEach(t => { const k = norm(t.payee); if (known.has(k)) return; known.add(k); P().suppliers.push({ id: uid(), name: t.payee.trim(), contact: '', phone: '', email: '', trn: '', address: '', terms: 30, companyId: t.companyId, openingBal: '', openingDate: '', notes: 'Added from Finance payees', createdAt: Date.now() }); n++; });
  X.save(true); toast(n + ' vendors added'); C._body();
}
function bill(id, supId) {
  const old = id ? P().bills.find(b => b.id === id) : null, sc = C._scope();
  const b = old ? clone(old) : { companyId: sc.ids[0], supplierId: supId || st.sup || '', no: '', date: today(), dueDate: '', lines: [{ acc: '', desc: '', amount: '' }], vat: '', vatOn: true, amount: 0, payments: [] };
  if (old && C._locked(old.companyId, old.date)) toast('This bill is in a locked period — view only');
  const expAccs = (sel) => '<option value="">— account —</option>' + C._GROUPS.filter(g => ['Cost of sales', 'Expenses', 'Current assets', 'Fixed assets'].includes(g[0])).map(([g]) => { const L = C._all().filter(a => a.group === g && !a.fin && !['AR', 'VATIN', 'IC'].includes(a.sys) && (!a.inactive || a.id === sel)); return L.length ? `<optgroup label="${esc(g)}">${L.map(a => `<option value="${a.id}" ${a.id === sel ? 'selected' : ''}>${esc(a.code + ' · ' + a.name)}</option>`).join('')}</optgroup>` : ''; }).join('');
  const row = (l) => `<tr><td style="width:38%"><select class="i bA">${expAccs(l.acc)}</select></td><td><input class="i bD" placeholder="Description" value="${esc(l.desc || '')}"></td><td style="width:18%"><input class="i bM" type="number" step="0.01" placeholder="Amount" value="${l.amount || ''}" style="text-align:right"></td><td style="width:34px"><button class="btn sm ghost bX">✕</button></td></tr>`;
  const rate = () => num(co($('#bCo').value).taxPct);
  openModal(`<h2>${old ? 'Vendor bill ' + esc(old.no || '') : 'New vendor bill'}</h2><p class="s">The bill is posted to Accounts Payable; input VAT is claimable in the VAT return.</p>
  <div class="grid g3"><label class="f">Company<select class="i" id="bCo">${S().companies.map(c => `<option value="${c.id}" ${c.id === b.companyId ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
  <label class="f">Vendor *<select class="i" id="bSup"><option value="">— choose —</option>${P().suppliers.slice().sort((x, y) => x.name.localeCompare(y.name)).map(s => `<option value="${s.id}" ${s.id === b.supplierId ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}<option value="__new">➕ New vendor…</option></select></label>
  <label class="f">Vendor bill / invoice no.<input class="i" id="bNo" value="${esc(b.no || '')}"></label></div>
  <div class="grid g3"><label class="f">Bill date<input class="i" type="date" id="bDate" value="${b.date}"></label><label class="f">Due date<input class="i" type="date" id="bDue" value="${b.dueDate || ''}"></label><label class="f">Note<input class="i" id="bNote" value="${esc(b.note || '')}"></label></div>
  <table class="ac-jl" style="width:100%;margin-top:6px"><thead><tr><th style="text-align:left">Expense / asset account</th><th style="text-align:left">Description</th><th>Amount (excl. VAT)</th><th></th></tr></thead><tbody id="bLines">${b.lines.map(row).join('')}</tbody></table>
  <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-top:6px"><button class="btn sm" id="bAdd">➕ Add line</button>
  <table style="font-size:13.5px"><tr><td>Subtotal</td><td class="ac-n" id="bSub" style="padding-left:24px"></td></tr><tr><td><label style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="bVatOn" ${b.vatOn !== false && (num(b.vat) || !old) ? 'checked' : ''}> VAT <span id="bRate"></span></label></td><td><input class="i" id="bVat" type="number" step="0.01" value="${b.vat || ''}" style="width:120px;text-align:right;padding:6px 8px"></td></tr><tr><td><b>Total</b></td><td class="ac-n" id="bTot" style="font-weight:800;padding-left:24px"></td></tr></table></div>
  <div style="display:flex;gap:10px;justify-content:space-between;margin-top:16px"><div>${old ? `<button class="btn" style="color:#c0392b" id="bDel">🗑 Delete</button> <button class="btn" id="bVoid">${old.void ? 'Un-void' : '⊘ Void'}</button>` : ''}</div><div style="display:flex;gap:10px"><button class="btn ghost" onclick="QP.closeModal()">Cancel</button><button class="btn" id="bOkPay">Save & pay</button><button class="btn pri" id="bOk">Save bill</button></div></div>`);
  let vatTouched = !!old;
  const calc = () => { const sub = r2($$('#bLines .bM').reduce((s, i) => s + num(i.value), 0)); $('#bRate').textContent = rate() ? rate() + '%' : ''; if (!$('#bVatOn').checked) $('#bVat').value = ''; else if (!vatTouched) $('#bVat').value = rate() ? r2(sub * rate() / 100) : ''; const tot = r2(sub + num($('#bVat').value)); $('#bSub').textContent = fm(sub); $('#bTot').textContent = fm(tot); return { sub, tot }; };
  const bind = () => { $$('#bLines tr').forEach(tr => { tr.querySelector('.bX').onclick = () => { if ($$('#bLines tr').length > 1) { tr.remove(); calc(); } }; tr.querySelector('.bM').oninput = calc; }); };
  $('#bAdd').onclick = () => { $('#bLines').insertAdjacentHTML('beforeend', row({})); bind(); };
  $('#bVat').oninput = () => { vatTouched = true; calc(); }; $('#bVatOn').onchange = () => { vatTouched = false; calc(); }; $('#bCo').onchange = () => { vatTouched = false; calc(); };
  $('#bSup').onchange = () => { if ($('#bSup').value === '__new') { closeModal(); supEdit(); return; } const s = supOf($('#bSup').value); if (s && num(s.terms) && !$('#bDue').value) $('#bDue').value = addD($('#bDate').value || today(), num(s.terms)); };
  bind(); calc();
  const save = (pay) => {
    const lines = $$('#bLines tr').map(tr => ({ acc: tr.querySelector('.bA').value, desc: tr.querySelector('.bD').value.trim(), amount: r2(tr.querySelector('.bM').value) })).filter(l => l.acc || l.amount);
    const { tot } = calc(), cid = $('#bCo').value, date = $('#bDate').value;
    if (!$('#bSup').value || $('#bSup').value === '__new') return toast('Choose the vendor');
    if (!lines.length || lines.some(l => !l.acc)) return toast('Choose an account for each line');
    if (!tot) return toast('Enter the bill amount');
    if (C._locked(cid, date) || (old && C._locked(old.companyId, old.date))) return toast('That date is in a locked period');
    if (old && billPaid(old) > tot + 0.005) return toast('Payments already exceed this total');
    const v = { companyId: cid, supplierId: $('#bSup').value, no: $('#bNo').value.trim(), date, dueDate: $('#bDue').value, note: $('#bNote').value.trim(), lines, vat: r2($('#bVat').value), vatOn: $('#bVatOn').checked, amount: tot };
    let rec = old; if (old) Object.assign(old, v, { updatedAt: Date.now() }); else { rec = Object.assign({ id: uid(), ref: nextNo('bill', 'BILL-'), payments: [], createdAt: Date.now() }, v); P().bills.push(rec); }
    X.save(true); closeModal(); toast('Bill saved'); if ($('#acBody')) C._body(); if (pay) payBill(rec.id);
  };
  $('#bOk').onclick = () => save(false); $('#bOkPay').onclick = () => save(true);
  if (old) {
    $('#bDel').onclick = () => { if (C._locked(old.companyId, old.date)) return toast('Locked period'); if (!confirm('Delete this bill and its payments?')) return; P().bills = P().bills.filter(x => x.id !== old.id); X.save(true); closeModal(); if ($('#acBody')) C._body(); };
    $('#bVoid').onclick = () => { if (C._locked(old.companyId, old.date)) return toast('Locked period'); old.void = !old.void; X.save(true); closeModal(); toast(old.void ? 'Bill voided' : 'Bill restored'); if ($('#acBody')) C._body(); };
  }
}
function payBill(id) {
  const b = P().bills.find(x => x.id === id); if (!b) return; const bal = billBal(b);
  const accs = ((S().fin && S().fin.accounts) || []).filter(a => a.companyId === b.companyId && !a.closed);
  openModal(`<h2>Pay vendor bill</h2><p class="s">${esc(supOf(b.supplierId)?.name || '')} • ${esc(b.no || b.ref || '')} • balance ${esc(curOfCo(b.companyId))} ${fm(bal)}</p>
  ${(b.payments || []).length ? `<table class="ac-st" style="margin-bottom:10px"><tbody>${b.payments.map(p => `<tr><td>${fdate(p.date)}</td><td>${esc(p.ref || '')}</td><td class="ac-n">${fm(p.amount)}</td><td><button class="btn sm ghost" onclick="ACC._delBillPay('${b.id}','${p.id}')">✕</button></td></tr>`).join('')}</tbody></table>` : ''}
  <div class="grid g3"><label class="f">Amount<input class="i" type="number" step="0.01" id="bpA" value="${bal > 0 ? bal : ''}"></label><label class="f">Date<input class="i" type="date" id="bpD" value="${today()}"></label><label class="f">Paid from<select class="i" id="bpAcc">${accs.map(a => `<option value="${a.id}" ${a.isDefault ? 'selected' : ''}>${esc(a.name)}</option>`).join('')}</select></label></div>
  <label class="f">Reference (cheque / transfer no.)<input class="i" id="bpR"></label>
  <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:16px"><button class="btn ghost" onclick="QP.closeModal()">Close</button><button class="btn pri" id="bpOk" ${bal <= 0.005 ? 'disabled' : ''}>✓ Record payment</button></div>`);
  $('#bpOk').onclick = () => {
    const amt = r2($('#bpA').value), d = $('#bpD').value || today(); if (amt <= 0) return toast('Enter the amount'); if (amt > bal + 0.005) return toast('More than the balance of ' + fm(bal));
    if (!$('#bpAcc').value) return toast('Add a cash or bank account in Finance first'); if (C._locked(b.companyId, d)) return toast('That date is in a locked period');
    b.payments = b.payments || []; b.payments.push({ id: uid(), date: d, amount: amt, accountId: $('#bpAcc').value, ref: $('#bpR').value.trim() }); X.save(true); closeModal(); toast('Payment recorded'); if ($('#acBody')) C._body();
  };
}
function delBillPay(bid, pid) { const b = P().bills.find(x => x.id === bid); const p = b && (b.payments || []).find(x => x.id === pid); if (!p) return; if (C._locked(b.companyId, p.date)) return toast('Locked period'); if (!confirm('Remove this payment?')) return; b.payments = b.payments.filter(x => x.id !== pid); X.save(true); closeModal(); payBill(bid); if ($('#acBody')) C._body(); }
function supPdf(id) { const s = supOf(id), sc = C._scope(), to = C._asOf(), from = st.stFrom || addD(to, -364); const r = statementPdf('s', s, sc.ids[0], from, to, C._post(sc.ids)); download(r.doc.output('blob'), fname(r.name) + '.pdf'); }

/* ---------- credit notes & refunds ---------- */
C._BODY.cn = function () {
  const sc = C._scope(), [f, t] = C._period(), q = norm(st.q);
  const L = P().creditNotes.filter(n => sc.ids.includes(n.companyId) && n.date >= f && n.date <= t && (!q || norm([n.no, n.clientName, n.reason, n.invNo].join(' ')).includes(q))).sort((a, b) => String(b.date).localeCompare(String(a.date)));
  const live = L.filter(n => !n.void), tot = r2(live.reduce((s, n) => s + num(n.amount), 0)), vat = r2(live.reduce((s, n) => s + num(n.vat), 0)), ref = r2(live.reduce((s, n) => s + refunded(n), 0));
  C._setLast({ title: 'Credit notes', sc, sub: C._plabel(), cols: ['Date', 'Credit note', 'Customer', 'Against invoice', 'Reason', 'Net', 'VAT', 'Total', 'Refunded'],
    rows: L.map(n => ({ c: [fdate(n.date), n.no + (n.void ? ' (void)' : ''), n.clientName, n.invNo || '', n.reason || '', r2(num(n.amount) - num(n.vat)), num(n.vat), num(n.amount), refunded(n)] })).concat([{ k: 'gt', c: ['', '', 'Total', '', '', r2(tot - vat), vat, tot, ref] }]) });
  $('#acBody').innerHTML = C._bar({ period: 1, extra: `<input class="i" id="acQ" placeholder="🔍 Search" value="${esc(st.q || '')}"><button class="btn pri" onclick="ACC.cnNew()">↩️ New credit note</button>` }) + `
  <div class="ac-kpi"><div class="stat"><span>Credit notes</span><b>${live.length}</b></div><div class="stat"><span>Total credited</span><b>${esc(sc.cur)} ${fm(tot)}</b><small>incl. VAT ${fm(vat)}</small></div><div class="stat"><span>Refunded in cash / bank</span><b>${esc(sc.cur)} ${fm(ref)}</b></div><div class="stat"><span>Left as customer credit</span><b>${esc(sc.cur)} ${fm(tot - ref)}</b><small>reduces what they owe</small></div></div>
  ${L.length ? `<table class="ac-st"><thead><tr><th>Date</th><th>Credit note</th><th>Customer</th><th>Against</th><th>Reason</th><th class="ac-n">VAT</th><th class="ac-n">Total</th><th class="ac-n">Refunded</th><th></th></tr></thead><tbody>
  ${L.map(n => `<tr style="${n.void ? 'opacity:.5' : ''}"><td>${fdate(n.date)}</td><td class="lk" onclick="ACC.cnEdit('${n.id}')"><b>${esc(n.no)}</b>${n.void ? ' <span class="ac-src">void</span>' : ''}</td><td>${esc(n.clientName || '')}</td><td>${esc(n.invNo || '')}</td><td style="font-size:12.5px">${esc(n.reason || '')}</td><td class="ac-n">${fz(n.vat)}</td><td class="ac-n"><b>${fm(n.amount)}</b></td><td class="ac-n">${fz(refunded(n))}</td>
    <td style="white-space:nowrap"><button class="btn sm" onclick="ACC.cnPdf('${n.id}')" title="PDF">📄</button> ${!n.void && refunded(n) < num(n.amount) - 0.005 ? `<button class="btn sm" onclick="ACC.refund('${n.id}')">💸 Refund</button>` : ''}</td></tr>`).join('')}</tbody></table>` :
  `<div class="card empty">No credit notes in this period.<br><br>Issue a credit note when you reduce or cancel an issued invoice (discount, service not done, return). You can leave it as credit on the customer's account or refund the money.<br><br><button class="btn pri" onclick="ACC.cnNew()">↩️ New credit note</button></div>`}`;
  C._wire();
};
const fz = (v) => Math.abs(num(v)) < 0.005 ? '' : fm(v);
const refunded = (n) => r2((n.refunds || []).reduce((s, r) => s + num(r.amount), 0));
function cnNew(clientId, invId) { cnEdit(null, clientId, invId); }
function cnEdit(id, clientId, invId) {
  const old = id ? P().creditNotes.find(n => n.id === id) : null, sc = C._scope();
  let n = old ? clone(old) : { companyId: sc.ids[0], clientId: clientId || st.client || '', clientName: '', invId: invId || '', date: today(), reason: '', amount: '', vat: '', note: '' };
  if (!old && invId) { const v = S().invoices.find(x => x.id === invId); if (v) Object.assign(n, { companyId: v.companyId, clientId: v.client?.clientId || '', clientName: v.client?.name || '' }); }
  if (!old && n.clientId && !n.clientName) n.clientName = clientOf(n.clientId)?.name || '';
  const invsFor = (cid, name) => (S().invoices || []).filter(v => v.companyId === $('#cnCo').value && v.state !== 'Draft' && v.state !== 'Cancelled' && ((cid && v.client?.clientId === cid) || norm(v.client?.name) === norm(name)));
  openModal(`<h2>${old ? 'Credit note ' + esc(old.no) : 'New credit note'}</h2><p class="s">Reduces what the customer owes and reverses the sale and VAT. Refund the money afterwards if needed.</p>
  <div class="grid g2"><label class="f">Company<select class="i" id="cnCo">${S().companies.map(c => `<option value="${c.id}" ${c.id === n.companyId ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label><label class="f">Date<input class="i" type="date" id="cnD" value="${n.date}"></label></div>
  <label class="f">Customer *<input class="i" id="cnC" list="cnCl" value="${esc(n.clientName || '')}" placeholder="Type to search customers"><datalist id="cnCl">${(S().clients || []).slice(0, 3000).map(c => `<option value="${esc(c.name)}">`).join('')}</datalist></label>
  <label class="f">Against invoice (optional)<select class="i" id="cnInv"></select></label>
  <label class="f">Reason<input class="i" id="cnR" value="${esc(n.reason || '')}" placeholder="e.g. Service not completed / discount agreed"></label>
  <div class="grid g3"><label class="f">Amount excl. VAT<input class="i" type="number" step="0.01" id="cnNet" value="${old ? r2(num(n.amount) - num(n.vat)) : ''}"></label><label class="f">VAT <span id="cnRate" class="muted"></span><input class="i" type="number" step="0.01" id="cnVat" value="${n.vat || ''}"></label><label class="f">Total credit<input class="i" id="cnTot" disabled value="${n.amount ? fm(n.amount) : ''}"></label></div>
  <div style="display:flex;gap:10px;justify-content:space-between;margin-top:16px"><div>${old ? `<button class="btn" style="color:#c0392b" id="cnDel">🗑 Delete</button> <button class="btn" id="cnVoid">${old.void ? 'Un-void' : '⊘ Void'}</button>` : ''}</div><div style="display:flex;gap:10px"><button class="btn ghost" onclick="QP.closeModal()">Cancel</button><button class="btn pri" id="cnOk">Save credit note</button></div></div>`);
  let vatTouched = !!old;
  const rate = () => { const v = S().invoices.find(x => x.id === $('#cnInv').value); return v ? num(v.taxPct) : num(co($('#cnCo').value).taxPct); };
  const fillInv = () => { const c = (S().clients || []).find(x => norm(x.name) === norm($('#cnC').value)); const L = invsFor(c && c.id, $('#cnC').value); $('#cnInv').innerHTML = '<option value="">— none (general credit) —</option>' + L.map(v => { const i = window.INV ? INV._info(v) : { t: X.calc(v), bal: 0 }; return `<option value="${v.id}" ${v.id === n.invId ? 'selected' : ''}>${esc(v.no)} • ${fdate(v.date)} • ${fm(i.t.grand)}${i.bal > 0 ? ' (due ' + fm(i.bal) + ')' : ''}</option>`; }).join(''); calc(); };
  const calc = () => { $('#cnRate').textContent = rate() ? '(' + rate() + '%)' : ''; if (!vatTouched) $('#cnVat').value = rate() && num($('#cnNet').value) ? r2(num($('#cnNet').value) * rate() / 100) : ''; $('#cnTot').value = fm(num($('#cnNet').value) + num($('#cnVat').value)); };
  $('#cnC').onchange = fillInv; $('#cnCo').onchange = fillInv; $('#cnInv').onchange = () => { vatTouched = false; calc(); }; $('#cnNet').oninput = calc; $('#cnVat').oninput = () => { vatTouched = true; calc(); };
  fillInv();
  $('#cnOk').onclick = () => {
    const name = $('#cnC').value.trim(), c = (S().clients || []).find(x => norm(x.name) === norm(name)), net = r2($('#cnNet').value), vat = r2($('#cnVat').value), cid = $('#cnCo').value, date = $('#cnD').value;
    if (!name) return toast('Choose the customer'); if (net <= 0) return toast('Enter the credit amount');
    if (C._locked(cid, date) || (old && C._locked(old.companyId, old.date))) return toast('That date is in a locked period');
    const inv = S().invoices.find(x => x.id === $('#cnInv').value);
    if (old && refunded(old) > net + vat + 0.005) return toast('Refunds already exceed this amount');
    const v = { companyId: cid, date, clientId: c ? c.id : '', clientName: c ? c.name : name, invId: inv ? inv.id : '', invNo: inv ? inv.no : '', reason: $('#cnR').value.trim(), amount: r2(net + vat), vat };
    if (old) Object.assign(old, v, { updatedAt: Date.now() }); else P().creditNotes.push(Object.assign({ id: uid(), no: nextNo('cn', 'CN-'), refunds: [], createdAt: Date.now() }, v));
    X.save(true); closeModal(); toast('Credit note saved'); if ($('#acBody')) C._body();
  };
  if (old) {
    $('#cnDel').onclick = () => { if (C._locked(old.companyId, old.date)) return toast('Locked period'); if (!confirm('Delete credit note ' + old.no + ' and its refunds?')) return; P().creditNotes = P().creditNotes.filter(x => x.id !== old.id); X.save(true); closeModal(); if ($('#acBody')) C._body(); };
    $('#cnVoid').onclick = () => { if (C._locked(old.companyId, old.date)) return toast('Locked period'); old.void = !old.void; X.save(true); closeModal(); if ($('#acBody')) C._body(); };
  }
}
function refund(id) {
  const n = P().creditNotes.find(x => x.id === id); if (!n) return; const left = r2(num(n.amount) - refunded(n));
  const accs = ((S().fin && S().fin.accounts) || []).filter(a => a.companyId === n.companyId && !a.closed);
  openModal(`<h2>Refund to customer</h2><p class="s">${esc(n.no)} • ${esc(n.clientName)} • available ${esc(curOfCo(n.companyId))} ${fm(left)}</p>
  <div class="grid g3"><label class="f">Amount<input class="i" type="number" step="0.01" id="rfA" value="${left}"></label><label class="f">Date<input class="i" type="date" id="rfD" value="${today()}"></label><label class="f">Paid from<select class="i" id="rfAcc">${accs.map(a => `<option value="${a.id}" ${a.isDefault ? 'selected' : ''}>${esc(a.name)}</option>`).join('')}</select></label></div>
  <label class="f">Reference<input class="i" id="rfR"></label>
  <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:16px"><button class="btn ghost" onclick="QP.closeModal()">Cancel</button><button class="btn pri" id="rfOk">💸 Record refund</button></div>`);
  $('#rfOk').onclick = () => { const a = r2($('#rfA').value), d = $('#rfD').value || today(); if (a <= 0 || a > left + 0.005) return toast('Enter an amount up to ' + fm(left)); if (!$('#rfAcc').value) return toast('Add a cash or bank account in Finance first'); if (C._locked(n.companyId, d)) return toast('That date is in a locked period'); n.refunds = n.refunds || []; n.refunds.push({ id: uid(), date: d, amount: a, accountId: $('#rfAcc').value, ref: $('#rfR').value.trim() }); X.save(true); closeModal(); toast('Refund recorded'); if ($('#acBody')) C._body(); };
}
function cnPdf(id) {
  const n = P().creditNotes.find(x => x.id === id); if (!n) return; const c = co(n.companyId), cur = curOfCo(n.companyId), cl = clientOf(n.clientId) || { name: n.clientName };
  const { jsPDF } = window.jspdf, doc = new jsPDF({ unit: 'mm', format: 'a4' }), W = 210, M = 14, col = X.hex2rgb(c.color || '#1d6b3a');
  const clean = (s) => String(s ?? '').replace(/[–—]/g, '-').replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, '').trim();
  doc.setFillColor(...col); doc.rect(0, 0, W, 30, 'F'); let lx = M;
  try { const lg = c.logo; if (lg && /^data:image\/(png|jpe?g)/.test(lg)) { doc.addImage(lg, lg.includes('png') ? 'PNG' : 'JPEG', M, 5, 20, 20); lx = M + 24; } } catch (e) { }
  doc.setTextColor(255); doc.setFont('helvetica', 'bold'); doc.setFontSize(clean(c.name).length > 40 ? 12 : 15); doc.text(clean(c.name), lx, 12);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.text(doc.splitTextToSize(clean([c.address, c.phone, c.email].filter(Boolean).join('  |  ')), W - lx - M), lx, 18); if (c.ntn) doc.text(clean((c.taxIdLabel || 'TRN') + ': ' + c.ntn), lx, 26);
  doc.setTextColor(30); doc.setFont('helvetica', 'bold'); doc.setFontSize(18); doc.text(num(n.vat) ? 'TAX CREDIT NOTE' : 'CREDIT NOTE', M, 44);
  doc.setFontSize(9.5); doc.setFont('helvetica', 'normal'); [['Credit note no.', n.no], ['Date', fdate(n.date)], ['Against invoice', n.invNo || '-']].forEach(([k, v], i) => { doc.text(k, W - M - 60, 40 + i * 5); doc.setFont('helvetica', 'bold'); doc.text(clean(v), W - M, 40 + i * 5, { align: 'right' }); doc.setFont('helvetica', 'normal'); });
  doc.setFont('helvetica', 'bold'); doc.text('Credit to', M, 56); doc.text(clean(cl.name), M, 61); doc.setFont('helvetica', 'normal'); doc.setFontSize(8.8);
  let y = 66; [addrOf(cl), cl.trn ? (cl.trnLabel || 'TRN') + ': ' + cl.trn : ''].filter(Boolean).forEach(t => doc.splitTextToSize(clean(t), 120).forEach(s => { doc.text(s, M, y); y += 4.3; }));
  const net = r2(num(n.amount) - num(n.vat));
  doc.autoTable({ startY: Math.max(y + 4, 80), margin: { left: M, right: M }, head: [['Description', 'Amount (' + cur + ')']], body: [[clean(n.reason || 'Credit against ' + (n.invNo || 'account')), fm(net)]], theme: 'grid', headStyles: { fillColor: col }, columnStyles: { 1: { halign: 'right', cellWidth: 45 } }, styles: { fontSize: 9.5 } });
  let y2 = doc.lastAutoTable.finalY + 2;
  const tl = [['Subtotal', fm(net)]]; if (num(n.vat)) tl.push([(c.taxLabel || 'VAT') + ' ' + (num(c.taxPct) || '') + '%', fm(n.vat)]); tl.push(['Total credit', cur + ' ' + fm(n.amount)]);
  doc.autoTable({ startY: y2, margin: { left: W - M - 90, right: M }, body: tl, theme: 'plain', styles: { fontSize: 9.5 }, columnStyles: { 1: { halign: 'right' } }, didParseCell: (d) => { if (d.row.index === tl.length - 1) { d.cell.styles.fontStyle = 'bold'; d.cell.styles.fillColor = [238, 246, 240]; } } });
  const rf = refunded(n); let y3 = doc.lastAutoTable.finalY + 8; doc.setFontSize(9);
  doc.text(clean(rf ? 'Refunded: ' + cur + ' ' + fm(rf) + (rf < num(n.amount) - 0.005 ? '. Remaining ' + cur + ' ' + fm(num(n.amount) - rf) + ' is credited to your account.' : '.') : 'This amount has been credited to your account and will be adjusted against future invoices.'), M, y3);
  doc.setDrawColor(180); doc.line(W - M - 60, 265, W - M, 265); doc.text(clean(c.signName || 'Authorized Signatory'), W - M - 30, 270, { align: 'center' });
  download(doc.output('blob'), fname('Credit note ' + n.no + ' ' + (n.clientName || '')) + '.pdf');
}

/* ---------- source links, tabs, nav ---------- */
Object.assign(C._open, { credit: (id) => cnEdit(id), refund: (id) => cnEdit(id), bill: (id) => bill(id), billpay2: (id) => bill(id), supob: (id) => supEdit(id) });
C._EXTRA.push(['stm', '👤 Customer statements'], ['sup', '🧾 Vendor bills'], ['cn', '↩️ Credit notes']);
C._REPORTS.push('stm', 'sup', 'cn');
const NEW = [['acct_stm', '👤', 'Customer statements', 'stm'], ['acct_sup', '🧾', 'Vendor bills & payments', 'sup'], ['acct_cn', '↩️', 'Credit notes & refunds', 'cn']];
const after = $('#nav a[data-v="acct_je"]');
if (after) after.insertAdjacentHTML('beforebegin', NEW.map(([v, ic, l]) => `<a data-v="${v}">${ic} <span>${l}</span></a>`).join(''));
NEW.forEach(n => { C._NAVS.push(n); X.VIEWS[n[0]] = (arg) => { if (arg !== 'keep') { st.client = ''; st.sup = ''; } C._view(n[3]); }; });
const open = (v, t) => { if (X.view === v) C._view(t); else X.go(v, 'keep'); };
Object.assign(window.ACC, {
  stm: (id) => { st.client = id || ''; open('acct_stm', 'stm'); }, stmPdf, stmWa, stmMail,
  sup: (id) => { st.sup = id || ''; open('acct_sup', 'sup'); }, supEdit, supImport, supPdf, bill, payBill, _delBillPay: delBillPay,
  cnNew, cnEdit, cnPdf, refund, _party: partyLines, _aging: aging
});
})();
