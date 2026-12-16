/* ================= Technical Support – tickets with messages & attachments (office app, server version) ================= */
(function () {
  'use strict';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const when = (t) => { if (!t) return ''; const d = new Date(t), n = new Date(); const hm = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); return d.toDateString() === n.toDateString() ? 'Today ' + hm : d.getDate() + ' ' + MON[d.getMonth()] + (d.getFullYear() !== n.getFullYear() ? ' ' + d.getFullYear() : '') + ', ' + hm; };
  const ST_CLR = { 'Open': ['#eff0f0', '#4d5257'], 'In Progress': ['#fff3d6', '#8a5a00'], 'Waiting on customer': ['#eff0f0', '#5f666d'], 'Resolved': ['#e3f4e9', '#1e7a40'], 'Closed': ['#f1f2f2', '#436052'] };
  const PR_CLR = { Low: '#7f8c8d', Normal: '#5f666d', High: '#d35400', Urgent: '#c0392b' };
  const pill = (s) => { const c = ST_CLR[s] || ST_CLR.Closed; return `<span class="sp-pill" style="background:${c[0]};color:${c[1]}">${esc(s)}</span>`; };
  const roleTag = (r) => r === 'customer' ? '<span class="sp-rt cu">Customer</span>' : r === 'admin' ? '<span class="sp-rt ad">Admin</span>' : r === 'owner' ? '<span class="sp-rt ad">Owner</span>' : '<span class="sp-rt st">Team</span>';
  let X, api, meta = { statuses: [], priorities: [], categories: [] }, LIST = [], filt = { st: 'active', q: '' }, staffUsers = [], pollT, cur = null;

  const css = document.createElement('style');
  css.textContent = `
  .sp-pill{display:inline-block;font-size:11.5px;font-weight:700;padding:3px 10px;border-radius:999px;white-space:nowrap}
  .sp-rt{font-size:10px;font-weight:700;padding:1px 7px;border-radius:999px;margin-left:6px;vertical-align:middle}.sp-rt.cu{background:#fff1e0;color:#a35a00}.sp-rt.ad{background:#eff0f0;color:#4d5257}.sp-rt.st{background:#e3f4e9;color:#1e7a40}
  .sp-tabs{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 14px}.sp-tabs button{border:1px solid var(--line);background:#fff;border-radius:999px;padding:7px 14px;font-weight:600;font-size:13px;cursor:pointer}.sp-tabs button.on{background:var(--g);border-color:var(--g);color:#fff}
  .sp-row{display:grid;grid-template-columns:120px 1fr 170px 150px 120px;gap:12px;align-items:center;background:#fff;border:1px solid var(--line);border-radius:12px;padding:12px 16px;margin-bottom:8px;cursor:pointer}
  .sp-row:hover{border-color:var(--g)}.sp-row.un{border-left:4px solid #c0392b}.sp-row .no{font-weight:800;color:var(--g);font-size:13px}.sp-row .sb{font-weight:700}.sp-row .pv{font-size:12.5px;color:var(--mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .sp-row .dot{display:inline-block;width:8px;height:8px;border-radius:50%;background:#c0392b;margin-right:6px}
  .sp-lay{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:16px;align-items:start}
  .sp-thread{background:#f6f8f7;border:1px solid var(--line);border-radius:14px;padding:16px;max-height:calc(100vh - 330px);min-height:260px;overflow:auto}
  .sp-m{display:flex;margin:10px 0}.sp-m .b{max-width:78%;background:#fff;border:1px solid var(--line);border-radius:14px 14px 14px 4px;padding:10px 13px}
  .sp-m.me{justify-content:flex-end}.sp-m.me .b{background:#e6f2ea;border-color:#cfe5d6;border-radius:14px 14px 4px 14px}
  .sp-m.int .b{background:#fff8e6;border:1px dashed #e0b44a}
  .sp-m .h{font-size:12px;color:var(--mut);margin-bottom:4px}.sp-m .h b{color:#263f33}.sp-m .t{white-space:pre-wrap;font-size:14px;line-height:1.45}
  .sp-ev{text-align:center;font-size:12px;color:var(--mut);margin:8px 0}.sp-ev span{background:#f0f1f2;border-radius:999px;padding:3px 10px}
  .sp-files{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.sp-files img{width:110px;height:110px;object-fit:cover;border-radius:10px;cursor:pointer;background:#f0f1f2}
  .sp-file{display:inline-flex;gap:6px;align-items:center;border:1px solid var(--line);background:#fff;border-radius:10px;padding:7px 10px;font-size:12.5px;cursor:pointer;color:#263f33;text-decoration:none}
  .sp-reply{background:#fff;border:1px solid var(--line);border-radius:14px;padding:12px;margin-top:12px}
  .sp-reply textarea{width:100%;border:0;resize:vertical;min-height:70px;font:inherit;outline:none}
  .sp-att{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}.sp-att span{background:#eff0f0;border-radius:8px;padding:4px 8px;font-size:12px}.sp-att span b{cursor:pointer;margin-left:6px;color:#c0392b}
  .sp-side .card{margin-bottom:12px}.sp-side label{display:block;font-size:12px;font-weight:700;color:var(--mut);margin:10px 0 4px}
  #nav a .sp-badge{margin-left:auto;background:#c0392b;color:#fff;border-radius:999px;font-size:10.5px;font-weight:800;padding:1px 7px}
  @media(max-width:1000px){.sp-lay{grid-template-columns:1fr}.sp-row{grid-template-columns:1fr;gap:4px}}`;
  document.head.appendChild(css);

  /* ---------- files ---------- */
  const readFile = (f) => new Promise((res, rej) => {
    if (/^image\//.test(f.type) && !/svg|gif/.test(f.type)) {
      const u = URL.createObjectURL(f), im = new Image();
      im.onload = () => { const r = Math.min(1, 1600 / Math.max(im.width, im.height)), cv = document.createElement('canvas'); cv.width = Math.round(im.width * r); cv.height = Math.round(im.height * r); const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.drawImage(im, 0, 0, cv.width, cv.height); URL.revokeObjectURL(u); res({ data: cv.toDataURL('image/jpeg', 0.78), type: 'image/jpeg' }); };
      im.onerror = () => rej(new Error('Cannot read ' + f.name)); im.src = u; return;
    }
    if (f.size > 10 * 1024 * 1024) return rej(new Error(f.name + ' is larger than 10 MB'));
    const fr = new FileReader(); fr.onload = () => res({ data: fr.result, type: f.type || 'application/octet-stream' }); fr.onerror = () => rej(new Error('Cannot read ' + f.name)); fr.readAsDataURL(f);
  });
  async function upload(files) {
    const out = [];
    for (const f of files) { const d = await readFile(f); const id = 'tk_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); await api('PUT', '/api/media/' + id, { data: d.data }); out.push({ id, name: f.name, type: d.type, size: f.size }); }
    return out;
  }
  const mcache = {};
  async function media(id) { if (mcache[id]) return mcache[id]; const d = await api('GET', '/api/media/' + encodeURIComponent(id)); return (mcache[id] = d.data); }
  function filesHtml(fs) {
    if (!fs || !fs.length) return '';
    return `<div class="sp-files">${fs.map(f => /^image\//.test(f.type) ? `<img data-fid="${esc(f.id)}" title="${esc(f.name)}" alt="">` : `<a class="sp-file" data-fdl="${esc(f.id)}" data-name="${esc(f.name)}">📄 ${esc(f.name)} <small style="color:#6b7684">${f.size ? Math.max(1, Math.round(f.size / 1024)) + ' KB' : ''}</small></a>`).join('')}</div>`;
  }
  function hydrate(root) {
    root.querySelectorAll('img[data-fid]').forEach(async im => { try { const d = await media(im.dataset.fid); im.src = d; im.onclick = () => { const w = window.open(); if (w) w.document.write('<title>Photo</title><img src="' + d + '" style="max-width:100%">'); }; } catch (e) { } });
    root.querySelectorAll('[data-fdl]').forEach(a => a.onclick = async () => { try { const d = await media(a.dataset.fdl); const l = document.createElement('a'); l.href = d; l.download = a.dataset.name || 'file'; document.body.appendChild(l); l.click(); l.remove(); } catch (e) { alert(e.message); } });
  }

  /* ---------- list ---------- */
  async function loadList() { const d = await api('GET', '/api/tickets'); LIST = d.tickets; meta = d; badge(d.unread); return d; }
  function badge(n) {
    const a = document.querySelector('#nav a[data-v="support"]'); if (!a) return;
    let b = a.querySelector('.sp-badge'); if (!n) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement('span'); b.className = 'sp-badge'; a.appendChild(b); } b.textContent = n;
  }
  const ACTIVE = ['Open', 'In Progress', 'Waiting on customer'];
  async function vSupport() {
    const m = document.getElementById('main');
    m.innerHTML = `<div class="top"><h1>🎧 Technical Support</h1><button class="btn pri" id="spNew">➕ New ticket</button></div><div class="wrap"><div id="spBody">Loading…</div></div>`;
    document.getElementById('spNew').onclick = newTicket;
    try { await loadList(); } catch (e) { document.getElementById('spBody').textContent = e.message; return; }
    drawList();
  }
  function drawList() {
    const b = document.getElementById('spBody'); if (!b) return;
    const cnt = (s) => LIST.filter(t => t.status === s).length;
    const q = filt.q.toLowerCase();
    const L = LIST.filter(t => (filt.st === 'all' || (filt.st === 'active' ? ACTIVE.includes(t.status) : filt.st === 'unread' ? t.unread : t.status === filt.st)) && (!q || [t.no, t.subject, t.clientName, t.createdBy.name, t.jobNo, t.category].join(' ').toLowerCase().includes(q)));
    b.innerHTML = `<div class="stats"><div class="stat"><span>Open</span><b>${cnt('Open')}</b></div><div class="stat"><span>In progress</span><b>${cnt('In Progress')}</b></div><div class="stat"><span>Waiting on customer</span><b>${cnt('Waiting on customer')}</b></div><div class="stat"><span>Unread</span><b style="color:${LIST.some(t => t.unread) ? '#c0392b' : 'inherit'}">${LIST.filter(t => t.unread).length}</b></div></div>
      <div style="display:flex;gap:10px;margin:14px 0;flex-wrap:wrap;align-items:center"><div class="sp-tabs" style="margin:0">${[['active', 'Active'], ['unread', 'Unread'], ...meta.statuses.map(s => [s, s]), ['all', 'All']].map(([k, l]) => `<button data-st="${esc(k)}" class="${filt.st === k ? 'on' : ''}">${esc(l)}</button>`).join('')}</div>
      <input class="i" id="spQ" placeholder="🔍 Search ticket, customer, subject…" style="flex:1;min-width:220px" value="${esc(filt.q)}"></div>
      ${L.length ? L.map(t => `<div class="sp-row ${t.unread ? 'un' : ''}" data-id="${esc(t.id)}"><div><div class="no">${t.unread ? '<span class="dot"></span>' : ''}${esc(t.no)}</div><div style="font-size:11.5px;color:${PR_CLR[t.priority] || '#555'};font-weight:700">● ${esc(t.priority)}</div></div>
        <div style="min-width:0"><div class="sb">${esc(t.subject)}</div><div class="pv">${esc(t.lastBy ? t.lastBy.name + ': ' : '')}${esc(t.preview)}</div></div>
        <div style="font-size:13px">${t.clientName ? '🏢 ' + esc(t.clientName) : '—'}<div style="font-size:12px;color:var(--mut)">by ${esc(t.createdBy.name)}${roleTag(t.createdBy.role)}</div></div>
        <div style="font-size:12.5px;color:var(--mut)">${esc(t.category)}<br>${t.assignee ? '👤 ' + esc(t.assignee.name) : '<i>Unassigned</i>'}</div>
        <div style="text-align:right">${pill(t.status)}<div style="font-size:11.5px;color:var(--mut);margin-top:4px">${when(t.lastMsgAt)}</div></div></div>`).join('') : '<div class="card" style="text-align:center;color:var(--mut);padding:30px">No tickets here.</div>'}`;
    b.querySelectorAll('[data-st]').forEach(x => x.onclick = () => { filt.st = x.dataset.st; drawList(); });
    const qi = document.getElementById('spQ'); qi.oninput = () => { filt.q = qi.value; clearTimeout(qi._t); qi._t = setTimeout(() => { drawList(); const n = document.getElementById('spQ'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 250); };
    b.querySelectorAll('.sp-row').forEach(r => r.onclick = () => X.go('ticket', r.dataset.id));
  }

  /* ---------- new ticket ---------- */
  function newTicket(pre) {
    pre = pre || {};
    const S = X.S, cls = (S.clients || []).slice().sort((a, b) => String(a.name).localeCompare(b.name));
    X.openModal(`<h2>➕ New support ticket</h2>
      <div class="grid g2"><label class="f" style="grid-column:span 2">Subject<input class="i" id="ntS" placeholder="e.g. Cockroaches seen again in kitchen"></label>
      <label class="f">Customer<select class="i" id="ntC"><option value="">— Internal / no customer —</option>${cls.map(c => `<option value="${esc(c.id)}"${c.id === pre.clientId ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
      <label class="f">Related job<select class="i" id="ntJ"><option value="">— None —</option>${(S.jobs || []).slice(-200).reverse().map(j => `<option value="${esc(j.id)}" data-no="${esc(j.no)}"${j.id === pre.jobId ? ' selected' : ''}>${esc(j.no)} – ${esc(j.title || (j.client && j.client.name) || '')}</option>`).join('')}</select></label>
      <label class="f">Category<select class="i" id="ntK">${meta.categories.map(c => `<option>${esc(c)}</option>`).join('')}</select></label>
      <label class="f">Priority<select class="i" id="ntP">${meta.priorities.map(c => `<option${c === 'Normal' ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select></label>
      <label class="f" style="grid-column:span 2">Message<textarea class="i" id="ntM" rows="5"></textarea></label></div>
      <div class="sp-att" id="ntA"></div>
      <div style="display:flex;gap:8px;justify-content:space-between;margin-top:12px"><label class="btn" style="cursor:pointer">📎 Attach photos / files<input type="file" multiple hidden id="ntF"></label><div style="display:flex;gap:8px"><button class="btn ghost" onclick="QP.closeModal()">Cancel</button><button class="btn pri" id="ntGo">Create ticket</button></div></div>`);
    let files = [];
    const drawA = () => { document.getElementById('ntA').innerHTML = files.map((f, i) => `<span>📎 ${esc(f.name)}<b data-i="${i}">✕</b></span>`).join(''); document.querySelectorAll('#ntA b').forEach(b => b.onclick = () => { files.splice(+b.dataset.i, 1); drawA(); }); };
    document.getElementById('ntF').onchange = (e) => { files = files.concat([...e.target.files]); e.target.value = ''; drawA(); };
    document.getElementById('ntGo').onclick = async () => {
      const btn = document.getElementById('ntGo'); btn.disabled = true; btn.textContent = 'Sending…';
      try {
        const up = await upload(files), js = document.getElementById('ntJ');
        const d = await api('POST', '/api/tickets', { subject: document.getElementById('ntS').value, clientId: document.getElementById('ntC').value, jobId: js.value, jobNo: js.value ? js.selectedOptions[0].dataset.no : '', category: document.getElementById('ntK').value, priority: document.getElementById('ntP').value, message: document.getElementById('ntM').value, files: up });
        X.closeModal(); X.toast('Ticket ' + d.ticket.no + ' created'); X.go('ticket', d.ticket.id);
      } catch (e) { alert(e.message); btn.disabled = false; btn.textContent = 'Create ticket'; }
    };
  }

  /* ---------- one ticket ---------- */
  async function vTicket(id) {
    const m = document.getElementById('main');
    m.innerHTML = `<div class="top"><h1>🎧 Loading…</h1></div><div class="wrap"></div>`;
    let t; try { t = (await api('GET', '/api/tickets/' + encodeURIComponent(id))).ticket; } catch (e) { m.querySelector('.wrap').textContent = e.message; return; }
    if (!staffUsers.length) try { staffUsers = (await api('GET', '/api/staff-users')).users; } catch (e) { }
    if (!meta.statuses.length) await loadList().catch(() => { });
    cur = t; drawTicket(true); loadList().catch(() => { });
  }
  function msgHtml(t) {
    const me = window.BPSYNC.st.user.id;
    return t.messages.map(x => x.kind === 'event' ? `<div class="sp-ev"><span>${esc(x.text)} · ${esc(x.by.name)} · ${when(x.at)}</span></div>` :
      `<div class="sp-m ${x.by.id === me ? 'me' : ''} ${x.internal ? 'int' : ''}"><div class="b"><div class="h"><b>${esc(x.by.name)}</b>${roleTag(x.by.role)} · ${when(x.at)}${x.internal ? ' · 🔒 internal note' : ''}</div>${x.text ? `<div class="t">${esc(x.text)}</div>` : ''}${filesHtml(x.files)}</div></div>`).join('');
  }
  function drawTicket(scroll) {
    const t = cur, m = document.getElementById('main'), S = X.S;
    const job = t.jobId && (S.jobs || []).find(j => j.id === t.jobId);
    m.innerHTML = `<div class="top"><h1>🎧 ${esc(t.no)} ${pill(t.status)}</h1><button class="btn" onclick="QP.go('support')">← All tickets</button></div>
    <div class="wrap"><div class="sp-lay"><div>
      <div class="card" style="margin-bottom:12px"><div style="font-size:18px;font-weight:800">${esc(t.subject)}</div><div style="font-size:13px;color:var(--mut);margin-top:3px">${esc(t.category)} · opened by ${esc(t.createdBy.name)}${roleTag(t.createdBy.role)} · ${when(t.createdAt)}</div></div>
      <div class="sp-thread" id="spTh">${msgHtml(t)}</div>
      <div class="sp-reply"><textarea id="spTx" placeholder="Write a reply…"></textarea><div class="sp-att" id="spA"></div>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><label class="btn" style="cursor:pointer">📎 Attach<input type="file" multiple hidden id="spF"></label>
        <label style="font-size:13px;display:flex;gap:6px;align-items:center;color:var(--mut)"><input type="checkbox" id="spIn"> 🔒 Internal note (customer can't see)</label>
        <span style="flex:1"></span>${t.status !== 'Resolved' ? '<button class="btn" id="spRes">✓ Reply & resolve</button>' : ''}<button class="btn pri" id="spSend">Send ➤</button></div></div>
    </div><div class="sp-side">
      <div class="card"><h3 style="margin-top:0">Ticket</h3>
        <label>Status</label><select class="i" id="spSt">${meta.statuses.map(s => `<option${s === t.status ? ' selected' : ''}>${esc(s)}</option>`).join('')}</select>
        <label>Priority</label><select class="i" id="spPr">${meta.priorities.map(s => `<option${s === t.priority ? ' selected' : ''}>${esc(s)}</option>`).join('')}</select>
        <label>Assigned to</label><select class="i" id="spAs"><option value="">— Unassigned —</option>${staffUsers.map(u => `<option value="${esc(u.id)}"${t.assignee && t.assignee.id === u.id ? ' selected' : ''}>${esc(u.name)}</option>`).join('')}</select></div>
      <div class="card"><h3 style="margin-top:0">Customer</h3>${t.clientName ? `<b>🏢 ${esc(t.clientName)}</b>` : '<i style="color:var(--mut)">Internal ticket</i>'}
        ${job ? `<div style="margin-top:10px;font-size:13px">🛠 Job: <a href="#" id="spJob">${esc(job.no)}</a> – ${esc(job.title || '')} (${esc(job.status)})</div>` : t.jobNo ? `<div style="margin-top:10px;font-size:13px">🛠 Job ${esc(t.jobNo)}</div>` : ''}
        ${t.clientId ? `<div style="margin-top:10px"><button class="btn" id="spCl" style="width:100%">👤 Open client</button></div>` : ''}</div>
    </div></div></div>`;
    const th = document.getElementById('spTh'); hydrate(th); if (scroll) th.scrollTop = th.scrollHeight;
    let files = [];
    const drawA = () => { document.getElementById('spA').innerHTML = files.map((f, i) => `<span>📎 ${esc(f.name)}<b data-i="${i}">✕</b></span>`).join(''); document.querySelectorAll('#spA b').forEach(b => b.onclick = () => { files.splice(+b.dataset.i, 1); drawA(); }); };
    document.getElementById('spF').onchange = (e) => { files = files.concat([...e.target.files]); e.target.value = ''; drawA(); };
    const send = async (resolve) => {
      const tx = document.getElementById('spTx').value.trim(); if (!tx && !files.length) return X.toast('Write a message');
      const bs = [document.getElementById('spSend'), document.getElementById('spRes')].filter(Boolean); bs.forEach(b => b.disabled = true);
      try {
        const up = await upload(files);
        let d = await api('POST', '/api/tickets/' + cur.id + '/messages', { text: tx, files: up, internal: document.getElementById('spIn').checked });
        if (resolve) d = await api('PATCH', '/api/tickets/' + cur.id, { status: 'Resolved' });
        cur = d.ticket; drawTicket(true);
      } catch (e) { alert(e.message); bs.forEach(b => b.disabled = false); }
    };
    document.getElementById('spSend').onclick = () => send(false);
    const rs = document.getElementById('spRes'); if (rs) rs.onclick = () => send(true);
    document.getElementById('spTx').onkeydown = (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) send(false); };
    const patch = async (body) => { try { cur = (await api('PATCH', '/api/tickets/' + cur.id, body)).ticket; const tx = document.getElementById('spTx').value; drawTicket(true); document.getElementById('spTx').value = tx; } catch (e) { alert(e.message); } };
    document.getElementById('spSt').onchange = (e) => patch({ status: e.target.value });
    document.getElementById('spPr').onchange = (e) => patch({ priority: e.target.value });
    document.getElementById('spAs').onchange = (e) => patch({ assigneeId: e.target.value });
    const jb = document.getElementById('spJob'); if (jb) jb.onclick = (e) => { e.preventDefault(); window.JOB && JOB.edit(cur.jobId); };
    const cb = document.getElementById('spCl'); if (cb) cb.onclick = () => { try { X.go('cledit', cur.clientId); } catch (e) { X.go('clients'); } };
  }
  async function poll() {
    if (!window.BPSYNC || !BPSYNC.st.on) return;
    try {
      const before = JSON.stringify(LIST.map(t => [t.id, t.lastMsgAt, t.status]));
      await loadList();
      const changed = before !== JSON.stringify(LIST.map(t => [t.id, t.lastMsgAt, t.status]));
      if (X.view === 'support' && changed && !(document.activeElement && document.activeElement.id === 'spQ')) drawList();
      if (X.view === 'ticket' && cur) {
        const s = LIST.find(t => t.id === cur.id);
        if (s && (new Date(s.lastMsgAt) > new Date(cur.lastMsgAt) || s.status !== cur.status)) {
          const d = await api('GET', '/api/tickets/' + cur.id); const tx = document.getElementById('spTx'), keep = tx ? tx.value : '';
          cur = d.ticket; const th = document.getElementById('spTh');
          if (th) { th.innerHTML = msgHtml(cur); hydrate(th); th.scrollTop = th.scrollHeight; }
        }
      }
    } catch (e) { }
  }

  /* ---------- support links on the client list menu, quick view and client page ---------- */
  function clientHooks(H) {
    const esc2 = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const CLR = { 'Open': ['#eff0f0', '#4d5257'], 'In Progress': ['#fff3d6', '#8a5a00'], 'Waiting on customer': ['#eff0f0', '#5f666d'], 'Resolved': ['#e3f4e9', '#1e7a40'], 'Closed': ['#f1f2f2', '#436052'] };
    const pl = (s) => { const c = CLR[s] || CLR.Closed; return `<span style="background:${c[0]};color:${c[1]};font-size:11px;font-weight:700;padding:2px 9px;border-radius:999px;white-space:nowrap">${esc2(s)}</span>`; };
    const rows = (L, close) => L.slice(0, 6).map(t => `<a class="sup-cl-row" data-tid="${esc2(t.id)}" data-close="${close ? 1 : ''}" style="display:flex;justify-content:space-between;gap:8px;align-items:center;padding:8px 2px;border-bottom:1px solid var(--line,#f0f1f2);cursor:pointer;color:inherit;text-decoration:none"><span style="min-width:0"><b style="font-size:12.5px;color:var(--g)">${esc2(t.no)}</b> <span style="font-size:13px">${esc2(t.subject)}</span></span>${pl(t.status)}</a>`).join('');
    const bind = (root) => root.querySelectorAll('.sup-cl-row').forEach(a => a.onclick = () => { if (a.dataset.close && window.CL && CL.qclose) CL.qclose(); H.open(a.dataset.tid); });
    const active = (L) => L.filter(t => ['Open', 'In Progress', 'Waiting on customer'].includes(t.status)).length;
    function run() {
      const X = window.QPX; if (!X) return;
      // quick view panel
      const qv = document.querySelector('#clQv .qv');
      if (qv && !qv.querySelector('.sup-qv')) {
        const b = qv.querySelector('[onclick^="CL.edit("]'); const m = b && /CL\.edit\('([^']+)'/.exec(b.getAttribute('onclick'));
        if (m) {
          const id = m[1], L = H.list(id), act = qv.querySelector('.qv-act');
          const sec = document.createElement('div'); sec.className = 'qv-sec sup-qv';
          sec.innerHTML = `<h4>🎧 Support tickets ${L.length ? `(${L.length}${active(L) ? ', ' + active(L) + ' active' : ''})` : ''}</h4>${L.length ? rows(L, true) : '<p style="font-size:13px;color:var(--mut);margin:0 0 6px">No tickets for this client.</p>'}<button class="btn" style="margin-top:8px" id="supQvNew">➕ New support ticket</button>`;
          (act ? act.nextSibling : null) ? act.parentNode.insertBefore(sec, act.nextSibling) : qv.appendChild(sec);
          bind(sec); sec.querySelector('#supQvNew').onclick = () => { if (window.CL && CL.qclose) CL.qclose(); H.create(id); };
        }
      }
      // client page
      if (X.view === 'cledit') {
        const top = document.querySelector('#main .top'), send = top && top.querySelector('.clsend');
        if (!send || send.querySelector('.supBtn')) return;
        const nm = (document.querySelector('[data-c="name"]') || {}).value || '';
        const cl = (X.S.clients || []).find(c => String(c.name).trim().toLowerCase() === nm.trim().toLowerCase()); if (!cl) return;
        const L = H.list(cl.id);
        const btn = document.createElement('button'); btn.className = 'btn supBtn'; btn.innerHTML = '🎧 Support ticket' + (active(L) ? ` <span style="background:#c0392b;color:#fff;border-radius:999px;font-size:10.5px;padding:0 6px;margin-left:4px">${active(L)}</span>` : '');
        btn.onclick = () => H.create(cl.id); send.appendChild(btn);
        const wrap = document.querySelector('#main .wrap');
        if (wrap && L.length && !wrap.querySelector('.sup-card')) {
          const c = document.createElement('div'); c.className = 'card sup-card'; c.style.marginBottom = '14px';
          c.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px"><h3 style="margin:0">🎧 Support tickets (${L.length})</h3><a style="color:var(--g);cursor:pointer;font-size:13px;font-weight:600" id="supAll">All tickets →</a></div>${rows(L)}`;
          wrap.insertBefore(c, wrap.firstChild); bind(c);
          c.querySelector('#supAll').onclick = () => H.all(cl);
        }
      }
    }
    let q = 0; new MutationObserver(() => { if (q) return; q = 1; requestAnimationFrame(() => { q = 0; run(); }); }).observe(document.body, { childList: true, subtree: true });
  }

  /* ---------- plug into the app ---------- */
  function init() {
    X = window.QPX; api = window.BPSYNC.api;
    X.VIEWS.support = function () { vSupport(); };
    X.VIEWS.ticket = function (id) { vTicket(id); };
    const nav = document.getElementById('nav');
    if (nav && !nav.querySelector('a[data-v="support"]')) {
      const g = document.createElement('div'); g.className = 'nav-g';
      g.innerHTML = '<div class="nav-h"><span>Support</span><span class="cv">▼</span></div><a data-v="support">🎧 <span>Technical Support</span></a>';
      const setup = [...nav.querySelectorAll('.nav-g')].find(x => /Setup/i.test(x.textContent));
      nav.insertBefore(g, setup || null);
    }
    new MutationObserver(() => { const a = nav && nav.querySelector('a[data-v="support"]'); if (a) a.classList.toggle('on', X.view === 'support' || X.view === 'ticket'); }).observe(document.getElementById('main'), { childList: true });
    window.SUP = { new: newTicket, open: (id) => X.go('ticket', id), forClient: (cid) => { const go = () => newTicket({ clientId: cid }); meta.categories.length ? go() : loadList().then(go, go); } };
    clientHooks({ list: (cid) => LIST.filter(t => t.clientId === cid), open: (id) => X.go('ticket', id), create: (cid) => window.SUP.forClient(cid), all: (c) => { filt = { st: 'all', q: c.name }; X.go('support'); } });
    loadList().catch(() => { });
    pollT = setInterval(poll, 20000);
  }
  const wait = setInterval(() => { if (window.QPX && window.BPSYNC && BPSYNC.st.on && BPSYNC.st.user) { clearInterval(wait); init(); } }, 500);
})();
