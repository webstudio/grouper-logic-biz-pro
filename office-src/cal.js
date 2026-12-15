/* ================= QuotePro – Job Calendar ================= */
(function () {
'use strict';
const X = window.QPX; if (!X) return;
const { esc, $, $$, toast, openModal, closeModal, today, fdate, addDays } = X;
const S = () => X.S;
const co = (id) => X.co(id) || S().companies[0];
const mem = (id) => (S().team || []).find(m => m.id === id);
const pad = (n) => String(n).padStart(2, '0');
const ymd = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const isOpen = (j) => !['Completed', 'Cancelled'].includes(j.status);
const initials = (n) => String(n || '?').trim().split(/\s+/).filter(w => !/^(mr|ms|mrs|dr|eng|engr)\.?$/i.test(w)).slice(0, 2).map(w => w[0]).join('').toUpperCase();
const dayOfTs = (ts) => { if (!ts) return ''; const d = new Date(ts); return ymd(d.getFullYear(), d.getMonth(), d.getDate()); };
const daysBetween = (a, b) => Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 864e5);

/* ---------- styles ---------- */
const css = document.createElement('style');
css.textContent = `
.cl-bar{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:12px}
.cl-bar h2{margin:0 8px 0 0;font-size:20px;min-width:190px}
.cl-grid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));border-left:1px solid var(--line);border-top:1px solid var(--line);background:#fff;border-radius:10px;overflow:hidden}
.cl-dow{background:#f0f4f1;font-size:11.5px;font-weight:700;color:var(--mut);text-align:center;padding:7px 0;border-right:1px solid var(--line);border-bottom:1px solid var(--line);text-transform:uppercase;letter-spacing:.5px}
.cl-day{min-height:118px;border-right:1px solid var(--line);border-bottom:1px solid var(--line);padding:4px 5px 6px;position:relative;cursor:pointer;display:flex;flex-direction:column;gap:3px}
.cl-day:hover{background:#fafcfb}.cl-day.out{background:#f7f8f7}.cl-day.out .dn{color:#b8c0bb}
.cl-day.we{background:#fbfcfb}.cl-day.over{outline:2px dashed var(--g);outline-offset:-3px;background:var(--g2)}
.cl-day .dn{font-size:12px;font-weight:700;color:#556;display:flex;justify-content:space-between;align-items:center}
.cl-day.td .dn span{background:var(--g);color:#fff;border-radius:50%;width:22px;height:22px;display:inline-flex;align-items:center;justify-content:center}
.cl-day .add{opacity:0;font-size:14px;color:var(--g);font-weight:700;padding:0 3px}.cl-day:hover .add{opacity:1}
.cl-ch{font-size:11px;line-height:1.25;padding:2px 5px;border-radius:4px;border-left:3px solid var(--c);background:var(--t);color:#1d2722;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:grab}
.cl-ch:hover{filter:brightness(.96)}.cl-ch.done{opacity:.55;text-decoration:line-through}.cl-ch.late{box-shadow:inset 0 0 0 1px #c0392b;color:#a12b20}
.cl-ch.cont{border-left-style:dotted}
.cl-more{font-size:11px;color:var(--g);font-weight:600;padding-left:3px}
.cl-mini .cl-day{min-height:78px}.cl-mini .cl-ch{font-size:10.5px;padding:1px 4px}
.cl-leg{display:flex;gap:12px;flex-wrap:wrap;font-size:12px;color:var(--mut);margin-top:10px}
.cl-leg i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:4px;vertical-align:-1px}
.cl-ag .d{font-weight:700;margin:14px 0 6px;color:var(--g);font-size:13px}
.cl-ag .r{display:grid;grid-template-columns:4px 1fr auto;gap:10px;align-items:center;background:#fff;border:1px solid var(--line);border-radius:8px;padding:9px 12px;margin-bottom:6px;cursor:pointer}
.cl-ag .r>i{align-self:stretch;border-radius:3px}
.cl-av{width:20px;height:20px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;color:#fff;font-size:9px;font-weight:700;border:2px solid #fff;margin-left:-5px}
.cl-av:first-child{margin-left:0}
@media (max-width:900px){.cl-day{min-height:80px}.cl-ch{font-size:10px}}
`;
document.head.appendChild(css);

/* ---------- nav ---------- */
const jobsNav = $('#nav a[data-v="jobs"]');
if (jobsNav) jobsNav.insertAdjacentHTML('afterend', '<a data-v="calendar">📅 <span>Job Calendar</span></a>');
new MutationObserver(() => { if (X.view === 'calendar') $$('#nav a').forEach(a => a.classList.toggle('on', a.dataset.v === 'calendar')); }).observe($('#main'), { childList: true });

/* ---------- job → date range ---------- */
function range(j) {
  let a = j.start || dayOfTs(j.createdAt) || today();
  let b = j.status === 'Completed' ? (j.completedAt || j.due || a) : (j.due || a);
  if (b < a) b = a;
  if (daysBetween(a, b) > 62) b = addDays(a, 62);
  return [a, b];
}
const stOrder = { Urgent: 0, High: 1, Normal: 2, Low: 3 };
function jobsFiltered(f) {
  return (S().jobs || []).filter(j => j.status !== 'Cancelled' || f.showCancelled)
    .filter(j => !f.company || j.companyId === f.company)
    .filter(j => !f.member || (f.member === '_none' ? !(j.assignees || []).length : (j.assignees || []).includes(f.member)))
    .filter(j => !f.status || (f.status === 'open' ? isOpen(j) : j.status === f.status))
    .sort((x, y) => (range(x)[0] < range(y)[0] ? -1 : range(x)[0] > range(y)[0] ? 1 : (stOrder[x.priority] ?? 2) - (stOrder[y.priority] ?? 2)));
}
function byDay(jobs, from, to) {
  const m = {};
  jobs.forEach(j => { const [a, b] = range(j); let d = a < from ? from : a; const end = b > to ? to : b; while (d <= end) { (m[d] = m[d] || []).push({ j, first: d === a, last: d === b }); d = addDays(d, 1); } });
  return m;
}

/* ---------- month grid (shared by module + dashboard) ---------- */
function monthHTML(y, mo, opt) {
  opt = opt || {};
  const T = today(), first = new Date(y, mo, 1), off = (first.getDay() + 6) % 7;
  const start = addDays(ymd(y, mo, 1), -off);
  const weeks = Math.ceil((off + new Date(y, mo + 1, 0).getDate()) / 7);
  const end = addDays(start, weeks * 7 - 1);
  const map = byDay(jobsFiltered(opt.f || {}), start, end);
  const max = opt.compact ? 2 : 4;
  let h = `<div class="cl-grid ${opt.compact ? 'cl-mini' : ''}">${DOW.map(d => `<div class="cl-dow">${d}</div>`).join('')}`;
  for (let i = 0; i < weeks * 7; i++) {
    const d = addDays(start, i), inM = +d.slice(5, 7) === mo + 1, L = map[d] || [], we = i % 7 >= 5;
    h += `<div class="cl-day ${inM ? '' : 'out'} ${we ? 'we' : ''} ${d === T ? 'td' : ''}" data-day="${d}" onclick="CAL.day('${d}')">
      <div class="dn"><span>${+d.slice(8)}</span>${opt.compact ? (L.length ? `<small style="font-weight:600;color:var(--mut)">${L.length}</small>` : '') : '<b class="add" title="New job on this day" onclick="event.stopPropagation();CAL.newOn(\'' + d + '\')">＋</b>'}</div>
      ${L.slice(0, max).map(({ j, first }) => chip(j, d, first, opt.compact)).join('')}${L.length > max ? `<div class="cl-more">+${L.length - max} more</div>` : ''}</div>`;
  }
  return h + '</div>';
}
function chip(j, d, first, compact) {
  const c = co(j.companyId), late = isOpen(j) && j.due && j.due < today() && d >= j.due;
  const who = (j.assignees || []).map(id => (mem(id) || {}).name).filter(Boolean).join(', ');
  const label = (first || compact ? '' : '↳ ') + (j.title || j.no);
  return `<div class="cl-ch ${j.status === 'Completed' ? 'done' : ''} ${late ? 'late' : ''} ${first ? '' : 'cont'}" style="--c:${c.color};--t:${X.tint(c.color, .86)}" draggable="${compact ? 'false' : 'true'}" data-job="${j.id}" data-from="${d}"
    title="${esc(j.no + ' – ' + (j.title || '') + '\n' + c.name + (j.client?.name ? '\nClient: ' + j.client.name : '') + '\nStatus: ' + j.status + (who ? '\nTeam: ' + who : '') + (j.due ? '\nDue: ' + fdate(j.due) : ''))}"
    onclick="event.stopPropagation();JOB.edit('${j.id}')">${j.status === 'Completed' ? '✓ ' : j.priority === 'Urgent' ? '❗ ' : ''}${esc(label)}</div>`;
}
function bindDnD(root, after) {
  $$('.cl-ch[draggable="true"]', root).forEach(ch => ch.addEventListener('dragstart', (e) => { e.dataTransfer.setData('text/plain', ch.dataset.job + '|' + ch.dataset.from); }));
  $$('.cl-day', root).forEach(day => {
    day.addEventListener('dragover', (e) => { e.preventDefault(); day.classList.add('over'); });
    day.addEventListener('dragleave', () => day.classList.remove('over'));
    day.addEventListener('drop', (e) => {
      e.preventDefault(); day.classList.remove('over');
      const [id, from] = (e.dataTransfer.getData('text/plain') || '').split('|'); const j = (S().jobs || []).find(x => x.id === id); if (!j || !from) return;
      const delta = daysBetween(from, day.dataset.day); if (!delta) return;
      const [a] = range(j);
      j.start = addDays(a, delta); if (j.due) j.due = addDays(j.due, delta);
      j.log = j.log || []; j.log.unshift({ at: Date.now(), text: `Rescheduled to ${fdate(j.start)}${j.due ? ' – ' + fdate(j.due) : ''} (calendar)` });
      j.updatedAt = Date.now(); X.save(true); toast(`${j.no} moved to ${fdate(j.start)}`); after();
    });
  });
}

/* ---------- module view ---------- */
const now = new Date();
let st = { y: now.getFullYear(), m: now.getMonth(), view: 'month', f: { company: '', member: '', status: '' } };
function vCal(arg) {
  if (arg && /^\d{4}-\d{2}/.test(arg)) { st.y = +arg.slice(0, 4); st.m = +arg.slice(5, 7) - 1; }
  const f = st.f, T = today();
  const from = ymd(st.y, st.m, 1), to = ymd(st.y, st.m, new Date(st.y, st.m + 1, 0).getDate());
  const inMonth = jobsFiltered(f).filter(j => { const [a, b] = range(j); return a <= to && b >= from; });
  const late = inMonth.filter(j => isOpen(j) && j.due && j.due < T).length;
  $('#main').innerHTML = `<div class="top"><h1>📅 Job Calendar</h1><button class="btn" onclick="JOB.go()">🛠 Jobs board</button><button class="btn pri" onclick="CAL.newOn('${T}')">➕ New job</button></div>
  <div class="wrap">
  <div class="cl-bar"><button class="btn" onclick="CAL.nav(-1)">‹</button><h2>${MONTHS[st.m]} ${st.y}</h2><button class="btn" onclick="CAL.nav(1)">›</button><button class="btn" onclick="CAL.nav(0)">Today</button>
    <span style="flex:1"></span>
    <select class="i" id="clC" style="width:auto"><option value="">All companies</option>${S().companies.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select>
    <select class="i" id="clM" style="width:auto"><option value="">All team</option><option value="_none">⚠ Unassigned</option>${(S().team || []).map(m => `<option value="${m.id}">${esc(m.name)}</option>`).join('')}</select>
    <select class="i" id="clS" style="width:auto"><option value="">All statuses</option><option value="open">Open jobs</option>${['New', 'Assigned', 'In Progress', 'On Hold', 'Completed'].map(s => `<option>${s}</option>`).join('')}</select>
    <div class="jb-view"><button data-cv="month" class="${st.view === 'month' ? 'on' : ''}">▦ Month</button><button data-cv="agenda" class="${st.view === 'agenda' ? 'on' : ''}">☰ Agenda</button></div></div>
  <p class="muted" style="margin:-4px 0 10px">${inMonth.length} job${inMonth.length === 1 ? '' : 's'} this month • ${inMonth.filter(j => j.status === 'Completed').length} completed${late ? ` • <b style="color:#c0392b">${late} late</b>` : ''}${st.view === 'month' ? ' • drag a job to another day to reschedule • click a day for details' : ''}</p>
  <div id="clBody">${st.view === 'month' ? monthHTML(st.y, st.m, { f }) : agendaHTML(inMonth, from, to)}</div>
  <div class="cl-leg">${S().companies.map(c => `<span><i style="background:${c.color}"></i>${esc(c.name)}</span>`).join('')}<span>✓ completed</span><span style="color:#c0392b">red outline = late</span></div></div>`;
  $('#clC').value = f.company; $('#clM').value = f.member; $('#clS').value = f.status;
  [['#clC', 'company'], ['#clM', 'member'], ['#clS', 'status']].forEach(([id, k]) => $(id).onchange = () => { st.f[k] = $(id).value; vCal(); });
  $$('.jb-view button[data-cv]').forEach(b => b.onclick = () => { st.view = b.dataset.cv; vCal(); });
  if (st.view === 'month') bindDnD($('#clBody'), () => vCal());
}
function agendaHTML(L, from, to) {
  if (!L.length) return '<div class="card empty">No jobs this month. <a href="#" onclick="CAL.newOn(\'' + today() + '\');return false" style="color:var(--g)">Create a job</a></div>';
  const map = byDay(L, from, to), T = today();
  return '<div class="cl-ag">' + Object.keys(map).sort().map(d => `<div class="d">${d === T ? '📍 Today — ' : ''}${new Date(d + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</div>`
    + map[d].map(({ j, first, last }) => { const c = co(j.companyId), late = isOpen(j) && j.due && j.due < T; return `<div class="r" onclick="JOB.edit('${j.id}')"><i style="background:${c.color}"></i><div><b>${esc(j.title || j.no)}</b> <small class="muted">${esc(j.no)}${first ? ' • starts' : ''}${last && j.due ? ' • due' : ''}</small><div style="font-size:12px;color:var(--mut)">${esc(c.name)}${j.client?.name ? ' • ' + esc(j.client.name) : ''}${j.site ? ' • 📍 ' + esc(j.site.split('\n')[0]) : ''}</div></div>
      <div style="display:flex;gap:8px;align-items:center"><span style="display:inline-flex">${(j.assignees || []).map(id => { const m = mem(id); return m ? `<span class="cl-av" style="background:${m.color}" title="${esc(m.name)}">${esc(initials(m.name))}</span>` : ''; }).join('')}</span><span class="jb-st ${j.status.split(' ')[0]}">${esc(j.status)}</span>${late ? '<b style="color:#c0392b;font-size:12px">late</b>' : ''}</div></div>`; }).join('')).join('') + '</div>';
}
function dayPanel(d) {
  const L = byDay(jobsFiltered(X.view === 'calendar' ? st.f : {}), d, d)[d] || [];
  openModal(`<h2>${new Date(d + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</h2><p class="s">${L.length} job${L.length === 1 ? '' : 's'} on this day</p>
  <div class="cl-ag">${L.map(({ j, first, last }) => { const c = co(j.companyId); return `<div class="r" onclick="QP.closeModal();JOB.edit('${j.id}')"><i style="background:${c.color}"></i><div><b>${esc(j.title || j.no)}</b><div style="font-size:12px;color:var(--mut)">${esc(j.no)} • ${esc(c.name)}${j.client?.name ? ' • ' + esc(j.client.name) : ''}${first ? ' • starts today' : ''}${last && j.due ? ' • due today' : ''}</div></div><span class="jb-st ${j.status.split(' ')[0]}">${esc(j.status)}</span></div>`; }).join('') || '<p class="muted">Nothing scheduled.</p>'}</div>
  <div style="display:flex;gap:10px;justify-content:space-between;margin-top:14px"><button class="btn" onclick="QP.closeModal();CAL.open('${d}')">📅 Open in calendar</button><div style="display:flex;gap:10px"><button class="btn ghost" onclick="QP.closeModal()">Close</button><button class="btn pri" onclick="CAL.newOn('${d}')">➕ New job on this day</button></div></div>`);
}
function newOn(d) { closeModal(); JOB.create('', { doc: { start: d, due: d } }); }

/* ---------- dashboard widget ---------- */
let mini = { y: now.getFullYear(), m: now.getMonth() };
function miniHTML() {
  const from = ymd(mini.y, mini.m, 1), to = ymd(mini.y, mini.m, new Date(mini.y, mini.m + 1, 0).getDate());
  const n = jobsFiltered({}).filter(j => { const [a, b] = range(j); return a <= to && b >= from; }).length;
  return `<div class="hm-card" id="hmCal" style="margin-bottom:14px"><h3>📅 Job calendar — ${MONTHS[mini.m]} ${mini.y} <span class="n">${n}</span>
    <span style="margin-left:auto;display:flex;gap:6px;align-items:center"><button class="btn sm" onclick="CAL.miniNav(-1)">‹</button><button class="btn sm" onclick="CAL.miniNav(0)">Today</button><button class="btn sm" onclick="CAL.miniNav(1)">›</button><a onclick="CAL.open('${from}')" style="margin-left:6px">Full calendar →</a></span></h3>
    ${monthHTML(mini.y, mini.m, { compact: true })}</div>`;
}
function miniNav(d) {
  if (d === 0) { mini = { y: new Date().getFullYear(), m: new Date().getMonth() }; }
  else { const x = new Date(mini.y, mini.m + d, 1); mini = { y: x.getFullYear(), m: x.getMonth() }; }
  const el = $('#hmCal'); if (el) el.outerHTML = miniHTML();
}
// inject into the dashboard every time it renders
new MutationObserver(() => {
  if (X.view !== 'home' || $('#hmCal')) return;
  const grid = $('#main .hm-grid'); if (grid) grid.insertAdjacentHTML('beforebegin', miniHTML());
}).observe($('#main'), { childList: true });

Object.assign(X.VIEWS, { calendar: vCal });
window.CAL = {
  open: (d) => X.go('calendar', d), day: dayPanel, newOn, miniNav,
  nav: (d) => { if (d === 0) { st.y = new Date().getFullYear(); st.m = new Date().getMonth(); } else { const x = new Date(st.y, st.m + d, 1); st.y = x.getFullYear(); st.m = x.getMonth(); } vCal(); }
};
if (X.view === 'home' && !$('#hmCal')) { const grid = $('#main .hm-grid'); if (grid) grid.insertAdjacentHTML('beforebegin', miniHTML()); }
})();
