/* ================= QuotePro – Finance module ================= */
(function () {
'use strict';
const X = window.QPX; if (!X) return;
const { esc, $, $$, toast, download, openModal, closeModal, uid, clone, today, fdate } = X;
const S = () => X.S;
const co = (id) => X.co(id) || S().companies[0];
const num = (v) => { const n = parseFloat(String(v).replace(/,/g, '')); return isFinite(n) ? n : 0; };
const F = () => { const s = S(); s.fin = s.fin || {}; s.fin.accounts = s.fin.accounts || []; s.fin.txns = s.fin.txns || []; s.fin.cats = s.fin.cats || clone(DEFCATS); return s.fin; };
const DEFCATS = {
  exp: ['Material / Stock', 'Labour & Wages', 'Salaries', 'Transport & Fuel', 'Rent', 'Utilities', 'Mobile & Internet', 'Marketing & Ads', 'Equipment & Tools', 'Repairs & Maintenance', 'Office Expenses', 'Visa & Govt Fees', 'Chemicals & Consumables', 'Bank Charges', 'Taxes', 'Other'],
  inc: ['Sales / Services', 'Other Income', 'Owner Investment', 'Loan Received', 'Refund']
};
const curOfCo = (cid) => co(cid).currency || S().settings.currency || 'Rs.';
const dec = () => +S().settings.decimals || 0;
const fm = (n) => num(n).toLocaleString('en-US', { minimumFractionDigits: dec(), maximumFractionDigits: dec() });
const mny = (cur, n) => cur + ' ' + fm(n);
const invInfo = (v) => window.INV && INV._info ? INV._info(v) : { t: X.calc(v), bal: X.calc(v).grand, st: v.state, days: 0 };

/* ---------- styles ---------- */
const css = document.createElement('style');
css.textContent = `
.fn-tabs{display:flex;gap:4px;border-bottom:1px solid var(--line);margin:-4px 0 16px;overflow-x:auto}
.fn-tabs a{padding:10px 14px;cursor:pointer;border-bottom:3px solid transparent;white-space:nowrap;font-weight:600;color:var(--mut)}
.fn-tabs a.on{color:var(--g);border-bottom-color:var(--g)}
.fn-bar{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:14px}
.fn-kpi{display:grid;grid-template-columns:repeat(5,1fr);gap:12px;margin-bottom:14px}
.fn-kpi .stat b{font-size:19px}.fn-kpi .stat small{display:block;color:var(--mut);font-size:11.5px;margin-top:3px}
.fn-pos{color:#1d6b3a}.fn-neg{color:#c0392b}
.fn-grid{display:grid;grid-template-columns:1.6fr 1fr;gap:14px;align-items:start}
.fn-cat{display:flex;align-items:center;gap:8px;margin-bottom:7px;font-size:12.5px}
.fn-cat .b{flex:1;height:8px;background:#eef2ef;border-radius:5px;overflow:hidden}.fn-cat .b i{display:block;height:100%;background:#c0392b;opacity:.75}
.fn-acc{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:12px}
.fn-acc .card{padding:14px}.fn-acc b.bal{font-size:20px;display:block;margin:6px 0}
.fn-amt{text-align:right;white-space:nowrap;font-weight:600}
.fn-tag{display:inline-block;font-size:10.5px;padding:1px 7px;border-radius:9px;background:#eef2ef;color:#555;white-space:nowrap}
.fn-tag.inv{background:#eff0f0;color:#5f666d}.fn-tag.unp{background:#fdecea;color:#c0392b}
.fn-pl td{padding:6px 10px;border-bottom:1px solid #eef2ef}.fn-pl{width:100%;border-collapse:collapse;background:#fff}
.fn-pl tr.h td{font-weight:700;background:#f0f4f1;text-transform:uppercase;font-size:12px;letter-spacing:.4px}
.fn-pl tr.t td{font-weight:700;border-top:2px solid #333}
@media (max-width:1100px){.fn-kpi{grid-template-columns:repeat(2,1fr)}.fn-grid{grid-template-columns:1fr}}
`;
document.head.appendChild(css);

/* ---------- nav ---------- */
const anchor = $('#nav a[data-v="certs"]') || $('#nav a[data-v="clients"]');
anchor.insertAdjacentHTML('afterend', '<a data-v="finance">💰 <span>Finance</span></a>');
new MutationObserver(() => { if (X.view === 'finance') $$('#nav a').forEach(a => a.classList.toggle('on', a.dataset.v === 'finance')); }).observe($('#main'), { childList: true });

/* ---------- accounts ---------- */
function ensureAccounts() {
  const f = F(); let added = false;
  S().companies.forEach(c => {
    if (f.accounts.some(a => a.companyId === c.id)) return;
    f.accounts.push({ id: uid(), companyId: c.id, name: 'Cash in Hand', type: 'Cash', opening: 0, openingDate: today(), number: '', isDefault: true });
    if (c.bank && (c.bank.bank || c.bank.account) && !/^Bank Name$/i.test(c.bank.bank || '')) f.accounts.push({ id: uid(), companyId: c.id, name: c.bank.bank || 'Bank Account', type: 'Bank', opening: 0, openingDate: today(), number: c.bank.account || '' });
    added = true;
  });
  if (added) X.save(true);
}
const accOf = (id) => F().accounts.find(a => a.id === id);
const accsFor = (cid) => F().accounts.filter(a => a.companyId === cid && !a.closed);
function defaultAcc(cid, method) {
  const L = accsFor(cid); if (!L.length) return '';
  const m = String(method || '').toLowerCase();
  if (m) {
    const want = /cash/.test(m) ? 'Cash' : /jazz|easypaisa|wallet/.test(m) ? 'Mobile wallet' : 'Bank';
    const a = L.find(x => x.type === want); if (a) return a.id;
  }
  return (L.find(a => a.isDefault) || L[0]).id;
}
function accountSelect(cid, id, sel) {
  ensureAccounts();
  const L = accsFor(cid); if (!L.length) return '';
  return `<label class="f">Deposited to account<select class="i" id="${id}">${L.map(a => `<option value="${a.id}" ${a.id === sel ? 'selected' : ''}>${esc(a.name)}${a.number ? ' – ' + esc(a.number) : ''}</option>`).join('')}</select></label>`;
}

/* ---------- all transactions (manual + invoice payments) ---------- */
function allTx() {
  const out = F().txns.map(t => Object.assign({ src: 'manual' }, t));
  (S().invoices || []).forEach(v => (v.payments || []).forEach(p => out.push({
    id: 'p_' + p.id, src: 'invoice', invId: v.id, type: 'income', date: p.date, companyId: v.companyId, accountId: p.accountId || defaultAcc(v.companyId, p.method),
    amount: num(p.amount), category: 'Sales / Services', payee: v.client?.name || '', clientId: v.client?.clientId || '', ref: v.no + (p.no ? ' / ' + p.no : ''), note: [p.method, p.ref].filter(Boolean).join(' • '), status: 'paid'
  })));
  return out.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : (b.createdAt || 0) - (a.createdAt || 0)));
}
function accBalance(a, upto) {
  let b = num(a.opening);
  allTx().forEach(t => {
    if (t.status === 'unpaid' || (upto && t.date > upto)) return;
    if (t.type === 'income' && t.accountId === a.id) b += num(t.amount);
    if (t.type === 'expense' && t.accountId === a.id) b -= num(t.amount);
    if (t.type === 'transfer') { if (t.accountId === a.id) b -= num(t.amount); if (t.toAccountId === a.id) b += num(t.amount); }
  });
  return b;
}

/* ---------- filters (company group by currency) ---------- */
function scopes() {
  const byCur = {}; S().companies.forEach(c => { const k = curOfCo(c.id); (byCur[k] = byCur[k] || []).push(c.id); });
  const groups = Object.entries(byCur).sort((a, b) => b[1].length - a[1].length);
  return groups.map(([cur, ids]) => ({ v: 'cur:' + cur, label: `All ${cur} companies (${ids.length})`, ids, cur }))
    .concat(S().companies.map(c => ({ v: c.id, label: c.name, ids: [c.id], cur: curOfCo(c.id) })));
}
let st = { tab: 'dash', scope: '', period: 'month', from: '', to: '', q: '', type: '', acc: '', cat: '' };
const scopeObj = () => { const L = scopes(); return L.find(x => x.v === st.scope) || L[0]; };
function periodRange() {
  const d = new Date(), y = d.getFullYear(), m = d.getMonth(), iso = (x) => new Date(x.getTime() - x.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  switch (st.period) {
    case 'month': return [iso(new Date(y, m, 1)), iso(new Date(y, m + 1, 0))];
    case 'lastmonth': return [iso(new Date(y, m - 1, 1)), iso(new Date(y, m, 0))];
    case 'quarter': { const q = Math.floor(m / 3) * 3; return [iso(new Date(y, q, 1)), iso(new Date(y, q + 3, 0))]; }
    case 'year': return [y + '-01-01', y + '-12-31'];
    case 'lastyear': return [(y - 1) + '-01-01', (y - 1) + '-12-31'];
    case 'custom': return [st.from || '2000-01-01', st.to || '2999-12-31'];
    default: return ['2000-01-01', '2999-12-31'];
  }
}
const PERIODS = [['month', 'This month'], ['lastmonth', 'Last month'], ['quarter', 'This quarter'], ['year', 'This year'], ['lastyear', 'Last year'], ['all', 'All time'], ['custom', 'Custom…']];
function filterBar(extra) {
  const sc = scopeObj();
  return `<div class="fn-bar"><select class="i" id="fnScope" style="width:auto">${scopes().map(s => `<option value="${s.v}" ${s.v === sc.v ? 'selected' : ''}>${esc(s.label)}</option>`).join('')}</select>
  <select class="i" id="fnPer" style="width:auto">${PERIODS.map(([v, l]) => `<option value="${v}" ${st.period === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
  ${st.period === 'custom' ? `<input class="i" type="date" id="fnFrom" value="${st.from}" style="width:auto"><input class="i" type="date" id="fnTo" value="${st.to}" style="width:auto">` : ''}${extra || ''}</div>`;
}
function bindBar(redraw) {
  const on = (id, k) => { const e = $(id); if (e) e.onchange = () => { st[k] = e.value; redraw(); }; };
  on('#fnScope', 'scope'); on('#fnPer', 'period'); on('#fnFrom', 'from'); on('#fnTo', 'to');
}

/* =================================================================== MAIN VIEW */
const TABS = [['dash', '📊 Dashboard'], ['tx', '💳 Transactions'], ['acc', '🏦 Accounts'], ['recv', '📥 Receivables'], ['pay', '📤 Payables'], ['rep', '📑 Reports']];
function vFin(tab) {
  if (tab) st.tab = tab;
  ensureAccounts();
  $('#main').innerHTML = `<div class="top"><h1>💰 Finance</h1><button class="btn" onclick="FIN.tx('income')">➕ Income</button><button class="btn" onclick="FIN.tx('transfer')">🔁 Transfer</button><button class="btn pri" onclick="FIN.tx('expense')">➖ Add expense</button></div>
  <div class="wrap"><div class="fn-tabs">${TABS.map(([k, l]) => `<a data-t="${k}" class="${st.tab === k ? 'on' : ''}">${l}</a>`).join('')}</div><div id="fnBody"></div></div>`;
  $$('.fn-tabs a').forEach(a => a.onclick = () => { st.tab = a.dataset.t; $$('.fn-tabs a').forEach(x => x.classList.toggle('on', x === a)); body(); });
  body();
}
function body() { ({ dash, tx: txList, acc: accounts, recv, pay: payables, rep: reports })[st.tab](); }

/* ---------- dashboard ---------- */
function dash() {
  const sc = scopeObj(), [a, b] = periodRange(), ids = sc.ids, cur = sc.cur;
  const T = allTx().filter(t => ids.includes(t.companyId));
  const inP = T.filter(t => t.date >= a && t.date <= b && t.status !== 'unpaid');
  const inc = inP.filter(t => t.type === 'income').reduce((s, t) => s + num(t.amount), 0);
  const exp = inP.filter(t => t.type === 'expense').reduce((s, t) => s + num(t.amount), 0);
  const recvAmt = (S().invoices || []).filter(v => ids.includes(v.companyId)).reduce((s, v) => { const x = invInfo(v); return ['Draft', 'Cancelled'].includes(x.st) ? s : s + Math.max(0, x.bal); }, 0);
  const odAmt = (S().invoices || []).filter(v => ids.includes(v.companyId)).reduce((s, v) => { const x = invInfo(v); return x.st === 'Overdue' ? s + Math.max(0, x.bal) : s; }, 0);
  const payAmt = T.filter(t => t.type === 'expense' && t.status === 'unpaid').reduce((s, t) => s + num(t.amount), 0);
  const cash = F().accounts.filter(x => ids.includes(x.companyId) && !x.closed).reduce((s, x) => s + accBalance(x), 0);
  // 12 months
  const months = []; const d0 = new Date(); for (let i = 11; i >= 0; i--) { const d = new Date(d0.getFullYear(), d0.getMonth() - i, 1); months.push(d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0')); }
  const mI = months.map(m => T.filter(t => t.type === 'income' && t.status !== 'unpaid' && t.date.startsWith(m)).reduce((s, t) => s + num(t.amount), 0));
  const mE = months.map(m => T.filter(t => t.type === 'expense' && t.status !== 'unpaid' && t.date.startsWith(m)).reduce((s, t) => s + num(t.amount), 0));
  const max = Math.max(1, ...mI, ...mE);
  const W = 640, H = 220, bw = (W - 40) / 12;
  const short = (n) => n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? Math.round(n / 1e3) + 'k' : String(Math.round(n));
  const chart = `<svg viewBox="0 0 ${W} ${H + 30}" style="width:100%;height:auto">${[0, .25, .5, .75, 1].map(f => `<line x1="34" x2="${W}" y1="${10 + (H - 10) * (1 - f)}" y2="${10 + (H - 10) * (1 - f)}" stroke="#e8ece9"/><text x="30" y="${14 + (H - 10) * (1 - f)}" font-size="9" text-anchor="end" fill="#8a948e">${short(max * f)}</text>`).join('')}
    ${months.map((m, i) => { const x = 40 + i * bw, hi = (H - 10) * mI[i] / max, he = (H - 10) * mE[i] / max; return `<rect x="${x + bw * .12}" y="${H - hi}" width="${bw * .36}" height="${hi}" rx="2" fill="#1d6b3a"><title>${m} income ${mny(cur, mI[i])}</title></rect><rect x="${x + bw * .5}" y="${H - he}" width="${bw * .36}" height="${he}" rx="2" fill="#d9534f" opacity=".85"><title>${m} expenses ${mny(cur, mE[i])}</title></rect><text x="${x + bw / 2}" y="${H + 14}" font-size="9.5" text-anchor="middle" fill="#66736c">${new Date(m + '-01').toLocaleString('en', { month: 'short' })}</text>`; }).join('')}
    <rect x="40" y="${H + 20}" width="9" height="9" fill="#1d6b3a"/><text x="53" y="${H + 28}" font-size="10" fill="#444">Income</text><rect x="105" y="${H + 20}" width="9" height="9" fill="#d9534f"/><text x="118" y="${H + 28}" font-size="10" fill="#444">Expenses</text></svg>`;
  const cats = {}; inP.filter(t => t.type === 'expense').forEach(t => cats[t.category || 'Other'] = (cats[t.category || 'Other'] || 0) + num(t.amount));
  const CE = Object.entries(cats).sort((x, y) => y[1] - x[1]), cmax = Math.max(1, ...CE.map(x => x[1]));
  const recent = T.slice(0, 8);
  $('#fnBody').innerHTML = filterBar() + `
  <div class="fn-kpi">
    <div class="stat"><span>Income received</span><b class="fn-pos">${esc(mny(cur, inc))}</b><small>${fdate(a)} – ${fdate(b)}</small></div>
    <div class="stat"><span>Expenses paid</span><b class="fn-neg">${esc(mny(cur, exp))}</b><small>${CE.length} categories</small></div>
    <div class="stat"><span>Net profit</span><b class="${inc - exp >= 0 ? 'fn-pos' : 'fn-neg'}">${esc(mny(cur, inc - exp))}</b><small>${inc ? Math.round((inc - exp) / inc * 100) + '% margin' : '—'}</small></div>
    <div class="stat"><span>Receivables</span><b>${esc(mny(cur, recvAmt))}</b><small class="${odAmt ? 'fn-neg' : ''}">${odAmt ? esc(mny(cur, odAmt)) + ' overdue' : 'nothing overdue'}</small></div>
    <div class="stat"><span>Cash & bank</span><b>${esc(mny(cur, cash))}</b><small>${payAmt ? esc(mny(cur, payAmt)) + ' bills unpaid' : 'no unpaid bills'}</small></div>
  </div>
  <div class="fn-grid"><div class="card"><h3 style="margin-top:0">Income vs expenses — last 12 months</h3>${chart}</div>
    <div class="card"><h3 style="margin-top:0">Expenses by category</h3>${CE.length ? CE.map(([k, v]) => `<div class="fn-cat"><span style="width:130px">${esc(k)}</span><div class="b"><i style="width:${v / cmax * 100}%"></i></div><b style="min-width:90px;text-align:right">${esc(mny(cur, v))}</b></div>`).join('') : '<p class="muted">No expenses in this period.</p>'}</div></div>
  <div class="card" style="margin-top:14px"><h3 style="margin-top:0;display:flex;justify-content:space-between">Recent transactions <a href="#" onclick="FIN.go('tx');return false" style="font-size:13px;font-weight:400;color:var(--g)">View all →</a></h3>${txTable(recent, true)}</div>`;
  bindBar(dash);
}

/* ---------- transactions ---------- */
const TT = { income: ['Income', 'fn-pos', '+'], expense: ['Expense', 'fn-neg', '−'], transfer: ['Transfer', '', '⇄'] };
function txTable(L, compact) {
  if (!L.length) return '<div class="card empty" style="box-shadow:none">No transactions yet.</div>';
  return `<table class="list"><thead><tr><th>Date</th><th>Type</th>${compact ? '' : '<th>Company</th>'}<th>Category</th><th>Payee / Received from</th><th>Account</th><th>Reference</th><th style="text-align:right">Amount</th><th></th></tr></thead><tbody>${L.map(t => {
    const c = co(t.companyId), a = accOf(t.accountId), a2 = accOf(t.toAccountId), [lbl, cls, sg] = TT[t.type];
    return `<tr><td>${fdate(t.date)}</td><td><span class="${cls}" style="font-weight:600">${lbl}</span> ${t.src === 'invoice' ? '<span class="fn-tag inv">Invoice</span>' : ''}${t.status === 'unpaid' ? '<span class="fn-tag unp">Unpaid</span>' : ''}</td>
      ${compact ? '' : `<td style="color:${c.color};font-weight:600;font-size:12.5px">${esc(c.name)}</td>`}<td>${esc(t.type === 'transfer' ? '—' : t.category || '')}</td>
      <td>${esc(t.payee || '')}${t.jobId ? `<div style="font-size:11px;color:var(--mut)">🛠 ${esc((S().jobs.find(j => j.id === t.jobId) || {}).no || '')}</div>` : ''}</td>
      <td style="font-size:12.5px">${esc(a ? a.name : '—')}${t.type === 'transfer' ? ' → ' + esc(a2 ? a2.name : '—') : ''}</td><td style="font-size:12.5px">${esc(t.ref || '')}${t.note ? `<div style="font-size:11px;color:var(--mut)">${esc(t.note)}</div>` : ''}</td>
      <td class="fn-amt ${cls}">${sg} ${esc(mny(curOfCo(t.companyId), t.amount))}</td>
      <td style="white-space:nowrap">${t.src === 'invoice' ? `<button class="btn sm" onclick="INV.edit('${t.invId}')">Open</button>` : `<button class="btn sm" onclick="FIN.tx('${t.type}','${t.id}')">✏️</button>`}</td></tr>`;
  }).join('')}</tbody></table>`;
}
function txList() {
  const sc = scopeObj(), [a, b] = periodRange(), f = st.q.toLowerCase();
  const cats = F().cats.exp.concat(F().cats.inc);
  const L = allTx().filter(t => sc.ids.includes(t.companyId) && t.date >= a && t.date <= b && (!st.type || t.type === st.type || (st.type === 'unpaid' && t.status === 'unpaid'))
    && (!st.acc || t.accountId === st.acc || t.toAccountId === st.acc) && (!st.cat || t.category === st.cat) && (!f || [t.payee, t.ref, t.note, t.category].join(' ').toLowerCase().includes(f)));
  const inc = L.filter(t => t.type === 'income' && t.status !== 'unpaid').reduce((s, t) => s + num(t.amount), 0), exp = L.filter(t => t.type === 'expense' && t.status !== 'unpaid').reduce((s, t) => s + num(t.amount), 0);
  const accs = F().accounts.filter(x => sc.ids.includes(x.companyId));
  $('#fnBody').innerHTML = filterBar(`<select class="i" id="fnType" style="width:auto"><option value="">All types</option><option value="income">Income</option><option value="expense">Expenses</option><option value="transfer">Transfers</option><option value="unpaid">Unpaid bills</option></select>
    <select class="i" id="fnAcc" style="width:auto"><option value="">All accounts</option>${accs.map(x => `<option value="${x.id}">${esc(x.name)} (${esc(co(x.companyId).initials || '')})</option>`).join('')}</select>
    <select class="i" id="fnCat" style="width:auto"><option value="">All categories</option>${cats.map(c => `<option>${esc(c)}</option>`).join('')}</select>
    <input class="i" id="fnQ" placeholder="🔍 Search payee, reference…" style="flex:1;min-width:160px" value="${esc(st.q)}"><button class="btn" onclick="FIN.exportTx()">⬇ Excel</button>`)
    + `<p class="muted" style="margin:0 0 10px">${L.length} transactions • Income <b class="fn-pos">${esc(mny(sc.cur, inc))}</b> • Expenses <b class="fn-neg">${esc(mny(sc.cur, exp))}</b> • Net <b>${esc(mny(sc.cur, inc - exp))}</b></p>` + txTable(L);
  $('#fnType').value = st.type; $('#fnAcc').value = st.acc; $('#fnCat').value = st.cat;
  bindBar(txList);
  ['#fnType:type', '#fnAcc:acc', '#fnCat:cat'].forEach(x => { const [id, k] = x.split(':'); $(id).onchange = () => { st[k] = $(id).value; txList(); }; });
  $('#fnQ').oninput = () => { st.q = $('#fnQ').value; clearTimeout(window.__fq); window.__fq = setTimeout(() => { txList(); const e = $('#fnQ'); e.focus(); e.setSelectionRange(e.value.length, e.value.length); }, 350); };
}

/* ---------- add / edit transaction ---------- */
function txForm(type, id) {
  ensureAccounts();
  const old = id && F().txns.find(t => t.id === id);
  const sc = scopeObj();
  const t = old ? clone(old) : { id: uid(), type, date: today(), companyId: sc.ids[0], accountId: '', toAccountId: '', amount: '', category: type === 'income' ? 'Other Income' : '', payee: '', ref: '', note: '', jobId: '', status: 'paid', dueDate: '' };
  type = t.type;
  const draw = () => {
    const cats = type === 'income' ? F().cats.inc : F().cats.exp, A = accsFor(t.companyId);
    if (!A.some(a => a.id === t.accountId)) t.accountId = (A.find(a => a.isDefault) || A[0] || {}).id || '';
    const jobs = (S().jobs || []).filter(j => j.companyId === t.companyId && (j.status !== 'Cancelled'));
    const payees = [...new Set([...S().team.map(m => m.name), ...S().clients.map(c => c.name), ...F().txns.map(x => x.payee).filter(Boolean)])];
    openModal(`<h2>${old ? 'Edit' : 'Add'} ${type === 'income' ? 'income' : type === 'transfer' ? 'transfer between accounts' : 'expense'}</h2><p class="s">${type === 'expense' ? 'Record a bill or money spent — link it to a job to track job profit.' : type === 'income' ? 'Invoice payments are added automatically — use this for other income.' : 'Move money between cash and bank accounts of the same company.'}</p>
    <div class="grid g2">
      <label class="f">Company<select class="i" id="txCo">${S().companies.map(c => `<option value="${c.id}" ${c.id === t.companyId ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
      <label class="f">Date<input class="i" type="date" id="txDate" value="${t.date}"></label>
      <label class="f">Amount (${esc(curOfCo(t.companyId))})<input class="i" type="number" id="txAmt" value="${esc(t.amount)}" style="font-size:18px;font-weight:700" placeholder="0"></label>
      ${type === 'transfer' ? '<span></span>' : `<label class="f">Category<input class="i" id="txCat" list="txCats" value="${esc(t.category)}" placeholder="Pick or type"><datalist id="txCats">${cats.map(c => `<option value="${esc(c)}">`).join('')}</datalist></label>`}
      <label class="f">${type === 'transfer' ? 'From account' : type === 'income' ? 'Received in account' : 'Paid from account'}<select class="i" id="txAcc">${A.map(a => `<option value="${a.id}" ${a.id === t.accountId ? 'selected' : ''}>${esc(a.name)}</option>`).join('') || '<option value="">— add an account first —</option>'}</select></label>
      ${type === 'transfer' ? `<label class="f">To account<select class="i" id="txTo">${A.filter(a => a.id !== t.accountId).map(a => `<option value="${a.id}" ${a.id === t.toAccountId ? 'selected' : ''}>${esc(a.name)}</option>`).join('')}</select></label>`
        : `<label class="f">${type === 'income' ? 'Received from' : 'Paid to (supplier / staff)'}<input class="i" id="txPayee" list="txPayees" value="${esc(t.payee)}"><datalist id="txPayees">${payees.map(p => `<option value="${esc(p)}">`).join('')}</datalist></label>`}
      <label class="f">Reference / bill / cheque #<input class="i" id="txRef" value="${esc(t.ref)}"></label>
      ${type === 'transfer' ? '<span></span>' : `<label class="f">Job / project (optional)<select class="i" id="txJob"><option value="">— None —</option>${jobs.map(j => `<option value="${j.id}" ${j.id === t.jobId ? 'selected' : ''}>${esc(j.no)} – ${esc(j.title || '')}</option>`).join('')}</select></label>`}
      <label class="f" style="grid-column:span 2">Note<input class="i" id="txNote" value="${esc(t.note)}"></label>
      ${type === 'expense' ? `<label class="f">Status<select class="i" id="txSt"><option value="paid" ${t.status !== 'unpaid' ? 'selected' : ''}>Paid</option><option value="unpaid" ${t.status === 'unpaid' ? 'selected' : ''}>Unpaid bill (payable)</option></select></label><label class="f">Due date (if unpaid)<input class="i" type="date" id="txDue" value="${esc(t.dueDate || '')}"></label>` : ''}
    </div>
    <div style="display:flex;gap:10px;justify-content:space-between;margin-top:16px">${old ? `<button class="btn danger" onclick="FIN.delTx('${t.id}')">🗑 Delete</button>` : '<span></span>'}<div style="display:flex;gap:10px"><button class="btn ghost" onclick="QP.closeModal()">Cancel</button>${old ? '' : '<button class="btn" id="txMore">Save & add another</button>'}<button class="btn pri" id="txOk">Save</button></div></div>`);
    const grab = () => { t.companyId = $('#txCo').value; t.date = $('#txDate').value || today(); t.amount = $('#txAmt').value; t.accountId = $('#txAcc').value; if ($('#txTo')) t.toAccountId = $('#txTo').value; if ($('#txCat')) t.category = $('#txCat').value.trim(); if ($('#txPayee')) t.payee = $('#txPayee').value.trim(); t.ref = $('#txRef').value.trim(); t.note = $('#txNote').value.trim(); if ($('#txJob')) t.jobId = $('#txJob').value; if ($('#txSt')) { t.status = $('#txSt').value; t.dueDate = $('#txDue').value; } };
    $('#txCo').onchange = () => { grab(); t.accountId = ''; t.toAccountId = ''; t.jobId = ''; draw(); };
    $('#txAcc').onchange = () => { if (type === 'transfer') { grab(); draw(); } };
    const save = (more) => {
      grab();
      if (num(t.amount) <= 0) return alert('Enter the amount.');
      if (!t.accountId) return alert('Add an account for this company first (Finance → Accounts).');
      if (type === 'transfer' && (!t.toAccountId || t.toAccountId === t.accountId)) return alert('Choose a different "to" account.');
      if (type !== 'transfer' && !t.category) t.category = type === 'income' ? 'Other Income' : 'Other';
      t.amount = num(t.amount); t.updatedAt = Date.now(); if (!old) t.createdAt = Date.now();
      if (t.category && type !== 'transfer') { const L = type === 'income' ? F().cats.inc : F().cats.exp; if (!L.includes(t.category)) L.push(t.category); }
      const i = F().txns.findIndex(x => x.id === t.id); if (i >= 0) F().txns[i] = t; else F().txns.push(t);
      X.save(true); toast('Saved');
      if (more) { txForm(type); } else { closeModal(); if (X.view === 'finance') body(); }
    };
    $('#txOk').onclick = () => save(false); if ($('#txMore')) $('#txMore').onclick = () => save(true);
    setTimeout(() => { const e = $('#txAmt'); if (e && !old) e.focus(); }, 50);
  };
  draw();
}
function delTx(id) { if (!confirm('Delete this transaction?')) return; F().txns = F().txns.filter(t => t.id !== id); X.save(true); closeModal(); body(); toast('Deleted'); }

/* ---------- accounts ---------- */
function accounts() {
  const sc = scopeObj();
  const L = F().accounts.filter(a => sc.ids.includes(a.companyId));
  const tot = L.filter(a => !a.closed).reduce((s, a) => s + accBalance(a), 0);
  $('#fnBody').innerHTML = `<div class="fn-bar"><select class="i" id="fnScope" style="width:auto">${scopes().map(s => `<option value="${s.v}" ${s.v === sc.v ? 'selected' : ''}>${esc(s.label)}</option>`).join('')}</select><span class="muted">Total cash & bank: <b style="color:var(--ink)">${esc(mny(sc.cur, tot))}</b></span><span style="flex:1"></span><button class="btn pri" onclick="FIN.acc()">➕ Add account</button></div>
  <div class="fn-acc">${L.map(a => { const c = co(a.companyId), b = accBalance(a); return `<div class="card" style="border-top:3px solid ${c.color};${a.closed ? 'opacity:.55' : ''}">
    <div style="display:flex;justify-content:space-between;align-items:center"><span class="fn-tag">${a.type === 'Cash' ? '💵' : a.type === 'Mobile wallet' ? '📱' : '🏦'} ${esc(a.type)}</span>${a.isDefault ? '<span class="fn-tag">Default</span>' : ''}</div>
    <div style="font-weight:700;margin-top:8px">${esc(a.name)}</div><div style="font-size:12px;color:var(--mut)">${esc(c.name)}${a.number ? ' • ' + esc(a.number) : ''}</div>
    <b class="bal ${b < 0 ? 'fn-neg' : ''}">${esc(mny(curOfCo(a.companyId), b))}</b>
    <div style="display:flex;gap:6px"><button class="btn sm" onclick="FIN.stmt('${a.id}')">📄 Statement</button><button class="btn sm" onclick="FIN.acc('${a.id}')">✏️ Edit</button></div></div>`; }).join('') || '<p class="muted">No accounts yet.</p>'}</div>`;
  $('#fnScope').onchange = () => { st.scope = $('#fnScope').value; accounts(); };
}
function accForm(id) {
  const old = id && accOf(id), sc = scopeObj();
  const a = old ? clone(old) : { id: uid(), companyId: sc.ids[0], name: '', type: 'Bank', opening: 0, openingDate: today(), number: '', isDefault: false };
  openModal(`<h2>${old ? 'Edit account' : 'Add account'}</h2><p class="s">Cash in hand, bank accounts and mobile wallets — balances update from transactions and invoice payments.</p>
  <div class="grid g2"><label class="f">Company<select class="i" id="acCo">${S().companies.map(c => `<option value="${c.id}" ${c.id === a.companyId ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
  <label class="f">Type<select class="i" id="acTy">${['Cash', 'Bank', 'Mobile wallet', 'Card'].map(x => `<option ${x === a.type ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
  <label class="f">Account name<input class="i" id="acNm" value="${esc(a.name)}" placeholder="e.g. Meezan Bank – Current"></label><label class="f">Account # / IBAN<input class="i" id="acNo" value="${esc(a.number)}"></label>
  <label class="f">Opening balance<input class="i" type="number" id="acOp" value="${esc(a.opening)}"></label><label class="f">Opening date<input class="i" type="date" id="acOd" value="${esc(a.openingDate)}"></label></div>
  <div style="display:flex;gap:16px;margin-top:10px"><label style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="acDf" ${a.isDefault ? 'checked' : ''}> Default account for this company</label><label style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="acCl" ${a.closed ? 'checked' : ''}> Account closed</label></div>
  <div style="display:flex;gap:10px;justify-content:space-between;margin-top:16px">${old ? `<button class="btn danger" id="acDel">🗑 Delete</button>` : '<span></span>'}<div style="display:flex;gap:10px"><button class="btn ghost" onclick="QP.closeModal()">Cancel</button><button class="btn pri" id="acOk">Save account</button></div></div>`);
  $('#acOk').onclick = () => {
    const nm = $('#acNm').value.trim(); if (!nm) return alert('Enter the account name.');
    Object.assign(a, { companyId: $('#acCo').value, type: $('#acTy').value, name: nm, number: $('#acNo').value.trim(), opening: num($('#acOp').value), openingDate: $('#acOd').value, isDefault: $('#acDf').checked, closed: $('#acCl').checked });
    if (a.isDefault) F().accounts.forEach(x => { if (x.companyId === a.companyId && x.id !== a.id) x.isDefault = false; });
    const i = F().accounts.findIndex(x => x.id === a.id); if (i >= 0) F().accounts[i] = a; else F().accounts.push(a);
    X.save(true); closeModal(); toast('Account saved'); body();
  };
  if ($('#acDel')) $('#acDel').onclick = () => {
    const used = allTx().some(t => t.accountId === a.id || t.toAccountId === a.id);
    if (used) return alert('This account has transactions. Tick "Account closed" instead of deleting it.');
    if (!confirm('Delete account?')) return; F().accounts = F().accounts.filter(x => x.id !== a.id); X.save(true); closeModal(); body();
  };
}
function statement(id) {
  const a = accOf(id), cur = curOfCo(a.companyId);
  const L = allTx().filter(t => t.status !== 'unpaid' && (t.accountId === id || t.toAccountId === id)).sort((x, y) => (x.date > y.date ? 1 : -1));
  let bal = num(a.opening);
  const rows = L.map(t => { const inn = (t.type === 'income' && t.accountId === id) || (t.type === 'transfer' && t.toAccountId === id); const amt = num(t.amount); bal += inn ? amt : -amt; return { t, inn, amt, bal }; });
  openModal(`<h2>${esc(a.name)} — statement</h2><p class="s">${esc(co(a.companyId).name)} • Opening ${esc(mny(cur, a.opening))} on ${fdate(a.openingDate)} • Current <b>${esc(mny(cur, bal))}</b></p>
  <div style="max-height:60vh;overflow:auto"><table class="list"><thead><tr><th>Date</th><th>Details</th><th style="text-align:right">In</th><th style="text-align:right">Out</th><th style="text-align:right">Balance</th></tr></thead><tbody>
  ${rows.slice().reverse().map(r => `<tr><td>${fdate(r.t.date)}</td><td>${esc(r.t.type === 'transfer' ? 'Transfer ' + (r.inn ? 'from ' + ((accOf(r.t.accountId) || {}).name || '') : 'to ' + ((accOf(r.t.toAccountId) || {}).name || '')) : (r.t.category || '') + (r.t.payee ? ' – ' + r.t.payee : ''))}<div style="font-size:11px;color:var(--mut)">${esc(r.t.ref || '')}</div></td><td class="fn-amt fn-pos">${r.inn ? fm(r.amt) : ''}</td><td class="fn-amt fn-neg">${r.inn ? '' : fm(r.amt)}</td><td class="fn-amt">${fm(r.bal)}</td></tr>`).join('') || '<tr><td colspan="5" class="muted">No transactions yet.</td></tr>'}</tbody></table></div>
  <div style="text-align:right;margin-top:12px"><button class="btn ghost" onclick="QP.closeModal()">Close</button></div>`);
}

/* ---------- receivables ---------- */
function recv() {
  const sc = scopeObj();
  const V = (S().invoices || []).filter(v => sc.ids.includes(v.companyId)).map(v => ({ v, x: invInfo(v) })).filter(o => !['Draft', 'Cancelled', 'Paid'].includes(o.x.st) && o.x.bal > 0);
  const B = [['Not yet due', o => o.x.days <= 0], ['1–30 days', o => o.x.days >= 1 && o.x.days <= 30], ['31–60 days', o => o.x.days > 30 && o.x.days <= 60], ['61–90 days', o => o.x.days > 60 && o.x.days <= 90], ['90+ days', o => o.x.days > 90]];
  const sum = (L) => L.reduce((s, o) => s + o.x.bal, 0);
  const by = {}; V.forEach(o => { const k = o.v.client?.name || '—'; (by[k] = by[k] || []).push(o); });
  $('#fnBody').innerHTML = `<div class="fn-bar"><select class="i" id="fnScope" style="width:auto">${scopes().map(s => `<option value="${s.v}" ${s.v === sc.v ? 'selected' : ''}>${esc(s.label)}</option>`).join('')}</select><span class="muted">Money clients owe you — from unpaid and part-paid invoices.</span></div>
  <div class="fn-kpi">${B.map(([l, f]) => `<div class="stat"><span>${l}</span><b class="${l !== 'Not yet due' && sum(V.filter(f)) ? 'fn-neg' : ''}">${esc(mny(sc.cur, sum(V.filter(f))))}</b><small>${V.filter(f).length} invoice(s)</small></div>`).join('')}</div>
  ${V.length ? `<table class="list"><thead><tr><th>Client</th>${B.map(b => `<th style="text-align:right">${b[0]}</th>`).join('')}<th style="text-align:right">Total due</th><th></th></tr></thead><tbody>${Object.entries(by).sort((a, b) => sum(b[1]) - sum(a[1])).map(([cl, L]) => `<tr><td><b>${esc(cl)}</b><div style="font-size:11.5px;color:var(--mut)">${L.map(o => `<a href="#" onclick="INV.edit('${o.v.id}');return false" style="color:var(--g)">${esc(o.v.no)}</a>`).join(', ')}</div></td>${B.map(([, f]) => `<td class="fn-amt">${sum(L.filter(f)) ? fm(sum(L.filter(f))) : '—'}</td>`).join('')}<td class="fn-amt">${esc(mny(sc.cur, sum(L)))}</td><td>${L[0].v.client?.phone ? `<button class="btn sm" onclick="INV.out && INV.out('remind','${L.sort((a, b) => b.x.days - a.x.days)[0].v.id}')">🔔 Remind</button>` : ''}</td></tr>`).join('')}</tbody></table>` : '<div class="card empty">🎉 No money outstanding.</div>'}`;
  $('#fnScope').onchange = () => { st.scope = $('#fnScope').value; recv(); };
}

/* ---------- payables ---------- */
function payables() {
  const sc = scopeObj();
  const L = F().txns.filter(t => t.type === 'expense' && t.status === 'unpaid' && sc.ids.includes(t.companyId)).sort((a, b) => String(a.dueDate || '9').localeCompare(String(b.dueDate || '9')));
  const tot = L.reduce((s, t) => s + num(t.amount), 0), od = L.filter(t => t.dueDate && t.dueDate < today()).reduce((s, t) => s + num(t.amount), 0);
  $('#fnBody').innerHTML = `<div class="fn-bar"><select class="i" id="fnScope" style="width:auto">${scopes().map(s => `<option value="${s.v}" ${s.v === sc.v ? 'selected' : ''}>${esc(s.label)}</option>`).join('')}</select><span class="muted">Bills you still have to pay. Total <b style="color:var(--ink)">${esc(mny(sc.cur, tot))}</b>${od ? ` • <b class="fn-neg">${esc(mny(sc.cur, od))} overdue</b>` : ''}</span><span style="flex:1"></span><button class="btn pri" onclick="FIN.bill()">➕ Add unpaid bill</button></div>
  ${L.length ? `<table class="list"><thead><tr><th>Due date</th><th>Supplier / payee</th><th>Category</th><th>Company</th><th>Bill #</th><th style="text-align:right">Amount</th><th></th></tr></thead><tbody>${L.map(t => `<tr><td class="${t.dueDate && t.dueDate < today() ? 'fn-neg' : ''}" style="font-weight:600">${t.dueDate ? fdate(t.dueDate) : '—'}</td><td>${esc(t.payee || '—')}</td><td>${esc(t.category || '')}</td><td style="color:${co(t.companyId).color};font-weight:600;font-size:12.5px">${esc(co(t.companyId).name)}</td><td>${esc(t.ref || '')}</td><td class="fn-amt">${esc(mny(curOfCo(t.companyId), t.amount))}</td>
    <td style="white-space:nowrap"><button class="btn sm pri" onclick="FIN.markPaid('${t.id}')">✓ Mark paid</button> <button class="btn sm" onclick="FIN.tx('expense','${t.id}')">✏️</button></td></tr>`).join('')}</tbody></table>` : '<div class="card empty">No unpaid bills. Record a supplier bill as "Unpaid" to track it here.</div>'}`;
  $('#fnScope').onchange = () => { st.scope = $('#fnScope').value; payables(); };
}
function markPaid(id) {
  const t = F().txns.find(x => x.id === id); if (!t) return;
  const A = accsFor(t.companyId);
  openModal(`<h2>Mark bill as paid</h2><p class="s">${esc(t.payee || '')} • ${esc(mny(curOfCo(t.companyId), t.amount))}</p>
  <div class="grid g2"><label class="f">Paid on<input class="i" type="date" id="mpD" value="${today()}"></label><label class="f">Paid from account<select class="i" id="mpA">${A.map(a => `<option value="${a.id}" ${a.id === t.accountId ? 'selected' : ''}>${esc(a.name)}</option>`).join('')}</select></label></div>
  <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:16px"><button class="btn ghost" onclick="QP.closeModal()">Cancel</button><button class="btn pri" id="mpOk">✓ Mark paid</button></div>`);
  $('#mpOk').onclick = () => { t.status = 'paid'; t.date = $('#mpD').value || today(); t.accountId = $('#mpA').value; t.updatedAt = Date.now(); X.save(true); closeModal(); toast('Bill marked as paid'); body(); };
}

/* ---------- reports ---------- */
function plData() {
  const sc = scopeObj(), [a, b] = periodRange();
  const L = allTx().filter(t => sc.ids.includes(t.companyId) && t.date >= a && t.date <= b && t.status !== 'unpaid' && t.type !== 'transfer');
  const group = (type) => { const m = {}; L.filter(t => t.type === type).forEach(t => m[t.category || 'Other'] = (m[t.category || 'Other'] || 0) + num(t.amount)); return Object.entries(m).sort((x, y) => y[1] - x[1]); };
  const I = group('income'), E = group('expense'), ti = I.reduce((s, x) => s + x[1], 0), te = E.reduce((s, x) => s + x[1], 0);
  const per = sc.ids.map(id => { const Li = L.filter(t => t.companyId === id); const i = Li.filter(t => t.type === 'income').reduce((s, t) => s + num(t.amount), 0), e = Li.filter(t => t.type === 'expense').reduce((s, t) => s + num(t.amount), 0); return { id, i, e }; });
  return { sc, a, b, I, E, ti, te, per };
}
function jobCosting() {
  const sc = scopeObj();
  return (S().jobs || []).filter(j => sc.ids.includes(j.companyId)).map(j => {
    const costs = F().txns.filter(t => t.jobId === j.id && t.type === 'expense').reduce((s, t) => s + num(t.amount), 0);
    const other = F().txns.filter(t => t.jobId === j.id && t.type === 'income').reduce((s, t) => s + num(t.amount), 0);
    const val = num(j.budget) + other;
    return { j, val, costs, profit: val - costs };
  }).filter(r => r.val || r.costs).sort((a, b) => b.j.createdAt - a.j.createdAt);
}
function reports() {
  const d = plData(), cur = d.sc.cur, JC = jobCosting();
  const row = (k, v, cls) => `<tr><td style="padding-left:22px">${esc(k)}</td><td class="fn-amt ${cls || ''}">${esc(fm(v))}</td></tr>`;
  $('#fnBody').innerHTML = filterBar(`<span style="flex:1"></span><button class="btn" onclick="FIN.plPdf()">📄 P&L PDF</button><button class="btn" onclick="FIN.plXls()">⬇ P&L Excel</button>`) + `
  <div class="fn-grid"><div class="card"><h3 style="margin-top:0">Profit & Loss statement</h3><p class="muted" style="margin-top:-6px">${esc(d.sc.label)} • ${fdate(d.a)} – ${fdate(d.b)} • amounts in ${esc(cur)}</p>
    <table class="fn-pl"><tr class="h"><td>Income</td><td></td></tr>${d.I.map(([k, v]) => row(k, v)).join('') || '<tr><td style="padding-left:22px" class="muted">—</td><td></td></tr>'}<tr class="t"><td>Total income</td><td class="fn-amt fn-pos">${esc(fm(d.ti))}</td></tr>
    <tr><td colspan="2" style="border:0;height:10px"></td></tr><tr class="h"><td>Expenses</td><td></td></tr>${d.E.map(([k, v]) => row(k, v)).join('') || '<tr><td style="padding-left:22px" class="muted">—</td><td></td></tr>'}<tr class="t"><td>Total expenses</td><td class="fn-amt fn-neg">${esc(fm(d.te))}</td></tr>
    <tr><td colspan="2" style="border:0;height:10px"></td></tr><tr class="t" style="font-size:16px"><td>${d.ti - d.te >= 0 ? 'NET PROFIT' : 'NET LOSS'}</td><td class="fn-amt ${d.ti - d.te >= 0 ? 'fn-pos' : 'fn-neg'}">${esc(mny(cur, d.ti - d.te))}</td></tr></table>
    <p class="hint">Cash basis: income = payments actually received (invoice payments + other income); expenses = bills paid. Unpaid bills and unpaid invoices are not included.</p></div>
  <div class="card"><h3 style="margin-top:0">By company</h3><table class="list"><thead><tr><th>Company</th><th style="text-align:right">Income</th><th style="text-align:right">Expenses</th><th style="text-align:right">Profit</th></tr></thead><tbody>${d.per.map(p => `<tr><td style="color:${co(p.id).color};font-weight:600">${esc(co(p.id).name)}</td><td class="fn-amt">${fm(p.i)}</td><td class="fn-amt">${fm(p.e)}</td><td class="fn-amt ${p.i - p.e >= 0 ? 'fn-pos' : 'fn-neg'}">${fm(p.i - p.e)}</td></tr>`).join('')}</tbody></table></div></div>
  <div class="card" style="margin-top:14px"><h3 style="margin-top:0">🛠 Job costing <small class="muted" style="font-weight:400;font-size:12px">— job value vs expenses linked to the job (all dates)</small></h3>
  ${JC.length ? `<table class="list"><thead><tr><th>Job #</th><th>Title</th><th>Client</th><th>Status</th><th style="text-align:right">Job value</th><th style="text-align:right">Costs</th><th style="text-align:right">Profit</th><th style="text-align:right">Margin</th></tr></thead><tbody>${JC.map(r => `<tr><td><a href="#" onclick="JOB.edit('${r.j.id}');return false" style="color:var(--g);font-weight:600">${esc(r.j.no)}</a></td><td>${esc(r.j.title || '')}</td><td>${esc(r.j.client?.name || '')}</td><td><span class="pill">${esc(r.j.status)}</span></td><td class="fn-amt">${fm(r.val)}</td><td class="fn-amt fn-neg">${fm(r.costs)}</td><td class="fn-amt ${r.profit >= 0 ? 'fn-pos' : 'fn-neg'}">${fm(r.profit)}</td><td class="fn-amt">${r.val ? Math.round(r.profit / r.val * 100) + '%' : '—'}</td></tr>`).join('')}</tbody></table>` : '<p class="muted">Link expenses to a job (in the expense form) to see each job\'s profit here.</p>'}</div>`;
  bindBar(reports);
}
async function plXls() {
  const d = plData(), wb = new ExcelJS.Workbook(), ws = wb.addWorksheet('Profit & Loss');
  ws.columns = [{ width: 42 }, { width: 18 }];
  ws.addRow(['Profit & Loss Statement']).font = { bold: true, size: 15 };
  ws.addRow([d.sc.label + ' • ' + fdate(d.a) + ' – ' + fdate(d.b) + ' • ' + d.sc.cur]); ws.addRow([]);
  const nf = dec() ? '#,##0.00' : '#,##0';
  const H = (t) => { const r = ws.addRow([t]); r.font = { bold: true }; r.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF0F4F1' } }; };
  H('INCOME'); const i0 = ws.rowCount + 1; d.I.forEach(([k, v]) => { const r = ws.addRow(['   ' + k, v]); r.getCell(2).numFmt = nf; });
  const ti = ws.addRow(['Total income', { formula: d.I.length ? `SUM(B${i0}:B${ws.rowCount})` : '0', result: d.ti }]); ti.font = { bold: true }; ti.getCell(2).numFmt = nf; ws.addRow([]);
  H('EXPENSES'); const e0 = ws.rowCount + 1; d.E.forEach(([k, v]) => { const r = ws.addRow(['   ' + k, v]); r.getCell(2).numFmt = nf; });
  const te = ws.addRow(['Total expenses', { formula: d.E.length ? `SUM(B${e0}:B${ws.rowCount})` : '0', result: d.te }]); te.font = { bold: true }; te.getCell(2).numFmt = nf; ws.addRow([]);
  const np = ws.addRow(['NET PROFIT', { formula: `B${ti.number}-B${te.number}`, result: d.ti - d.te }]); np.font = { bold: true, size: 13 }; np.getCell(2).numFmt = nf;
  ws.addRow([]); ws.addRow(['By company']).font = { bold: true };
  ws.addRow(['Company', 'Income', 'Expenses', 'Profit']).font = { bold: true }; ws.getColumn(3).width = 16; ws.getColumn(4).width = 16;
  d.per.forEach(p => { const r = ws.addRow([co(p.id).name, p.i, p.e, p.i - p.e]); [2, 3, 4].forEach(i => r.getCell(i).numFmt = nf); });
  download(new Blob([await wb.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), `Profit and Loss ${d.a} to ${d.b}.xlsx`);
}
function plPdf() {
  const d = plData(), c = co(d.sc.ids[0]), multi = d.sc.ids.length > 1;
  const { jsPDF } = window.jspdf; const doc = new jsPDF({ unit: 'mm', format: 'a4' }), M = 16, W = 210, col = X.hex2rgb(multi ? '#1d6b3a' : c.color);
  doc.setFillColor(...col); doc.rect(0, 0, W, 24, 'F');
  doc.setTextColor(255); doc.setFont('helvetica', 'bold'); doc.setFontSize(15); doc.text(multi ? d.sc.label.replace(/\s*\(\d+\)$/, '') : c.name, M, 11);
  doc.setFontSize(10); doc.setFont('helvetica', 'normal'); doc.text('Profit & Loss Statement  |  ' + fdate(d.a) + ' - ' + fdate(d.b) + '  |  ' + d.sc.cur, M, 18);
  const body = [[{ content: 'INCOME', colSpan: 2, styles: { fontStyle: 'bold', fillColor: [240, 244, 241] } }], ...d.I.map(([k, v]) => ['    ' + k, fm(v)]), [{ content: 'Total income', styles: { fontStyle: 'bold' } }, { content: fm(d.ti), styles: { fontStyle: 'bold' } }],
    [{ content: 'EXPENSES', colSpan: 2, styles: { fontStyle: 'bold', fillColor: [240, 244, 241] } }], ...d.E.map(([k, v]) => ['    ' + k, fm(v)]), [{ content: 'Total expenses', styles: { fontStyle: 'bold' } }, { content: fm(d.te), styles: { fontStyle: 'bold' } }],
    [{ content: d.ti - d.te >= 0 ? 'NET PROFIT' : 'NET LOSS', styles: { fontStyle: 'bold', fillColor: col, textColor: 255 } }, { content: d.sc.cur + ' ' + fm(d.ti - d.te), styles: { fontStyle: 'bold', fillColor: col, textColor: 255 } }]];
  doc.autoTable({ startY: 32, margin: { left: M, right: M }, body, theme: 'plain', styles: { fontSize: 10, cellPadding: 2.2 }, columnStyles: { 1: { halign: 'right', cellWidth: 50 } }, didDrawCell: (x) => { doc.setDrawColor(230); doc.line(x.cell.x, x.cell.y + x.cell.height, x.cell.x + x.cell.width, x.cell.y + x.cell.height); } });
  if (multi) doc.autoTable({ startY: doc.lastAutoTable.finalY + 10, margin: { left: M, right: M }, head: [['Company', 'Income', 'Expenses', 'Profit']], body: d.per.map(p => [co(p.id).name, fm(p.i), fm(p.e), fm(p.i - p.e)]), theme: 'grid', headStyles: { fillColor: col }, styles: { fontSize: 9.5 }, columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' }, 3: { halign: 'right' } } });
  doc.setFontSize(8); doc.setTextColor(140); doc.text('Cash basis. Generated ' + fdate(today()), M, 288);
  doc.save(`Profit and Loss ${d.a} to ${d.b}.pdf`);
}
async function exportTx() {
  const sc = scopeObj(), [a, b] = periodRange();
  const L = allTx().filter(t => sc.ids.includes(t.companyId) && t.date >= a && t.date <= b);
  const wb = new ExcelJS.Workbook(), ws = wb.addWorksheet('Transactions');
  ws.columns = [{ header: 'Date', key: 'd', width: 12 }, { header: 'Type', key: 't', width: 10 }, { header: 'Status', key: 's', width: 9 }, { header: 'Company', key: 'c', width: 28 }, { header: 'Category', key: 'k', width: 20 }, { header: 'Payee / From', key: 'p', width: 26 }, { header: 'Account', key: 'a', width: 20 }, { header: 'To account', key: 'a2', width: 18 }, { header: 'Reference', key: 'r', width: 22 }, { header: 'Job #', key: 'j', width: 18 }, { header: 'Note', key: 'n', width: 26 }, { header: 'Currency', key: 'cu', width: 9 }, { header: 'Amount', key: 'm', width: 14 }];
  ws.getRow(1).font = { bold: true };
  L.forEach(t => ws.addRow({ d: t.date, t: TT[t.type][0], s: t.status === 'unpaid' ? 'Unpaid' : 'Paid', c: co(t.companyId).name, k: t.category || '', p: t.payee || '', a: (accOf(t.accountId) || {}).name || '', a2: (accOf(t.toAccountId) || {}).name || '', r: t.ref || '', j: (S().jobs.find(j => j.id === t.jobId) || {}).no || '', n: t.note || '', cu: curOfCo(t.companyId), m: t.type === 'expense' ? -num(t.amount) : num(t.amount) }));
  download(new Blob([await wb.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), `Transactions ${a} to ${b}.xlsx`);
}

/* ---------- demo data (live demo only, once) ---------- */
function seedDemo() {
  try { if (localStorage.getItem('qp_fin_seeded') || !localStorage.getItem('qp_demo_seeded')) return; localStorage.setItem('qp_fin_seeded', '1'); } catch (e) { return; }
  if (F().txns.length) return;
  ensureAccounts();
  const d = (back) => { const x = new Date(); x.setDate(x.getDate() - back); return x.toISOString().slice(0, 10); };
  const ids = S().companies.map(c => c.id), job = (S().jobs || [])[0];
  const add = (cid, back, type, amount, category, payee, extra) => { if (!ids.includes(cid)) return; F().txns.push(Object.assign({ id: uid(), type, date: d(back), companyId: cid, accountId: defaultAcc(cid), amount, category, payee, ref: '', note: '', jobId: '', status: 'paid', createdAt: Date.now() }, extra || {})); };
  add('agribusiness', 3, 'expense', 185000, 'Material / Stock', 'Steel Traders Rawalpindi', { ref: 'BILL-2231', jobId: job ? job.id : '' });
  add('agribusiness', 5, 'expense', 42000, 'Labour & Wages', 'Site labour (6 persons)', { jobId: job ? job.id : '' });
  add('agribusiness', 12, 'expense', 65000, 'Rent', 'Hong Kong Plaza office');
  add('agribusiness', 15, 'expense', 18500, 'Transport & Fuel', 'Mazda loader');
  add('drip', 8, 'expense', 96000, 'Material / Stock', 'Irrigation Supplies Lahore', { ref: 'INV-778' });
  add('drip', 40, 'expense', 120000, 'Salaries', 'Staff salaries');
  add('haryali', 20, 'expense', 35000, 'Material / Stock', 'Nursery – plants & grass');
  add('grouperlogic', 25, 'expense', 22000, 'Mobile & Internet', 'Hosting & domains');
  add('grouperlogic', 70, 'income', 150000, 'Other Income', 'Website maintenance retainer');
  add('agribusiness', 2, 'expense', 76000, 'Material / Stock', 'UV film supplier', { status: 'unpaid', dueDate: d(-12), ref: 'BILL-2250' });
  add('alarfa', 6, 'expense', 950, 'Chemicals & Consumables', 'Chemical supplier – Nades 2.0', { ref: 'CH-1102' });
  X.save(true);
}

/* ---------- invoice payment form: pick deposit account ---------- */
// (the invoice "Record payment" dialog calls FIN.accountSelect / FIN.defaultAcc)

/* ---------- wire up ---------- */
Object.assign(X.VIEWS, { finance: vFin });
window.FIN = {
  go: (t) => { if (X.view !== 'finance') X.go('finance', t); else { st.tab = t; vFin(t); } }, tx: txForm, delTx, acc: accForm, stmt: statement, markPaid,
  bill: () => { txForm('expense'); setTimeout(() => { const s = $('#txSt'); if (s) s.value = 'unpaid'; }, 30); },
  plXls, plPdf, exportTx, accountSelect, defaultAcc, _all: allTx, _bal: accBalance
};
window.addEventListener('load', () => setTimeout(() => { try { seedDemo(); if (X.view === 'finance') body(); } catch (e) { console.error(e); } }, 500));
})();
