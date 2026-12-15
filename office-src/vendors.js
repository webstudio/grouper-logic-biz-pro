/* ================= QuotePro – Vendors (shared with Accounting → Vendor bills) ================= */
(function () {
'use strict';
const X = window.QPX, C = window.ACC; if (!X || !C) return;
const { esc, $, $$, toast, download, openModal, closeModal, uid, clone, today, fdate } = X;
const S = () => X.S;
const co = (id) => X.co(id) || S().companies[0];
const num = (v) => { const n = parseFloat(String(v ?? '').replace(/,/g, '')); return isFinite(n) ? n : 0; };
const key = (s) => String(s || '').toLowerCase().replace(/\s+/g, ' ').trim();
const fm = C._fm, r2 = C._r2;
const V = () => { const a = C._A(); a.suppliers = a.suppliers || []; a.bills = a.bills || []; return a.suppliers; };
const vOf = (id) => V().find(v => v.id === id);
const curOf = (cid) => co(cid).currency || S().settings.currency || 'Rs.';
const CATS = ['Chemicals & pesticides', 'Equipment & tools', 'Spare parts & materials', 'Vehicles & fuel', 'Uniforms & PPE', 'Printing & stationery', 'Subcontractor / services', 'Rent & utilities', 'Government / licensing', 'Other'];
const cats = () => [...new Set(CATS.concat(V().map(v => v.category).filter(Boolean)))];
const DB = () => (window.INSP && INSP._db) || null;
const ini = (n) => String(n || '?').replace(/[^A-Za-z0-9 ]/g, ' ').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase() || '?';
const COLS = ['#1d6b3a', '#5f666d', '#8a5a00', '#7a8086', '#b03a2e', '#3d8b5f', '#7a4f2a', '#4a5d23'];
const colOf = (v) => COLS[[...String(v.name)].reduce((s, ch) => s + ch.charCodeAt(0), 0) % COLS.length];

/* ---------- balances (from the accounting ledger) ---------- */
function stats(v) {
  const out = {}; S().companies.forEach(c => {
    const E = C._post([c.id]), L = C._party(E, 's', v); if (!L.length) return;
    const ag = C._aging(L, today()), bal = r2(L.reduce((s, x) => s + x.amt, 0)), y = today().slice(0, 4);
    const billed = r2(L.filter(x => x.amt > 0 && x.e.date.slice(0, 4) === y).reduce((s, x) => s + x.amt, 0)), paid = r2(-L.filter(x => x.amt < 0 && x.e.date.slice(0, 4) === y).reduce((s, x) => s + x.amt, 0));
    const cur = curOf(c.id), o = out[cur] = out[cur] || { bal: 0, od: 0, billed: 0, paid: 0, last: '' };
    o.bal = r2(o.bal + bal); o.od = r2(o.od + ag.slice(1).reduce((s, x) => s + x, 0)); o.billed = r2(o.billed + billed); o.paid = r2(o.paid + paid);
    const last = L[L.length - 1].e.date; if (last > o.last) o.last = last;
  });
  return out;
}
const money = (o, k) => Object.entries(o).filter(([, x]) => Math.abs(x[k]) >= 0.005).map(([c, x]) => `${esc(c)} ${fm(x[k])}`).join('<br>') || '—';
function activity(v) {
  const n = key(v.name), fin = ((S().fin && S().fin.txns) || []).filter(t => t.type === 'expense' && (t.supplierId === v.id || key(t.payee) === n));
  const mv = ((S().inv && S().inv.moves) || []).filter(m => m.type === 'in' && (m.vendorId === v.id || key(m.party) === n));
  const items = ((S().inv && S().inv.items) || []).filter(i => i.vendorId === v.id || key(i.supplier) === n);
  const bills = C._A().bills.filter(b => b.supplierId === v.id);
  return { fin, mv, items, bills };
}

/* ---------- styles ---------- */
const css = document.createElement('style');
css.textContent = `
.vd-av{width:36px;height:36px;border-radius:10px;display:inline-flex;align-items:center;justify-content:center;color:#fff;font-weight:800;font-size:13px;flex:none}
.vd-n{display:flex;gap:10px;align-items:center}.vd-n b{display:block}.vd-cat{display:inline-block;font-size:11px;padding:1px 8px;border-radius:9px;background:#eef2ef;color:#4c5d52;margin-top:2px}
.vd-hero{display:flex;gap:18px;align-items:flex-start;background:#fff;border:1px solid var(--line);border-radius:14px;padding:18px 20px;margin-bottom:14px}
.vd-hero .vd-av{width:64px;height:64px;font-size:22px;border-radius:16px}
.vd-dl{display:grid;grid-template-columns:repeat(3,1fr);gap:10px 22px;flex:1;font-size:13px}.vd-dl small{display:block;color:var(--mut);font-size:11px;text-transform:uppercase;letter-spacing:.3px}
.vd-sec{background:#fff;border:1px solid var(--line);border-radius:12px;padding:14px 16px;margin-bottom:14px}.vd-sec h3{margin:0 0 10px;font-size:14px}
.vd-f h4{margin:14px 0 6px;font-size:12px;color:var(--g);text-transform:uppercase;letter-spacing:.4px}
.vd-exp{color:#c0392b;font-weight:700}.vd-soon{color:#b9770e;font-weight:700}
@media(max-width:900px){.vd-dl{grid-template-columns:1fr 1fr}.vd-hero{flex-direction:column}}
`;
document.head.appendChild(css);

/* ================= LIST ================= */
let f = { q: '', cat: '', st: 'active', bal: '' };
function vList() {
  const all = V();
  const rows = all.map(v => ({ v, s: stats(v) }));
  const tot = {}; rows.forEach(r => Object.entries(r.s).forEach(([c, x]) => { tot[c] = tot[c] || { bal: 0, od: 0 }; tot[c].bal = r2(tot[c].bal + x.bal); tot[c].od = r2(tot[c].od + x.od); }));
  const exp = all.flatMap(v => (v.docs || []).filter(d => d.expiry && d.expiry <= X.addDays(today(), 30)).map(d => ({ v, d })));
  $('#main').innerHTML = `<div class="top"><h1>🚚 Vendors</h1><button class="btn" onclick="VND.import()">📥 Import Excel</button><button class="btn" onclick="VND.export()">⬇ Excel</button><button class="btn" onclick="ACC.bill()">🧾 New bill</button><button class="btn pri" onclick="VND.edit()">➕ New vendor</button></div>
  <div class="wrap"><div class="stats"><div class="stat"><span>Vendors</span><b>${all.filter(v => !v.inactive).length}</b><small style="display:block;color:var(--mut);font-size:12px">${all.filter(v => v.inactive).length} inactive</small></div>
    <div class="stat"><span>You owe vendors</span><b style="font-size:17px">${Object.entries(tot).map(([c, x]) => esc(c) + ' ' + fm(x.bal)).join('<br>') || '0'}</b></div>
    <div class="stat"><span>Overdue</span><b style="font-size:17px;color:${Object.values(tot).some(x => x.od > 0) ? '#c0392b' : 'inherit'}">${Object.entries(tot).map(([c, x]) => esc(c) + ' ' + fm(x.od)).join('<br>') || '0'}</b></div>
    <div class="stat"><span>Documents expiring (30 days)</span><b style="color:${exp.length ? '#c0392b' : 'inherit'}">${exp.length}</b></div></div>
  ${exp.length ? `<div class="ac-help" style="margin:12px 0">⚠ ${exp.slice(0, 5).map(x => `<a href="#" onclick="VND.open('${x.v.id}');return false" style="color:var(--g);font-weight:700">${esc(x.v.name)}</a> – ${esc(x.d.name)} ${x.d.expiry < today() ? 'expired' : 'expires'} ${fdate(x.d.expiry)}`).join(' • ')}${exp.length > 5 ? ' …' : ''}</div>` : ''}
  <div style="display:flex;gap:10px;margin:14px 0;flex-wrap:wrap"><input class="i" id="vdQ" placeholder="🔍 Search name, contact, phone, email, TRN…" style="flex:1;min-width:220px" value="${esc(f.q)}">
    <select class="i" id="vdC" style="width:auto"><option value="">All categories</option>${cats().map(c => `<option ${f.cat === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>
    <select class="i" id="vdS" style="width:auto"><option value="active">Active</option><option value="inactive">Inactive</option><option value="">All</option></select>
    <select class="i" id="vdB" style="width:auto"><option value="">Any balance</option><option value="due">With balance</option><option value="od">Overdue</option></select></div><div id="vdL"></div></div>`;
  $('#vdS').value = f.st; $('#vdB').value = f.bal;
  const draw = () => {
    const q = key(f.q), L = rows.filter(({ v, s }) => (!f.st || (f.st === 'inactive' ? v.inactive : !v.inactive)) && (!f.cat || v.category === f.cat)
      && (!f.bal || Object.values(s).some(x => f.bal === 'od' ? x.od > 0.005 : Math.abs(x.bal) >= 0.005))
      && (!q || key([v.name, v.legal, v.contact, v.phone, v.mobile, v.email, v.trn, v.city, v.category].join(' ')).includes(q)))
      .sort((a, b) => a.v.name.localeCompare(b.v.name));
    $('#vdL').innerHTML = L.length ? `<table class="list"><thead><tr><th>Vendor</th><th>Contact</th><th>TRN / Tax no.</th><th>Terms</th><th style="text-align:right">Balance</th><th>Last activity</th><th></th></tr></thead><tbody>
      ${L.map(({ v, s }) => { const last = Object.values(s).map(x => x.last).sort().pop(); const ph = v.mobile || v.phone; return `<tr style="${v.inactive ? 'opacity:.55' : ''}">
        <td><a href="#" onclick="VND.open('${v.id}');return false" class="vd-n" style="color:var(--ink)"><span class="vd-av" style="background:${colOf(v)}">${esc(ini(v.name))}</span><span><b>${esc(v.name)}</b>${v.category ? `<span class="vd-cat">${esc(v.category)}</span>` : ''}</span></a></td>
        <td style="font-size:12.5px">${[v.contact ? '<b>' + esc(v.contact) + '</b>' : '', ph ? esc(ph) : '', v.email ? esc(v.email) : ''].filter(Boolean).join('<br>') || '<span class="muted">—</span>'}</td>
        <td style="font-size:12.5px">${esc(v.trn || '—')}</td><td style="font-size:12.5px">${num(v.terms) ? esc(v.terms) + ' days' : 'Cash'}</td>
        <td style="text-align:right;font-weight:700;${Object.values(s).some(x => x.od > 0.005) ? 'color:#c0392b' : ''}">${money(s, 'bal')}</td><td style="font-size:12.5px">${last ? fdate(last) : '<span class="muted">—</span>'}</td>
        <td style="white-space:nowrap"><button class="btn sm" onclick="ACC.bill(null,'${v.id}')" title="New bill">🧾</button> ${ph ? `<a class="btn sm" target="_blank" href="${wa(ph, '')}" title="WhatsApp">💬</a> ` : ''}<button class="btn sm" onclick="VND.edit('${v.id}')" title="Edit">✏️</button></td></tr>`; }).join('')}</tbody></table>`
      : `<div class="card empty"><div style="font-size:42px">🚚</div><p>${all.length ? 'No vendors match these filters.' : 'No vendors yet. Add the companies you buy from — chemical suppliers, equipment shops, subcontractors, fuel, printing — to track bills, payments, purchases and their documents.'}</p><button class="btn pri" onclick="VND.edit()">➕ New vendor</button> <button class="btn" onclick="VND.import()">📥 Import Excel</button>${payees().length ? ` <button class="btn" onclick="ACC.supImport();QP.go('vendors')">Add ${payees().length} payees from Finance</button>` : ''}</div>`;
  };
  $('#vdQ').oninput = () => { f.q = $('#vdQ').value; draw(); }; $('#vdC').onchange = () => { f.cat = $('#vdC').value; draw(); }; $('#vdS').onchange = () => { f.st = $('#vdS').value; draw(); }; $('#vdB').onchange = () => { f.bal = $('#vdB').value; draw(); };
  draw();
}
const payees = () => { const k = new Set(V().map(v => key(v.name))); return [...new Set(((S().fin && S().fin.txns) || []).filter(t => t.type === 'expense' && t.payee && !k.has(key(t.payee))).map(t => t.payee.trim()))]; };
function wa(ph, text) { let d = String(ph || '').replace(/\D/g, ''); if (d.startsWith('00')) d = d.slice(2); if (d.startsWith('0')) d = (S().companies.some(c => c.currency === 'AED') && d.startsWith('05') ? '971' : '92') + d.slice(1); return 'https://wa.me/' + d + (text ? '?text=' + encodeURIComponent(text) : ''); }

/* ================= PROFILE ================= */
async function vOpen(id) {
  const v = vOf(id); if (!v) return X.go('vendors');
  const s = stats(v), a = activity(v), cid0 = S().companies[0].id;
  const bills = a.bills.slice().sort((x, y) => String(y.date).localeCompare(String(x.date)));
  const bal = (b) => r2(num(b.amount) - (b.payments || []).reduce((t, p) => t + num(p.amount), 0));
  const D = (l, val) => `<div><small>${l}</small>${val ? val : '<span class="muted">—</span>'}</div>`;
  const docs = (v.docs || []).slice().sort((x, y) => String(x.expiry || '9').localeCompare(String(y.expiry || '9')));
  $('#main').innerHTML = `<div class="top"><h1>🚚 ${esc(v.name)}</h1><button class="btn" onclick="QP.go('vendors')">← All vendors</button><button class="btn" onclick="ACC.sup('${v.id}')">📒 Ledger & statement</button><button class="btn" onclick="VND.edit('${v.id}')">✏️ Edit</button><button class="btn pri" onclick="ACC.bill(null,'${v.id}')">🧾 New bill</button></div>
  <div class="wrap"><div class="vd-hero"><span class="vd-av" style="background:${colOf(v)}">${esc(ini(v.name))}</span><div style="flex:1">
    <div style="font-size:20px;font-weight:800">${esc(v.name)} ${v.inactive ? '<span class="vd-cat">Inactive</span>' : ''}</div><div class="muted" style="margin:2px 0 12px">${[v.legal && v.legal !== v.name ? esc(v.legal) : '', v.category ? esc(v.category) : ''].filter(Boolean).join(' • ')}</div>
    <div class="vd-dl">${D('Contact person', esc([v.contact, v.designation].filter(Boolean).join(', ')))}${D('Phone', [v.phone, v.mobile].filter(Boolean).map(p => `<a href="tel:${esc(p)}" style="color:var(--ink)">${esc(p)}</a>`).join('<br>'))}${D('Email', v.email ? `<a href="mailto:${esc(v.email)}" style="color:var(--g)">${esc(v.email)}</a>` : '')}
      ${D('Address', esc([v.address, v.city, v.country].filter(Boolean).join(', ')))}${D('TRN / tax no.', esc(v.trn))}${D('Payment terms', num(v.terms) ? esc(v.terms) + ' days' : 'Cash / on delivery')}
      ${D('Bank', esc([v.bankName, v.bankTitle].filter(Boolean).join(' – ')))}${D('Account / IBAN', esc([v.bankAcc, v.iban].filter(Boolean).join(' • ')))}${D('Website', v.website ? `<a href="${esc(/^https?:/.test(v.website) ? v.website : 'https://' + v.website)}" target="_blank" style="color:var(--g)">${esc(v.website)}</a>` : '')}</div></div>
    <div style="display:flex;flex-direction:column;gap:8px">${(v.mobile || v.phone) ? `<a class="btn" target="_blank" href="${wa(v.mobile || v.phone, '')}">💬 WhatsApp</a>` : ''}${v.email ? `<a class="btn" href="mailto:${esc(v.email)}">✉️ Email</a>` : ''}</div></div>
  <div class="stats"><div class="stat"><span>Balance you owe</span><b style="font-size:17px">${money(s, 'bal')}</b></div><div class="stat"><span>Overdue</span><b style="font-size:17px;color:${Object.values(s).some(x => x.od > 0.005) ? '#c0392b' : 'inherit'}">${money(s, 'od')}</b></div>
    <div class="stat"><span>Billed this year</span><b style="font-size:17px">${money(s, 'billed')}</b></div><div class="stat"><span>Paid this year</span><b style="font-size:17px">${money(s, 'paid')}</b></div></div>
  <div class="ac-grid" style="margin-top:14px">
  <div class="vd-sec"><h3>🧾 Bills (${bills.length})</h3>${bills.length ? `<table class="list"><thead><tr><th>Bill</th><th>Company</th><th>Due</th><th style="text-align:right">Total</th><th style="text-align:right">Balance</th><th></th></tr></thead><tbody>${bills.slice(0, 25).map(b => { const bb = bal(b); return `<tr style="${b.void ? 'opacity:.5' : ''}"><td><a href="#" onclick="ACC.bill('${b.id}');return false" style="font-weight:700;color:var(--ink)">${esc(b.no || b.ref || '—')}</a><br><small class="muted">${fdate(b.date)}</small></td><td style="font-size:12px">${esc(co(b.companyId).short || co(b.companyId).name)}</td><td class="${!b.void && bb > 0 && (b.dueDate || b.date) < today() ? 'fn-neg' : ''}">${b.dueDate ? fdate(b.dueDate) : ''}</td><td style="text-align:right">${fm(b.amount)}</td><td style="text-align:right;font-weight:700">${bb > 0.005 ? fm(bb) : '<span style="color:#1d6b3a">Paid</span>'}</td><td>${!b.void && bb > 0.005 ? `<button class="btn sm pri" onclick="ACC.payBill('${b.id}')">Pay</button>` : ''}</td></tr>`; }).join('')}</tbody></table>` : '<p class="muted" style="font-size:13px">No bills yet.</p>'}
    <button class="btn sm" onclick="ACC.bill(null,'${v.id}')">➕ New bill</button></div>
  <div class="vd-sec"><h3>📎 Documents (${docs.length})</h3>${docs.length ? `<table class="list"><thead><tr><th>Document</th><th>Number</th><th>Expiry</th><th></th></tr></thead><tbody>${docs.map(d => `<tr><td><b>${esc(d.name)}</b></td><td style="font-size:12.5px">${esc(d.no || '')}</td><td class="${d.expiry && d.expiry < today() ? 'vd-exp' : d.expiry && d.expiry <= X.addDays(today(), 30) ? 'vd-soon' : ''}">${d.expiry ? fdate(d.expiry) + (d.expiry < today() ? ' (expired)' : '') : '—'}</td><td style="white-space:nowrap">${d.fileId ? `<button class="btn sm" onclick="VND.docView('${v.id}','${d.id}')">👁</button> ` : ''}<button class="btn sm" onclick="VND.doc('${v.id}','${d.id}')">✏️</button></td></tr>`).join('')}</tbody></table>` : '<p class="muted" style="font-size:13px">Trade licence, TRN certificate, contract, price list, MSDS sheets…</p>'}
    <button class="btn sm" onclick="VND.doc('${v.id}')">➕ Add document</button></div>
  <div class="vd-sec"><h3>📦 Stock purchases (${a.mv.length})</h3>${a.mv.length ? `<table class="list"><thead><tr><th>Date</th><th>Item</th><th style="text-align:right">Qty</th><th style="text-align:right">Cost</th></tr></thead><tbody>${a.mv.slice().sort((x, y) => String(y.date).localeCompare(String(x.date))).slice(0, 15).map(m => { const it = (S().inv.items || []).find(i => i.id === m.itemId) || {}; return `<tr><td>${fdate(m.date)}</td><td>${esc(it.name || '')}<br><small class="muted">${esc(m.ref || '')}</small></td><td style="text-align:right">${esc(m.qty)} ${esc(it.unit || '')}</td><td style="text-align:right">${fm(num(m.qty) * num(m.cost))}</td></tr>`; }).join('')}</tbody></table>` : '<p class="muted" style="font-size:13px">Stock received from this vendor (Inventory → Stock in) shows here.</p>'}
    ${a.items.length ? `<p style="font-size:12.5px;margin:8px 0 0"><b>Items supplied:</b> ${a.items.map(i => esc(i.name)).join(', ')}</p>` : ''}</div>
  <div class="vd-sec"><h3>💸 Finance expenses (${a.fin.length})</h3>${a.fin.length ? `<table class="list"><thead><tr><th>Date</th><th>Category</th><th style="text-align:right">Amount</th><th>Status</th></tr></thead><tbody>${a.fin.slice().sort((x, y) => String(y.date).localeCompare(String(x.date))).slice(0, 15).map(t => `<tr><td>${fdate(t.date)}</td><td>${esc(t.category || '')}<br><small class="muted">${esc(t.ref || t.note || '')}</small></td><td style="text-align:right">${esc(curOf(t.companyId))} ${fm(t.amount)}</td><td>${t.status === 'unpaid' ? '<span class="fn-neg">Unpaid</span>' : 'Paid'}</td></tr>`).join('')}</tbody></table>` : '<p class="muted" style="font-size:13px">Expenses recorded in Finance with this vendor as payee show here.</p>'}</div>
  </div>${v.notes ? `<div class="vd-sec"><h3>📝 Notes</h3><div style="white-space:pre-wrap;font-size:13.5px">${esc(v.notes)}</div></div>` : ''}</div>`;
}

/* ================= FORM (also used by Accounting) ================= */
function vEdit(id) {
  const old = id ? vOf(id) : null;
  const v = old ? clone(old) : { name: '', legal: '', category: '', contact: '', designation: '', phone: '', mobile: '', email: '', website: '', address: '', city: '', country: S().companies.some(c => c.currency === 'AED') ? 'UAE' : 'Pakistan', trn: '', terms: 30, creditLimit: '', bankName: '', bankTitle: '', bankAcc: '', iban: '', swift: '', companyId: (C._scope && C._scope().ids[0]) || S().companies[0].id, openingBal: '', openingDate: '', notes: '', inactive: false };
  const F = (k, l, o = {}) => `<label class="f" ${o.span ? `style="grid-column:span ${o.span}"` : ''}>${l}<input class="i" id="vf_${k}" ${o.type ? `type="${o.type}"` : ''} ${o.list ? `list="${o.list}"` : ''} ${o.ph ? `placeholder="${o.ph}"` : ''} value="${esc(v[k] ?? '')}"></label>`;
  openModal(`<div class="vd-f"><h2>${old ? 'Edit vendor' : 'New vendor'}</h2><p class="s">Vendors are shared by all your companies and appear in Accounting, Finance and Inventory.</p>
  <h4>Vendor</h4><div class="grid g2">${F('name', 'Vendor name *')}${F('legal', 'Legal / trade name', { ph: 'As on trade licence' })}</div>
  <div class="grid g2">${F('category', 'Category', { list: 'vfCats' })}<label class="f">Status<select class="i" id="vf_inactive"><option value="">Active</option><option value="1" ${v.inactive ? 'selected' : ''}>Inactive</option></select></label></div><datalist id="vfCats">${cats().map(c => `<option value="${esc(c)}">`).join('')}</datalist>
  <h4>Contact</h4><div class="grid g3">${F('contact', 'Contact person')}${F('designation', 'Designation')}${F('email', 'Email', { type: 'email' })}${F('phone', 'Phone / landline')}${F('mobile', 'Mobile / WhatsApp')}${F('website', 'Website')}</div>
  <div class="grid g3">${F('address', 'Address', { span: 1 })}${F('city', 'City')}${F('country', 'Country')}</div>
  <h4>Tax & terms</h4><div class="grid g3">${F('trn', 'TRN / NTN')}${F('terms', 'Payment terms (days, 0 = cash)', { type: 'number' })}${F('creditLimit', 'Credit limit', { type: 'number' })}</div>
  <h4>Bank details (for paying them)</h4><div class="grid g3">${F('bankName', 'Bank')}${F('bankTitle', 'Account title')}${F('bankAcc', 'Account no.')}${F('iban', 'IBAN', { span: 2 })}${F('swift', 'SWIFT')}</div>
  <h4>Opening balance</h4><div class="grid g3"><label class="f">Belongs to company<select class="i" id="vf_companyId">${S().companies.map(c => `<option value="${c.id}" ${c.id === v.companyId ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>${F('openingBal', 'Amount you owed them', { type: 'number' })}${F('openingDate', 'As of', { type: 'date' })}</div>
  <label class="f">Notes<textarea class="i" id="vf_notes" rows="2">${esc(v.notes || '')}</textarea></label>
  <div style="display:flex;gap:10px;justify-content:space-between;margin-top:16px"><div>${old ? '<button class="btn" style="color:#c0392b" id="vfDel">🗑 Delete</button>' : ''}</div><div style="display:flex;gap:10px"><button class="btn ghost" onclick="QP.closeModal()">Cancel</button><button class="btn pri" id="vfOk">Save vendor</button></div></div></div>`);
  $('#vfOk').onclick = () => {
    const o = {}; ['name', 'legal', 'category', 'contact', 'designation', 'phone', 'mobile', 'email', 'website', 'address', 'city', 'country', 'trn', 'terms', 'creditLimit', 'bankName', 'bankTitle', 'bankAcc', 'iban', 'swift', 'companyId', 'openingBal', 'openingDate', 'notes'].forEach(k => o[k] = $('#vf_' + k).value.trim());
    o.inactive = !!$('#vf_inactive').value;
    if (!o.name) return toast('Enter the vendor name');
    if (V().some(x => key(x.name) === key(o.name) && x.id !== (old && old.id))) return toast('A vendor with this name already exists');
    let rec = old; if (old) { const was = old.name; Object.assign(old, o, { updatedAt: Date.now() }); if (key(was) !== key(o.name)) rename(old, was); }
    else { rec = Object.assign({ id: uid(), docs: [], createdAt: Date.now() }, o); V().push(rec); }
    X.save(true); closeModal(); toast('Vendor saved');
    if (X.view === 'vendor') vOpen(rec.id); else if (X.view === 'vendors') vList(); else if ($('#acBody')) C._body();
  };
  if (old) $('#vfDel').onclick = () => {
    if (C._A().bills.some(b => b.supplierId === old.id)) return toast('This vendor has bills — delete them or mark the vendor inactive');
    if (!confirm('Delete vendor ' + old.name + '?')) return;
    C._A().suppliers = V().filter(x => x.id !== old.id); X.save(true); closeModal(); X.go('vendors');
  };
}
/* keep finance payees / stock party names in step when a vendor is renamed */
function rename(v, was) { const k = key(was); ((S().fin && S().fin.txns) || []).forEach(t => { if (key(t.payee) === k) t.payee = v.name; }); ((S().inv && S().inv.moves) || []).forEach(m => { if (key(m.party) === k) m.party = v.name; }); ((S().inv && S().inv.items) || []).forEach(i => { if (key(i.supplier) === k) i.supplier = v.name; }); }

/* ---------- documents ---------- */
function doc(vid, did) {
  const v = vOf(vid); v.docs = v.docs || []; const old = did ? v.docs.find(d => d.id === did) : null, d = old ? clone(old) : { name: '', no: '', expiry: '', fileId: '' };
  openModal(`<h2>${old ? 'Edit document' : 'Add document'}</h2><p class="s">${esc(v.name)}</p>
  <label class="f">Document<input class="i" id="dcN" list="dcL" value="${esc(d.name)}" placeholder="e.g. Trade licence"><datalist id="dcL">${['Trade licence', 'TRN certificate', 'Contract / agreement', 'Price list', 'MSDS / safety data sheet', 'Municipality approval', 'Bank letter', 'ID / passport copy'].map(x => `<option value="${x}">`).join('')}</datalist></label>
  <div class="grid g2"><label class="f">Number<input class="i" id="dcNo" value="${esc(d.no)}"></label><label class="f">Expiry date<input class="i" type="date" id="dcE" value="${esc(d.expiry)}"></label></div>
  <label class="f">File (photo or PDF)<input class="i" type="file" id="dcF" accept="image/*,application/pdf"></label>${d.fileId ? '<p class="muted" style="font-size:12.5px">A file is attached — choose another to replace it.</p>' : ''}
  <div style="display:flex;gap:10px;justify-content:space-between;margin-top:16px"><div>${old ? '<button class="btn" style="color:#c0392b" id="dcDel">🗑 Delete</button>' : ''}</div><div style="display:flex;gap:10px"><button class="btn ghost" onclick="QP.closeModal()">Cancel</button><button class="btn pri" id="dcOk">Save</button></div></div>`);
  $('#dcOk').onclick = async () => {
    const name = $('#dcN').value.trim(); if (!name) return toast('Enter the document name');
    Object.assign(d, { name, no: $('#dcNo').value.trim(), expiry: $('#dcE').value });
    const file = $('#dcF').files[0];
    if (file) { if (file.size > 8e6) return toast('File is too large (max 8 MB)'); const data = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(file); }); const fid = d.fileId || 'vdoc_' + uid(); if (DB()) await DB().put(fid, data); d.fileId = fid; d.fileName = file.name; }
    if (old) Object.assign(old, d); else v.docs.push(Object.assign({ id: uid() }, d));
    X.save(true); closeModal(); toast('Document saved'); vOpen(v.id);
  };
  if (old) $('#dcDel').onclick = () => { if (!confirm('Delete this document?')) return; v.docs = v.docs.filter(x => x.id !== did); if (old.fileId && DB()) DB().del(old.fileId); X.save(true); closeModal(); vOpen(v.id); };
}
async function docView(vid, did) {
  const d = (vOf(vid).docs || []).find(x => x.id === did); const data = d && DB() ? await DB().get(d.fileId) : ''; if (!data) return toast('File not found on this device');
  if (data.startsWith('data:application/pdf')) { const b = await (await fetch(data)).blob(); download(b, d.fileName || d.name + '.pdf'); return; }
  openModal(`<h2>${esc(d.name)}</h2><img src="${data}" style="width:100%;border-radius:8px"><div style="text-align:right;margin-top:10px"><button class="btn" onclick="QP.closeModal()">Close</button></div>`);
}

/* ---------- Excel ---------- */
const XH = [['name', 'Vendor'], ['legal', 'Legal name'], ['category', 'Category'], ['contact', 'Contact person'], ['designation', 'Designation'], ['phone', 'Phone'], ['mobile', 'Mobile'], ['email', 'Email'], ['website', 'Website'], ['address', 'Address'], ['city', 'City'], ['country', 'Country'], ['trn', 'TRN'], ['terms', 'Terms (days)'], ['creditLimit', 'Credit limit'], ['bankName', 'Bank'], ['bankTitle', 'Account title'], ['bankAcc', 'Account no'], ['iban', 'IBAN'], ['swift', 'SWIFT'], ['openingBal', 'Opening balance'], ['openingDate', 'Opening date'], ['notes', 'Notes']];
async function exportX() {
  const wb = new ExcelJS.Workbook(), ws = wb.addWorksheet('Vendors');
  ws.addRow(XH.map(h => h[1]).concat(['Balance', 'Status'])).font = { bold: true };
  V().slice().sort((a, b) => a.name.localeCompare(b.name)).forEach(v => { const s = stats(v); ws.addRow(XH.map(h => v[h[0]] ?? '').concat([Object.entries(s).map(([c, x]) => c + ' ' + fm(x.bal)).join(', '), v.inactive ? 'Inactive' : 'Active'])); });
  ws.columns.forEach((c, i) => c.width = i === 0 ? 34 : 16); ws.views = [{ state: 'frozen', ySplit: 1 }];
  download(new Blob([await wb.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), 'Vendors ' + today() + '.xlsx');
}
function importX() {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.xlsx,.xls,.csv';
  inp.onchange = async () => {
    const file = inp.files[0]; if (!file) return; const wb = new ExcelJS.Workbook();
    try { if (/\.csv$/i.test(file.name)) await wb.csv.read(file.stream ? new Response(file).body : file); else await wb.xlsx.load(await file.arrayBuffer()); } catch (e) { return toast('Could not read this file — save it as .xlsx and try again'); }
    const ws = wb.worksheets[0]; const rows = []; ws.eachRow(r => rows.push(r.values.slice(1).map(x => x && typeof x === 'object' ? (x.text || x.result || (x instanceof Date ? x.toISOString().slice(0, 10) : '')) : x)));
    if (rows.length < 2) return toast('No rows found');
    const hdr = rows[0].map(h => key(h)), find = (...ks) => hdr.findIndex(h => ks.some(k => h === k || h.includes(k)));
    const map = { name: find('vendor', 'supplier', 'name'), legal: find('legal', 'trade name', 'company'), category: find('category', 'type'), contact: find('contact'), designation: find('designation', 'job title'), phone: find('phone', 'tel'), mobile: find('mobile', 'whatsapp', 'cell'), email: find('email'), website: find('website', 'web'), address: find('address', 'street'), city: find('city'), country: find('country'), trn: find('trn', 'ntn', 'tax'), terms: find('terms'), creditLimit: find('credit'), bankName: find('bank'), bankTitle: find('account title'), bankAcc: find('account no', 'account number'), iban: find('iban'), swift: find('swift'), openingBal: find('opening balance', 'balance'), openingDate: find('opening date', 'as of'), notes: find('note', 'memo') };
    if (map.name < 0) return toast('No "Vendor" or "Name" column found');
    if (map.legal === map.name) map.legal = -1;
    const list = rows.slice(1).map(r => { const o = {}; Object.entries(map).forEach(([k, i]) => { if (i >= 0 && r[i] !== undefined && r[i] !== null) o[k] = String(r[i]).trim(); }); if (o.terms) o.terms = String(num(String(o.terms).replace(/net/i, ''))); return o; }).filter(o => o.name);
    const ex = new Map(V().map(v => [key(v.name), v])); const upd = list.filter(o => ex.has(key(o.name))).length;
    openModal(`<h2>Import vendors</h2><p class="s">${esc(file.name)} • ${list.length} rows</p><p><b>${list.length - upd}</b> new vendors will be added and <b>${upd}</b> existing vendors updated (empty cells keep the current values).</p>
    <p class="muted" style="font-size:12.5px">Columns found: ${Object.entries(map).filter(([, i]) => i >= 0).map(([k, i]) => esc(String(rows[0][i]))).join(', ')}</p>
    <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:16px"><button class="btn ghost" onclick="QP.closeModal()">Cancel</button><button class="btn pri" id="viOk">Import</button></div>`);
    $('#viOk').onclick = () => { const cid = S().companies[0].id; list.forEach(o => { const e = ex.get(key(o.name)); if (e) Object.entries(o).forEach(([k, val]) => { if (val !== '') e[k] = val; }); else { const n = Object.assign({ id: uid(), docs: [], companyId: cid, createdAt: Date.now() }, o); V().push(n); ex.set(key(n.name), n); } }); X.save(true); closeModal(); toast(list.length + ' vendors imported'); vList(); };
  };
  inp.click();
}

/* ---------- vendor names in Finance & Inventory forms ---------- */
new MutationObserver(() => {
  const names = V().filter(v => !v.inactive).map(v => v.name);
  const dl = $('#txPayees'); if (dl && !dl.dataset.vd && $('#txPayee')) { dl.dataset.vd = 1; const have = new Set([...dl.options].map(o => key(o.value))); dl.insertAdjacentHTML('afterbegin', names.filter(n => !have.has(key(n))).map(n => `<option value="${esc(n)}">Vendor</option>`).join('')); }
  const ms = $('#mvSup'); if (ms && !ms.dataset.vd) { ms.dataset.vd = 1; const have = new Set([...ms.options].map(o => key(o.value))); ms.insertAdjacentHTML('afterbegin', names.filter(n => !have.has(key(n))).map(n => `<option value="${esc(n)}">`).join('')); }
  const is = $('#itSup'); if (is && !is.dataset.vd) { is.dataset.vd = 1; is.setAttribute('list', 'vdNames'); if (!$('#vdNames')) is.insertAdjacentHTML('afterend', `<datalist id="vdNames">${names.map(n => `<option value="${esc(n)}">`).join('')}</datalist>`); }
}).observe(document.body, { childList: true, subtree: true });

/* ---------- nav, views, hooks ---------- */
const before = $('#nav a[data-v="acct_sup"]') || $('#nav a[data-v="inventory"]');
if (before) before.insertAdjacentHTML('beforebegin', '<a data-v="vendors">🚚 <span>Vendors</span></a>');
Object.assign(X.VIEWS, { vendors: vList, vendor: (id) => vOpen(id) });
ACC.supEdit = vEdit; // Accounting uses the full vendor form
window.VND = { open: (id) => X.go('vendor', id), edit: vEdit, doc, docView, export: exportX, import: importX, _stats: stats };
})();
