/* ================= QuotePro – Reports centre ================= */
(function () {
'use strict';
const X = window.QPX; if (!X) return;
const { esc, $, $$, toast, download, today, fdate, addDays, calc } = X;
const S = () => X.S;
const co = (id) => X.co(id) || S().companies[0];
const num = (v) => { const n = parseFloat(String(v).replace(/,/g, '')); return isFinite(n) ? n : 0; };
const curOfCo = (cid) => co(cid).currency || S().settings.currency || 'Rs.';
const dec = () => +S().settings.decimals || 0;
const fm = (n) => num(n).toLocaleString('en-US', { minimumFractionDigits: dec(), maximumFractionDigits: dec() });
const pct = (a, b) => b ? Math.round(a / b * 100) + '%' : '—';
const invInfo = (v) => window.INV && INV._info ? INV._info(v) : { t: calc(v), paid: 0, bal: calc(v).grand, st: v.state || '', days: 0 };
const dueOf = (v) => v.dueDate || addDays(v.date, v.dueDays || 0);
const mem = (id) => (S().team || []).find(m => m.id === id);
const isOpen = (j) => !['Completed', 'Cancelled'].includes(j.status);
const inR = (d, c) => d && d >= c.from && d <= c.to;
const MON = (ym) => new Date(ym + '-01T00:00:00').toLocaleString('en', { month: 'short', year: '2-digit' });
function monthsIn(c) { const out = []; let d = new Date(c.from.slice(0, 7) + '-01T00:00:00'); const end = c.to.slice(0, 7); let n = 0; while (n++ < 36) { const ym = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); out.push(ym); if (ym >= end) break; d.setMonth(d.getMonth() + 1); } return out; }

/* ---------- styles ---------- */
const css = document.createElement('style');
css.textContent = `
.rp-wrap{display:grid;grid-template-columns:250px minmax(0,1fr);gap:16px;align-items:start}
.rp-menu{background:#fff;border:1px solid var(--line);border-radius:12px;padding:8px 0;position:sticky;top:76px;max-height:calc(100vh - 100px);overflow:auto}
.rp-menu h5{margin:10px 16px 4px;font-size:10.5px;letter-spacing:1px;text-transform:uppercase;color:var(--mut)}
.rp-menu a{display:block;padding:7px 16px;cursor:pointer;font-size:13px;border-left:3px solid transparent}
.rp-menu a:hover{background:#fafcfb}.rp-menu a.on{background:var(--g2);border-left-color:var(--g);color:var(--g);font-weight:600}
.rp-bar{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:12px}
.rp-head h2{margin:0;font-size:19px}.rp-head p{margin:3px 0 12px;color:var(--mut);font-size:13px}
.rp-kpi{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;margin-bottom:14px}
.rp-kpi div{background:#fff;border:1px solid var(--line);border-radius:10px;padding:12px 14px}.rp-kpi span{font-size:11.5px;color:var(--mut);display:block}.rp-kpi b{font-size:18px}
.rp-tbl{width:100%;border-collapse:collapse;background:#fff;border:1px solid var(--line);border-radius:10px;overflow:hidden;font-size:13px}
.rp-tbl th{background:#f0f4f1;text-align:left;padding:9px 10px;font-size:12px;color:var(--mut);cursor:pointer;white-space:nowrap;user-select:none}
.rp-tbl th:hover{color:var(--ink)}.rp-tbl th.n,.rp-tbl td.n{text-align:right}
.rp-tbl td{padding:8px 10px;border-top:1px solid #eef2ef}.rp-tbl tr:hover td{background:#fafcfb}
.rp-tbl tfoot td{font-weight:700;background:#f6f8f6;border-top:2px solid #cfd8d2}
.rp-chart{background:#fff;border:1px solid var(--line);border-radius:12px;padding:14px;margin-bottom:14px}
@media (max-width:1000px){.rp-wrap{grid-template-columns:1fr}.rp-menu{position:static;max-height:none}}
`;
document.head.appendChild(css);

/* ---------- nav (goes into "Accounts & Stock" group if grouped menu exists) ---------- */
const anchor = $('#nav a[data-v="inventory"]') || $('#nav a[data-v="finance"]') || $('#nav a[data-v="clients"]');
anchor.insertAdjacentHTML('afterend', '<a data-v="reports">📊 <span>Reports</span></a>');
new MutationObserver(() => { if (X.view === 'reports') $$('#nav a').forEach(a => a.classList.toggle('on', a.dataset.v === 'reports')); }).observe($('#main'), { childList: true });

/* ---------- filters ---------- */
function scopes() {
  const byCur = {}; S().companies.forEach(c => { const k = curOfCo(c.id); (byCur[k] = byCur[k] || []).push(c.id); });
  return Object.entries(byCur).sort((a, b) => b[1].length - a[1].length).map(([cur, ids]) => ({ v: 'cur:' + cur, label: `All ${cur} companies (${ids.length})`, ids, cur }))
    .concat(S().companies.map(c => ({ v: c.id, label: c.name, ids: [c.id], cur: curOfCo(c.id) })));
}
const PERIODS = [['month', 'This month'], ['lastmonth', 'Last month'], ['quarter', 'This quarter'], ['year', 'This year'], ['lastyear', 'Last year'], ['12m', 'Last 12 months'], ['all', 'All time'], ['custom', 'Custom…']];
let st = { rep: 'quotes', scope: '', period: 'year', from: '', to: '', sort: null };
function ctx() {
  const L = scopes(), sc = L.find(x => x.v === st.scope) || L[0];
  const d = new Date(), y = d.getFullYear(), m = d.getMonth(), iso = (x) => x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0');
  let r;
  switch (st.period) {
    case 'month': r = [iso(new Date(y, m, 1)), iso(new Date(y, m + 1, 0))]; break;
    case 'lastmonth': r = [iso(new Date(y, m - 1, 1)), iso(new Date(y, m, 0))]; break;
    case 'quarter': { const q = Math.floor(m / 3) * 3; r = [iso(new Date(y, q, 1)), iso(new Date(y, q + 3, 0))]; break; }
    case 'year': r = [y + '-01-01', y + '-12-31']; break;
    case 'lastyear': r = [(y - 1) + '-01-01', (y - 1) + '-12-31']; break;
    case '12m': r = [iso(new Date(y, m - 11, 1)), iso(new Date(y, m + 1, 0))]; break;
    case 'custom': r = [st.from || y + '-01-01', st.to || today()]; break;
    default: r = ['2000-01-01', '2999-12-31'];
  }
  return { sc, ids: sc.ids, cur: sc.cur, from: r[0], to: r[1], inS: (cid) => sc.ids.includes(cid), label: sc.label.replace(/\s*\(\d+\)$/, ''), plabel: st.period === 'all' ? 'All time' : fdate(r[0]) + ' – ' + fdate(r[1]) };
}

/* =================================================================== REPORT DEFINITIONS
   each run(c) returns { kpi:[[label,value]], chart:{labels,series:[[name,color,values]]}, cols:[[header,key,type]], rows:[{}], foot:{}, note } */
const T = (n) => ({ t: 'money', v: n });
const R = {};
const DEF = [
  ['Sales', [
    ['quotes', '📋 Quotation summary', 'Quotations by status with conversion rate and value'],
    ['quotelist', '📄 Quotation register', 'Every quotation in the period'],
    ['proposals', '📑 Proposal summary', 'Proposals by status and value'],
    ['clients', '👥 Sales by client', 'Quoted, invoiced, collected and outstanding per client'],
    ['salesmonth', '📈 Monthly sales trend', 'Quoted, invoiced and collected per month'],
    ['topitems', '🏷 Top quoted items', 'Most quoted products / services by value']]],
  ['Finance', [
    ['pl', '💹 Profit & loss', 'Income and expenses by category (cash basis)'],
    ['iemonth', '📊 Income vs expense by month', 'Monthly cash in, cash out and net'],
    ['payments', '💵 Payments received', 'All invoice payments and other income'],
    ['expenses', '🧾 Expenses by category & supplier', 'Where the money goes'],
    ['aging', '⏰ Receivables ageing', 'Unpaid invoices by age, per client'],
    ['tax', '🏛 Tax (VAT / GST) report', 'Tax charged on invoices in the period']]],
  ['Jobs & Team', [
    ['jobs', '🛠 Job status report', 'Jobs by status, company, on-time and late'],
    ['jobprofit', '💰 Job profitability', 'Job value vs expenses and material issued'],
    ['team', '👷 Team performance', 'Jobs assigned, completed, on time and late per person']]],
  ['Inventory', [
    ['stock', '📦 Stock valuation', 'Quantity and value of every item'],
    ['material', '🔩 Material used by job', 'Material issued to jobs in the period']]]
];

R.quotes = (c) => {
  const Q = S().quotes.filter(q => c.inS(q.companyId) && inR(q.date, c));
  const by = {}; ['Draft', 'Sent', 'Accepted', 'Rejected'].forEach(s => by[s] = { n: 0, v: 0 });
  Q.forEach(q => { const s = q.status || 'Draft'; by[s] = by[s] || { n: 0, v: 0 }; by[s].n++; by[s].v += calc(q).grand; });
  const tot = Q.reduce((s, q) => s + calc(q).grand, 0), decided = by.Accepted.n + by.Rejected.n + by.Sent.n;
  const byType = {}; Q.forEach(q => { const k = q.type || 'General'; byType[k] = byType[k] || { n: 0, v: 0, a: 0 }; byType[k].n++; byType[k].v += calc(q).grand; if (q.status === 'Accepted') byType[k].a += calc(q).grand; });
  return {
    kpi: [['Quotations', Q.length], ['Total quoted', T(tot)], ['Accepted value', T(by.Accepted.v)], ['Conversion (by count)', pct(by.Accepted.n, decided)], ['Conversion (by value)', pct(by.Accepted.v, by.Accepted.v + by.Rejected.v + by.Sent.v)], ['Average quotation', T(Q.length ? tot / Q.length : 0)]],
    chart: { labels: Object.keys(by), series: [['Value', '#1d6b3a', Object.values(by).map(x => x.v)]] },
    cols: [['Quotation type / format', 'k'], ['Count', 'n', 'int'], ['Quoted value', 'v', 'money'], ['Accepted value', 'a', 'money'], ['Win rate (value)', 'r']],
    rows: Object.entries(byType).map(([k, x]) => ({ k, n: x.n, v: x.v, a: x.a, r: pct(x.a, x.v) })).sort((a, b) => b.v - a.v),
    foot: { k: 'Total', n: Q.length, v: tot, a: by.Accepted.v, r: pct(by.Accepted.v, tot) }
  };
};
R.quotelist = (c) => {
  const Q = S().quotes.filter(q => c.inS(q.companyId) && inR(q.date, c)).sort((a, b) => (a.date < b.date ? 1 : -1));
  return { kpi: [['Quotations', Q.length], ['Total value', T(Q.reduce((s, q) => s + calc(q).grand, 0))]],
    cols: [['Quotation #', 'no', 'link'], ['Date', 'date', 'date'], ['Company', 'co'], ['Client', 'cl'], ['Type', 'ty'], ['Status', 'st'], ['Valid until', 'vu', 'date'], ['Amount', 'amt', 'money']],
    rows: Q.map(q => ({ no: q.no, _go: `QP.go('edit','${q.id}')`, date: q.date, co: co(q.companyId).name, cl: q.client?.name || '', ty: q.type || '', st: q.status || 'Draft', vu: addDays(q.date, q.validDays), amt: calc(q).grand })),
    foot: { no: 'Total', amt: Q.reduce((s, q) => s + calc(q).grand, 0) } };
};
R.proposals = (c) => {
  const P = (S().proposals || []).filter(p => c.inS(p.companyId) && inR(p.date, c)).sort((a, b) => (a.date < b.date ? 1 : -1));
  const acc = P.filter(p => p.status === 'Accepted');
  return { kpi: [['Proposals', P.length], ['Total value', T(P.reduce((s, p) => s + calc(p).grand, 0))], ['Accepted', acc.length], ['Accepted value', T(acc.reduce((s, p) => s + calc(p).grand, 0))]],
    cols: [['Proposal #', 'no', 'link'], ['Date', 'date', 'date'], ['Company', 'co'], ['Client', 'cl'], ['Title', 'ti'], ['Status', 'st'], ['Amount', 'amt', 'money']],
    rows: P.map(p => ({ no: p.no, _go: `PR.edit('${p.id}')`, date: p.date, co: co(p.companyId).name, cl: p.client?.name || '', ti: p.title || p.subject || '', st: p.status || 'Draft', amt: calc(p).grand })),
    foot: { no: 'Total', amt: P.reduce((s, p) => s + calc(p).grand, 0) } };
};
R.clients = (c) => {
  const m = {}; const g = (n) => (m[n || '—'] = m[n || '—'] || { cl: n || '—', q: 0, qa: 0, inv: 0, col: 0, bal: 0, n: 0 });
  S().quotes.filter(q => c.inS(q.companyId) && inR(q.date, c)).forEach(q => { const o = g(q.client?.name); o.q += calc(q).grand; if (q.status === 'Accepted') o.qa += calc(q).grand; });
  (S().invoices || []).filter(v => c.inS(v.companyId) && !['Draft', 'Cancelled'].includes(v.state)).forEach(v => { const o = g(v.client?.name), x = invInfo(v); if (inR(v.date, c)) { o.inv += x.t.grand; o.n++; } (v.payments || []).forEach(p => { if (inR(p.date, c)) o.col += num(p.amount); }); o.bal += Math.max(0, x.bal); });
  const rows = Object.values(m).filter(o => o.q || o.inv || o.col || o.bal).sort((a, b) => b.inv - a.inv || b.q - a.q);
  const sum = (k) => rows.reduce((s, o) => s + o[k], 0);
  return { kpi: [['Clients', rows.length], ['Invoiced', T(sum('inv'))], ['Collected', T(sum('col'))], ['Outstanding now', T(sum('bal'))]],
    chart: { labels: rows.slice(0, 10).map(o => o.cl.length > 14 ? o.cl.slice(0, 13) + '…' : o.cl), series: [['Invoiced', '#5f666d', rows.slice(0, 10).map(o => o.inv)], ['Collected', '#1d6b3a', rows.slice(0, 10).map(o => o.col)]] },
    cols: [['Client', 'cl'], ['Quoted', 'q', 'money'], ['Accepted', 'qa', 'money'], ['Invoices', 'n', 'int'], ['Invoiced', 'inv', 'money'], ['Collected', 'col', 'money'], ['Outstanding', 'bal', 'money']],
    rows, foot: { cl: 'Total', q: sum('q'), qa: sum('qa'), n: sum('n'), inv: sum('inv'), col: sum('col'), bal: sum('bal') } };
};
R.salesmonth = (c) => {
  const M = monthsIn(c).map(ym => {
    const q = S().quotes.filter(x => c.inS(x.companyId) && x.date.startsWith(ym)).reduce((s, x) => s + calc(x).grand, 0);
    const a = S().quotes.filter(x => c.inS(x.companyId) && x.status === 'Accepted' && x.date.startsWith(ym)).reduce((s, x) => s + calc(x).grand, 0);
    const i = (S().invoices || []).filter(v => c.inS(v.companyId) && !['Draft', 'Cancelled'].includes(v.state) && v.date.startsWith(ym)).reduce((s, v) => s + invInfo(v).t.grand, 0);
    let col = 0; (S().invoices || []).filter(v => c.inS(v.companyId)).forEach(v => (v.payments || []).forEach(p => { if ((p.date || '').startsWith(ym)) col += num(p.amount); }));
    return { m: MON(ym), q, a, i, col };
  });
  const sum = (k) => M.reduce((s, o) => s + o[k], 0);
  return { kpi: [['Quoted', T(sum('q'))], ['Accepted', T(sum('a'))], ['Invoiced', T(sum('i'))], ['Collected', T(sum('col'))]],
    chart: { labels: M.map(o => o.m), series: [['Quoted', '#9bbfa8', M.map(o => o.q)], ['Invoiced', '#5f666d', M.map(o => o.i)], ['Collected', '#1d6b3a', M.map(o => o.col)]] },
    cols: [['Month', 'm'], ['Quoted', 'q', 'money'], ['Accepted', 'a', 'money'], ['Invoiced', 'i', 'money'], ['Collected', 'col', 'money']], rows: M, foot: { m: 'Total', q: sum('q'), a: sum('a'), i: sum('i'), col: sum('col') }, nosort: true };
};
R.topitems = (c) => {
  const m = {};
  S().quotes.filter(q => c.inS(q.companyId) && inR(q.date, c)).forEach(q => (q.items || []).filter(i => i.type !== 'head' && i.desc).forEach(i => { const k = i.desc.trim(); m[k] = m[k] || { it: k, n: 0, qty: 0, unit: i.unit || '', v: 0, won: 0 }; m[k].n++; m[k].qty += num(i.qty); m[k].v += num(i.qty) * num(i.rate); if (q.status === 'Accepted') m[k].won += num(i.qty) * num(i.rate); }));
  const rows = Object.values(m).sort((a, b) => b.v - a.v).slice(0, 100);
  return { kpi: [['Different items', Object.keys(m).length], ['Value quoted', T(rows.reduce((s, o) => s + o.v, 0))]],
    cols: [['Item / service', 'it'], ['In quotations', 'n', 'int'], ['Total qty', 'qty', 'qty'], ['Unit', 'unit'], ['Value quoted', 'v', 'money'], ['Value won', 'won', 'money']], rows };
};
const finTx = (c) => window.FIN ? FIN._all().filter(t => c.inS(t.companyId) && inR(t.date, c) && t.status !== 'unpaid') : [];
R.pl = (c) => {
  const L = finTx(c); const g = (type) => { const m = {}; L.filter(t => t.type === type).forEach(t => m[t.category || 'Other'] = (m[t.category || 'Other'] || 0) + num(t.amount)); return Object.entries(m).sort((a, b) => b[1] - a[1]); };
  const I = g('income'), E = g('expense'), ti = I.reduce((s, x) => s + x[1], 0), te = E.reduce((s, x) => s + x[1], 0);
  return { kpi: [['Total income', T(ti)], ['Total expenses', T(te)], [ti - te >= 0 ? 'Net profit' : 'Net loss', T(ti - te)], ['Margin', pct(ti - te, ti)]],
    cols: [['Section', 'sec'], ['Category', 'cat'], ['Amount', 'amt', 'money'], ['% of section', 'p']],
    rows: I.map(([k, v]) => ({ sec: 'Income', cat: k, amt: v, p: pct(v, ti) })).concat(E.map(([k, v]) => ({ sec: 'Expense', cat: k, amt: v, p: pct(v, te) }))),
    foot: { sec: 'Net profit', amt: ti - te }, nosort: true, note: 'Cash basis — money actually received and bills actually paid in the period.' };
};
R.iemonth = (c) => {
  const L = finTx(c); const M = monthsIn(c).map(ym => { const i = L.filter(t => t.type === 'income' && t.date.startsWith(ym)).reduce((s, t) => s + num(t.amount), 0), e = L.filter(t => t.type === 'expense' && t.date.startsWith(ym)).reduce((s, t) => s + num(t.amount), 0); return { m: MON(ym), i, e, n: i - e }; });
  let run = 0; M.forEach(o => { run += o.n; o.cum = run; });
  const sum = (k) => M.reduce((s, o) => s + o[k], 0);
  return { kpi: [['Income', T(sum('i'))], ['Expenses', T(sum('e'))], ['Net', T(sum('n'))], ['Best month', (M.slice().sort((a, b) => b.n - a.n)[0] || {}).m || '—']],
    chart: { labels: M.map(o => o.m), series: [['Income', '#1d6b3a', M.map(o => o.i)], ['Expenses', '#d9534f', M.map(o => o.e)]] },
    cols: [['Month', 'm'], ['Income', 'i', 'money'], ['Expenses', 'e', 'money'], ['Net', 'n', 'money'], ['Running total', 'cum', 'money']], rows: M, foot: { m: 'Total', i: sum('i'), e: sum('e'), n: sum('n') }, nosort: true };
};
R.payments = (c) => {
  const L = finTx(c).filter(t => t.type === 'income').sort((a, b) => (a.date < b.date ? 1 : -1));
  const byM = {}; L.forEach(t => { const k = (t.note || '').split(' • ')[0] || (t.src === 'invoice' ? 'Invoice' : 'Other'); byM[k] = (byM[k] || 0) + num(t.amount); });
  return { kpi: [['Payments', L.length], ['Total received', T(L.reduce((s, t) => s + num(t.amount), 0))], ...Object.entries(byM).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, v]) => [k, T(v)])],
    cols: [['Date', 'd', 'date'], ['Received from', 'p'], ['Reference', 'r'], ['Category', 'cat'], ['Company', 'co'], ['Mode / note', 'n'], ['Amount', 'a', 'money']],
    rows: L.map(t => ({ d: t.date, p: t.payee || '', r: t.ref || '', cat: t.category, co: co(t.companyId).name, n: t.note || '', a: num(t.amount), _go: t.invId ? `INV.edit('${t.invId}')` : '' })), foot: { d: 'Total', a: L.reduce((s, t) => s + num(t.amount), 0) } };
};
R.expenses = (c) => {
  const L = finTx(c).filter(t => t.type === 'expense'); const m = {};
  L.forEach(t => { const k = (t.category || 'Other') + '|' + (t.payee || '—'); m[k] = m[k] || { cat: t.category || 'Other', sup: t.payee || '—', n: 0, a: 0 }; m[k].n++; m[k].a += num(t.amount); });
  const cats = {}; L.forEach(t => cats[t.category || 'Other'] = (cats[t.category || 'Other'] || 0) + num(t.amount));
  const CE = Object.entries(cats).sort((a, b) => b[1] - a[1]), tot = L.reduce((s, t) => s + num(t.amount), 0);
  return { kpi: [['Total expenses', T(tot)], ['Bills', L.length], ['Biggest category', CE[0] ? CE[0][0] : '—'], ['Unpaid bills now', T(window.FIN && S().fin ? (S().fin.txns || []).filter(t => t.type === 'expense' && t.status === 'unpaid' && c.inS(t.companyId)).reduce((s, t) => s + num(t.amount), 0) : 0)]],
    chart: { labels: CE.slice(0, 10).map(x => x[0].length > 14 ? x[0].slice(0, 13) + '…' : x[0]), series: [['Amount', '#d9534f', CE.slice(0, 10).map(x => x[1])]] },
    cols: [['Category', 'cat'], ['Supplier / payee', 'sup'], ['Bills', 'n', 'int'], ['Amount', 'a', 'money'], ['% of total', 'p']],
    rows: Object.values(m).map(o => Object.assign(o, { p: pct(o.a, tot) })).sort((a, b) => b.a - a.a), foot: { cat: 'Total', n: L.length, a: tot } };
};
R.aging = (c) => {
  const V = (S().invoices || []).filter(v => c.inS(v.companyId)).map(v => ({ v, x: invInfo(v) })).filter(o => !['Draft', 'Cancelled', 'Paid'].includes(o.x.st) && o.x.bal > 0);
  const B = [['nd', 'Not due', o => o.x.days <= 0], ['b1', '1–30', o => o.x.days >= 1 && o.x.days <= 30], ['b2', '31–60', o => o.x.days > 30 && o.x.days <= 60], ['b3', '61–90', o => o.x.days > 60 && o.x.days <= 90], ['b4', '90+', o => o.x.days > 90]];
  const m = {}; V.forEach(o => { const k = o.v.client?.name || '—'; m[k] = m[k] || { cl: k, nd: 0, b1: 0, b2: 0, b3: 0, b4: 0, t: 0, inv: [] }; B.forEach(([key, , f]) => { if (f(o)) m[k][key] += o.x.bal; }); m[k].t += o.x.bal; m[k].inv.push(o.v.no); });
  const rows = Object.values(m).map(o => Object.assign(o, { inv: o.inv.join(', ') })).sort((a, b) => b.t - a.t);
  const sum = (k) => rows.reduce((s, o) => s + o[k], 0);
  return { kpi: B.map(([k, l]) => [l + (l === 'Not due' ? '' : ' days'), T(sum(k))]).concat([['Total outstanding', T(sum('t'))]]),
    chart: { labels: B.map(b => b[1]), series: [['Outstanding', '#c0392b', B.map(b => sum(b[0]))]] },
    cols: [['Client', 'cl'], ['Invoices', 'inv'], ['Not due', 'nd', 'money'], ['1–30', 'b1', 'money'], ['31–60', 'b2', 'money'], ['61–90', 'b3', 'money'], ['90+', 'b4', 'money'], ['Total', 't', 'money']],
    rows, foot: { cl: 'Total', nd: sum('nd'), b1: sum('b1'), b2: sum('b2'), b3: sum('b3'), b4: sum('b4'), t: sum('t') }, note: 'As of today — the period filter does not apply.' };
};
R.tax = (c) => {
  const V = (S().invoices || []).filter(v => c.inS(v.companyId) && inR(v.date, c) && !['Draft', 'Cancelled'].includes(v.state)).sort((a, b) => (a.date > b.date ? 1 : -1));
  const rows = V.map(v => { const t = calc(v); return { d: v.date, no: v.no, _go: `INV.edit('${v.id}')`, cl: v.client?.name || '', trn: v.client?.trn || '', co: co(v.companyId).name, lab: num(v.taxPct) ? `${v.taxLabel || 'Tax'} ${num(v.taxPct)}%` : 'No tax', net: t.sub - t.disc, tax: t.tax, g: t.grand }; });
  const sum = (k) => rows.reduce((s, o) => s + o[k], 0);
  return { kpi: [['Invoices', rows.length], ['Taxable value (net)', T(sum('net'))], ['Tax charged', T(sum('tax'))], ['Gross total', T(sum('g'))]],
    cols: [['Date', 'd', 'date'], ['Invoice #', 'no', 'link'], ['Client', 'cl'], ['Client TRN / NTN', 'trn'], ['Company', 'co'], ['Tax', 'lab'], ['Net amount', 'net', 'money'], ['Tax amount', 'tax', 'money'], ['Total', 'g', 'money']],
    rows, foot: { d: 'Total', net: sum('net'), tax: sum('tax'), g: sum('g') }, note: 'Output tax on issued invoices (draft and cancelled excluded). Check figures with your tax advisor before filing.' };
};
R.jobs = (c) => {
  const J = (S().jobs || []).filter(j => c.inS(j.companyId) && (inR(j.start || '', c) || inR(j.completedAt || '', c) || (isOpen(j) && (j.start || '') <= c.to)));
  const done = J.filter(j => j.status === 'Completed'), ontime = done.filter(j => !j.due || (j.completedAt || '') <= j.due), late = J.filter(j => isOpen(j) && j.due && j.due < today());
  const dur = done.filter(j => j.start && j.completedAt).map(j => Math.max(0, Math.round((new Date(j.completedAt) - new Date(j.start)) / 864e5)));
  const st = {}; J.forEach(j => st[j.status] = (st[j.status] || 0) + 1);
  return { kpi: [['Jobs', J.length], ['Completed', done.length], ['On time', pct(ontime.length, done.length)], ['Late (open)', late.length], ['Avg days to complete', dur.length ? Math.round(dur.reduce((a, b) => a + b, 0) / dur.length) : '—']],
    chart: { labels: Object.keys(st), series: [['Jobs', '#1d6b3a', Object.values(st)]], int: true },
    cols: [['Job #', 'no', 'link'], ['Title', 'ti'], ['Company', 'co'], ['Client', 'cl'], ['Team', 'tm'], ['Start', 's', 'date'], ['Due', 'd', 'date'], ['Completed', 'cp', 'date'], ['Status', 'st'], ['On time?', 'ot']],
    rows: J.map(j => ({ no: j.no, _go: `JOB.edit('${j.id}')`, ti: j.title || '', co: co(j.companyId).name, cl: j.client?.name || '', tm: (j.assignees || []).map(id => (mem(id) || {}).name).filter(Boolean).join(', '), s: j.start || '', d: j.due || '', cp: j.completedAt || '', st: j.status, ot: j.status === 'Completed' ? (!j.due || j.completedAt <= j.due ? '✓ Yes' : '✗ Late') : (j.due && j.due < today() ? '⚠ Overdue' : '') })) };
};
const matCost = (jid) => window.IVM && IVM._matCost ? IVM._matCost(jid) : 0;
R.jobprofit = (c) => {
  const J = (S().jobs || []).filter(j => c.inS(j.companyId) && j.status !== 'Cancelled');
  const rows = J.map(j => { const ex = (S().fin && S().fin.txns || []).filter(t => t.jobId === j.id && t.type === 'expense').reduce((s, t) => s + num(t.amount), 0), mc = matCost(j.id), v = num(j.budget); return { no: j.no, _go: `JOB.edit('${j.id}')`, ti: j.title || '', cl: j.client?.name || '', st: j.status, v, ex, mc, p: v - ex - mc, m: pct(v - ex - mc, v) }; }).filter(r => r.v || r.ex || r.mc).sort((a, b) => b.v - a.v);
  const sum = (k) => rows.reduce((s, o) => s + o[k], 0);
  return { kpi: [['Jobs', rows.length], ['Job value', T(sum('v'))], ['Costs', T(sum('ex') + sum('mc'))], ['Profit', T(sum('p'))], ['Margin', pct(sum('p'), sum('v'))]],
    cols: [['Job #', 'no', 'link'], ['Title', 'ti'], ['Client', 'cl'], ['Status', 'st'], ['Job value', 'v', 'money'], ['Expenses', 'ex', 'money'], ['Material', 'mc', 'money'], ['Profit', 'p', 'money'], ['Margin', 'm']],
    rows, foot: { no: 'Total', v: sum('v'), ex: sum('ex'), mc: sum('mc'), p: sum('p'), m: pct(sum('p'), sum('v')) }, note: 'All dates. Job value = job budget; costs = expenses linked to the job + material issued from inventory.' };
};
R.team = (c) => {
  const J = (S().jobs || []).filter(j => c.inS(j.companyId));
  const rows = (S().team || []).map(m => {
    const mine = J.filter(j => (j.assignees || []).includes(m.id)), inP = mine.filter(j => inR(j.start || '', c) || inR(j.completedAt || '', c) || isOpen(j));
    const done = mine.filter(j => j.status === 'Completed' && inR(j.completedAt || '', c)), ot = done.filter(j => !j.due || j.completedAt <= j.due);
    return { n: m.name, r: m.role || '', a: inP.length, o: mine.filter(isOpen).length, d: done.length, ot: pct(ot.length, done.length), l: mine.filter(j => isOpen(j) && j.due && j.due < today()).length, lead: mine.filter(j => j.lead === m.id).length, v: done.reduce((s, j) => s + num(j.budget), 0) };
  }).filter(r => r.a || r.d || r.o).sort((a, b) => b.d - a.d);
  return { kpi: [['Team members', rows.length], ['Jobs completed', rows.reduce((s, o) => s + o.d, 0)], ['Late jobs (open)', rows.reduce((s, o) => s + o.l, 0)]],
    chart: { labels: rows.map(o => o.n.split(' ').slice(-1)[0]), series: [['Completed', '#1d6b3a', rows.map(o => o.d)], ['Open', '#a76800', rows.map(o => o.o)]], int: true },
    cols: [['Team member', 'n'], ['Role', 'r'], ['Jobs (period)', 'a', 'int'], ['Open now', 'o', 'int'], ['Completed', 'd', 'int'], ['On time', 'ot'], ['Late (open)', 'l', 'int'], ['As lead', 'lead', 'int'], ['Value completed', 'v', 'money']], rows };
};
function avgCost(itId) { const M = (S().inv && S().inv.moves || []).filter(m => m.itemId === itId && m.type === 'in' && num(m.cost) > 0); const q = M.reduce((s, m) => s + num(m.qty), 0); return q ? M.reduce((s, m) => s + num(m.qty) * num(m.cost), 0) / q : 0; }
R.stock = (c) => {
  const IT = (S().inv && S().inv.items || []).filter(i => c.inS(i.companyId) && !i.inactive);
  const rows = IT.map(i => { const q = window.IVM ? IVM._qty(i.id) : 0, ac = avgCost(i.id) || num(i.cost); return { code: i.code || '', it: i.name, cat: i.category || '', co: co(i.companyId).name, q, u: i.unit || '', ac, v: Math.max(0, q) * ac, sp: num(i.price), sv: Math.max(0, q) * num(i.price), st: q <= 0 ? 'Out of stock' : (num(i.reorder) && q <= num(i.reorder) ? 'Low' : 'OK') }; }).sort((a, b) => b.v - a.v);
  const sum = (k) => rows.reduce((s, o) => s + o[k], 0);
  return { kpi: [['Items', rows.length], ['Value at cost', T(sum('v'))], ['Value at sale price', T(sum('sv'))], ['Low / out of stock', rows.filter(r => r.st !== 'OK').length]],
    cols: [['Code', 'code'], ['Item', 'it'], ['Category', 'cat'], ['Company', 'co'], ['In stock', 'q', 'qty'], ['Unit', 'u'], ['Avg cost', 'ac', 'money'], ['Value at cost', 'v', 'money'], ['Sale price', 'sp', 'money'], ['Value at sale', 'sv', 'money'], ['Status', 'st']],
    rows, foot: { code: 'Total', v: sum('v'), sv: sum('sv') }, note: 'Current stock — the period filter does not apply.' };
};
R.material = (c) => {
  const M = (S().inv && S().inv.moves || []).filter(m => m.type === 'out' && inR(m.date, c)).map(m => ({ m, it: (S().inv.items || []).find(i => i.id === m.itemId) })).filter(o => o.it && c.inS(o.it.companyId));
  const rows = M.map(({ m, it }) => { const j = (S().jobs || []).find(x => x.id === m.jobId); return { d: m.date, job: j ? j.no : '— (no job)', _go: j ? `JOB.edit('${j.id}')` : '', cl: j ? j.client?.name || '' : '', it: it.name, q: num(m.qty), u: it.unit || '', v: num(m.qty) * num(m.cost), to: m.party || '' }; }).sort((a, b) => (a.d < b.d ? 1 : -1));
  const byJob = {}; rows.forEach(r => byJob[r.job] = (byJob[r.job] || 0) + r.v);
  const BJ = Object.entries(byJob).sort((a, b) => b[1] - a[1]);
  return { kpi: [['Issues', rows.length], ['Material value', T(rows.reduce((s, r) => s + r.v, 0))], ['Jobs', BJ.length]],
    chart: { labels: BJ.slice(0, 10).map(x => x[0]), series: [['Material', '#a76800', BJ.slice(0, 10).map(x => x[1])]] },
    cols: [['Date', 'd', 'date'], ['Job #', 'job', 'link'], ['Client', 'cl'], ['Item', 'it'], ['Qty', 'q', 'qty'], ['Unit', 'u'], ['Issued to', 'to'], ['Value', 'v', 'money']], rows, foot: { d: 'Total', v: rows.reduce((s, r) => s + r.v, 0) } };
};

/* =================================================================== RENDER */
const fmtCell = (v, type, cur) => type === 'money' ? fm(v) : type === 'int' ? String(num(v)) : type === 'qty' ? num(v).toLocaleString('en-US', { maximumFractionDigits: 3 }) : type === 'date' ? (v ? fdate(v) : '') : String(v ?? '');
const kpiVal = (v, cur) => v && typeof v === 'object' && v.t === 'money' ? cur + ' ' + fm(v.v) : String(v);
function chartSVG(ch, cur) {
  if (!ch || !ch.labels.length) return '';
  const n = ch.labels.length, S2 = ch.series, max = Math.max(1, ...S2.flatMap(s => s[2]));
  const W = 760, H = 210, L = 46, bw = (W - L - 10) / n, gw = bw * .78 / S2.length;
  const short = (x) => ch.int ? String(Math.round(x)) : x >= 1e6 ? (x / 1e6).toFixed(1) + 'M' : x >= 1e3 ? Math.round(x / 1e3) + 'k' : String(Math.round(x));
  return `<div class="rp-chart"><svg viewBox="0 0 ${W} ${H + 40}" style="width:100%;height:auto">${[0, .25, .5, .75, 1].map(f => `<line x1="${L}" x2="${W}" y1="${10 + (H - 10) * (1 - f)}" y2="${10 + (H - 10) * (1 - f)}" stroke="#e8ece9"/><text x="${L - 4}" y="${14 + (H - 10) * (1 - f)}" font-size="9.5" text-anchor="end" fill="#8a948e">${short(max * f)}</text>`).join('')}
    ${ch.labels.map((lab, i) => S2.map((s, k) => { const h = (H - 10) * num(s[2][i]) / max, x = L + i * bw + bw * .11 + k * gw; return `<rect x="${x}" y="${H - h}" width="${gw - 1.5}" height="${h}" rx="2" fill="${s[1]}"><title>${esc(lab)} – ${esc(s[0])}: ${ch.int ? num(s[2][i]) : cur + ' ' + fm(s[2][i])}</title></rect>`; }).join('') + `<text x="${L + i * bw + bw / 2}" y="${H + 14}" font-size="${n > 14 ? 8.5 : 10}" text-anchor="middle" fill="#66736c">${esc(lab)}</text>`).join('')}
    ${S2.length > 1 || true ? S2.map((s, k) => `<rect x="${L + k * 110}" y="${H + 26}" width="10" height="10" fill="${s[1]}"/><text x="${L + 14 + k * 110}" y="${H + 35}" font-size="10.5" fill="#444">${esc(s[0])}</text>`).join('') : ''}</svg></div>`;
}
let last = null;
function vRep(id) {
  if (id && R[id]) st.rep = id;
  const c = ctx(), def = DEF.flatMap(g => g[1]).find(d => d[0] === st.rep);
  let out; try { out = R[st.rep](c); } catch (e) { console.error(e); out = { cols: [], rows: [], note: 'Could not build this report: ' + e.message }; }
  last = { c, def, out };
  let rows = out.rows.slice();
  if (st.sort && !out.nosort) { const [k, dir] = st.sort; rows.sort((a, b) => { const x = a[k], y = b[k]; return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x ?? '').localeCompare(String(y ?? ''))) * dir; }); }
  const cols = out.cols, isN = (t) => ['money', 'int', 'qty'].includes(t);
  $('#main').innerHTML = `<div class="top"><h1>📊 Reports</h1><button class="btn" onclick="REP.print()">🖨 Print</button><button class="btn" onclick="REP.pdf()">📄 PDF</button><button class="btn pri" onclick="REP.xls()">⬇ Excel</button></div>
  <div class="wrap"><div class="rp-wrap">
    <div class="rp-menu">${DEF.map(([g, L]) => `<h5>${g}</h5>${L.map(([k, t]) => `<a class="${k === st.rep ? 'on' : ''}" onclick="REP.open('${k}')">${t}</a>`).join('')}`).join('')}</div>
    <div>
      <div class="rp-head"><h2>${def[1]}</h2><p>${def[2]} • ${esc(c.label)} • ${c.plabel}</p></div>
      <div class="rp-bar"><select class="i" id="rpS" style="width:auto">${scopes().map(s => `<option value="${s.v}" ${s.v === c.sc.v ? 'selected' : ''}>${esc(s.label)}</option>`).join('')}</select>
        <select class="i" id="rpP" style="width:auto">${PERIODS.map(([v, l]) => `<option value="${v}" ${v === st.period ? 'selected' : ''}>${l}</option>`).join('')}</select>
        ${st.period === 'custom' ? `<input class="i" type="date" id="rpF" value="${c.from}" style="width:auto"><input class="i" type="date" id="rpT" value="${c.to}" style="width:auto">` : ''}
        <span class="muted" style="font-size:12px">Amounts in ${esc(c.cur)}</span></div>
      ${out.kpi && out.kpi.length ? `<div class="rp-kpi">${out.kpi.map(([l, v]) => `<div><span>${esc(l)}</span><b>${esc(kpiVal(v, c.cur))}</b></div>`).join('')}</div>` : ''}
      ${chartSVG(out.chart, c.cur)}
      ${rows.length ? `<div style="overflow:auto"><table class="rp-tbl"><thead><tr>${cols.map(([h, k, t]) => `<th class="${isN(t) ? 'n' : ''}" data-k="${k}">${esc(h)}${st.sort && st.sort[0] === k ? (st.sort[1] > 0 ? ' ▲' : ' ▼') : ''}</th>`).join('')}</tr></thead>
        <tbody>${rows.map(r => `<tr>${cols.map(([h, k, t]) => `<td class="${isN(t) ? 'n' : ''}">${t === 'link' && r._go ? `<a href="#" onclick="${r._go};return false" style="color:var(--g);font-weight:600">${esc(r[k])}</a>` : r._go && k === cols[0][1] && t !== 'link' ? `<a href="#" onclick="${r._go};return false" style="color:var(--g)">${esc(fmtCell(r[k], t))}</a>` : esc(fmtCell(r[k], t))}</td>`).join('')}</tr>`).join('')}</tbody>
        ${out.foot ? `<tfoot><tr>${cols.map(([h, k, t]) => `<td class="${isN(t) ? 'n' : ''}">${out.foot[k] !== undefined ? esc(fmtCell(out.foot[k], t)) : ''}</td>`).join('')}</tr></tfoot>` : ''}</table></div>`
        : '<div class="card empty">No data for this period. Try a wider date range or another company.</div>'}
      ${out.note ? `<p class="hint">${esc(out.note)}</p>` : ''}
      <p class="hint">${rows.length} row${rows.length === 1 ? '' : 's'}${out.nosort ? '' : ' • click a column heading to sort'}</p>
    </div></div></div>`;
  $('#rpS').onchange = () => { st.scope = $('#rpS').value; vRep(); };
  $('#rpP').onchange = () => { st.period = $('#rpP').value; vRep(); };
  if ($('#rpF')) { $('#rpF').onchange = () => { st.from = $('#rpF').value; vRep(); }; $('#rpT').onchange = () => { st.to = $('#rpT').value; vRep(); }; }
  $$('.rp-tbl th[data-k]').forEach(th => th.onclick = () => { if (out.nosort) return; const k = th.dataset.k; st.sort = st.sort && st.sort[0] === k ? [k, -st.sort[1]] : [k, -1]; vRep(); });
  last.rows = rows;
}

/* ---------- exports ---------- */
async function xls() {
  const { c, def, out, rows } = last; const wb = new ExcelJS.Workbook(), ws = wb.addWorksheet(def[1].replace(/[^\w &]/g, '').trim().slice(0, 30) || 'Report');
  ws.addRow([def[1].replace(/^\S+\s/, '')]).font = { bold: true, size: 14 };
  ws.addRow([c.label + ' • ' + c.plabel + ' • amounts in ' + c.cur]).font = { color: { argb: 'FF666666' } };
  if (out.kpi) out.kpi.forEach(([l, v]) => ws.addRow([l, v && v.t === 'money' ? v.v : v]).getCell(1).font = { bold: true });
  ws.addRow([]);
  const hr = ws.addRow(out.cols.map(x => x[0])); hr.font = { bold: true }; hr.eachCell(cl => { cl.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE8F3EC' } }; });
  const nf = dec() ? '#,##0.00' : '#,##0';
  rows.forEach(r => { const row = ws.addRow(out.cols.map(([h, k, t]) => t === 'money' || t === 'int' || t === 'qty' ? num(r[k]) : t === 'date' ? (r[k] || '') : (r[k] ?? ''))); out.cols.forEach(([h, k, t], i) => { if (t === 'money') row.getCell(i + 1).numFmt = nf; }); });
  if (out.foot) { const fr = ws.addRow(out.cols.map(([h, k, t]) => out.foot[k] !== undefined ? (t === 'money' || t === 'int' ? num(out.foot[k]) : out.foot[k]) : '')); fr.font = { bold: true }; out.cols.forEach(([h, k, t], i) => { if (t === 'money') fr.getCell(i + 1).numFmt = nf; }); }
  out.cols.forEach((col, i) => { ws.getColumn(i + 1).width = Math.min(40, Math.max(10, col[0].length + 2, ...rows.slice(0, 200).map(r => String(fmtCell(r[col[1]], col[2])).length + 2))); });
  if (out.note) { ws.addRow([]); ws.addRow([out.note]).font = { italic: true, color: { argb: 'FF777777' } }; }
  download(new Blob([await wb.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), `${def[1].replace(/^\S+\s/, '')} ${c.from} to ${c.to}.xlsx`.replace(/[\/\\:*?"<>|&]/g, ' '));
}
function buildPDF() {
  const { c, def, out, rows } = last; const { jsPDF } = window.jspdf;
  const wide = out.cols.length > 7, doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: wide ? 'landscape' : 'portrait' });
  const W = wide ? 297 : 210, M = 12, one = c.ids.length === 1 ? co(c.ids[0]) : null, col = X.hex2rgb(one ? one.color : '#1d6b3a');
  const clean = (s) => String(s ?? '').replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, '').trim();
  doc.setFillColor(...col); doc.rect(0, 0, W, 22, 'F');
  doc.setTextColor(255); doc.setFont('helvetica', 'bold'); doc.setFontSize(15); doc.text(clean(def[1]), M, 10);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); doc.text(clean(c.label + '  |  ' + c.plabel + '  |  amounts in ' + c.cur), M, 17);
  let y = 30;
  if (out.kpi && out.kpi.length) { const kw = (W - 2 * M) / Math.min(out.kpi.length, 6); out.kpi.slice(0, 6).forEach(([l, v], i) => { const x = M + i * kw; doc.setFillColor(244, 246, 244); doc.roundedRect(x, y - 5, kw - 3, 14, 1.5, 1.5, 'F'); doc.setTextColor(110); doc.setFontSize(7.5); doc.text(clean(l), x + 2.5, y); doc.setTextColor(25); doc.setFontSize(10.5); doc.setFont('helvetica', 'bold'); doc.text(clean(kpiVal(v, c.cur)), x + 2.5, y + 6); doc.setFont('helvetica', 'normal'); }); y += 16; }
  const isN = (t) => ['money', 'int', 'qty'].includes(t), cs = {}; out.cols.forEach(([h, k, t], i) => { if (isN(t)) cs[i] = { halign: 'right' }; });
  doc.autoTable({ startY: y, margin: { left: M, right: M, bottom: 14 }, head: [out.cols.map(x => clean(x[0]))], body: rows.map(r => out.cols.map(([h, k, t]) => clean(fmtCell(r[k], t)))),
    foot: out.foot ? [out.cols.map(([h, k, t]) => out.foot[k] !== undefined ? clean(fmtCell(out.foot[k], t)) : '')] : undefined, showFoot: 'lastPage',
    theme: 'striped', styles: { fontSize: 8.2, cellPadding: 1.7 }, headStyles: { fillColor: col, textColor: 255 }, footStyles: { fillColor: [235, 240, 236], textColor: 20, fontStyle: 'bold' }, columnStyles: cs,
    didParseCell: (d) => { if ((d.section === 'head' || d.section === 'foot') && cs[d.column.index]) d.cell.styles.halign = 'right'; } });
  if (out.note) { doc.setFontSize(8); doc.setTextColor(120); doc.text(doc.splitTextToSize(clean(out.note), W - 2 * M), M, Math.min(doc.lastAutoTable.finalY + 6, (wide ? 200 : 287))); }
  const n = doc.getNumberOfPages(); for (let p = 1; p <= n; p++) { doc.setPage(p); doc.setFontSize(7.5); doc.setTextColor(150); doc.text(`Generated ${fdate(today())}  |  Page ${p} of ${n}`, W - M, (wide ? 205 : 292), { align: 'right' }); }
  return doc;
}
const pdf = () => { const { c, def } = last; buildPDF().save(`${def[1].replace(/^\S+\s/, '')} ${c.from} to ${c.to}.pdf`.replace(/[\/\\:*?"<>|&]/g, ' ')); };
function print() {
  try { const url = buildPDF().output('bloburl'); const w = window.open(url, '_blank'); if (!w) pdf(); }
  catch (e) { pdf(); }
}

Object.assign(X.VIEWS, { reports: vRep });
window.REP = { open: (k) => { st.sort = null; if (X.view !== 'reports') X.go('reports', k); else vRep(k); }, xls, pdf, print, _R: R };
})();
