/* ================= QuotePro – Home dashboard ================= */
(function () {
'use strict';
const X = window.QPX; if (!X) return;
const { esc, $, $$, toast, today, fdate, addDays } = X;
const S = () => X.S;
const co = (id) => X.co(id) || S().companies[0];
const num = (v) => { const n = parseFloat(String(v).replace(/,/g, '')); return isFinite(n) ? n : 0; };
const curOfCo = (cid) => co(cid).currency || S().settings.currency || 'Rs.';
const fm = (n) => num(n).toLocaleString('en-US', { minimumFractionDigits: +S().settings.decimals || 0, maximumFractionDigits: +S().settings.decimals || 0 });
const invInfo = (v) => window.INV && INV._info ? INV._info(v) : { t: X.calc(v), bal: 0, st: v.state || '', days: 0 };
const dueOf = (v) => v.dueDate || addDays(v.date, v.dueDays || 0);
const mem = (id) => (S().team || []).find(m => m.id === id);
const initials = (n) => String(n || '?').trim().split(/\s+/).filter(w => !/^(mr|ms|mrs|dr|eng|engr)\.?$/i.test(w)).slice(0, 2).map(w => w[0]).join('').toUpperCase();
const av = (m) => m ? `<span class="hm-av" style="background:${m.color || '#1d6b3a'}" title="${esc(m.name)}">${esc(initials(m.name))}</span>` : '';
const isOpen = (j) => !['Completed', 'Cancelled'].includes(j.status);

/* ---------- styles ---------- */
const css = document.createElement('style');
css.textContent = `
.hm-hello{display:flex;justify-content:space-between;align-items:flex-end;gap:12px;flex-wrap:wrap;margin-bottom:14px}
.hm-hello h2{margin:0;font-size:22px}.hm-hello p{margin:2px 0 0;color:var(--mut)}
.hm-kpi{display:grid;grid-template-columns:repeat(6,1fr);gap:12px;margin-bottom:14px}
.hm-k{background:#fff;border:1px solid var(--line);border-radius:12px;padding:14px 16px;position:relative;overflow:hidden;cursor:pointer;transition:box-shadow .15s}
.hm-k:hover{box-shadow:0 6px 18px rgba(0,0,0,.06)}
.hm-k span{font-size:12px;color:var(--mut);display:block}.hm-k b{font-size:21px;display:block;margin-top:4px;white-space:nowrap}
.hm-k small{font-size:11.5px;color:var(--mut)}.hm-k i{position:absolute;right:12px;top:10px;font-style:normal;font-size:20px;opacity:.85}
.hm-k.g b{color:#1d6b3a}.hm-k.r b{color:#c0392b}.hm-k.a b{color:#a76800}
.hm-grid{display:grid;grid-template-columns:1.25fr 1fr;gap:14px;align-items:start}
.hm-col{display:flex;flex-direction:column;gap:14px}
.hm-card{background:#fff;border:1px solid var(--line);border-radius:12px;padding:16px 18px}
.hm-card h3{margin:0 0 12px;font-size:15px;display:flex;align-items:center;gap:8px}
.hm-card h3 .n{background:var(--g2);color:var(--g);border-radius:10px;padding:1px 8px;font-size:12px}
.hm-card h3 a{margin-left:auto;font-size:12.5px;font-weight:400;color:var(--g);cursor:pointer}
.hm-job{display:grid;grid-template-columns:4px 1fr auto;gap:12px;align-items:center;padding:10px 0;border-top:1px solid #eef2ef}
.hm-job:first-of-type{border-top:0}
.hm-job .bar{align-self:stretch;border-radius:3px}
.hm-job b{display:block;font-size:13.5px;cursor:pointer}.hm-job small{color:var(--mut);font-size:12px}
.hm-av{width:24px;height:24px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;color:#fff;font-size:10px;font-weight:700;border:2px solid #fff;margin-left:-6px}
.hm-av:first-child{margin-left:0}
.hm-al{display:flex;gap:10px;align-items:flex-start;padding:9px 10px;border-radius:8px;margin-bottom:6px;cursor:pointer;font-size:13px}
.hm-al:hover{filter:brightness(.98)}
.hm-al.red{background:#fdecea}.hm-al.amb{background:#fff4e0}.hm-al.blu{background:#eff0f0}.hm-al.grn{background:#e8f5ec}
.hm-al .ic{font-size:16px;line-height:1.2}.hm-al .tx{flex:1}.hm-al .tx small{display:block;color:#666;font-size:11.5px}.hm-al .am{font-weight:700;white-space:nowrap}
.hm-qa{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.hm-qa button{display:flex;flex-direction:column;align-items:center;gap:4px;padding:12px 6px;border:1px solid var(--line);background:#fafcfb;border-radius:10px;cursor:pointer;font-size:12.5px}
.hm-qa button:hover{border-color:var(--g);background:var(--g2)}.hm-qa button span{font-size:20px}
.hm-tm{display:flex;align-items:center;gap:10px;padding:6px 0;font-size:13px}
.hm-tm .tag{margin-left:auto;font-size:11px;padding:2px 8px;border-radius:9px;font-weight:600}
.hm-mini{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.hm-mini div{background:#f6f8f6;border-radius:8px;padding:10px}.hm-mini span{font-size:11.5px;color:var(--mut);display:block}.hm-mini b{font-size:15px}
.hm-empty{color:var(--mut);font-size:13px;padding:6px 0 2px}
@media (max-width:1200px){.hm-kpi{grid-template-columns:repeat(3,1fr)}.hm-grid{grid-template-columns:1fr}}
@media (max-width:700px){.hm-kpi{grid-template-columns:repeat(2,1fr)}}
`;
document.head.appendChild(css);

/* ---------- nav ---------- */
$('#nav').insertAdjacentHTML('afterbegin', '<a data-v="home">🏠 <span>Dashboard</span></a>');

/* ---------- scope (currency groups) ---------- */
function scopes() {
  const byCur = {}; S().companies.forEach(c => { const k = curOfCo(c.id); (byCur[k] = byCur[k] || []).push(c.id); });
  return Object.entries(byCur).sort((a, b) => b[1].length - a[1].length).map(([cur, ids]) => ({ v: 'cur:' + cur, label: `All ${cur} companies`, ids, cur }))
    .concat(S().companies.map(c => ({ v: c.id, label: c.name, ids: [c.id], cur: curOfCo(c.id) })));
}
let scopeV = '';
const scope = () => { const L = scopes(); return L.find(x => x.v === scopeV) || L[0]; };

/* ---------- view ---------- */
function vHome() {
  const sc = scope(), ids = sc.ids, cur = sc.cur, T = today(), m = (n) => cur + ' ' + fm(n);
  const inS = (cid) => ids.includes(cid);
  // money today
  const tx = window.FIN ? FIN._all().filter(t => inS(t.companyId) && t.status !== 'unpaid') : [];
  const tIn = tx.filter(t => t.type === 'income' && t.date === T), tEx = tx.filter(t => t.type === 'expense' && t.date === T);
  const inc = tIn.reduce((s, t) => s + num(t.amount), 0), exp = tEx.reduce((s, t) => s + num(t.amount), 0);
  const cash = window.FIN && S().fin ? (S().fin.accounts || []).filter(a => inS(a.companyId) && !a.closed).reduce((s, a) => s + FIN._bal(a), 0) : null;
  // invoices
  const INVS = (S().invoices || []).filter(v => inS(v.companyId)).map(v => ({ v, x: invInfo(v), due: dueOf(v) })).filter(o => !['Draft', 'Cancelled', 'Paid'].includes(o.x.st) && o.x.bal > 0);
  const dueToday = INVS.filter(o => o.due === T), overdue = INVS.filter(o => o.due < T).sort((a, b) => a.due.localeCompare(b.due)), dueSoon = INVS.filter(o => o.due > T && o.due <= addDays(T, 3));
  const recvAll = INVS.reduce((s, o) => s + o.x.bal, 0);
  // bills
  const BILLS = (S().fin && S().fin.txns || []).filter(t => t.type === 'expense' && t.status === 'unpaid' && inS(t.companyId));
  const billsDue = BILLS.filter(t => t.dueDate && t.dueDate <= T);
  // jobs
  const J = (S().jobs || []).filter(j => inS(j.companyId));
  const todayJobs = J.filter(j => isOpen(j) && ((j.start && j.start <= T && (!j.due || j.due >= T)) || j.start === T || j.due === T || j.status === 'In Progress'))
    .sort((a, b) => ({ Urgent: 0, High: 1, Normal: 2, Low: 3 }[a.priority] ?? 2) - ({ Urgent: 0, High: 1, Normal: 2, Low: 3 }[b.priority] ?? 2));
  const doneToday = J.filter(j => j.status === 'Completed' && j.completedAt === T);
  const jobsOver = J.filter(j => isOpen(j) && j.due && j.due < T);
  const unassigned = J.filter(j => isOpen(j) && !(j.assignees || []).length);
  const needCert = J.filter(j => j.status === 'Completed' && !(S().certs || []).some(c => c.jobId === j.id));
  // quotations
  const Q = (S().quotes || []).filter(q => inS(q.companyId));
  const qExp = Q.filter(q => q.status === 'Sent' && addDays(q.date, q.validDays) >= T && addDays(q.date, q.validDays) <= addDays(T, 3));
  const qFollow = Q.filter(q => q.status === 'Sent' && q.date <= addDays(T, -7) && addDays(q.date, q.validDays) >= T);
  // month
  const ym = T.slice(0, 7);
  const mQ = Q.filter(q => q.date.startsWith(ym)), mAcc = Q.filter(q => q.status === 'Accepted' && (q.date || '').startsWith(ym));
  const mInv = (S().invoices || []).filter(v => inS(v.companyId) && v.date.startsWith(ym) && !['Draft', 'Cancelled'].includes(v.state));
  const mCol = tx.filter(t => t.type === 'income' && t.date.startsWith(ym)).reduce((s, t) => s + num(t.amount), 0);
  const mExp = tx.filter(t => t.type === 'expense' && t.date.startsWith(ym)).reduce((s, t) => s + num(t.amount), 0);

  // alerts
  const A = [];
  dueToday.forEach(o => A.push(['amb', '⏰', `Invoice ${o.v.no} due today`, o.v.client?.name || '', m(o.x.bal), `INV.edit('${o.v.id}')`]));
  overdue.slice(0, 6).forEach(o => A.push(['red', '🔴', `Invoice ${o.v.no} overdue ${o.x.days} day${o.x.days === 1 ? '' : 's'}`, (o.v.client?.name || '') + ' • due ' + fdate(o.due), m(o.x.bal), `INV.edit('${o.v.id}')`]));
  if (overdue.length > 6) A.push(['red', '🔴', `+ ${overdue.length - 6} more overdue invoices`, 'See Finance → Receivables', '', `FIN.go('recv')`]);
  billsDue.forEach(t => A.push([t.dueDate < T ? 'red' : 'amb', '📤', `Bill to pay${t.dueDate < T ? ' (overdue)' : ' today'}: ${t.payee || t.category}`, (t.ref ? t.ref + ' • ' : '') + 'due ' + fdate(t.dueDate), curOfCo(t.companyId) + ' ' + fm(t.amount), `FIN.go('pay')`]));
  jobsOver.forEach(j => A.push(['red', '🛠', `Job ${j.no} is past its due date`, (j.title || '') + ' • due ' + fdate(j.due), '', `JOB.edit('${j.id}')`]));
  dueSoon.forEach(o => A.push(['blu', '📅', `Invoice ${o.v.no} due ${fdate(o.due)}`, o.v.client?.name || '', m(o.x.bal), `INV.edit('${o.v.id}')`]));
  qExp.forEach(q => A.push(['blu', '📋', `Quotation ${q.no} expires ${fdate(addDays(q.date, q.validDays))}`, q.client?.name || '', m(X.calc(q).grand), `QP.go('edit','${q.id}')`]));
  qFollow.filter(q => !qExp.includes(q)).slice(0, 4).forEach(q => A.push(['blu', '📞', `Follow up quotation ${q.no}`, (q.client?.name || '') + ' • sent ' + fdate(q.date), '', `QP.go('edit','${q.id}')`]));
  unassigned.slice(0, 3).forEach(j => A.push(['amb', '👷', `Job ${j.no} has no team assigned`, j.title || '', '', `JOB.edit('${j.id}')`]));
  needCert.slice(0, 3).forEach(j => A.push(['grn', '📜', `Completion certificate pending — ${j.no}`, j.client?.name || '', '', `CERT.forJob('${j.id}')`]));

  // team
  const team = (S().team || []).filter(mm => (mm.status || 'Active') === 'Active' && (!mm.companies || !mm.companies.length || mm.companies.some(c => inS(c))));
  const busy = (mid) => todayJobs.filter(j => (j.assignees || []).includes(mid));

  const hr = new Date().getHours(), hi = hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';
  const jobRow = (j, done) => {
    const c = co(j.companyId), late = !done && j.due && j.due < T;
    return `<div class="hm-job"><div class="bar" style="background:${c.color}"></div><div><b onclick="JOB.edit('${j.id}')">${esc(j.title || j.no)}</b>
      <small>${esc(j.no)} • ${esc(j.client?.name || c.name)}${j.site ? ' • 📍 ' + esc(j.site.split('\n')[0]) : ''}</small>
      <div style="margin-top:4px;display:flex;align-items:center;gap:8px"><span style="display:inline-flex">${(j.assignees || []).map(id => av(mem(id))).join('') || '<small style="color:#c0392b">Unassigned</small>'}</span>
      <small>${done ? '✓ Completed today' : `${esc(j.status)}${j.due ? ' • due ' + fdate(j.due) : ''}`}</small>${late ? '<small style="color:#c0392b;font-weight:600">• late</small>' : ''}${!done && j.priority && j.priority !== 'Normal' ? `<small style="font-weight:700;color:${j.priority === 'Urgent' ? '#c0392b' : j.priority === 'High' ? '#a76800' : '#888'}">• ${j.priority}</small>` : ''}</div></div>
      <div style="display:flex;gap:6px">${done ? `<button class="btn sm" onclick="CERT.forJob('${j.id}')">📜 Certificate</button>` : `${j.status !== 'In Progress' ? `<button class="btn sm" onclick="HOME.status('${j.id}','In Progress')">▶ Start</button>` : ''}<button class="btn sm pri" onclick="HOME.status('${j.id}','Completed')">✓ Done</button>`}</div></div>`;
  };

  $('#main').innerHTML = `<div class="top"><h1>🏠 Dashboard</h1><select class="i" id="hmScope" style="width:auto">${scopes().map(s => `<option value="${s.v}" ${s.v === sc.v ? 'selected' : ''}>${esc(s.label)}</option>`).join('')}</select><button class="btn" onclick="HOME.refresh()">↻ Refresh</button></div>
  <div class="wrap">
  <div class="hm-hello"><div><h2>${hi}${S().settings.ownerName ? ', ' + esc(S().settings.ownerName) : ''} 👋</h2><p>${new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} — ${todayJobs.length} job${todayJobs.length === 1 ? '' : 's'} on today, ${A.filter(a => a[0] === 'red' || a[0] === 'amb').length} item${A.filter(a => a[0] === 'red' || a[0] === 'amb').length === 1 ? '' : 's'} need attention.</p></div></div>
  <div class="hm-kpi">
    <div class="hm-k g" onclick="FIN.go('tx')"><i>💵</i><span>Today's income</span><b>${esc(m(inc))}</b><small>${tIn.length} payment${tIn.length === 1 ? '' : 's'} received</small></div>
    <div class="hm-k r" onclick="FIN.go('tx')"><i>🧾</i><span>Today's expenses</span><b>${esc(m(exp))}</b><small>${tEx.length} expense${tEx.length === 1 ? '' : 's'}</small></div>
    <div class="hm-k ${inc - exp >= 0 ? 'g' : 'r'}" onclick="FIN.go('dash')"><i>📈</i><span>Today's net</span><b>${esc(m(inc - exp))}</b><small>Month: ${esc(m(mCol - mExp))}</small></div>
    <div class="hm-k" onclick="JOB.go()"><i>🛠</i><span>Jobs scheduled today</span><b>${todayJobs.length}</b><small>${doneToday.length} completed today</small></div>
    <div class="hm-k ${overdue.length || dueToday.length ? 'r' : ''}" onclick="FIN.go('recv')"><i>⏰</i><span>Dues today / overdue</span><b>${esc(m(dueToday.reduce((s, o) => s + o.x.bal, 0) + overdue.reduce((s, o) => s + o.x.bal, 0)))}</b><small>${dueToday.length} due today • ${overdue.length} overdue</small></div>
    <div class="hm-k" onclick="FIN.go('acc')"><i>🏦</i><span>Cash & bank</span><b>${cash === null ? '—' : esc(m(cash))}</b><small>Receivable ${esc(m(recvAll))}</small></div>
  </div>
  <div class="hm-grid"><div class="hm-col">
    <div class="hm-card"><h3>🛠 Today's scheduled jobs <span class="n">${todayJobs.length}</span><a onclick="JOB.go()">All jobs →</a></h3>
      ${todayJobs.length ? todayJobs.map(j => jobRow(j)).join('') : `<div class="hm-empty">No jobs scheduled for today. <a href="#" onclick="JOB.create();return false" style="color:var(--g)">Create a job</a></div>`}</div>
    <div class="hm-card"><h3>✅ Completed today <span class="n">${doneToday.length}</span>${needCert.length ? `<a onclick="QP.go('certs')">${needCert.length} need a certificate →</a>` : ''}</h3>
      ${doneToday.length ? doneToday.map(j => jobRow(j, true)).join('') : '<div class="hm-empty">No jobs completed yet today.</div>'}</div>
    <div class="hm-card"><h3>💳 Today's transactions <a onclick="FIN.go('tx')">Finance →</a></h3>
      ${tIn.length + tEx.length ? `<table class="list" style="border:0"><tbody>${tIn.concat(tEx).map(t => `<tr><td>${t.type === 'income' ? '<b style="color:#1d6b3a">＋</b>' : '<b style="color:#c0392b">－</b>'} ${esc(t.category || '')}</td><td style="font-size:12.5px">${esc(t.payee || '')}<div style="font-size:11px;color:var(--mut)">${esc(t.ref || '')}</div></td><td style="text-align:right;font-weight:600;color:${t.type === 'income' ? '#1d6b3a' : '#c0392b'}">${esc(curOfCo(t.companyId) + ' ' + fm(t.amount))}</td></tr>`).join('')}</tbody></table>`
        : `<div class="hm-empty">Nothing recorded today. <a href="#" onclick="FIN.tx('expense');return false" style="color:var(--g)">Add an expense</a></div>`}</div>
  </div>
  <div class="hm-col">
    <div class="hm-card"><h3>🔔 Alerts & dues <span class="n" style="${A.some(a => a[0] === 'red') ? 'background:#fdecea;color:#c0392b' : ''}">${A.length}</span></h3>
      ${A.length ? A.map(([cl, ic, t, s, amt, go]) => `<div class="hm-al ${cl}" onclick="${go}"><span class="ic">${ic}</span><div class="tx">${esc(t)}<small>${esc(s)}</small></div>${amt ? `<span class="am">${esc(amt)}</span>` : ''}</div>`).join('') : '<div class="hm-empty">🎉 All clear — nothing due or overdue.</div>'}</div>
    <div class="hm-card"><h3>⚡ Quick actions</h3><div class="hm-qa">
      <button onclick="QP.go('new')"><span>📋</span>Quotation</button><button onclick="INV.new()"><span>🧾</span>Invoice</button><button onclick="PR.new()"><span>📑</span>Proposal</button>
      <button onclick="JOB.create()"><span>🛠</span>Job</button><button onclick="FIN.tx('expense')"><span>➖</span>Expense</button><button onclick="CL.edit('new')"><span>👤</span>Client</button></div></div>
    <div class="hm-card"><h3>👷 Team today <a onclick="QP.go('team')">Team →</a></h3>
      ${team.length ? team.map(mm => { const B = busy(mm.id); return `<div class="hm-tm">${av(mm).replace('margin-left:-6px', '')}<span><b>${esc(mm.name)}</b><br><small style="color:var(--mut)">${esc(B.length ? B.map(j => j.no).join(', ') : mm.role || '')}</small></span><span class="tag" style="${B.length ? 'background:#fff4e0;color:#a76800' : 'background:#e8f5ec;color:#1d6b3a'}">${B.length ? 'On job' : 'Free'}</span></div>`; }).join('') : '<div class="hm-empty">No team members yet.</div>'}</div>
    <div class="hm-card"><h3>📆 This month</h3><div class="hm-mini">
      <div><span>Quotations made</span><b>${mQ.length}</b></div><div><span>Accepted value</span><b>${esc(m(mAcc.reduce((s, q) => s + X.calc(q).grand, 0)))}</b></div>
      <div><span>Invoiced</span><b>${esc(m(mInv.reduce((s, v) => s + invInfo(v).t.grand, 0)))}</b></div><div><span>Collected</span><b style="color:#1d6b3a">${esc(m(mCol))}</b></div>
      <div><span>Expenses</span><b style="color:#c0392b">${esc(m(mExp))}</b></div><div><span>Jobs completed</span><b>${J.filter(j => j.status === 'Completed' && (j.completedAt || '').startsWith(ym)).length}</b></div></div></div>
  </div></div></div>`;
  $('#hmScope').onchange = () => { scopeV = $('#hmScope').value; vHome(); };
}

/* ---------- job quick status ---------- */
function setStatus(id, s) {
  const j = (S().jobs || []).find(x => x.id === id); if (!j || j.status === s) return;
  j.log = j.log || []; j.log.unshift({ at: Date.now(), text: 'Status: ' + j.status + ' → ' + s + ' (from dashboard)' });
  j.status = s;
  if (s === 'Completed') { j.completedAt = today(); (j.tasks || []).forEach(t => t.done = true); }
  if (s === 'In Progress' && !j.start) j.start = today();
  j.updatedAt = Date.now(); X.save(true); toast(j.no + ' → ' + s); vHome();
  if (s === 'Completed' && window.CERT) setTimeout(() => CERT.promptFor(id), 120);
}

Object.assign(X.VIEWS, { home: vHome });
window.HOME = { refresh: () => X.go('home'), status: setStatus };
new MutationObserver(() => { if (X.view === 'home') $$('#nav a').forEach(a => a.classList.toggle('on', a.dataset.v === 'home')); }).observe($('#main'), { childList: true });
if (X.view === 'list' && !document.querySelector('.lock')) X.go('home');
})();
