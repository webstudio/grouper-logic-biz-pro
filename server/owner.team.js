/* ================= OWNER APP – monitor the team, tasks, support and reports ================= */
const OW = { per: 'month', tseg: 'pending', tq: '', tm: '', mseg: 'open' };
const PENDING = ['New', 'Assigned', 'On Hold'];
const jStat = (j) => j.status || 'New';
const isLate = (j) => isOpen(j) && j.due && j.due < today();
const perFrom = () => { const d = new Date(); if (OW.per === 'today') return today(); if (OW.per === 'week') { d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return iso(d); } if (OW.per === 'month') return iso(new Date(d.getFullYear(), d.getMonth(), 1)); return ''; };
const perLbl = () => ({ today: 'today', week: 'this week', month: 'this month', all: 'all time' })[OW.per];
const inPer = (date) => { const f = perFrom(); return !f || (date && String(date).slice(0, 10) >= f); };
const rejAt = (j) => j.rejectedAt ? iso(new Date(j.rejectedAt)) : (j.updatedAt ? iso(new Date(j.updatedAt)) : '');
const TSEG = {
  all: { l: 'All', f: () => true },
  pending: { l: 'Pending', f: (j) => PENDING.includes(jStat(j)) },
  progress: { l: 'In progress', f: (j) => jStat(j) === 'In Progress' },
  overdue: { l: 'Overdue', f: isLate },
  done: { l: 'Completed', f: (j) => jStat(j) === 'Completed' && inPer(j.completedAt) },
  rejected: { l: 'Rejected', f: (j) => jStat(j) === 'Rejected' && inPer(rejAt(j)) },
  cancelled: { l: 'Cancelled', f: (j) => jStat(j) === 'Cancelled' }
};
const memName = (id) => (team().find(m => m.id === id) || {}).name || '—';
const onSite = () => { const out = []; jobs().forEach(j => (j.visits || []).forEach(v => { if (!v.out) out.push({ j, v }); })); return out.sort((a, b) => b.v.in - a.v.in); };
const memStats = (m) => {
  const J = jobs().filter(j => (j.assignees || []).includes(m.id));
  return { all: J, open: J.filter(isOpen).length, pending: J.filter(j => PENDING.includes(jStat(j))).length, prog: J.filter(j => jStat(j) === 'In Progress').length,
    done: J.filter(j => jStat(j) === 'Completed' && inPer(j.completedAt)).length, rej: J.filter(j => jStat(j) === 'Rejected' && inPer(rejAt(j))).length, late: J.filter(isLate).length,
    here: J.map(j => ({ j, v: (j.visits || []).find(v => !v.out && v.memberId === m.id) })).find(x => x.v) };
};
const perBar = () => `<div class="seg ow-per">${[['today', 'Today'], ['week', 'Week'], ['month', 'Month'], ['all', 'All']].map(([k, l]) => `<button class="${OW.per === k ? 'on' : ''}" onclick="TA.owPer('${k}')">${l}</button>`).join('')}</div>`;
const kpi = (n, l, icn, cls, href) => `<a class="kpi ${cls}" href="${href}"><span>${ic(icn)}</span><b>${n}</b><small>${l}</small></a>`;
function taskCard(j) {
  const c = company(j.companyId), pr = progressOf(j), late = isLate(j), st = jStat(j);
  const who = (j.assignees || []).map(memName).join(', ');
  return `<a class="job ow-t" style="--cc:${esc(c.color || '#006938')}" href="#/job/${encodeURIComponent(j.id)}">
    <div class="t"><span class="no">${esc(j.no)} · ${esc(c.name || '')}</span><span class="pill ${esc(st.split(' ')[0])}">${esc(st)}</span></div>
    <h4>${esc(j.title || j.kind || 'Job')}</h4>
    <div class="m">${j.client && j.client.name ? `<span>${ic('user')}${esc(j.client.name)}</span>` : ''}<span>${ic('users')}${who ? esc(who) : '<b class="pri">Not assigned</b>'}</span></div>
    <div class="m" style="margin-top:4px">${j.start ? `<span>${ic('cal')}${fd(j.start)}${j.due && j.due !== j.start ? ' → ' + fd(j.due) : ''}</span>` : ''}${late ? `<span class="pri">${ic('alert')} Overdue</span>` : ''}${['High', 'Urgent'].includes(j.priority) ? `<span class="pri">● ${esc(j.priority)}</span>` : ''}</div>
    ${st === 'Rejected' && j.rejectReason ? `<div class="ow-rej">${ic('alert')} ${esc(j.rejectReason)}${j.rejectedBy ? ' – ' + esc(j.rejectedBy) : ''}</div>` : ''}
    ${isOpen(j) && st !== 'Rejected' ? `<div class="prog" style="margin-top:8px"><div style="width:${pr}%"></div></div>` : ''}</a>`;
}
function vOwner(keep) {
  const J = jobs(), t = today(), u = D.user || {};
  const n = (k) => J.filter(TSEG[k].f).length;
  const todayJ = J.filter(j => isOpen(j) && jStat(j) !== 'Rejected' && (!j.start || j.start <= t) && (!j.due || j.due >= t || isLate(j)));
  const here = onSite(), T = team().filter(m => (m.status || 'Active') !== 'Inactive');
  const TK = D.tickets || [], tOpen = TK.filter(x => !['Resolved', 'Closed'].includes(x.status)), tUn = tOpen.filter(x => !x.assignee || !x.assignee.id);
  const A = allReports().filter(x => inPer(x.date)), byT = {}; A.forEach(x => byT[x.t] = (byT[x.t] || 0) + 1);
  const acts = []; J.forEach(j => (j.log || []).slice(0, 6).forEach(l => acts.push({ j, l }))); acts.sort((a, b) => b.l.at - a.l.at);
  const hr = new Date().getHours(), greet = hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';
  frame(ic('home') + ' Overview', `
    <div class="hello" style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px"><div><h2>${greet}, ${esc(first(u.name))} ${ic('sun')}</h2><p>${new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</p></div><a class="ow-me" href="#/me">${esc(ini(u.name))}</a></div>
    ${perBar()}
    <div class="kpis">
      ${kpi(n('pending'), 'Pending', 'clock', 'k-pe', '#/tasks/pending')}${kpi(n('progress'), 'In progress', 'play', 'k-pr', '#/tasks/progress')}${kpi(n('done'), 'Completed ' + perLbl(), 'checkc', 'k-do', '#/tasks/done')}
      ${kpi(n('rejected'), 'Rejected ' + perLbl(), 'alert', 'k-re', '#/tasks/rejected')}${kpi(n('overdue'), 'Overdue', 'alert', 'k-ov', '#/tasks/overdue')}${kpi(here.length, 'On site now', 'pin', 'k-on', '#/team')}
    </div>
    <button class="btn go w" style="margin-bottom:12px" onclick="TA.owNew()">${ic('plus')} Assign a new task</button>
    <div class="card"><h3>${ic('pin')} On site now</h3>${here.length ? here.slice(0, 8).map(({ j, v }) => `<a class="ow-row" href="#/job/${encodeURIComponent(j.id)}"><span class="ow-av">${esc(ini(v.name))}</span><div><b>${esc(v.name)}</b><small>${esc(j.no)} · ${esc((j.client && j.client.name) || j.title || '')}</small></div><em>since ${hm(new Date(v.in))}</em></a>`).join('') : '<div class="muted" style="font-size:13px">Nobody is checked in on a job right now.</div>'}</div>
    <div class="card"><h3>${ic('users')} Team ${perLbl()}</h3>
      ${T.length ? `<div class="ow-tt"><span></span><span>Pending</span><span>Active</span><span>Done</span><span>Rej.</span></div>${T.map(m => { const s = memStats(m); return `<a class="ow-tr" href="#/tmember/${encodeURIComponent(m.id)}"><span class="ow-av" style="background:${esc(m.color || '#006938')}">${esc(ini(m.name))}</span><div class="nm"><b>${esc(m.name)}</b><small>${s.here ? '<i class="dot"></i>On site' : esc(m.role || (m.status && m.status !== 'Active' ? m.status : ''))}${s.late ? ` · <b class="pri">${s.late} overdue</b>` : ''}</small></div><span>${s.pending}</span><span>${s.prog}</span><span class="g">${s.done}</span><span class="r">${s.rej}</span></a>`; }).join('')}` : '<div class="muted" style="font-size:13px">No team members yet – add them in the office app under Team.</div>'}</div>
    <div class="card"><h3>${ic('cal')} Today's work (${todayJ.length})</h3>${todayJ.slice(0, 6).map(taskCard).join('') || '<div class="muted" style="font-size:13px">No open jobs for today.</div>'}${todayJ.length > 6 ? `<a class="btn w" href="#/tasks/all">See all tasks</a>` : ''}</div>
    <a class="card ow-link" href="#/support"><h3>${ic('headset')} Tech support</h3><div class="ow-mini"><div><b>${tOpen.length}</b><small>Open tickets</small></div><div><b class="${tUn.length ? 'r' : ''}">${tUn.length}</b><small>Not assigned</small></div><div><b>${TK.filter(x => x.status === 'Waiting on customer').length}</b><small>Waiting on customer</small></div><div><b>${TK.filter(x => ['Resolved', 'Closed'].includes(x.status) && inPer(x.updatedAt)).length}</b><small>Resolved ${perLbl()}</small></div></div>
      ${tOpen.slice(0, 3).map(x => `<div class="ow-tk"><span>${esc(x.no)}</span><b>${esc(x.subject)}</b>${tPill(x.status)}</div>`).join('')}</a>
    <a class="card ow-link" href="#/reports"><h3>${ic('report')} Reports ${perLbl()} (${A.length})</h3><div class="ow-rt">${RTK.filter(k => byT[k]).map(k => `<span style="background:${RT[k].bg};color:${RT[k].c}">${ic(RT[k].i)}${esc(RT[k].l)} <b>${byT[k]}</b></span>`).join('') || '<span class="muted">No reports in this period.</span>'}</div></a>
    <div class="card"><h3>${ic('clock')} Latest activity</h3>${acts.slice(0, 12).map(({ j, l }) => `<a class="ow-act" href="#/job/${encodeURIComponent(j.id)}"><b>${esc(j.no)}</b> ${esc(l.text)}<small>${fdt(l.at)}</small></a>`).join('') || '<div class="muted" style="font-size:13px">No activity yet.</div>'}</div>`, { keep });
  if (!D.tickets) loadTickets().then(() => { if (R.view === 'owner') softRender(); });
}
function vTasks(keep) {
  if (R.arg && TSEG[R.arg]) OW.tseg = R.arg;
  const T = team(), q = key(OW.tq);
  const base = jobs().filter(j => !OW.tm || (OW.tm === '-' ? !(j.assignees || []).length : (j.assignees || []).includes(OW.tm)));
  const L = base.filter(TSEG[OW.tseg].f).filter(j => !q || key([j.no, j.title, j.client && j.client.name, j.site, (j.assignees || []).map(memName).join(' ')].join(' ')).includes(q))
    .sort((a, b) => OW.tseg === 'done' ? String(b.completedAt || '').localeCompare(String(a.completedAt || '')) : String(a.due || a.start || '9').localeCompare(String(b.due || b.start || '9')));
  frame(ic('wrench') + ' Tasks', `${perBar()}
    <div class="ow-segs">${Object.entries(TSEG).map(([k, s]) => `<button class="${OW.tseg === k ? 'on' : ''} s-${k}" onclick="location.hash='#/tasks/${k}'">${s.l}<em>${base.filter(s.f).length}</em></button>`).join('')}</div>
    <div class="row" style="margin-bottom:10px"><select class="i" id="owTm" style="flex:1"><option value="">Whole team</option><option value="-"${OW.tm === '-' ? ' selected' : ''}>Not assigned</option>${T.map(m => `<option value="${esc(m.id)}"${OW.tm === m.id ? ' selected' : ''}>${esc(m.name)}</option>`).join('')}</select><button class="btn go" style="flex:none" onclick="TA.owNew()">${ic('plus')} New</button></div>
    <input class="i search" id="owQ" placeholder="Search task, client, technician…" value="${esc(OW.tq)}">
    ${['done', 'rejected'].includes(OW.tseg) ? `<p class="muted" style="font-size:12.5px;margin:-4px 2px 10px">Showing ${perLbl()}.</p>` : ''}
    ${L.length ? L.slice(0, 150).map(taskCard).join('') : `<div class="empty"><b>${ic('inbox')}</b>No ${TSEG[OW.tseg].l.toLowerCase()} tasks.</div>`}`, { keep });
  $('#owTm').onchange = (e) => { OW.tm = e.target.value; vTasks(true); };
  const qi = $('#owQ'); qi.oninput = () => { OW.tq = qi.value; clearTimeout(qi._t); qi._t = setTimeout(() => { vTasks(true); const x = $('#owQ'); x.focus(); x.setSelectionRange(x.value.length, x.value.length); }, 250); };
}
function vTeam(keep) {
  const T = team();
  frame(ic('users') + ' Team', `${perBar()}${T.length ? T.map(m => { const s = memStats(m); const ph = String(m.phone || '').replace(/[^\d+]/g, '');
    return `<div class="card ow-mc"><a href="#/tmember/${encodeURIComponent(m.id)}" class="ow-mh"><span class="ow-av lg" style="background:${esc(m.color || '#006938')}">${esc(ini(m.name))}</span><div><b>${esc(m.name)}</b><small>${esc(m.role || 'Team member')}${m.status && m.status !== 'Active' ? ' · ' + esc(m.status) : ''}</small>
      ${s.here ? `<div class="onsite" style="margin-top:4px">On site · ${esc(s.here.j.no)} since ${hm(new Date(s.here.v.in))}</div>` : ''}</div></a>
      <div class="ow-mini"><div><b>${s.pending}</b><small>Pending</small></div><div><b>${s.prog}</b><small>In progress</small></div><div><b class="g">${s.done}</b><small>Done ${perLbl()}</small></div><div><b class="${s.rej ? 'r' : ''}">${s.rej}</b><small>Rejected</small></div></div>
      ${s.late ? `<div class="ow-rej" style="margin-top:8px">${ic('alert')} ${s.late} overdue task${s.late > 1 ? 's' : ''}</div>` : ''}
      <div class="acts" style="margin-top:10px">${ph ? `<a class="a-call" href="tel:${esc(ph)}"><b>${ic('phone')}</b>Call</a><a class="a-wa" href="https://wa.me/${esc(ph.replace(/^\+/, '').replace(/^0/, ''))}" target="_blank" rel="noopener"><b>${ic('chat')}</b>WhatsApp</a>` : ''}<a href="#" onclick="TA.owNew('${esc(m.id)}');return false"><b>${ic('plus')}</b>Assign task</a></div></div>`; }).join('') : '<div class="empty"><b>' + ic('users') + '</b>No team members yet. Add them in the office app under Team.</div>'}`, { keep });
}
function vTMember(keep) {
  const m = team().find(x => x.id === R.arg); if (!m) return frame('Team member', '<div class="empty">Not found.</div>', { back: 1 });
  const s = memStats(m), J = s.all, sg = OW.mseg;
  const L = J.filter(j => sg === 'open' ? isOpen(j) && jStat(j) !== 'Rejected' : sg === 'done' ? jStat(j) === 'Completed' : jStat(j) === 'Rejected' || jStat(j) === 'Cancelled')
    .sort((a, b) => String(b.completedAt || b.due || '').localeCompare(String(a.completedAt || a.due || '')));
  const visits = []; J.forEach(j => (j.visits || []).filter(v => v.memberId === m.id).forEach(v => visits.push({ j, v }))); visits.sort((a, b) => b.v.in - a.v.in);
  const mins = visits.filter(x => x.v.out && inPer(iso(new Date(x.v.in)))).reduce((t, x) => t + (x.v.out - x.v.in) / 60000, 0);
  const reps = allReports().filter(x => inPer(x.date) && key(JSON.stringify([x.r.techName, x.r.preparedBy, x.r.technician, x.r.deliveredBy, x.r.prepared && x.r.prepared.name, x.r.inspector])).includes(key(m.name))).length;
  const ph = String(m.phone || '').replace(/[^\d+]/g, '');
  frame(esc(m.name), `<div class="card ow-mc"><div class="ow-mh"><span class="ow-av lg" style="background:${esc(m.color || '#006938')}">${esc(ini(m.name))}</span><div><b>${esc(m.name)}</b><small>${esc(m.role || 'Team member')}${m.phone ? ' · ' + esc(m.phone) : ''}</small>${s.here ? `<div class="onsite" style="margin-top:4px">On site · ${esc(s.here.j.no)}</div>` : ''}</div></div>
      <div class="acts" style="margin-top:10px">${ph ? `<a class="a-call" href="tel:${esc(ph)}"><b>${ic('phone')}</b>Call</a><a class="a-wa" href="https://wa.me/${esc(ph.replace(/^\+/, '').replace(/^0/, ''))}" target="_blank" rel="noopener"><b>${ic('chat')}</b>WhatsApp</a>` : ''}<a href="#" onclick="TA.owNew('${esc(m.id)}');return false"><b>${ic('plus')}</b>Assign task</a></div></div>
    ${perBar()}
    <div class="kpis">${kpi(s.pending, 'Pending', 'clock', 'k-pe', '#/tmember/' + encodeURIComponent(m.id))}${kpi(s.prog, 'In progress', 'play', 'k-pr', '#/tmember/' + encodeURIComponent(m.id))}${kpi(s.done, 'Completed', 'checkc', 'k-do', '#/tmember/' + encodeURIComponent(m.id))}${kpi(s.rej, 'Rejected', 'alert', 'k-re', '#/tmember/' + encodeURIComponent(m.id))}${kpi((mins / 60).toFixed(1) + 'h', 'On site', 'pin', 'k-on', '#/tmember/' + encodeURIComponent(m.id))}${kpi(reps, 'Reports', 'report', 'k-pr', '#/tmember/' + encodeURIComponent(m.id))}</div>
    <div class="seg">${[['open', 'Open'], ['done', 'Completed'], ['rej', 'Rejected / cancelled']].map(([k, l]) => `<button class="${sg === k ? 'on' : ''}" onclick="TA.owMseg('${k}')">${l}</button>`).join('')}</div>
    ${L.length ? L.slice(0, 80).map(taskCard).join('') : '<div class="empty"><b>' + ic('inbox') + '</b>Nothing here.</div>'}
    <div class="card"><h3>${ic('clock')} Recent visits</h3>${visits.slice(0, 12).map(({ j, v }) => `<a class="ow-act" href="#/job/${encodeURIComponent(j.id)}"><b>${esc(j.no)}</b> ${esc((j.client && j.client.name) || j.title || '')}<small>In ${fdt(v.in)}${v.out ? ' · out ' + fdt(v.out) + ' · ' + Math.max(1, Math.round((v.out - v.in) / 60000)) + ' min' : ' · on site now'}${v.gin ? ` · <span onclick="event.preventDefault();event.stopPropagation();window.open('https://www.google.com/maps?q=${v.gin.lat},${v.gin.lng}','_blank')" style="color:var(--g);text-decoration:underline">location</span>` : ''}</small></a>`).join('') || '<div class="muted" style="font-size:13px">No visits yet.</div>'}</div>`, { back: 1, keep });
}
/* owner controls on a job: assign / status */
function ownerJobCard(j) {
  return `<div class="card ow-ctl"><h3>${ic('users')} Owner controls</h3>
    <div class="kv"><span>Assigned to</span><b>${(j.assignees || []).map(memName).join(', ') || '<span class="pri">Nobody</span>'}</b><span>Status</span><div>${esc(jStat(j))}</div>${j.rejectReason ? `<span>Rejected</span><div>${esc(j.rejectReason)}${j.rejectedBy ? ' – ' + esc(j.rejectedBy) : ''}</div>` : ''}</div>
    <div class="row" style="margin-top:10px"><button class="btn pri" onclick="TA.owAssign('${esc(j.id)}')">${ic('users')} ${(j.assignees || []).length ? 'Reassign' : 'Assign'}</button><button class="btn" onclick="TA.owStatus('${esc(j.id)}')">${ic('refresh')} Status</button></div></div>`;
}
function memberPicker(sel) {
  const T = team().filter(m => (m.status || 'Active') !== 'Inactive');
  return `<div class="ow-pick">${T.map(m => { const s = memStats(m); return `<label><input type="checkbox" value="${esc(m.id)}"${sel.includes(m.id) ? ' checked' : ''}><span class="ow-av" style="background:${esc(m.color || '#006938')}">${esc(ini(m.name))}</span><div><b>${esc(m.name)}</b><small>${esc(m.role || '')} · ${s.open} open${s.here ? ' · on site' : ''}</small></div></label>`; }).join('') || '<div class="muted">No team members yet.</div>'}</div>`;
}
const OWNER_TA = {
  owPer(k) { OW.per = k; render(true); },
  owMseg(k) { OW.mseg = k; render(true); },
  owAssign(id) {
    const j = JSON.parse(D.mirror.get('i:jobs:' + id) || '{}');
    sheet(`<h3 style="margin:0 0 4px">Assign ${esc(j.no || 'task')}</h3><p class="muted" style="margin:0 0 10px;font-size:13px">Tick who should do this job.</p>${memberPicker(j.assignees || [])}<button class="btn go w" id="owAsOk" style="margin-top:12px">${ic('check')} Save</button>`);
    $('#owAsOk').onclick = async () => {
      const ids = $$('.ow-pick input:checked').map(x => x.value);
      const r = await changeJob(id, (x) => {
        const before = (x.assignees || []).join(',');
        x.assignees = ids; if (!ids.includes(x.lead)) x.lead = ids[0] || '';
        if (before !== ids.join(',')) log(x, ids.length ? 'Assigned to ' + ids.map(memName).join(', ') : 'Unassigned');
        if (ids.length && ['New', 'Rejected'].includes(x.status)) { setStatus(x, 'Assigned'); x.rejectReason = ''; }
        if (!ids.length && x.status === 'Assigned') setStatus(x, 'New');
      });
      closeSheet(); if (r) { toast('Saved'); render(true); }
    };
  },
  owStatus(id) {
    const j = JSON.parse(D.mirror.get('i:jobs:' + id) || '{}');
    const S = ['New', 'Assigned', 'In Progress', 'On Hold', 'Completed', 'Rejected', 'Cancelled'];
    sheet(`<h3 style="margin:0 0 10px">Status of ${esc(j.no || 'task')}</h3><div class="ow-sts">${S.map(s => `<button class="${s === jStat(j) ? 'on' : ''}" data-s="${s}"><span class="pill ${s.split(' ')[0]}">${s}</span></button>`).join('')}</div>`);
    $$('.ow-sts button').forEach(b => b.onclick = async () => {
      const s = b.dataset.s; closeSheet();
      const r = await changeJob(id, (x) => { setStatus(x, s); if (s !== 'Rejected') x.rejectReason = x.rejectReason && s === 'Rejected' ? x.rejectReason : ''; });
      if (r) { toast('Status: ' + s); render(true); }
    });
  },
  owNew(memberId) {
    const C = companies(), CL = clients().slice().sort((a, b) => String(a.name).localeCompare(b.name)), d = new Date(); d.setDate(d.getDate() + 1);
    sheet(`<h3 style="margin:0 0 10px">${ic('plus')} New task</h3>
      <label class="lb">Company</label><select class="i" id="owCo">${C.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}</select>
      <label class="lb">Client</label><select class="i" id="owCl"><option value="">— No client —</option>${CL.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}</select>
      <label class="lb">Task</label><input class="i" id="owTi" placeholder="e.g. Monthly pest control visit">
      <label class="lb">Details</label><textarea class="i" id="owDe" rows="3" placeholder="What needs to be done"></textarea>
      <div class="row"><div style="flex:1"><label class="lb">Start</label><input class="i" type="date" id="owSt" value="${today()}"></div><div style="flex:1"><label class="lb">Due</label><input class="i" type="date" id="owDu" value="${iso(d)}"></div></div>
      <label class="lb">Priority</label><select class="i" id="owPr">${['Low', 'Normal', 'High', 'Urgent'].map(p => `<option${p === 'Normal' ? ' selected' : ''}>${p}</option>`).join('')}</select>
      <label class="lb">Assign to</label>${memberPicker(memberId ? [memberId] : [])}
      <button class="btn go w" id="owNk" style="margin-top:12px">${ic('check')} Create task</button>`);
    $('#owNk').onclick = () => {
      const title = $('#owTi').value.trim(); if (!title) { toast('Write the task first'); return $('#owTi').focus(); }
      const c = C.find(x => x.id === $('#owCo').value) || C[0] || { id: '' }, cl = CL.find(x => x.id === $('#owCl').value), ids = $$('.ow-pick input:checked').map(x => x.value);
      const y = new Date().getFullYear(), pre = (c.prefix || c.initials || 'JOB') + '-JOB-' + y + '-', used = new Set(jobs().map(j => j.no));
      let n = 0; jobs().forEach(j => { if (String(j.no || '').startsWith(pre)) n = Math.max(n, parseInt(String(j.no).slice(pre.length), 10) || 0); });
      let no; do { n++; no = pre + String(n).padStart(4, '0'); } while (used.has(no));
      const j = { id: uid(), no, companyId: c.id, kind: 'Job', title, client: cl ? { clientId: cl.id, name: cl.name, contact: cl.contact || '', phone: cl.phone || cl.mainPhone || '', address: cl.address || cl.addr || '' } : { name: '', phone: '', address: '' },
        site: cl ? (cl.shipTo || cl.address || cl.addr || '') : '', source: null, assignees: ids, lead: ids[0] || '', priority: $('#owPr').value, status: ids.length ? 'Assigned' : 'New',
        start: $('#owSt').value || today(), due: $('#owDu').value || '', progress: 0, budget: '', description: $('#owDe').value.trim(), tasks: [], log: [], createdAt: Date.now(), updatedAt: Date.now() };
      log(j, 'Task created'); if (ids.length) log(j, 'Assigned to ' + ids.map(memName).join(', '));
      upsert('i:jobs:' + j.id, j); closeSheet(); toast('Task ' + no + ' created'); go('job/' + encodeURIComponent(j.id));
    };
  },
  /* technician: reject a job with a reason */
  rejectJob(id) {
    sheet(`<h3 style="margin:0 0 4px">Reject this job?</h3><p class="muted" style="margin:0 0 10px;font-size:13px">The owner and office see it as Rejected with your reason, and can reassign it.</p>
      <textarea class="i" id="rjR" rows="3" placeholder="Reason, e.g. not available that day / wrong location"></textarea><button class="btn red w" id="rjOk" style="margin-top:10px">${ic('alert')} Reject job</button>`);
    $('#rjOk').onclick = async () => {
      const why = $('#rjR').value.trim(); if (!why) { toast('Please write the reason'); return $('#rjR').focus(); }
      const who = (member() || D.user || {}).name || '';
      const r = await changeJob(id, (x) => { setStatus(x, 'Rejected'); x.rejectReason = why; x.rejectedBy = who; x.rejectedAt = Date.now(); log(x, 'Rejected: ' + why); });
      closeSheet(); if (r) { toast('Job rejected'); go('jobs'); }
    };
  }
};
