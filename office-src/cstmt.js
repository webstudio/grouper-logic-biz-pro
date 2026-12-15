/* ================= Customer Statement – per client: monthly summary, transactions, payment schedule, PDF ================= */
(function () {
'use strict';
const X = window.QPX, C = window.ACC; if (!X || !C || !C._party) return;
const { esc, $, $$, toast, download, openModal, closeModal, uid, today, fdate } = X;
const S = () => X.S, fm = C._fm, r2 = C._r2;
const num = (v) => { const n = parseFloat(String(v).replace(/,/g, '')); return isFinite(n) ? n : 0; };
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const isoD = (x) => new Date(x.getTime() - x.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const addD = (d, n) => isoD(new Date(new Date(d + 'T00:00:00').getTime() + n * 864e5));
const addM = (d, n) => { const [y, m, dd] = d.split('-').map(Number), t = new Date(y, m - 1 + n, 1), last = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate(); return isoD(new Date(t.getFullYear(), t.getMonth(), Math.min(dd, last))); };
const mlabel = (ym) => MON[+ym.slice(5, 7) - 1] + ' ' + ym.slice(0, 4);
const clientOf = (id) => (S().clients || []).find(c => c.id === id);
const co = (id) => X.co(id) || S().companies[0];
const curOf = (cid) => co(cid).currency || S().settings.currency || 'Rs.';
const PP = () => { S().payPlans = S().payPlans || {}; S().payPlans.plans = S().payPlans.plans || []; return S().payPlans; };
const addrOf = (c) => [c.bill1, c.bill2, c.bill3, c.bill4, c.bill5].filter(Boolean).join(', ') || c.address || '';
const SRC = C._SRC || {};
const st = { id: '', co: '', per: 'm12', from: '', to: '', tab: 'month', pdf: { m: true, t: true, s: true }, month: '' };

/* ---------- data ---------- */
function companiesOf(c) {
  const cnt = {}; C._party(C._post(null), 'c', c).forEach(x => { cnt[x.e.companyId] = (cnt[x.e.companyId] || 0) + 1; });
  return Object.entries(cnt).sort((a, b) => b[1] - a[1]).map(x => x[0]).filter(id => X.co(id));
}
function range(L) {
  const t = today(), y = t.slice(0, 4);
  if (st.per === 'custom') return [st.from || addM(t, -3), st.to || t];
  if (st.per === 'm1') return [t.slice(0, 7) + '-01', t];
  if (st.per === 'm3') return [addM(t.slice(0, 7) + '-01', -2), t];
  if (st.per === 'm6') return [addM(t.slice(0, 7) + '-01', -5), t];
  if (st.per === 'ytd') return [y + '-01-01', t];
  if (st.per === 'all') return [(L[0] && L[0].e.date) || t, t];
  return [addM(t.slice(0, 7) + '-01', -11), t]; // last 12 months
}
const PER = [['m1', 'This month'], ['m3', 'Last 3 months'], ['m6', 'Last 6 months'], ['m12', 'Last 12 months'], ['ytd', 'This year'], ['all', 'All time'], ['custom', 'Custom dates']];
const bal = (L, d) => r2(L.filter(x => x.e.date <= d).reduce((s, x) => s + x.amt, 0));
function build(c) {
  const cos = companiesOf(c);
  if (!st.co || !cos.includes(st.co)) st.co = cos[0] || (S().companies.find(k => (k.currency || '') === (c.currency || '')) || S().companies[0]).id;
  const cid = st.co, E = C._post([cid]), L = C._party(E, 'c', c), [from, to] = range(L);
  const open = r2(L.filter(x => x.e.date < from).reduce((s, x) => s + x.amt, 0)), inP = L.filter(x => x.e.date >= from && x.e.date <= to);
  let run = open; const tx = inP.map(x => { run = r2(run + x.amt); return { x, run }; });
  const months = []; for (let m = from.slice(0, 7); m <= to.slice(0, 7) && months.length < 240; m = addM(m + '-01', 1).slice(0, 7)) months.push(m);
  const M = months.map(m => { const I = inP.filter(x => x.e.date.slice(0, 7) === m), ob = r2(open + inP.filter(x => x.e.date.slice(0, 7) < m).reduce((s, x) => s + x.amt, 0));
    const inv = r2(I.filter(x => x.amt > 0).reduce((s, x) => s + x.amt, 0)), paid = r2(-I.filter(x => x.amt < 0).reduce((s, x) => s + x.amt, 0));
    return { m, ob, inv, paid, cb: r2(ob + inv - paid), n: I.length }; });
  const invd = r2(inP.filter(x => x.amt > 0).reduce((s, x) => s + x.amt, 0)), paid = r2(-inP.filter(x => x.amt < 0).reduce((s, x) => s + x.amt, 0));
  const close = bal(L, to), now = bal(L, '9999'), ag = C._aging(L, today()), overdue = r2(ag.slice(1).reduce((s, v) => s + v, 0));
  const lastPay = [...L].reverse().find(x => x.amt < 0);
  return { c, cos, cid, cur: curOf(cid), L, from, to, open, tx, M, invd, paid, close, now, ag, overdue, lastPay, inv: invoices(c, cid), plan: planOf(c, cid, L) };
}
const known = () => new Set((S().clients || []).map(x => x.id));
function ofClient(v, c, K) { const cl = v.client || {}, id = cl.clientId; if (id && (K || known()).has(id)) return id === c.id; return id === c.id || String(cl.name || '').trim().toLowerCase() === String(c.name).trim().toLowerCase(); }
/* invoices that still carry an old client id are linked to this client again, so every screen agrees */
function relink(c) { const K = known(); let n = 0; (S().invoices || []).forEach(v => { const cl = v.client || {}; if (cl.clientId && !K.has(cl.clientId) && ofClient(v, c, K)) { cl.clientId = c.id; n++; } }); if (n) X.save(true); return n; }
function drafts(c, cid) { return (S().invoices || []).filter(v => v.companyId === cid && v.state === 'Draft' && ofClient(v, c)); }
function invoices(c, cid) {
  return (S().invoices || []).filter(v => v.companyId === cid && !['Draft', 'Cancelled'].includes(v.state) && ofClient(v, c))
    .map(v => { const i = INV._info(v), due = v.dueDate || X.addDays(v.date, v.dueDays || 0); return { v, i, due, last: (v.payments || []).filter(p => num(p.amount)).map(p => p.date).sort().pop() || '' }; })
    .sort((a, b) => String(a.due).localeCompare(String(b.due)));
}
/* instalment plan: payments received from the plan's start date are set against the instalments in date order */
function planOf(c, cid, L) {
  const p = PP().plans.find(x => x.clientId === c.id && x.companyId === cid && !x.closed); if (!p) return null;
  const pays = L.filter(x => x.amt < 0 && x.e.date >= (p.start || '0000')).map(x => ({ d: x.e.date, v: -x.amt })).sort((a, b) => a.d.localeCompare(b.d));
  const items = [...p.items].sort((a, b) => String(a.date).localeCompare(String(b.date))).map(it => ({ it, amt: num(it.amount), paid: 0, on: '' }));
  let k = 0; pays.forEach(py => { let v = py.v; while (v > 0.004 && k < items.length) { const r = items[k], need = r2(r.amt - r.paid), u = Math.min(need, v); r.paid = r2(r.paid + u); v = r2(v - u); r.on = py.d; if (r.paid >= r.amt - 0.004) k++; } });
  const t = today();
  items.forEach(r => { r.left = r2(Math.max(0, r.amt - r.paid)); r.st = r.left < 0.005 ? 'Paid' : r.it.date < t ? (r.paid ? 'Overdue – part paid' : 'Overdue') : r.paid ? 'Part paid' : r.it.date <= addD(t, 7) ? 'Due soon' : 'Upcoming'; });
  const total = r2(items.reduce((s, r) => s + r.amt, 0)), got = r2(items.reduce((s, r) => s + r.paid, 0)), next = items.find(r => r.left > 0.004);
  return { p, items, total, got, left: r2(total - got), next, over: r2(items.filter(r => r.it.date < t).reduce((s, r) => s + r.left, 0)) };
}

/* ---------- page ---------- */
const CSS = `.cs-k{display:grid;grid-template-columns:repeat(5,1fr);gap:12px;margin-bottom:16px}.cs-k .stat small{display:block;color:var(--mut);font-size:11.5px;margin-top:2px}
.cs-tabs{display:flex;gap:6px;border-bottom:1px solid var(--line);margin:0 0 14px}.cs-tabs button{border:0;background:none;padding:10px 14px;font:inherit;font-weight:700;color:var(--mut);border-bottom:3px solid transparent;cursor:pointer}.cs-tabs button.on{color:var(--g);border-bottom-color:var(--g)}
.cs-t td.n,.cs-t th.n{text-align:right;white-space:nowrap}.cs-t tr.h td{background:#f4f7f5;font-weight:700}.cs-t tr.lk{cursor:pointer}.cs-t tr.lk:hover td{background:#f7faf8}
.cs-bars{display:flex;align-items:flex-end;gap:10px;height:150px;padding:10px 4px 0;border-bottom:1px solid var(--line);overflow-x:auto}.cs-bars .b{flex:1;min-width:34px;display:flex;flex-direction:column;align-items:center;gap:4px;cursor:pointer}.cs-bars .b .pr{display:flex;gap:3px;align-items:flex-end;height:118px}.cs-bars .b i{display:block;width:12px;border-radius:3px 3px 0 0}.cs-bars .b span{font-size:10.5px;color:var(--mut);white-space:nowrap}
.cs-st{font-size:11px;font-weight:700;padding:2px 9px;border-radius:999px;white-space:nowrap}
.cs-lg{display:flex;gap:16px;font-size:12px;color:var(--mut);margin:8px 0 14px}.cs-lg i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:5px;vertical-align:-1px}
.cs-pdf{display:flex;gap:12px;align-items:center;flex-wrap:wrap;font-size:13px;color:var(--mut)}.cs-pdf label{display:flex;gap:5px;align-items:center;cursor:pointer}
.cs-prog{height:10px;background:#f0f1f2;border-radius:999px;overflow:hidden;margin:8px 0}.cs-prog i{display:block;height:100%;background:var(--g)}
@media(max-width:900px){.cs-k{grid-template-columns:repeat(2,1fr)}}`;
const sty = document.createElement('style'); sty.textContent = CSS; document.head.appendChild(sty);
const SC = { 'Paid': ['#e3f4e9', '#1e7a40'], 'Partial': ['#fff3d6', '#8a5a00'], 'Part paid': ['#fff3d6', '#8a5a00'], 'Unpaid': ['#eff0f0', '#4d5257'], 'Upcoming': ['#eff0f0', '#4d5257'], 'Due soon': ['#fff3d6', '#8a5a00'], 'Overdue': ['#fdecea', '#a3271b'], 'Overdue – part paid': ['#fdecea', '#a3271b'] };
const pill = (s) => { const c = SC[s] || ['#f1f2f2', '#4d5257']; return `<span class="cs-st" style="background:${c[0]};color:${c[1]}">${esc(s)}</span>`; };

function view(id) {
  if (id && id !== st.id) { st.id = id; st.co = ''; st.month = ''; }
  const c = clientOf(st.id); if (!c) { toast('Client not found'); return X.go('clients'); }
  relink(c);
  const d = build(c), cur = d.cur, dr = drafts(c, d.cid), drT = r2(dr.reduce((s, v) => s + INV._info(v).t.grand, 0));
  $('#main').innerHTML = `<div class="top"><h1>📒 Customer statement</h1><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" onclick="CL.edit('${c.id}')">← ${esc(c.name)}</button><button class="btn pri" onclick="CSTM.pdf()">📄 Download PDF</button><button class="btn" onclick="CSTM.send('wa')">💬 WhatsApp</button><button class="btn" onclick="CSTM.send('mail')">✉️ Email</button></div></div>
  <div class="wrap">
  <div class="card" style="display:flex;gap:18px;flex-wrap:wrap;align-items:flex-start;justify-content:space-between;margin-bottom:14px">
    <div><h2 style="margin:0 0 4px;font-size:21px">${esc(c.name)}</h2><div class="muted" style="font-size:13px;line-height:1.6">${[c.company && c.company !== c.name ? c.company : '', addrOf(c), [c.phone || c.mainPhone, c.email].filter(Boolean).join(' • '), c.trn ? (c.trnLabel || 'TRN') + ': ' + c.trn : ''].filter(Boolean).map(esc).join('<br>')}</div></div>
    <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end">
      ${d.cos.length > 1 ? `<label class="f" style="margin:0"><span>Company</span><select class="i" id="csCo">${d.cos.map(k => `<option value="${k}" ${k === d.cid ? 'selected' : ''}>${esc(co(k).name)} (${esc(curOf(k))})</option>`).join('')}</select></label>` : `<div class="muted" style="font-size:12.5px;padding-bottom:9px">${esc(co(d.cid).name)} · ${esc(cur)}</div>`}
      <label class="f" style="margin:0"><span>Period</span><select class="i" id="csPer">${PER.map(([k, l]) => `<option value="${k}" ${k === st.per ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      ${st.per === 'custom' ? `<label class="f" style="margin:0"><span>From</span><input class="i" type="date" id="csF" value="${d.from}"></label><label class="f" style="margin:0"><span>To</span><input class="i" type="date" id="csT" value="${d.to}"></label>` : `<div class="muted" style="font-size:12.5px;padding-bottom:9px">${fdate(d.from)} – ${fdate(d.to)}</div>`}
    </div></div>
  <div class="cs-k">
    <div class="stat"><span>Opening balance</span><b style="font-size:18px">${fm(d.open)}</b><small>on ${fdate(d.from)}</small></div>
    <div class="stat"><span>Invoiced</span><b style="font-size:18px">${fm(d.invd)}</b><small>in this period</small></div>
    <div class="stat"><span>Paid</span><b style="font-size:18px;color:#1e7a40">${fm(d.paid)}</b><small>${d.lastPay ? 'Last payment ' + fdate(d.lastPay.e.date) : 'No payments yet'}</small></div>
    <div class="stat"><span>Balance due</span><b style="font-size:18px">${esc(cur)} ${fm(d.close)}</b><small>${d.to < today() && Math.abs(d.now - d.close) > 0.004 ? 'Today: ' + fm(d.now) : 'as of ' + fdate(d.to)}</small></div>
    <div class="stat"><span>Overdue</span><b style="font-size:18px;color:${d.overdue > 0 ? '#c0392b' : 'inherit'}">${fm(d.overdue)}</b><small>${d.plan && d.plan.over > 0 ? '<span style="color:#c0392b">Plan instalments overdue ' + fm(d.plan.over) + '</span>' : d.plan && d.plan.next ? 'Next instalment ' + fdate(d.plan.next.it.date) : 'past due date'}</small></div></div>
  ${dr.length ? `<div class="card" style="border-left:4px solid #d58b0a;background:#fff8ea;margin-bottom:14px;padding:12px 16px"><b>${dr.length} draft invoice${dr.length > 1 ? 's' : ''} (${esc(cur)} ${fm(drT)}) ${dr.length > 1 ? 'are' : 'is'} not on this statement.</b> <span class="muted">A statement only counts issued invoices – open ${dr.length > 1 ? 'them' : 'it'} and press Issue / Send: ${dr.map(v => `<a href="#" onclick="INV.edit('${v.id}');return false" style="font-weight:700;color:var(--g)">${esc(v.no || 'draft')}</a>`).join(', ')}</span></div>` : ''}
  <div class="cs-tabs">${[['month', '📅 Monthly'], ['tx', '📜 Transactions'], ['sched', '🗓 Payment schedule']].map(([k, l]) => `<button class="${st.tab === k ? 'on' : ''}" onclick="CSTM.tab('${k}')">${l}</button>`).join('')}
    <div class="cs-pdf" style="margin-left:auto">PDF includes: <label><input type="checkbox" data-pdf="m" ${st.pdf.m ? 'checked' : ''}>Monthly</label><label><input type="checkbox" data-pdf="t" ${st.pdf.t ? 'checked' : ''}>Transactions</label><label><input type="checkbox" data-pdf="s" ${st.pdf.s ? 'checked' : ''}>Payment schedule</label></div></div>
  <div id="csB">${st.tab === 'tx' ? txHtml(d) : st.tab === 'sched' ? schedHtml(d) : monthHtml(d)}</div></div>`;
  const on = (sel, ev, f) => { const e = $(sel); if (e) e[ev] = f; };
  on('#csCo', 'onchange', (e) => { st.co = e.target.value; view(); });
  on('#csPer', 'onchange', (e) => { st.per = e.target.value; st.month = ''; view(); });
  on('#csF', 'onchange', (e) => { st.from = e.target.value; view(); }); on('#csT', 'onchange', (e) => { st.to = e.target.value; view(); });
  $$('[data-pdf]').forEach(b => b.onchange = () => { st.pdf[b.dataset.pdf] = b.checked; });
}
function monthHtml(d) {
  const mx = Math.max(1, ...d.M.map(m => Math.max(m.inv, m.paid)));
  return `<div class="card" style="margin-bottom:14px"><h3 style="margin-top:0">Invoiced and paid each month</h3>
    <div class="cs-bars">${d.M.map(m => `<div class="b" title="${mlabel(m.m)}: invoiced ${fm(m.inv)}, paid ${fm(m.paid)}" onclick="CSTM.month('${m.m}')"><div class="pr"><i style="height:${Math.round(m.inv / mx * 118)}px;background:#5f666d"></i><i style="height:${Math.round(m.paid / mx * 118)}px;background:#0a8a4a"></i></div><span>${mlabel(m.m)}</span></div>`).join('')}</div>
    <div class="cs-lg"><span><i style="background:#5f666d"></i>Invoiced</span><span><i style="background:#0a8a4a"></i>Paid</span><span>Tap a month to see its transactions</span></div></div>
  <table class="list cs-t"><thead><tr><th>Month</th><th class="n">Opening balance</th><th class="n">Invoiced</th><th class="n">Paid</th><th class="n">Closing balance</th><th class="n">Entries</th></tr></thead><tbody>
  ${d.M.map(m => `<tr class="lk" onclick="CSTM.month('${m.m}')"><td><b>${MONL[+m.m.slice(5, 7) - 1]} ${m.m.slice(0, 4)}</b></td><td class="n">${fm(m.ob)}</td><td class="n">${m.inv ? fm(m.inv) : '–'}</td><td class="n" style="color:#1e7a40">${m.paid ? fm(m.paid) : '–'}</td><td class="n"><b>${fm(m.cb)}</b></td><td class="n muted">${m.n || ''}</td></tr>`).join('')}
  <tr class="h"><td>Total</td><td class="n">${fm(d.open)}</td><td class="n">${fm(d.invd)}</td><td class="n">${fm(d.paid)}</td><td class="n">${esc(d.cur)} ${fm(d.close)}</td><td></td></tr></tbody></table>`;
}
function txHtml(d) {
  const T = st.month ? d.tx.filter(r => r.x.e.date.slice(0, 7) === st.month) : d.tx;
  const ob = st.month ? (d.M.find(m => m.m === st.month) || {}).ob : d.open, cb = st.month ? (d.M.find(m => m.m === st.month) || {}).cb : d.close;
  return `${st.month ? `<div style="display:flex;gap:10px;align-items:center;margin-bottom:10px"><b>${MONL[+st.month.slice(5, 7) - 1]} ${st.month.slice(0, 4)}</b><button class="btn sm" onclick="CSTM.month('')">Show the whole period</button></div>` : ''}
  <table class="list cs-t"><thead><tr><th style="width:100px">Date</th><th style="width:100px">Type</th><th>Reference</th><th>Details</th><th class="n">Invoiced</th><th class="n">Paid</th><th class="n">Balance</th></tr></thead><tbody>
  <tr class="h"><td>${fdate(st.month ? st.month + '-01' : d.from)}</td><td></td><td></td><td>Opening balance</td><td></td><td></td><td class="n">${fm(ob)}</td></tr>
  ${T.map(r => `<tr class="lk" onclick="ACC._open && ACC._open['${r.x.e.src}'] ? ACC._open['${r.x.e.src}']('${r.x.e.srcId}') : (window.INV && '${r.x.e.src}'.match(/invoice|payment/) && INV.edit('${r.x.e.srcId}'))"><td>${fdate(r.x.e.date)}</td><td><span class="ac-src ${r.x.e.src}">${esc(SRC[r.x.e.src] || r.x.e.src)}</span></td><td>${esc(r.x.e.ref || '')}</td><td>${esc(r.x.e.memo || '')}</td><td class="n">${r.x.amt > 0 ? fm(r.x.amt) : ''}</td><td class="n" style="color:#1e7a40">${r.x.amt < 0 ? fm(-r.x.amt) : ''}</td><td class="n"><b>${fm(r.run)}</b></td></tr>`).join('') || '<tr><td colspan="7" class="muted">No transactions in this period.</td></tr>'}
  <tr class="h"><td></td><td></td><td></td><td>Closing balance</td><td class="n">${fm(T.filter(r => r.x.amt > 0).reduce((s, r) => s + r.x.amt, 0))}</td><td class="n">${fm(-T.filter(r => r.x.amt < 0).reduce((s, r) => s + r.x.amt, 0))}</td><td class="n">${esc(d.cur)} ${fm(cb)}</td></tr></tbody></table>`;
}
function schedHtml(d) {
  const P = d.plan, open = d.inv.filter(x => x.i.bal > 0.004), paidInv = d.inv.filter(x => x.i.bal <= 0.004).slice(-10).reverse();
  const plan = P ? `<div class="card" style="margin-bottom:14px"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center"><div><h3 style="margin:0">🗓 Payment plan</h3><div class="muted" style="font-size:12.5px">${P.items.length} instalments · payments from ${fdate(P.p.start)} count towards this plan${P.p.note ? ' · ' + esc(P.p.note) : ''}</div></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">${P.next ? `<button class="btn" onclick="CSTM.remind()">💬 Payment reminder</button>` : ''}<button class="btn" onclick="CSTM.plan()">✏️ Edit plan</button></div></div>
    <div class="cs-prog"><i style="width:${P.total ? Math.min(100, Math.round(P.got / P.total * 100)) : 0}%"></i></div>
    <div style="display:flex;gap:22px;flex-wrap:wrap;font-size:13.5px;margin-bottom:10px"><span>Plan total <b>${esc(d.cur)} ${fm(P.total)}</b></span><span>Paid <b style="color:#1e7a40">${fm(P.got)}</b></span><span>Remaining <b>${fm(P.left)}</b></span>${P.over > 0 ? `<span>Overdue <b style="color:#c0392b">${fm(P.over)}</b></span>` : ''}${P.next ? `<span>Next: <b>${fdate(P.next.it.date)}</b> – ${fm(P.next.left)}</span>` : '<span style="color:#1e7a40;font-weight:700">✓ Plan fully paid</span>'}</div>
    <table class="list cs-t"><thead><tr><th>#</th><th>Due date</th><th>Note</th><th class="n">Amount</th><th class="n">Paid</th><th>Paid on</th><th class="n">Balance</th><th>Status</th></tr></thead><tbody>
    ${P.items.map((r, i) => `<tr><td>${i + 1}</td><td><b>${fdate(r.it.date)}</b></td><td>${esc(r.it.note || '')}</td><td class="n">${fm(r.amt)}</td><td class="n" style="color:#1e7a40">${r.paid ? fm(r.paid) : '–'}</td><td>${r.on ? fdate(r.on) : ''}</td><td class="n">${fm(r.left)}</td><td>${pill(r.st)}</td></tr>`).join('')}</tbody></table></div>`
    : `<div class="card" style="margin-bottom:14px;display:flex;gap:14px;align-items:center;flex-wrap:wrap"><div style="font-size:32px">🗓</div><div style="flex:1;min-width:240px"><h3 style="margin:0 0 4px">No payment plan yet</h3><div class="muted" style="font-size:13px">Agree instalments with the customer (for example ${esc(d.cur)} ${fm(Math.max(0, d.now) / 3 || 0)} a month for 3 months). Payments you record on invoices are set against the instalments automatically, and the plan shows what is paid, due and overdue.</div></div><button class="btn pri" onclick="CSTM.plan()">➕ Create payment plan</button></div>`;
  return plan + `<div class="card"><h3 style="margin-top:0">🧾 Invoice due dates</h3>${open.length ? `<table class="list cs-t"><thead><tr><th>Invoice</th><th>Date</th><th>Due date</th><th class="n">Amount</th><th class="n">Paid</th><th class="n">Balance</th><th>Status</th><th></th></tr></thead><tbody>
    ${open.map(x => `<tr class="lk" onclick="INV.edit('${x.v.id}')"><td><b>${esc(x.v.no)}</b></td><td>${fdate(x.v.date)}</td><td><b>${fdate(x.due)}</b>${x.i.st === 'Overdue' ? `<br><small style="color:#c0392b">${x.i.days} days late</small>` : ''}</td><td class="n">${fm(x.i.t.grand)}</td><td class="n" style="color:#1e7a40">${x.i.paid ? fm(x.i.paid) : '–'}</td><td class="n"><b>${fm(x.i.bal)}</b></td><td>${pill(x.i.st)}</td><td><button class="btn sm pri" onclick="event.stopPropagation();INV.pay('${x.v.id}')">💵 Payment</button></td></tr>`).join('')}
    <tr class="h"><td colspan="5">Total outstanding on invoices</td><td class="n">${esc(d.cur)} ${fm(open.reduce((s, x) => s + x.i.bal, 0))}</td><td colspan="2"></td></tr></tbody></table>` : '<p class="muted" style="margin:0">No unpaid invoices. 👍</p>'}
    ${paidInv.length ? `<h4 style="margin:16px 0 6px">Recently paid</h4><table class="list cs-t"><tbody>${paidInv.map(x => `<tr class="lk" onclick="INV.edit('${x.v.id}')"><td>${esc(x.v.no)}</td><td>${fdate(x.v.date)}</td><td class="n">${fm(x.i.t.grand)}</td><td>${pill('Paid')} ${x.last ? '<small class="muted">on ' + fdate(x.last) + '</small>' : ''}</td></tr>`).join('')}</tbody></table>` : ''}</div>`;
}

/* ---------- payment plan editor ---------- */
let PW = null;
function planEdit() {
  const c = clientOf(st.id), d = build(c), ex = d.plan && d.plan.p, t = today();
  PW = ex ? JSON.parse(JSON.stringify(ex)) : { id: uid(), clientId: c.id, companyId: d.cid, start: t, note: '', items: [], createdAt: Date.now() };
  const nx = addM(t.slice(0, 7) + '-01', 1);
  openModal(`<h2>🗓 ${ex ? 'Edit' : 'Create'} payment plan</h2><p class="s">${esc(c.name)} · ${esc(co(d.cid).name)} · balance due today <b>${esc(d.cur)} ${fm(d.now)}</b></p>
    <div class="card" style="background:#f7faf8;margin-bottom:12px"><b style="font-size:13px">Quick fill</b><div class="grid g4" style="margin-top:8px">
      <label class="f"><span>Total amount</span><input class="i" id="ppAmt" type="number" step="0.01" value="${r2(Math.max(0, d.now))}"></label>
      <label class="f"><span>Instalments</span><input class="i" id="ppN" type="number" min="1" max="60" value="3"></label>
      <label class="f"><span>Every</span><select class="i" id="ppF"><option value="1m">Month</option><option value="2w">2 weeks</option><option value="1w">Week</option><option value="3m">3 months</option></select></label>
      <label class="f"><span>First due date</span><input class="i" id="ppD" type="date" value="${nx}"></label></div>
      <button class="btn sm" onclick="CSTM._gen()">⚡ Make instalments</button></div>
    <div class="grid g2"><label class="f"><span>Count payments received from</span><input class="i" id="ppS" type="date" value="${PW.start}"></label><label class="f"><span>Note (shown on the statement)</span><input class="i" id="ppNote" value="${esc(PW.note || '')}" placeholder="e.g. Agreed with Mr. Ahmed on the phone"></label></div>
    <div id="ppRows"></div>
    <div style="display:flex;gap:10px;margin-top:14px;flex-wrap:wrap"><button class="btn pri" onclick="CSTM._save()">💾 Save plan</button>${ex ? '<button class="btn danger" onclick="CSTM._del()">🗑 Delete plan</button>' : ''}<button class="btn ghost" onclick="QP.closeModal()">Cancel</button></div>`);
  rows();
}
function rows() {
  const tot = r2(PW.items.reduce((s, x) => s + num(x.amount), 0));
  $('#ppRows').innerHTML = `<table class="list cs-t" style="margin-top:6px"><thead><tr><th>#</th><th>Due date</th><th class="n">Amount</th><th>Note</th><th></th></tr></thead><tbody>
    ${PW.items.map((x, i) => `<tr><td>${i + 1}</td><td><input class="i" type="date" data-pi="${i}" data-k="date" value="${esc(x.date)}"></td><td><input class="i" type="number" step="0.01" data-pi="${i}" data-k="amount" value="${esc(x.amount)}" style="text-align:right;max-width:130px"></td><td><input class="i" data-pi="${i}" data-k="note" value="${esc(x.note || '')}"></td><td><button class="btn sm ghost" onclick="CSTM._rm(${i})">✕</button></td></tr>`).join('') || '<tr><td colspan="5" class="muted">No instalments yet – use Quick fill or add a row.</td></tr>'}
    <tr class="h"><td></td><td><button class="btn sm" onclick="CSTM._add()">➕ Add instalment</button></td><td class="n">${fm(tot)}</td><td colspan="2"></td></tr></tbody></table>`;
  $$('#ppRows [data-pi]').forEach(e => e.oninput = () => { PW.items[+e.dataset.pi][e.dataset.k] = e.value; if (e.dataset.k === 'amount') { const t = $('#ppRows tr.h .n'); if (t) t.textContent = fm(PW.items.reduce((s, x) => s + num(x.amount), 0)); } });
}
function gen() {
  const amt = num($('#ppAmt').value), n = Math.max(1, Math.min(60, Math.round(num($('#ppN').value)))), f = $('#ppF').value, d0 = $('#ppD').value || today();
  if (amt <= 0) return toast('Enter the total amount');
  const each = Math.floor(amt / n * 100) / 100; PW.items = [];
  for (let i = 0; i < n; i++) { const d = f === '1m' ? addM(d0, i) : f === '3m' ? addM(d0, i * 3) : addD(d0, i * (f === '2w' ? 14 : 7)); PW.items.push({ id: uid(), date: d, amount: String(i === n - 1 ? r2(amt - each * (n - 1)) : each), note: 'Instalment ' + (i + 1) + ' of ' + n }); }
  rows();
}
function save() {
  PW.start = $('#ppS').value || today(); PW.note = $('#ppNote').value.trim();
  PW.items = PW.items.filter(x => x.date && num(x.amount) > 0).map(x => Object.assign({ id: x.id || uid() }, x));
  if (!PW.items.length) return toast('Add at least one instalment');
  PW.updatedAt = Date.now(); const L = PP().plans, i = L.findIndex(x => x.id === PW.id); if (i >= 0) L[i] = PW; else L.push(PW);
  X.save(true); closeModal(); toast('Payment plan saved'); st.tab = 'sched'; view();
}
function delPlan() { if (!confirm('Delete this payment plan? Payments and invoices are not changed.')) return; PP().plans = PP().plans.filter(x => x.id !== PW.id); X.save(true); closeModal(); toast('Payment plan deleted'); view(); }

/* ---------- PDF ---------- */
function pdfDoc() {
  const c = clientOf(st.id), d = build(c), k = co(d.cid), cur = d.cur;
  const { jsPDF } = window.jspdf, doc = new jsPDF({ unit: 'mm', format: 'a4' }), W = 210, M = 14, col = X.hex2rgb(k.color || '#006938');
  const clean = (s) => String(s ?? '').replace(/[–—]/g, '-').replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, '').trim();
  doc.setFillColor(...col); doc.rect(0, 0, W, 30, 'F');
  let lx = M; try { const lg = k.logo; if (lg && /^data:image\/(png|jpe?g)/.test(lg)) { doc.addImage(lg, lg.includes('png') ? 'PNG' : 'JPEG', M, 5, 20, 20); lx = M + 24; } } catch (e) { }
  doc.setTextColor(255); doc.setFont('helvetica', 'bold'); (window.QPfit ? QPfit(doc, clean(k.name), W - lx - M, 15, 10) : doc.setFontSize(14)); doc.text(clean(k.name), lx, 12);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.text(doc.splitTextToSize(clean([k.address, k.phone, k.email].filter(Boolean).join('  |  ')), W - lx - M), lx, 18);
  if (k.ntn) doc.text(clean((k.taxIdLabel || 'TRN') + ': ' + k.ntn), lx, 26);
  doc.setTextColor(30); doc.setFont('helvetica', 'bold'); doc.setFontSize(16); doc.text('CUSTOMER STATEMENT', M, 42);
  doc.setFontSize(9.5); doc.setFont('helvetica', 'normal'); doc.text('Period: ' + fdate(d.from) + ' to ' + fdate(d.to), W - M, 42, { align: 'right' });
  doc.setFont('helvetica', 'bold'); doc.text(clean(c.name), M, 50); doc.setFont('helvetica', 'normal'); doc.setFontSize(8.8);
  let y = 55; [c.company && c.company !== c.name ? c.company : '', addrOf(c), [c.phone || c.mainPhone, c.email].filter(Boolean).join('  |  '), c.trn ? (c.trnLabel || 'TRN') + ': ' + c.trn : ''].filter(Boolean).map(clean).forEach(t => doc.splitTextToSize(t, 120).forEach(s => { doc.text(s, M, y); y += 4.3; }));
  // summary boxes
  y = Math.max(y + 3, 70); const bw = (W - 2 * M - 9) / 4;
  [['Opening balance', fm(d.open)], ['Invoiced', fm(d.invd)], ['Paid', fm(d.paid)], ['Balance due', cur + ' ' + fm(d.close)]].forEach(([l, v], i) => {
    const x = M + i * (bw + 3); doc.setFillColor(...(i === 3 ? col : [244, 247, 245])); doc.roundedRect(x, y, bw, 16, 2, 2, 'F');
    doc.setTextColor(...(i === 3 ? [255, 255, 255] : [100, 100, 100])); doc.setFontSize(8); doc.setFont('helvetica', 'normal'); doc.text(l, x + 3, y + 5.5);
    doc.setFontSize(11.5); doc.setFont('helvetica', 'bold'); doc.text(clean(v), x + 3, y + 12.5); });
  doc.setTextColor(30); y += 24;
  const T = (title, head, body, cs, bold) => {
    if (y > 250) { doc.addPage(); y = 18; }
    doc.setFont('helvetica', 'bold'); doc.setFontSize(11); doc.setTextColor(...col); doc.text(title, M, y); doc.setTextColor(30);
    doc.autoTable({ startY: y + 2, margin: { left: M, right: M, bottom: 16 }, head: [head], body, theme: 'grid', styles: { fontSize: 8.4, cellPadding: 1.7, lineColor: [225, 230, 226], lineWidth: .1 }, headStyles: { fillColor: col, textColor: 255 }, columnStyles: cs,
      didParseCell: (x) => { if (x.section === 'body' && bold && bold(x.row.index, body.length)) { x.cell.styles.fontStyle = 'bold'; x.cell.styles.fillColor = [244, 247, 245]; } } });
    y = doc.lastAutoTable.finalY + 9;
  };
  const R = { halign: 'right' };
  if (st.pdf.m) T('Monthly summary', ['Month', 'Opening', 'Invoiced', 'Paid', 'Closing balance'], d.M.map(m => [MONL[+m.m.slice(5, 7) - 1] + ' ' + m.m.slice(0, 4), fm(m.ob), m.inv ? fm(m.inv) : '-', m.paid ? fm(m.paid) : '-', fm(m.cb)]).concat([['Total', fm(d.open), fm(d.invd), fm(d.paid), fm(d.close)]]), { 1: R, 2: R, 3: R, 4: R }, (i, n) => i === n - 1);
  if (st.pdf.t) T('Transactions', ['Date', 'Type', 'Reference', 'Details', 'Invoiced', 'Paid', 'Balance'], [['', '', '', 'Opening balance', '', '', fm(d.open)]].concat(d.tx.map(r => [fdate(r.x.e.date), clean(SRC[r.x.e.src] || ''), clean(r.x.e.ref || ''), clean(r.x.e.memo || ''), r.x.amt > 0 ? fm(r.x.amt) : '', r.x.amt < 0 ? fm(-r.x.amt) : '', fm(r.run)])).concat([['', '', '', 'Closing balance', fm(d.invd), fm(d.paid), fm(d.close)]]), { 0: { cellWidth: 21 }, 1: { cellWidth: 19 }, 4: R, 5: R, 6: R }, (i, n) => i === 0 || i === n - 1);
  if (st.pdf.s) {
    const P = d.plan;
    if (P) T('Payment schedule' + (P.p.note ? ' - ' + clean(P.p.note) : ''), ['#', 'Due date', 'Amount', 'Paid', 'Paid on', 'Balance', 'Status'], P.items.map((r, i) => [String(i + 1), fdate(r.it.date), fm(r.amt), r.paid ? fm(r.paid) : '-', r.on ? fdate(r.on) : '', fm(r.left), clean(r.st)]).concat([['', 'Total', fm(P.total), fm(P.got), '', fm(P.left), '']]), { 2: R, 3: R, 5: R }, (i, n) => i === n - 1);
    const open = d.inv.filter(x => x.i.bal > 0.004);
    if (open.length) T('Unpaid invoices', ['Invoice', 'Date', 'Due date', 'Amount', 'Paid', 'Balance', 'Status'], open.map(x => [clean(x.v.no), fdate(x.v.date), fdate(x.due), fm(x.i.t.grand), x.i.paid ? fm(x.i.paid) : '-', fm(x.i.bal), x.i.st + (x.i.st === 'Overdue' ? ' (' + x.i.days + ' d)' : '')]).concat([['Total', '', '', '', '', fm(open.reduce((s, x) => s + x.i.bal, 0)), '']]), { 3: R, 4: R, 5: R }, (i, n) => i === n - 1);
  }
  if (y > 268) { doc.addPage(); y = 18; }
  if (k.bank && (k.bank.account || k.bank.iban)) { doc.setFont('helvetica', 'bold'); doc.setFontSize(9.5); doc.text('Bank details for payment', M, y); doc.setFont('helvetica', 'normal'); doc.setFontSize(8.6); [k.bank.title, k.bank.bank, k.bank.account ? 'A/C: ' + k.bank.account : '', k.bank.iban ? 'IBAN: ' + k.bank.iban : ''].filter(Boolean).forEach((t, i) => doc.text(clean(t), M, y + 5 + i * 4.3)); }
  const n = doc.getNumberOfPages(); for (let i = 1; i <= n; i++) { doc.setPage(i); doc.setFontSize(7.8); doc.setTextColor(140); doc.text('Please report any discrepancy within 15 days. Generated ' + fdate(today()) + ' - Page ' + i + ' of ' + n, W / 2, 290, { align: 'center' }); }
  return { doc, d, name: ('Customer statement ' + c.name + ' ' + d.to).replace(/[\/\\:*?"<>|&–]/g, ' ').replace(/\s+/g, ' ').trim() };
}
function pdf() { try { const r = pdfDoc(); download(r.doc.output('blob'), r.name + '.pdf'); return r; } catch (e) { console.error(e); toast('Could not make the PDF: ' + e.message); } }
const phoneOf = (c) => c.phone || c.mainPhone || c.workPhone || '';
function wa(ph, text, cur) { let d = String(ph || '').replace(/\D/g, ''); if (d.startsWith('00')) d = d.slice(2); if (d.startsWith('0')) d = (/^03\d{9}$/.test(d) ? '92' : /^05\d{8}$/.test(d) ? '971' : cur === 'AED' ? '971' : '92') + d.slice(1); return 'https://wa.me/' + d + '?text=' + encodeURIComponent(text); }
function send(how) {
  let r; if (how === 'wa' && window.QPSEND) { try { r = pdfDoc(); } catch (e) { return toast('Could not make the PDF: ' + e.message); } } else { r = pdf(); if (!r) return; } const c = clientOf(st.id), d = r.d, k = co(d.cid);
  const P = d.plan, t = `Dear ${c.primaryContact || c.firstName || c.name},\n\nPlease find your customer statement with ${k.name} for ${fdate(d.from)} to ${fdate(d.to)}.\n\nInvoiced: ${d.cur} ${fm(d.invd)}\nPaid: ${d.cur} ${fm(d.paid)}\nBalance due: ${d.cur} ${fm(d.close)}${P && P.next ? `\nNext instalment: ${d.cur} ${fm(P.next.left)} on ${fdate(P.next.it.date)}` : ''}\n\nThank you for your payments. If you have any question about this statement, please contact us.\n\nRegards,\n${k.name}${k.phone ? '\n' + k.phone : ''}`;
  if (how === 'wa') { const ph = (/wa\.me\/(\d*)/.exec(wa(phoneOf(c), '', d.cur)) || [])[1] || ''; if (window.QPSEND) return QPSEND.whatsapp({ phone: ph, text: t, blob: r.doc.output('blob'), name: r.name + '.pdf' }); window.open(wa(phoneOf(c), t, d.cur), '_blank'); toast('PDF downloaded – attach it in WhatsApp'); }
  else { location.href = 'mailto:' + encodeURIComponent(c.email || '') + '?subject=' + encodeURIComponent('Customer statement – ' + k.name) + '&body=' + encodeURIComponent(t); toast('PDF downloaded – attach it to the email'); }
}
function remind() {
  const c = clientOf(st.id), d = build(c), P = d.plan; if (!P || !P.next) return; const k = co(d.cid);
  const t = `Dear ${c.primaryContact || c.firstName || c.name},\n\nThis is a friendly reminder that your instalment of ${d.cur} ${fm(P.next.left)} ${P.next.it.date < today() ? 'was due on' : 'is due on'} ${fdate(P.next.it.date)}.${P.over > 0 ? `\nOverdue amount: ${d.cur} ${fm(P.over)}.` : ''}\nRemaining on your payment plan: ${d.cur} ${fm(P.left)}.\n\nThank you,\n${k.name}${k.phone ? '\n' + k.phone : ''}`;
  if (!phoneOf(c)) { navigator.clipboard && navigator.clipboard.writeText(t); return toast('No mobile number saved – reminder text copied'); }
  window.open(wa(phoneOf(c), t, d.cur), '_blank');
}

/* ---------- entry points: client page, client menu, accounting statement ---------- */
new MutationObserver(() => {
  if (X.view !== 'cledit') return;
  const nm = ($('[data-c="name"]') || {}).value || ''; const c = (S().clients || []).find(x => String(x.name).trim().toLowerCase() === nm.trim().toLowerCase()); if (!c) return;
  const bar = $('#main .top .clsend'); if (bar && !bar.querySelector('.csHook')) { const b = document.createElement('button'); b.className = 'btn csHook'; b.innerHTML = '📒 Customer statement'; b.onclick = () => open(c.id); bar.insertBefore(b, bar.firstChild); }
  const bl = $('#main .bal'); if (bl && !bl.parentNode.querySelector('.csLink')) { const a = document.createElement('a'); a.className = 'csLink'; a.textContent = '📒 View statement →'; a.style.cssText = 'display:inline-block;margin-top:4px;font-size:12.5px;font-weight:700;color:var(--g);cursor:pointer'; a.onclick = () => open(c.id); bl.after(a); }
}).observe($('#main'), { childList: true, subtree: true });
new MutationObserver(() => {
  const m = $('#clMenu'); if (!m || m.querySelector('.csM')) return;
  const id = (m.innerHTML.match(/CL\.edit\('([^']+)'\)/) || [])[1]; if (!id) return;
  const a = document.createElement('a'); a.className = 'csM'; a.textContent = '📒 Customer statement'; a.onclick = () => { m.remove(); open(id); };
  const first = m.querySelector('a'); first ? first.after(a) : m.appendChild(a);
}).observe(document.body, { childList: true });
function open(id) { st.id = ''; X.go('cstmt', id); }
X.VIEWS.cstmt = (id) => view(id);
new MutationObserver(() => { if (X.view === 'cstmt') $$('#nav a').forEach(a => a.classList.toggle('on', a.dataset.v === 'clients')); }).observe($('#main'), { childList: true });
window.CSTM = { open, pdf, send, remind, plan: planEdit, tab: (t) => { st.tab = t; view(); }, month: (m) => { st.month = m; st.tab = 'tx'; view(); }, _gen: gen, _save: save, _del: delPlan, _rm: (i) => { PW.items.splice(i, 1); rows(); }, _add: () => { const l = PW.items[PW.items.length - 1]; PW.items.push({ id: uid(), date: l ? addM(l.date, 1) : today(), amount: l ? l.amount : '', note: '' }); rows(); }, _doc: pdfDoc };
})();
