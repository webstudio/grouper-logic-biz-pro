/* ================= QuotePro – Team & Jobs / Projects module ================= */
(function () {
'use strict';
const X = window.QPX; if (!X) return;
const { esc, $, $$, toast, download, openModal, closeModal, uid, clone, today, fdate, calc, money, addDays } = X;
const S = () => X.S;
const co = (id) => X.co(id);
S().team = S().team || []; S().jobs = S().jobs || [];

/* ---------- styles ---------- */
const css = document.createElement('style');
css.textContent = `
.tm-av{width:34px;height:34px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;color:#fff;font-weight:700;font-size:13px;flex:none}
.tm-av.sm{width:24px;height:24px;font-size:10px;border:2px solid #fff;margin-left:-6px}
.tm-av.sm:first-child{margin-left:0}
.tm-stack{display:inline-flex;align-items:center}
.tm-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:14px}
.tm-card{background:#fff;border:1px solid var(--line);border-radius:12px;padding:16px;display:flex;flex-direction:column;gap:10px}
.tm-card .hd{display:flex;gap:12px;align-items:center}
.tm-card .hd b{display:block;font-size:15px}
.tm-card .hd small{color:var(--mut)}
.tm-chips{display:flex;flex-wrap:wrap;gap:5px}
.tm-chip{font-size:11px;padding:2px 8px;border-radius:10px;background:#eef2ef;white-space:nowrap}
.tm-kpi{display:flex;gap:16px;font-size:12px;color:var(--mut)}.tm-kpi b{color:var(--ink);font-size:15px;display:block}
.jb-board{display:grid;grid-template-columns:repeat(5,minmax(200px,1fr));gap:12px;overflow-x:auto;padding-bottom:6px}
.jb-col{background:#eef2ef;border-radius:10px;padding:10px;min-height:200px}
.jb-col.over{outline:2px dashed var(--g);background:var(--g2)}
.jb-col h5{margin:0 0 10px;font-size:12px;letter-spacing:.5px;text-transform:uppercase;color:var(--mut);display:flex;justify-content:space-between}
.jb-card{background:#fff;border:1px solid var(--line);border-left:4px solid var(--g);border-radius:8px;padding:10px;margin-bottom:8px;cursor:grab;font-size:12.5px}
.jb-card:hover{box-shadow:0 4px 14px rgba(0,0,0,.08)}
.jb-card b{display:block;font-size:13px;margin:2px 0 4px}
.jb-card .mt{display:flex;justify-content:space-between;align-items:center;margin-top:8px;color:var(--mut);font-size:11.5px}
.jb-pr{font-size:10.5px;font-weight:700;padding:1px 7px;border-radius:9px}
.jb-pr.Low{background:#eef2ef;color:#66736c}.jb-pr.Normal{background:#eff0f0;color:#5f666d}.jb-pr.High{background:#fff3dc;color:#a76800}.jb-pr.Urgent{background:#fdecea;color:#c0392b}
.jb-st{font-size:11.5px;font-weight:600;padding:2px 9px;border-radius:20px;white-space:nowrap}
.jb-st.New{background:#eef2ef}.jb-st.Assigned{background:#eff0f0;color:#5f666d}.jb-st[class*="In"]{background:#fff3dc;color:#8a5a00}.jb-st.On{background:#eff0f0;color:#7a8086}.jb-st.Completed{background:#e3f5e9;color:#1d6b3a}.jb-st.Cancelled{background:#f4f4f4;color:#999;text-decoration:line-through}
.jb-bar{height:6px;background:#eef2ef;border-radius:4px;overflow:hidden}.jb-bar i{display:block;height:100%;background:var(--g)}
.jb-od{color:var(--red);font-weight:600}
.jb-ed{display:grid;grid-template-columns:1.5fr 1fr;gap:14px;align-items:start}
.jb-ed .card h3{margin-top:0}
.jb-mem{display:flex;flex-direction:column;gap:6px;max-height:320px;overflow:auto}
.jb-mem label{display:flex;gap:10px;align-items:center;padding:7px 9px;border:1px solid var(--line);border-radius:8px;cursor:pointer}
.jb-mem label.on{border-color:var(--g);background:var(--g2)}
.jb-mem label small{color:var(--mut);display:block}
.jb-task{display:grid;grid-template-columns:24px 1fr 150px 30px;gap:8px;align-items:center;margin-bottom:6px}
.jb-task.done input.i[data-tk="text"]{text-decoration:line-through;color:var(--mut)}
.jb-log{font-size:12.5px;border-left:2px solid var(--line);padding-left:12px;display:flex;flex-direction:column;gap:8px;max-height:260px;overflow:auto}
.jb-log div small{color:var(--mut);display:block}
.jb-view{display:inline-flex;border:1px solid var(--line);border-radius:8px;overflow:hidden}
.jb-view button{border:0;background:#fff;padding:7px 12px;cursor:pointer}.jb-view button.on{background:var(--g);color:#fff}
@media (max-width:1000px){.jb-ed{grid-template-columns:1fr}.jb-task{grid-template-columns:24px 1fr 30px}.jb-task select{grid-column:2}}
`;
document.head.appendChild(css);

/* ---------- constants & helpers ---------- */
const STATUSES = ['New', 'Assigned', 'In Progress', 'On Hold', 'Completed', 'Cancelled'];
const BOARD = ['New', 'Assigned', 'In Progress', 'On Hold', 'Completed'];
const PRI = ['Low', 'Normal', 'High', 'Urgent'];
const ROLES = ['Project Manager', 'Site Engineer', 'Supervisor', 'Technician', 'Installer', 'Welder', 'Electrician', 'Plumber', 'Agronomist', 'Gardener / Mali', 'Labour', 'Driver', 'Sales', 'Designer', 'Developer', 'SEO / Marketing', 'Accounts', 'Admin'];
const MSTAT = ['Active', 'On leave', 'Inactive'];
const COLORS = ['#1d6b3a', '#5f666d', '#a76800', '#8a8f94', '#c0392b', '#16a085', '#d35400', '#2f3a33', '#7f8c8d', '#b7950b'];
const num = (v) => { const n = parseFloat(String(v).replace(/,/g, '')); return isFinite(n) ? n : 0; };
const key = (s) => String(s || '').trim().toLowerCase();
const initials = (n) => String(n || '?').trim().split(/\s+/).filter(w => !/^(mr|ms|mrs|dr|eng)\.?$/i.test(w)).slice(0, 2).map(w => w[0]).join('').toUpperCase() || '?';
const mem = (id) => S().team.find(m => m.id === id);
const av = (m, sm) => m ? `<span class="tm-av${sm ? ' sm' : ''}" style="background:${m.color || '#1d6b3a'}" title="${esc(m.name + (m.role ? ' – ' + m.role : ''))}">${esc(initials(m.name))}</span>` : '';
const isOpen = (j) => !['Completed', 'Cancelled'].includes(j.status);
const overdue = (j) => isOpen(j) && j.due && j.due < today();
const jobsOf = (mid) => S().jobs.filter(j => (j.assignees || []).includes(mid));
const coName = (id) => { const c = co(id); return c ? c.name : '—'; };
const stCls = (s) => (s || 'New').split(' ')[0];
function nextJobNo(c) {
  const y = new Date().getFullYear(), k = 'J_' + c.id + '_' + y, ct = S().counters;
  ct[k] = (ct[k] || 0) + 1; return `${c.prefix || c.initials || 'JOB'}-JOB-${y}-${String(ct[k]).padStart(4, '0')}`;
}
const log = (j, text) => { j.log = j.log || []; j.log.unshift({ at: Date.now(), text }); };
const memberCos = (m) => (m.companies && m.companies.length) ? m.companies : S().companies.map(c => c.id);
const worksFor = (m, cid) => !m.companies || !m.companies.length || m.companies.includes(cid);

/* ---------- nav ---------- */
const nav = $('#nav'), after = nav.querySelector('a[data-v="proposals"]') || nav.querySelector('a[data-v="clients"]');
after.insertAdjacentHTML('afterend', '<a data-v="jobs">🛠 <span>Jobs & Projects</span></a><a data-v="team">👷 <span>Team</span></a>');
const navMap = { jobedit: 'jobs', team: 'team', jobs: 'jobs', cledit: 'clients' };
new MutationObserver(() => { const v = navMap[X.view]; if (v) $$('#nav a').forEach(a => a.classList.toggle('on', a.dataset.v === v)); }).observe($('#main'), { childList: true });

/* =================================================================== TEAM */
function vTeam() {
  const T = S().team;
  const act = T.filter(m => (m.status || 'Active') === 'Active');
  const openJobs = S().jobs.filter(isOpen);
  const busy = new Set(openJobs.flatMap(j => j.assignees || []));
  $('#main').innerHTML = `<div class="top"><h1>👷 Team</h1><button class="btn" onclick="JOB.go()">🛠 Jobs & Projects</button><button class="btn pri" onclick="TEAM.edit()">➕ Add team member</button></div><div class="wrap">
  <div class="stats"><div class="stat"><span>Team members</span><b>${T.length}</b></div><div class="stat"><span>Active</span><b>${act.length}</b></div><div class="stat"><span>On a job now</span><b>${act.filter(m => busy.has(m.id)).length}</b></div><div class="stat"><span>Free / available</span><b>${act.filter(m => !busy.has(m.id)).length}</b></div></div>
  <div class="filters" style="display:flex;gap:10px;margin:14px 0"><input class="i" id="tmq" placeholder="🔍 Search name, role, phone, skills…" style="flex:1">
    <select class="i" id="tmc" style="width:auto"><option value="">All companies</option>${S().companies.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select>
    <select class="i" id="tms" style="width:auto"><option value="">All statuses</option>${MSTAT.map(s => `<option>${s}</option>`).join('')}</select></div>
  <div id="tmlst"></div></div>`;
  const draw = () => {
    const f = key($('#tmq').value), fc = $('#tmc').value, fs = $('#tms').value;
    const L = T.filter(m => (!fc || worksFor(m, fc)) && (!fs || (m.status || 'Active') === fs) && (!f || [m.name, m.role, m.phone, m.email, m.skills].join(' ').toLowerCase().includes(f)));
    $('#tmlst').innerHTML = L.length ? `<div class="tm-cards">${L.map(m => {
      const J = jobsOf(m.id), op = J.filter(isOpen), od = op.filter(overdue).length, done = J.filter(j => j.status === 'Completed').length;
      const st = m.status || 'Active';
      return `<div class="tm-card"><div class="hd">${av(m)}<div style="flex:1;min-width:0"><b>${esc(m.name)}</b><small>${esc(m.role || '—')}${st !== 'Active' ? ` • <span style="color:var(--red)">${st}</span>` : ''}</small></div></div>
        <div class="tm-chips">${memberCos(m).map(cid => { const c = co(cid); return c ? `<span class="tm-chip" style="background:${c.color}18;color:${c.color}">${esc(c.name)}</span>` : ''; }).join('')}</div>
        ${m.skills ? `<div class="clmini" style="font-size:12px;color:var(--mut)">🧰 ${esc(m.skills)}</div>` : ''}
        <div class="tm-kpi"><div><b>${op.length}</b>Open jobs</div><div><b ${od ? 'class="jb-od"' : ''}>${od}</b>Overdue</div><div><b>${done}</b>Completed</div></div>
        <div style="font-size:12.5px">${m.phone ? '📞 ' + esc(m.phone) : ''}${m.email ? '<br>✉ ' + esc(m.email) : ''}</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:auto"><button class="btn sm pri" onclick="JOB.create('',{assign:'${m.id}'})">🛠 Assign job</button><button class="btn sm" onclick="TEAM.jobs('${m.id}')">📋 Jobs (${J.length})</button><button class="btn sm" onclick="TEAM.edit('${m.id}')">✏️ Edit</button>${m.phone ? `<a class="btn sm" target="_blank" href="https://wa.me/${X.waNumber(m.phone)}">🟢</a>` : ''}</div></div>`;
    }).join('')}</div>`
      : `<div class="card empty"><div style="font-size:42px">👷</div><p>${T.length ? 'No team members match this filter.' : 'Add your engineers, supervisors, technicians and staff — then assign them jobs and projects for any of your companies.'}</p><button class="btn pri" onclick="TEAM.edit()">➕ Add team member</button></div>`;
  };
  ['#tmq', '#tmc', '#tms'].forEach(s => $(s).addEventListener('input', draw)); draw();
}
function editMember(id) {
  const m = id ? clone(mem(id)) : { id: uid(), name: '', role: '', phone: '', email: '', companies: [], skills: '', rate: '', joinDate: today(), status: 'Active', color: COLORS[S().team.length % COLORS.length], notes: '' };
  openModal(`<h2>${id ? 'Edit team member' : 'Add team member'}</h2><p class="s">Team members can be assigned jobs and projects for the companies they work for.</p>
  <div class="grid g2">
    <label class="f">Full name *<input class="i" id="tmN" value="${esc(m.name)}" placeholder="e.g. Engr. Usman Ali"></label>
    <label class="f">Role / designation<input class="i" id="tmR" value="${esc(m.role)}" list="tmRoles" placeholder="e.g. Site Engineer"><datalist id="tmRoles">${ROLES.map(r => `<option value="${esc(r)}">`).join('')}</datalist></label>
    <label class="f">Mobile / WhatsApp<input class="i" id="tmP" value="${esc(m.phone)}" placeholder="03XX XXXXXXX"></label>
    <label class="f">Email<input class="i" id="tmE" type="email" value="${esc(m.email)}"></label>
    <label class="f">Skills / expertise<input class="i" id="tmS" value="${esc(m.skills)}" placeholder="e.g. Tunnel structure, drip installation"></label>
    <label class="f">Daily rate / salary (optional)<input class="i" id="tmRt" value="${esc(m.rate)}"></label>
    <label class="f">Joining date<input class="i" id="tmJ" type="date" value="${esc(m.joinDate)}"></label>
    <label class="f">Status<select class="i" id="tmSt">${MSTAT.map(s => `<option ${s === m.status ? 'selected' : ''}>${s}</option>`).join('')}</select></label>
  </div>
  <label class="f" style="margin-top:10px">Works for which companies? <span class="hint" style="font-weight:400;margin:0">(leave all unticked = all companies)</span></label>
  <div style="display:flex;flex-wrap:wrap;gap:8px;margin:6px 0 10px">${S().companies.map(c => `<label style="display:flex;gap:6px;align-items:center;border:1px solid var(--line);border-radius:8px;padding:6px 10px;cursor:pointer"><input type="checkbox" class="tmCo" value="${c.id}" ${(m.companies || []).includes(c.id) ? 'checked' : ''}> <b style="color:${c.color}">${esc(c.name)}</b></label>`).join('')}</div>
  <div class="grid g2"><label class="f">Colour<div style="display:flex;gap:6px;margin-top:4px">${COLORS.map(c => `<span class="tmCol" data-c="${c}" style="width:24px;height:24px;border-radius:50%;background:${c};cursor:pointer;outline:${c === m.color ? '3px solid #0003' : 'none'}"></span>`).join('')}</div></label>
  <label class="f">Notes<input class="i" id="tmNo" value="${esc(m.notes)}"></label></div>
  <div style="display:flex;gap:10px;justify-content:space-between;margin-top:16px">${id ? `<button class="btn danger" onclick="TEAM.del('${id}')">🗑 Delete</button>` : '<span></span>'}<div style="display:flex;gap:10px"><button class="btn ghost" onclick="QP.closeModal()">Cancel</button><button class="btn pri" id="tmOk">Save member</button></div></div>`);
  $$('.tmCol').forEach(s => s.onclick = () => { m.color = s.dataset.c; $$('.tmCol').forEach(x => x.style.outline = x === s ? '3px solid #0003' : 'none'); });
  $('#tmOk').onclick = () => {
    const name = $('#tmN').value.trim(); if (!name) return alert('Please enter the name.');
    Object.assign(m, { name, role: $('#tmR').value.trim(), phone: $('#tmP').value.trim(), email: $('#tmE').value.trim(), skills: $('#tmS').value.trim(), rate: $('#tmRt').value.trim(),
      joinDate: $('#tmJ').value, status: $('#tmSt').value, notes: $('#tmNo').value.trim(), companies: $$('.tmCo').filter(x => x.checked).map(x => x.value) });
    const i = S().team.findIndex(x => x.id === m.id); if (i >= 0) S().team[i] = m; else S().team.push(m);
    X.save(true); closeModal(); toast('Team member saved'); refresh();
  };
}
function delMember(id) {
  const m = mem(id); if (!m) return; const n = jobsOf(id).filter(isOpen).length;
  if (!confirm(`Delete ${m.name}?` + (n ? `\n\nThey are assigned to ${n} open job(s) — they will be removed from those jobs.` : ''))) return;
  S().jobs.forEach(j => { if ((j.assignees || []).includes(id)) { j.assignees = j.assignees.filter(x => x !== id); if (j.lead === id) j.lead = ''; log(j, m.name + ' removed (deleted from team)'); } });
  S().team = S().team.filter(x => x.id !== id); X.save(true); closeModal(); toast('Deleted'); refresh();
}
function memberJobs(id) { flt.member = id; flt.status = 'open'; X.go('jobs'); }

/* =================================================================== JOBS LIST / BOARD */
let flt = { q: '', company: '', member: '', status: 'open', view: 'board' };
function vJobs() {
  const J = S().jobs, op = J.filter(isOpen), ym = today().slice(0, 7);
  $('#main').innerHTML = `<div class="top"><h1>🛠 Jobs & Projects</h1><button class="btn" onclick="X_TEAM()">👷 Team</button><button class="btn" onclick="JOB.exportXls()">⬇ Export</button><button class="btn pri" onclick="JOB.create()">➕ New job / project</button></div><div class="wrap">
  <div class="stats"><div class="stat"><span>Open jobs</span><b>${op.length}</b></div><div class="stat"><span>In progress</span><b>${J.filter(j => j.status === 'In Progress').length}</b></div><div class="stat"><span>Overdue</span><b ${op.filter(overdue).length ? 'class="jb-od"' : ''}>${op.filter(overdue).length}</b></div><div class="stat"><span>Completed this month</span><b>${J.filter(j => j.status === 'Completed' && (j.completedAt || '').slice(0, 7) === ym).length}</b></div></div>
  <div class="filters" style="display:flex;gap:10px;margin:14px 0;flex-wrap:wrap"><input class="i" id="jbq" placeholder="🔍 Search job #, title, client, site…" style="flex:1;min-width:200px" value="${esc(flt.q)}">
    <select class="i" id="jbc" style="width:auto"><option value="">All companies</option>${S().companies.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select>
    <select class="i" id="jbm" style="width:auto"><option value="">All team members</option><option value="_none">⚠ Unassigned</option>${S().team.map(m => `<option value="${m.id}">${esc(m.name)}</option>`).join('')}</select>
    <select class="i" id="jbs" style="width:auto"><option value="open">Open jobs</option><option value="">All statuses</option>${STATUSES.map(s => `<option>${s}</option>`).join('')}</select>
    <div class="jb-view"><button data-vw="board" class="${flt.view === 'board' ? 'on' : ''}">▦ Board</button><button data-vw="list" class="${flt.view === 'list' ? 'on' : ''}">☰ List</button></div></div>
  <div id="jblst"></div></div>`;
  $('#jbc').value = flt.company; $('#jbm').value = flt.member; $('#jbs').value = flt.status;
  const draw = () => {
    flt = Object.assign(flt, { q: $('#jbq').value, company: $('#jbc').value, member: $('#jbm').value, status: $('#jbs').value });
    const f = key(flt.q);
    const L = J.filter(j => (!flt.company || j.companyId === flt.company) && (!flt.member || (flt.member === '_none' ? !(j.assignees || []).length : (j.assignees || []).includes(flt.member)))
      && (!f || [j.no, j.title, j.client?.name, j.site, j.description].join(' ').toLowerCase().includes(f)));
    const LS = L.filter(j => !flt.status || (flt.status === 'open' ? isOpen(j) : j.status === flt.status));
    if (!J.length) { $('#jblst').innerHTML = `<div class="card empty"><div style="font-size:42px">🛠</div><p>Create a job or project for any of your companies, assign it to your team, track tasks and progress, and send the job details to them on WhatsApp.</p><button class="btn pri" onclick="JOB.create()">➕ Create your first job</button></div>`; return; }
    if (flt.view === 'board') {
      const cols = flt.status && flt.status !== 'open' ? [flt.status] : BOARD;
      $('#jblst').innerHTML = `<div class="jb-board" style="grid-template-columns:repeat(${cols.length},minmax(210px,1fr))">${cols.map(s => { const C = L.filter(j => j.status === s).sort((a, b) => PRI.indexOf(b.priority) - PRI.indexOf(a.priority) || String(a.due || '9').localeCompare(String(b.due || '9'))); return `<div class="jb-col" data-st="${s}"><h5><span>${s}</span><span>${C.length}</span></h5>${C.map(card).join('') || '<div class="clmini" style="font-size:12px;color:var(--mut);text-align:center;padding:20px 0">Drop jobs here</div>'}</div>`; }).join('')}</div><p class="hint">Drag a card to another column to change its status.</p>`;
      dnd();
    } else {
      $('#jblst').innerHTML = LS.length ? `<table class="list"><thead><tr><th>Job #</th><th>Title</th><th>Company</th><th>Client</th><th>Team</th><th>Due</th><th>Progress</th><th>Priority</th><th>Status</th><th></th></tr></thead><tbody>${LS.slice().sort((a, b) => b.createdAt - a.createdAt).map(j => { const c = co(j.companyId); return `<tr>
        <td><a href="#" onclick="JOB.edit('${j.id}');return false" style="color:var(--g);font-weight:600">${esc(j.no)}</a><div style="font-size:11px;color:var(--mut)">${esc(j.kind || 'Job')}</div></td><td>${esc(j.title || '—')}</td>
        <td><span style="color:${c ? c.color : '#333'};font-weight:600">${esc(coName(j.companyId))}</span></td><td>${esc(j.client?.name || '—')}</td>
        <td><span class="tm-stack">${(j.assignees || []).map(id => av(mem(id), 1)).join('') || '<span class="jb-od" style="font-size:12px">Unassigned</span>'}</span></td>
        <td class="${overdue(j) ? 'jb-od' : ''}">${j.due ? fdate(j.due) : '—'}</td><td style="min-width:90px"><div class="jb-bar"><i style="width:${progress(j)}%"></i></div><small>${progress(j)}%</small></td>
        <td><span class="jb-pr ${j.priority}">${j.priority}</span></td><td><span class="jb-st ${stCls(j.status)}">${j.status}</span></td>
        <td><button class="btn sm" onclick="JOB.edit('${j.id}')">✏️ Open</button></td></tr>`; }).join('')}</tbody></table>` : '<div class="card empty">No jobs match this filter.</div>';
    }
  };
  ['#jbq', '#jbc', '#jbm', '#jbs'].forEach(s => $(s).addEventListener('input', draw));
  $$('.jb-view button').forEach(b => b.onclick = () => { flt.view = b.dataset.vw; $$('.jb-view button').forEach(x => x.classList.toggle('on', x === b)); draw(); });
  draw();
}
const progress = (j) => { const T = j.tasks || []; if (j.status === 'Completed') return 100; if (T.length) return Math.round(T.filter(t => t.done).length / T.length * 100); return num(j.progress); };
function card(j) {
  const c = co(j.companyId), T = j.tasks || [];
  return `<div class="jb-card" draggable="true" data-id="${j.id}" style="border-left-color:${c ? c.color : 'var(--g)'}" onclick="JOB.edit('${j.id}')">
    <div style="display:flex;justify-content:space-between;align-items:center"><small style="color:var(--mut)">${esc(j.no)}</small><span class="jb-pr ${j.priority}">${j.priority}</span></div>
    <b>${esc(j.title || 'Untitled job')}</b>
    <div style="color:${c ? c.color : '#333'};font-size:11.5px;font-weight:600">${esc(coName(j.companyId))}</div>
    ${j.client?.name ? `<div style="color:var(--mut)">👤 ${esc(j.client.name)}</div>` : ''}
    ${T.length || num(j.progress) ? `<div class="jb-bar" style="margin-top:7px"><i style="width:${progress(j)}%"></i></div>` : ''}
    <div class="mt"><span class="tm-stack">${(j.assignees || []).map(id => av(mem(id), 1)).join('') || '<span class="jb-od">Unassigned</span>'}</span><span class="${overdue(j) ? 'jb-od' : ''}">${j.due ? '📅 ' + fdate(j.due) : ''}${T.length ? ` • ☑ ${T.filter(t => t.done).length}/${T.length}` : ''}</span></div></div>`;
}
function dnd() {
  $$('.jb-card').forEach(c => c.addEventListener('dragstart', (e) => { e.dataTransfer.setData('text/plain', c.dataset.id); c.style.opacity = .5; }));
  $$('.jb-card').forEach(c => c.addEventListener('dragend', () => { c.style.opacity = 1; }));
  $$('.jb-col').forEach(col => {
    col.addEventListener('dragover', (e) => { e.preventDefault(); col.classList.add('over'); });
    col.addEventListener('dragleave', () => col.classList.remove('over'));
    col.addEventListener('drop', (e) => { e.preventDefault(); col.classList.remove('over'); const j = S().jobs.find(x => x.id === e.dataTransfer.getData('text/plain')); if (j && j.status !== col.dataset.st) { setStatus(j, col.dataset.st); X.save(true); vJobs(); toast(j.no + ' → ' + j.status); } });
  });
}
function setStatus(j, s) {
  if (j.status === s) return;
  log(j, 'Status: ' + j.status + ' → ' + s); j.status = s;
  if (s === 'Completed') { j.completedAt = today(); (j.tasks || []).forEach(t => t.done = true); } else j.completedAt = '';
  if (s === 'In Progress' && !j.start) j.start = today();
  j.updatedAt = Date.now();
}

/* =================================================================== CREATE */
let pendingNew = null;
function create(cid, opts) {
  opts = opts || {};
  if (!cid) {
    pendingNew = opts;
    const cos = opts.assign ? S().companies.filter(c => worksFor(mem(opts.assign) || {}, c.id)) : S().companies;
    return openModal(`<h2>Job / project for which company?</h2><p class="s">The job is numbered and tracked under this company${opts.assign ? ` — assigned to <b>${esc(mem(opts.assign).name)}</b>` : ''}.</p>
    <div class="choose">${cos.map(c => `<div class="opt" style="border-color:${X.tint(c.color, .6)}" onclick="JOB.create('${c.id}')"><img src="${X.logoOf(c)}"><b style="color:${c.color}">${esc(c.name)}</b></div>`).join('')}</div>
    <div style="text-align:right;margin-top:16px"><button class="btn ghost" onclick="QP.closeModal()">Cancel</button></div>`);
  }
  opts = Object.assign({}, pendingNew || {}, opts); pendingNew = null;
  const c = co(cid);
  const j = { id: uid(), no: nextJobNo(c), companyId: cid, kind: 'Job', title: '', client: { name: '', phone: '', address: '' }, site: '', source: null,
    assignees: [], lead: '', priority: 'Normal', status: 'New', start: today(), due: addDays(today(), 7), progress: 0, budget: '', description: '', tasks: [], log: [], createdAt: Date.now(), updatedAt: Date.now() };
  if (opts.client) { j.client = { clientId: opts.client.id, name: opts.client.name, contact: opts.client.contact || '', phone: opts.client.phone || opts.client.mainPhone || '', address: opts.client.address || '' }; j.site = opts.client.shipTo || opts.client.address || ''; }
  if (opts.doc) Object.assign(j, opts.doc);
  if (opts.assign && mem(opts.assign)) { j.assignees = [opts.assign]; j.lead = opts.assign; j.status = 'Assigned'; }
  log(j, 'Job created' + (j.source ? ' from ' + j.source.no : ''));
  if (j.assignees.length) log(j, 'Assigned to ' + j.assignees.map(id => mem(id).name).join(', '));
  S().jobs.push(j); X.save(true); closeModal(); X.go('jobedit', j.id);
}
/* job from a quotation / proposal / invoice: items become tasks */
function fromDoc(kind, id) {
  const list = kind === 'q' ? S().quotes : kind === 'p' ? S().proposals : S().invoices, d = list.find(x => x.id === id); if (!d) return;
  const items = (d.items || []).filter(i => i.type !== 'head' && i.desc).slice(0, 30);
  const tasks = items.map(i => ({ id: uid(), text: i.desc + (num(i.qty) && i.unit ? ` — ${i.qty} ${i.unit}` : ''), done: false, who: '' }));
  const cl = d.client || {};
  const already = S().jobs.find(j => j.source && j.source.id === id && isOpen(j));
  if (already && !confirm(`Job ${already.no} is already open for ${d.no}. Create another one?`)) return X.go('jobedit', already.id);
  create(d.companyId, { doc: { title: d.subject || d.title || d.type || '', kind: kind === 'p' ? 'Project' : 'Job', client: { clientId: cl.clientId, name: cl.name || '', contact: cl.contact || '', phone: cl.phone || '', address: cl.address || '' }, site: cl.shipTo || cl.address || '',
    source: { kind, id, no: d.no }, tasks, budget: String(Math.round(calc(d).grand) || '') } });
}

/* =================================================================== EDITOR */
let cur = null;
function vEdit(id) {
  cur = S().jobs.find(j => j.id === id); if (!cur) return X.go('jobs');
  const j = cur, c = co(j.companyId);
  const team = S().team.filter(m => worksFor(m, j.companyId) || (j.assignees || []).includes(m.id));
  const busy = (mid) => S().jobs.filter(x => x.id !== j.id && isOpen(x) && (x.assignees || []).includes(mid)).length;
  const cls = S().clients;
  const docs = j.client?.name ? [...S().quotes.map(x => ['q', x, 'Quotation']), ...(S().proposals || []).map(x => ['p', x, 'Proposal']), ...(S().invoices || []).map(x => ['i', x, 'Invoice'])].filter(([, x]) => key(x.client?.name) === key(j.client.name)) : [];
  const F = (label, f, o = {}) => `<label class="f" ${o.span ? `style="grid-column:span ${o.span}"` : ''}>${label}${o.ta ? `<textarea class="i" data-j="${f}" rows="${o.rows || 3}" placeholder="${esc(o.ph || '')}">${esc(get(f))}</textarea>` : o.sel ? `<select class="i" data-j="${f}">${o.sel.map(v => { const [val, lbl] = Array.isArray(v) ? v : [v, v]; return `<option value="${esc(val)}" ${String(get(f)) === String(val) ? 'selected' : ''}>${esc(lbl)}</option>`; }).join('')}</select>` : `<input class="i" data-j="${f}" value="${esc(get(f))}" ${o.type ? `type="${o.type}"` : ''} ${o.list ? `list="${o.list}"` : ''} placeholder="${esc(o.ph || '')}">`}</label>`;
  $('#main').innerHTML = `<div class="top"><h1>🛠 ${esc(j.no)} <span class="jb-st ${stCls(j.status)}" style="vertical-align:middle">${j.status}</span> <small class="muted" style="font-size:12px;font-weight:400">✓ Saved</small></h1>
    <button class="btn" onclick="JOB.go()">← All jobs</button><button class="btn" onclick="JOB.send('${j.id}')">🟢 Send to team</button><button class="btn" onclick="JOB.pdf('${j.id}')">📄 Job card PDF</button><button class="btn" onclick="JOB.dup('${j.id}')">⧉ Duplicate</button><button class="btn danger" onclick="JOB.del('${j.id}')">🗑</button></div>
  <div class="wrap"><div class="jb-ed"><div style="display:flex;flex-direction:column;gap:14px">
    <div class="card"><h3>Job details</h3><div class="grid g2">
      ${F('Company', 'companyId', { sel: S().companies.map(x => [x.id, x.name]) })}${F('Type', 'kind', { sel: ['Job', 'Project', 'Site visit / Survey', 'Installation', 'Maintenance', 'Repair', 'Delivery', 'Design', 'Development'] })}
      ${F('Job / project title', 'title', { span: 2, ph: 'e.g. 2-acre high tunnel installation' })}
      ${F('Client', 'client.name', { list: 'jbCl', ph: 'Pick a saved client or type a name' })}${F('Client phone', 'client.phone')}
      ${F('Site / work address', 'site', { ta: 1, rows: 2, span: 2 })}
      ${F('Linked document', 'srcKey', { sel: [['', '— None —']].concat(docs.map(([k, x, l]) => [k + ':' + x.id, `${l} ${x.no} – ${x.subject || x.title || ''}`])).concat(j.source && !docs.some(([k, x]) => x.id === j.source.id) ? [[j.source.kind + ':' + j.source.id, j.source.no]] : []) })}${F('Budget / contract value', 'budget', { type: 'number' })}
      ${F('Priority', 'priority', { sel: PRI })}${F('Status', 'status', { sel: STATUSES })}
      ${F('Start date', 'start', { type: 'date' })}${F('Due date', 'due', { type: 'date' })}
      ${F('Description / instructions for the team', 'description', { ta: 1, rows: 4, span: 2, ph: 'Scope of work, material to carry, client instructions…' })}
    </div><datalist id="jbCl">${cls.map(x => `<option value="${esc(x.name)}">`).join('')}</datalist>
    ${j.source ? `<p class="hint" style="margin-bottom:0">Linked to <a href="#" onclick="JOB.openSrc();return false">${esc(j.source.no)}</a></p>` : ''}</div>
    <div class="card"><h3 style="display:flex;justify-content:space-between;align-items:center">Tasks / checklist <small style="font-weight:400;color:var(--mut);font-size:12px" id="jbProg">${progress(j)}% done</small></h3>
      <div class="jb-bar" style="margin-bottom:12px"><i id="jbBar" style="width:${progress(j)}%"></i></div>
      <div id="jbTasks">${tasksHTML(j)}</div>
      <div style="display:flex;gap:8px;margin-top:6px"><input class="i" id="jbNewT" placeholder="Add a task and press Enter, e.g. Dig foundation pits" style="flex:1"><button class="btn" onclick="JOB.addTask()">➕ Add</button></div>
      ${!(j.tasks || []).length ? `<label class="f" style="margin-top:12px">Progress (when not using tasks) <input type="range" min="0" max="100" step="5" data-j="progress" value="${num(j.progress)}"></label>` : ''}
    </div></div>
    <div style="display:flex;flex-direction:column;gap:14px">
    <div class="card"><h3>👷 Assign team</h3>
      ${team.length ? `<div class="jb-mem">${team.map(m => { const on = (j.assignees || []).includes(m.id), b = busy(m.id); return `<label class="${on ? 'on' : ''}"><input type="checkbox" data-as="${m.id}" ${on ? 'checked' : ''}>${av(m)}<span style="flex:1"><b>${esc(m.name)}</b><small>${esc(m.role || '')}${(m.status || 'Active') !== 'Active' ? ' • ' + m.status : ''}</small></span><small style="color:${b ? '#a76800' : '#1d6b3a'}">${b ? b + ' open job' + (b > 1 ? 's' : '') : 'Free'}</small></label>`; }).join('')}</div>
        <label class="f" style="margin-top:10px">Team lead / in-charge<select class="i" data-j="lead"><option value="">— None —</option>${(j.assignees || []).map(id => mem(id)).filter(Boolean).map(m => `<option value="${m.id}" ${j.lead === m.id ? 'selected' : ''}>${esc(m.name)}</option>`).join('')}</select></label>`
        : `<p class="muted">No team members for ${esc(c ? c.name : 'this company')} yet.</p>`}
      <button class="btn sm" style="margin-top:10px" onclick="TEAM.edit()">➕ Add team member</button></div>
    <div class="card"><h3>📝 Activity</h3><div style="display:flex;gap:8px;margin-bottom:12px"><input class="i" id="jbNote" placeholder="Add an update, e.g. Material delivered to site" style="flex:1"><button class="btn" onclick="JOB.note()">Add</button></div>
      <div class="jb-log">${(j.log || []).map(l => `<div>${esc(l.text)}<small>${new Date(l.at).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</small></div>`).join('') || '<span class="muted">No activity yet.</span>'}</div></div>
    </div></div></div>`;
  $('#jbNewT').addEventListener('keydown', (e) => { if (e.key === 'Enter') addTask(); });
  $('#jbNote').addEventListener('keydown', (e) => { if (e.key === 'Enter') addNote(); });
}
function get(f) {
  if (f === 'srcKey') return cur.source ? cur.source.kind + ':' + cur.source.id : '';
  return f.split('.').reduce((o, k) => (o || {})[k], cur) ?? '';
}
function tasksHTML(j) {
  const as = (j.assignees || []).map(id => mem(id)).filter(Boolean);
  return (j.tasks || []).map((t, i) => `<div class="jb-task ${t.done ? 'done' : ''}"><input type="checkbox" data-tk="done" data-i="${i}" ${t.done ? 'checked' : ''}><input class="i" data-tk="text" data-i="${i}" value="${esc(t.text)}">
    <select class="i" data-tk="who" data-i="${i}"><option value="">Anyone</option>${as.map(m => `<option value="${m.id}" ${t.who === m.id ? 'selected' : ''}>${esc(m.name)}</option>`).join('')}</select>
    <button class="btn sm ghost" title="Remove" onclick="JOB.delTask(${i})">✕</button></div>`).join('') || '<p class="muted" style="margin:0 0 8px">No tasks yet — add the steps of this job.</p>';
}
function touch(rerender) { cur.updatedAt = Date.now(); X.save(); if (rerender) vEdit(cur.id); else { const p = progress(cur); const a = $('#jbProg'), b = $('#jbBar'); if (a) a.textContent = p + '% done'; if (b) b.style.width = p + '%'; } }
function onInput(e) {
  if (X.view !== 'jobedit' || !cur) return;
  const el = e.target, d = el.dataset;
  if (d.j) {
    const f = d.j, v = el.value;
    if (el.tagName === 'SELECT' && e.type !== 'change') return;
    if (f === 'status') { if (e.type !== 'change') return; setStatus(cur, v); return touch(true); }
    if (f === 'srcKey') { if (!v) cur.source = null; else { const [k, id] = v.split(':'), L = k === 'q' ? S().quotes : k === 'p' ? S().proposals : S().invoices, x = L.find(y => y.id === id); cur.source = { kind: k, id, no: x ? x.no : id }; } return touch(); }
    if (f === 'companyId') { if (e.type !== 'change') return; cur.companyId = v; log(cur, 'Company changed to ' + coName(v)); return touch(true); }
    const path = f.split('.'); let o = cur; while (path.length > 1) { const k = path.shift(); o[k] = o[k] || {}; o = o[k]; } o[path[0]] = v;
    if (f === 'client.name') { const m = S().clients.find(x => x.name === v); if (m) { cur.client = { clientId: m.id, name: m.name, contact: m.contact || '', phone: m.phone || m.mainPhone || '', address: m.address || '' }; if (!cur.site) cur.site = (m.sameShip === false ? m.shipTo : m.address) || ''; return touch(true); } }
    if (f === 'progress') return touch();
    return touch();
  }
  if (d.tk) {
    const t = cur.tasks[+d.i]; if (!t) return;
    if ((el.type === 'checkbox' || el.tagName === 'SELECT') && e.type !== 'change') return;
    if (d.tk === 'done') { t.done = el.checked; el.closest('.jb-task').classList.toggle('done', t.done); if (t.done) log(cur, '✔ ' + t.text); if (cur.tasks.every(x => x.done) && cur.status !== 'Completed' && confirm('All tasks are done. Mark this job as Completed?')) { setStatus(cur, 'Completed'); return touch(true); } }
    else t[d.tk] = el.value;
    return touch();
  }
  if (d.as && e.type === 'change') {
    const m = mem(d.as); cur.assignees = cur.assignees || [];
    if (el.checked) { cur.assignees.push(d.as); log(cur, 'Assigned to ' + m.name); if (cur.status === 'New') cur.status = 'Assigned'; if (!cur.lead) cur.lead = d.as; }
    else { cur.assignees = cur.assignees.filter(x => x !== d.as); log(cur, m.name + ' unassigned'); if (cur.lead === d.as) cur.lead = cur.assignees[0] || ''; (cur.tasks || []).forEach(t => { if (t.who === d.as) t.who = ''; }); }
    return touch(true);
  }
}
$('#main').addEventListener('input', onInput); $('#main').addEventListener('change', onInput);
function addTask() { const v = $('#jbNewT').value.trim(); if (!v) return; cur.tasks = cur.tasks || []; cur.tasks.push({ id: uid(), text: v, done: false, who: '' }); touch(true); setTimeout(() => $('#jbNewT') && $('#jbNewT').focus(), 0); }
function addNote() { const v = $('#jbNote').value.trim(); if (!v) return; log(cur, '💬 ' + v); touch(true); }

/* =================================================================== SEND / PDF */
function message(j, m) {
  const c = co(j.companyId), T = (j.tasks || []).filter(t => !t.done && (!m || !t.who || t.who === m.id));
  const lead = mem(j.lead);
  return [`Assalam-o-Alaikum ${m ? m.name : 'Team'},`, '', `*${j.kind === 'Project' ? 'Project' : 'Job'} assigned: ${j.no}*`, j.title, '',
    `🏢 Company: ${c ? c.name : ''}`, j.client?.name ? `👤 Client: ${j.client.name}${j.client.phone ? ' (' + j.client.phone + ')' : ''}` : '', j.site ? `📍 Site: ${j.site.replace(/\n/g, ', ')}` : '',
    `📅 Start: ${j.start ? fdate(j.start) : '—'}   Due: ${j.due ? fdate(j.due) : '—'}`, `⚡ Priority: ${j.priority}`, lead ? `👷 In-charge: ${lead.name}${lead.phone ? ' (' + lead.phone + ')' : ''}` : '',
    j.description ? '\n' + j.description : '', T.length ? '\n*Tasks:*\n' + T.map(t => '• ' + t.text).join('\n') : '', '', `— ${c ? c.name : ''}${c && c.phone ? '\n' + c.phone : ''}`].filter(x => x !== '').join('\n').replace(/\n{3,}/g, '\n\n');
}
function send(id) {
  const j = S().jobs.find(x => x.id === id); const A = (j.assignees || []).map(mem).filter(Boolean);
  if (!A.length) return alert('Assign at least one team member first.');
  openModal(`<h2>Send job to team</h2><p class="s">Opens WhatsApp with the job details ready — press send for each person.</p>
  <div style="display:flex;flex-direction:column;gap:8px">${A.map(m => `<div style="display:flex;gap:10px;align-items:center;border:1px solid var(--line);border-radius:8px;padding:8px 10px">${av(m)}<span style="flex:1"><b>${esc(m.name)}</b><br><small class="muted">${esc(m.phone || 'No phone number')}</small></span>
    ${m.phone ? `<a class="btn pri sm" target="_blank" href="https://wa.me/${X.waNumber(m.phone)}?text=${encodeURIComponent(message(j, m))}" onclick="JOB._sent('${j.id}','${m.id}')">🟢 WhatsApp</a>` : ''}${m.email ? `<a class="btn sm" href="mailto:${esc(m.email)}?subject=${encodeURIComponent('Job ' + j.no + ' – ' + (j.title || ''))}&body=${encodeURIComponent(message(j, m))}" onclick="JOB._sent('${j.id}','${m.id}')">✉️ Email</a>` : ''}</div>`).join('')}</div>
  <label class="f" style="margin-top:12px">Message preview<textarea class="i" rows="10" readonly>${esc(message(j, A[0]))}</textarea></label>
  <div style="text-align:right;margin-top:12px"><button class="btn" onclick="JOB.pdf('${j.id}')">📄 Job card PDF</button> <button class="btn ghost" onclick="QP.closeModal()">Close</button></div>`);
}
function sent(jid, mid) { const j = S().jobs.find(x => x.id === jid), m = mem(mid); if (j && m) { log(j, 'Sent to ' + m.name); X.save(true); } }
function pdf(id) {
  const j = S().jobs.find(x => x.id === id), c = co(j.companyId) || { name: '', color: '#1d6b3a' };
  const { jsPDF } = window.jspdf; const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const W = 210, M = 15, rgb = X.hex2rgb(c.color || '#1d6b3a'), clean = (s) => String(s || '').replace(/[^\x09\x0A\x0D\x20-\x7E]/g, '');
  doc.setFillColor(...rgb); doc.rect(0, 0, W, 26, 'F');
  try { doc.addImage(X.logoOf(c), 'PNG', M, 5, 16, 16); } catch (e) { }
  doc.setTextColor(255); doc.setFont('helvetica', 'bold'); doc.setFontSize(15); doc.text(clean(c.name), M + 20, 12);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.text(clean([c.phone, c.email].filter(Boolean).join('  |  ')), M + 20, 18);
  doc.setFont('helvetica', 'bold'); doc.setFontSize(13); doc.text('JOB CARD', W - M, 12, { align: 'right' }); doc.setFontSize(9); doc.text(clean(j.no), W - M, 18, { align: 'right' });
  let y = 36; doc.setTextColor(30);
  doc.setFontSize(13); doc.text(doc.splitTextToSize(clean(j.title || 'Job'), W - 2 * M), M, y); y += 9;
  const lead = mem(j.lead);
  const rows = [['Type', j.kind], ['Status', j.status], ['Priority', j.priority], ['Client', [j.client?.name, j.client?.phone].filter(Boolean).join(' - ')], ['Site address', (j.site || '').replace(/\n/g, ', ')],
    ['Start date', j.start ? fdate(j.start) : '-'], ['Due date', j.due ? fdate(j.due) : '-'], ['Linked document', j.source ? j.source.no : '-'], ['In-charge', lead ? lead.name + (lead.phone ? ' - ' + lead.phone : '') : '-'],
    ['Team', (j.assignees || []).map(mem).filter(Boolean).map(m => m.name + (m.role ? ' (' + m.role + ')' : '')).join(', ') || '-']];
  doc.setFontSize(9.5);
  rows.forEach(([k, v]) => { const L = doc.splitTextToSize(clean(v || '-'), W - 2 * M - 42); doc.setFillColor(244, 246, 244); doc.rect(M, y - 4.5, 40, L.length * 5 + 2, 'F'); doc.setFont('helvetica', 'bold'); doc.text(k, M + 2, y); doc.setFont('helvetica', 'normal'); doc.text(L, M + 44, y); y += L.length * 5 + 3; });
  if (j.description) { y += 3; doc.setFont('helvetica', 'bold'); doc.setTextColor(...rgb); doc.text('INSTRUCTIONS', M, y); y += 5; doc.setTextColor(30); doc.setFont('helvetica', 'normal'); const L = doc.splitTextToSize(clean(j.description), W - 2 * M); doc.text(L, M, y); y += L.length * 4.6 + 2; }
  if ((j.tasks || []).length) {
    y += 3; doc.setFont('helvetica', 'bold'); doc.setTextColor(...rgb); doc.text('TASKS / CHECKLIST', M, y); y += 6; doc.setTextColor(30); doc.setFont('helvetica', 'normal');
    j.tasks.forEach(t => { if (y > 255) { doc.addPage(); y = 20; } doc.rect(M, y - 3.4, 3.8, 3.8); if (t.done) doc.text('x', M + .9, y); const w = mem(t.who); const L = doc.splitTextToSize(clean(t.text + (w ? '  [' + w.name + ']' : '')), W - 2 * M - 8); doc.text(L, M + 7, y); y += L.length * 4.8 + 1.5; });
  }
  y = Math.max(y + 18, 255); if (y > 275) { doc.addPage(); y = 40; }
  doc.setDrawColor(150); [['Team In-charge', M], ['Client / Site Signature', W / 2 - 25], ['Authorized By', W - M - 50]].forEach(([l, x]) => { doc.line(x, y, x + 50, y); doc.setFontSize(8.5); doc.text(l, x + 25, y + 4.5, { align: 'center' }); });
  doc.setFontSize(7.5); doc.setTextColor(140); doc.text(clean('Printed ' + fdate(today()) + '  -  ' + c.name), W / 2, 290, { align: 'center' });
  doc.save((j.no + ' ' + (j.title || '')).replace(/[^\w\- ]+/g, '').trim() + '.pdf');
}
function exportXls() {
  const q = (v) => '"' + String(v ?? '').replace(/"/g, '""') + '"';
  const H = ['Job #', 'Type', 'Title', 'Company', 'Client', 'Site', 'Team', 'In-charge', 'Priority', 'Status', 'Start', 'Due', 'Completed', 'Progress %', 'Budget', 'Linked document'];
  const R = S().jobs.map(j => [j.no, j.kind, j.title, coName(j.companyId), j.client?.name, j.site, (j.assignees || []).map(mem).filter(Boolean).map(m => m.name).join('; '), (mem(j.lead) || {}).name, j.priority, j.status, j.start, j.due, j.completedAt, progress(j), j.budget, j.source ? j.source.no : '']);
  download(new Blob(['﻿' + [H].concat(R).map(r => r.map(q).join(',')).join('\r\n')], { type: 'text/csv' }), 'Jobs ' + today() + '.csv');
}

/* =================================================================== HOOKS INTO OTHER SCREENS */
// "Assign job" button on quotation, proposal and invoice editors, and on the client card
new MutationObserver(() => {
  const v = X.view, top = $('#main .top'); if (!top || top.querySelector('.jbHook')) return;
  let kind, id;
  const map = { edit: ['q', 'quotes'], predit: ['p', 'proposals'], invedit: ['i', 'invoices'] };
  if (map[v]) {
    const h1 = top.querySelector('h1'), tx = h1 ? h1.textContent : '';
    const d = S()[map[v][1]].filter(x => x.no && tx.includes(x.no)).sort((a, b) => b.no.length - a.no.length)[0]; if (!d) return;
    kind = map[v][0]; id = d.id;
    const btn = document.createElement('button'); btn.className = 'btn jbHook'; btn.innerHTML = '🛠 Assign job'; btn.title = 'Create a job / project from this document and assign it to your team';
    btn.onclick = () => fromDoc(kind, id);
    const anchor = top.querySelector('h1'); anchor.insertAdjacentElement('afterend', btn);
  } else if (v === 'cledit') {
    const send = top.querySelector('.clsend'); if (!send) return;
    const nm = ($('[data-c="name"]') || {}).value; const cl = S().clients.find(c => key(c.name) === key(nm)); if (!cl) return;
    const btn = document.createElement('button'); btn.className = 'btn jbHook'; btn.innerHTML = '🛠 Assign Job';
    btn.onclick = () => create('', { client: cl }); send.appendChild(btn);
  } else if (v === 'companies') {
    // nothing extra
  }
}).observe($('#main'), { childList: true, subtree: false });

/* ---------- demo sample data (only in the live demo, only once) ---------- */
function seedDemo() {
  try { if (localStorage.getItem('qp_team_seeded') || !localStorage.getItem('qp_demo_seeded')) return; localStorage.setItem('qp_team_seeded', '1'); } catch (e) { return; }
  if (S().team.length || S().jobs.length) return;
  const ids = S().companies.map(c => c.id), has = (x) => ids.includes(x) ? [x] : [];
  const T = [
    { name: 'Engr. Usman Ali', role: 'Project Manager', phone: '0300 5551234', companies: [], skills: 'Tunnel & greenhouse projects, client handling' },
    { name: 'Rashid Mehmood', role: 'Supervisor', phone: '0333 5552345', companies: [...has('agribusiness'), ...has('agriseason')], skills: 'Steel structure, tunnel film fixing' },
    { name: 'Asif Hussain', role: 'Technician', phone: '0345 5553456', companies: [...has('drip')], skills: 'Drip irrigation, filtration, fertigation' },
    { name: 'Naveed Khan', role: 'Gardener / Mali', phone: '0312 5554567', companies: [...has('haryali')], skills: 'Lawn, plantation, landscaping' },
    { name: 'Hamza Rid', role: 'Developer', phone: '0321 5555678', companies: [...has('grouperlogic')], skills: 'WordPress, React, Node.js' }
  ].map((m, i) => Object.assign({ id: uid(), email: '', rate: '', joinDate: today(), status: 'Active', color: COLORS[i], notes: '' }, m));
  S().team.push(...T);
  const q = S().quotes;
  const mk = (qi, who, status, tasksDone) => { if (!q[qi]) return; fromDocSilent(q[qi], who.map(i => T[i].id), status, tasksDone); };
  mk(1, [2, 0], 'In Progress', 2); mk(0, [1, 0], 'Assigned', 0); mk(4, [4], 'New', 0); mk(2, [3], 'Completed', 99);
  X.save(true);
}
function fromDocSilent(d, who, status, nDone) {
  const c = co(d.companyId); if (!c) return;
  const items = (d.items || []).filter(i => i.type !== 'head' && i.desc).slice(0, 6);
  const j = { id: uid(), no: nextJobNo(c), companyId: d.companyId, kind: 'Job', title: d.subject || d.type || '', client: { name: d.client?.name || '', phone: d.client?.phone || '', address: d.client?.address || '' }, site: d.client?.address || '',
    source: { kind: 'q', id: d.id, no: d.no }, assignees: status === 'New' ? [] : who, lead: status === 'New' ? '' : who[0], priority: status === 'In Progress' ? 'High' : 'Normal', status, start: today(), due: addDays(today(), status === 'Assigned' ? -2 : 10), progress: 0,
    budget: String(Math.round(calc(d).grand)), description: '', tasks: items.map((i, k) => ({ id: uid(), text: i.desc, done: k < nDone, who: '' })), log: [], createdAt: Date.now(), updatedAt: Date.now() };
  if (status === 'Completed') j.completedAt = today();
  log(j, 'Job created from ' + d.no); S().jobs.push(j);
}

/* ---------- wire up ---------- */
const refresh = () => { if (X.view === 'team') vTeam(); else if (X.view === 'jobs') vJobs(); else if (X.view === 'jobedit') vEdit(cur.id); };
window.X_TEAM = () => X.go('team');
Object.assign(X.VIEWS, { team: vTeam, jobs: vJobs, jobedit: vEdit });
window.TEAM = { edit: editMember, del: delMember, jobs: memberJobs };
window.JOB = {
  go: () => X.go('jobs'), create, fromDoc, edit: (id) => X.go('jobedit', id), send, pdf, _sent: sent, exportXls,
  addTask, delTask: (i) => { cur.tasks.splice(i, 1); touch(true); }, note: addNote,
  openSrc: () => { const s = cur.source; if (!s) return; if (s.kind === 'q') X.go('edit', s.id); else if (s.kind === 'p') PR.edit(s.id); else INV.edit(s.id); },
  dup: (id) => { const j = S().jobs.find(x => x.id === id), n = clone(j); Object.assign(n, { id: uid(), no: nextJobNo(co(j.companyId)), status: n.assignees.length ? 'Assigned' : 'New', completedAt: '', log: [], createdAt: Date.now(), updatedAt: Date.now() }); n.tasks.forEach(t => { t.done = false; t.id = uid(); }); log(n, 'Duplicated from ' + j.no); S().jobs.push(n); X.save(true); X.go('jobedit', n.id); toast('Duplicated as ' + n.no); },
  del: (id) => { const j = S().jobs.find(x => x.id === id); if (j && confirm('Delete job ' + j.no + '?')) { S().jobs = S().jobs.filter(x => x.id !== id); X.save(true); X.go('jobs'); toast('Job deleted'); } }
};
window.addEventListener('load', () => setTimeout(() => { try { seedDemo(); if (['jobs', 'team'].includes(X.view)) refresh(); } catch (e) { console.error(e); } }, 300));
})();
