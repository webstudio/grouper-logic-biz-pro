/* ================= Technical Support – tickets kept in this app (browser version) ================= */
(function () {
'use strict';
const X = window.QPX; if (!X) return;
const { esc, toast, openModal, closeModal, uid } = X;
const S = () => X.S;
const DB = () => (window.INSP && INSP._db) || null;
const STATUSES = ['Open', 'In Progress', 'Waiting on customer', 'Resolved', 'Closed'];
const PRIS = ['Low', 'Normal', 'High', 'Urgent'];
const CATS = ['Service request', 'Complaint', 'Re-treatment', 'Billing', 'App / technical issue', 'General'];
const CHANNELS = [['office', '🏢 Office (reply)'], ['customer', '👤 Customer'], ['team', '👷 Team member'], ['note', '🔒 Internal note']];
const VIA = ['WhatsApp', 'Phone call', 'Email', 'Visit', 'App'];
const ACTIVE = ['Open', 'In Progress', 'Waiting on customer'];
const ST_CLR = { 'Open': ['#eff0f0', '#4d5257'], 'In Progress': ['#fff3d6', '#8a5a00'], 'Waiting on customer': ['#eff0f0', '#5f666d'], 'Resolved': ['#e3f4e9', '#1e7a40'], 'Closed': ['#f1f2f2', '#4d5257'] };
const PR_CLR = { Low: '#7f8c8d', Normal: '#5f666d', High: '#d35400', Urgent: '#c0392b' };
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const when = (t) => { if (!t) return ''; const d = new Date(t), n = new Date(); const hm = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); return d.toDateString() === n.toDateString() ? 'Today ' + hm : d.getDate() + ' ' + MON[d.getMonth()] + (d.getFullYear() !== n.getFullYear() ? ' ' + d.getFullYear() : '') + ', ' + hm; };
const pill = (s) => { const c = ST_CLR[s] || ST_CLR.Closed; return `<span class="sl-pill" style="background:${c[0]};color:${c[1]}">${esc(s)}</span>`; };
const whoTag = (k) => k === 'customer' ? '<span class="sl-rt cu">Customer</span>' : k === 'team' ? '<span class="sl-rt st">Team</span>' : k === 'note' ? '<span class="sl-rt nt">Internal</span>' : '<span class="sl-rt ad">Office</span>';
function P() { const s = S(); s.support = s.support || {}; const p = s.support; p.tickets = p.tickets || []; p.seq = p.seq || 0; return p; }
const T = (id) => P().tickets.find(t => t.id === id);
const me = () => (S().settings && S().settings.supportName) || 'Office';

const css = document.createElement('style');
css.textContent = `
.sl-pill{display:inline-block;font-size:11.5px;font-weight:700;padding:3px 10px;border-radius:999px;white-space:nowrap}
.sl-rt{font-size:10px;font-weight:700;padding:1px 7px;border-radius:999px;margin-left:6px;vertical-align:middle}.sl-rt.cu{background:#fff1e0;color:#a35a00}.sl-rt.ad{background:#eff0f0;color:#4d5257}.sl-rt.st{background:#e3f4e9;color:#1e7a40}.sl-rt.nt{background:#fff3d6;color:#8a5a00}
.sl-tabs{display:flex;gap:6px;flex-wrap:wrap}.sl-tabs button{border:1px solid var(--line);background:#fff;border-radius:999px;padding:7px 14px;font-weight:600;font-size:13px;cursor:pointer}.sl-tabs button.on{background:var(--g);border-color:var(--g);color:#fff}
.sl-row{display:grid;grid-template-columns:130px minmax(0,1fr) 180px 150px 130px;gap:12px;align-items:center;background:#fff;border:1px solid var(--line);border-radius:12px;padding:12px 16px;margin-bottom:8px;cursor:pointer}
.sl-row:hover{border-color:var(--g)}.sl-row .no{font-weight:800;color:var(--g);font-size:13px}.sl-row .sb{font-weight:700}.sl-row .pv{font-size:12.5px;color:var(--mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sl-row.ov{border-left:4px solid #c0392b}
.sl-lay{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:16px;align-items:start}
.sl-thread{background:#f6f8f7;border:1px solid var(--line);border-radius:14px;padding:16px;max-height:calc(100vh - 360px);min-height:240px;overflow:auto}
.sl-m{display:flex;margin:10px 0}.sl-m .b{max-width:78%;background:#fff;border:1px solid var(--line);border-radius:14px 14px 14px 4px;padding:10px 13px}
.sl-m.out{justify-content:flex-end}.sl-m.out .b{background:#e6f2ea;border-color:#cfe5d6;border-radius:14px 14px 4px 14px}
.sl-m.note .b{background:#fff8e6;border:1px dashed #e0b44a}
.sl-m .h{font-size:12px;color:var(--mut);margin-bottom:4px}.sl-m .h b{color:#263f33}.sl-m .t{white-space:pre-wrap;font-size:14px;line-height:1.45}
.sl-ev{text-align:center;font-size:12px;color:var(--mut);margin:8px 0}.sl-ev span{background:#f0f1f2;border-radius:999px;padding:3px 10px}
.sl-files{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.sl-files img{width:110px;height:110px;object-fit:cover;border-radius:10px;cursor:pointer;background:#f0f1f2}
.sl-file{display:inline-flex;gap:6px;align-items:center;border:1px solid var(--line);background:#fff;border-radius:10px;padding:7px 10px;font-size:12.5px;cursor:pointer}
.sl-reply{background:#fff;border:1px solid var(--line);border-radius:14px;padding:12px;margin-top:12px}
.sl-reply textarea{width:100%;border:0;resize:vertical;min-height:70px;font:inherit;outline:none}
.sl-att{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}.sl-att span{background:#eff0f0;border-radius:8px;padding:4px 8px;font-size:12px}.sl-att b{cursor:pointer;margin-left:6px;color:#c0392b}
.sl-side .card{margin-bottom:12px}.sl-side label{display:block;font-size:12px;font-weight:700;color:var(--mut);margin:10px 0 4px}
.sl-big{max-width:100%;max-height:75vh;display:block;margin:0 auto;border-radius:10px}
@media(max-width:1000px){.sl-lay{grid-template-columns:1fr}.sl-row{grid-template-columns:1fr;gap:4px}}`;
document.head.appendChild(css);

/* ---------- attachments (kept with the photos store) ---------- */
const readFile = (f) => new Promise((res, rej) => {
  if (/^image\//.test(f.type) && !/svg|gif/.test(f.type)) {
    const u = URL.createObjectURL(f), im = new Image();
    im.onload = () => { const r = Math.min(1, 1600 / Math.max(im.width, im.height)), cv = document.createElement('canvas'); cv.width = Math.round(im.width * r); cv.height = Math.round(im.height * r); const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.drawImage(im, 0, 0, cv.width, cv.height); URL.revokeObjectURL(u); res({ data: cv.toDataURL('image/jpeg', 0.78), type: 'image/jpeg' }); };
    im.onerror = () => rej(new Error('Cannot read ' + f.name)); im.src = u; return;
  }
  if (f.size > 10 * 1024 * 1024) return rej(new Error(f.name + ' is larger than 10 MB'));
  const fr = new FileReader(); fr.onload = () => res({ data: fr.result, type: f.type || 'application/octet-stream' }); fr.onerror = () => rej(new Error('Cannot read ' + f.name)); fr.readAsDataURL(f);
});
async function store(files) {
  const out = [], d = DB();
  for (const f of files) { const r = await readFile(f); const id = 'tk_' + uid(); if (d) await d.put(id, r.data); out.push({ id, name: f.name, type: r.type, size: f.size }); }
  return out;
}
const getM = async (id) => { const d = DB(); return d ? (await d.get(id).catch(() => '')) : ''; };
function filesHtml(fs) {
  if (!fs || !fs.length) return '';
  return `<div class="sl-files">${fs.map(f => /^image\//.test(f.type) ? `<img data-fid="${esc(f.id)}" title="${esc(f.name)}" alt="">` : `<span class="sl-file" data-fdl="${esc(f.id)}" data-name="${esc(f.name)}" data-type="${esc(f.type)}">📄 ${esc(f.name)} <small style="color:#6b7684">${f.size ? Math.max(1, Math.round(f.size / 1024)) + ' KB' : ''}</small></span>`).join('')}</div>`;
}
function hydrate(root) {
  root.querySelectorAll('img[data-fid]').forEach(async im => { const d = await getM(im.dataset.fid); if (!d) { im.alt = 'missing'; return; } im.src = d; im.onclick = () => openModal(`<img class="sl-big" src="${d}"><div style="text-align:right;margin-top:12px"><button class="btn" onclick="QP.closeModal()">Close</button></div>`); });
  root.querySelectorAll('[data-fdl]').forEach(a => a.onclick = async () => { const d = await getM(a.dataset.fdl); if (!d) return toast('File not found on this device'); const [h, b64] = d.split(','), bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); X.download(new Blob([u], { type: (h.match(/data:([^;]+)/) || [])[1] || 'application/octet-stream' }), a.dataset.name || 'file'); });
}

/* ---------- data ---------- */
const nextNo = () => { const p = P(); p.seq++; return 'TKT-' + new Date().getFullYear() + '-' + String(p.seq).padStart(4, '0'); };
const preview = (t) => { const m = [...t.messages].reverse().find(x => x.kind !== 'event' && x.from !== 'note'); return m ? (m.text || (m.files && m.files.length ? '📎 attachment' : '')).slice(0, 140) : ''; };
function event(t, text) { t.messages.push({ id: uid(), kind: 'event', text, at: Date.now() }); t.updatedAt = Date.now(); }
function addMsg(t, from, text, files, via, by) {
  t.messages.push({ id: uid(), kind: 'msg', from, by: by || (from === 'customer' ? (t.clientName || 'Customer') : from === 'team' ? 'Team' : me()), via: via || '', text, files, at: Date.now() });
  if (from !== 'note') t.lastMsgAt = Date.now();
  if (from === 'customer' && ['Resolved', 'Closed', 'Waiting on customer'].includes(t.status)) { event(t, 'Status: ' + t.status + ' → Open (customer replied)'); t.status = 'Open'; }
  else if (from === 'office' && t.status === 'Open') { event(t, 'Status: Open → In Progress'); t.status = 'In Progress'; }
  t.updatedAt = Date.now();
}
const memberName = (id) => { const m = (S().team || []).find(x => x.id === id); return m ? m.name : ''; };

/* ---------- list ---------- */
let filt = { st: 'active', q: '' };
function vSupport() {
  const L0 = P().tickets, cnt = (s) => L0.filter(t => t.status === s).length, q = filt.q.toLowerCase();
  const L = L0.filter(t => (filt.st === 'all' || (filt.st === 'active' ? ACTIVE.includes(t.status) : t.status === filt.st)) && (!q || [t.no, t.subject, t.clientName, t.jobNo, t.category, memberName(t.assigneeId)].join(' ').toLowerCase().includes(q)))
    .sort((a, b) => (b.lastMsgAt || b.createdAt) - (a.lastMsgAt || a.createdAt));
  const old = (t) => ACTIVE.includes(t.status) && ['High', 'Urgent'].includes(t.priority) && Date.now() - (t.lastMsgAt || t.createdAt) > 24 * 3600e3;
  document.getElementById('main').innerHTML = `<div class="top"><h1>🎧 Technical Support</h1><button class="btn pri" onclick="SUP.new()">➕ New ticket</button></div><div class="wrap">
    <div class="stats"><div class="stat"><span>Open</span><b>${cnt('Open')}</b></div><div class="stat"><span>In progress</span><b>${cnt('In Progress')}</b></div><div class="stat"><span>Waiting on customer</span><b>${cnt('Waiting on customer')}</b></div><div class="stat"><span>Resolved</span><b>${cnt('Resolved') + cnt('Closed')}</b></div></div>
    <div style="display:flex;gap:10px;margin:14px 0;flex-wrap:wrap;align-items:center"><div class="sl-tabs">${[['active', 'Active'], ...STATUSES.map(s => [s, s]), ['all', 'All']].map(([k, l]) => `<button data-st="${esc(k)}" class="${filt.st === k ? 'on' : ''}">${esc(l)}</button>`).join('')}</div>
    <input class="i" id="slQ" placeholder="🔍 Search ticket, customer, subject…" style="flex:1;min-width:220px" value="${esc(filt.q)}"></div>
    ${L.length ? L.map(t => `<div class="sl-row ${old(t) ? 'ov' : ''}" data-id="${esc(t.id)}"><div><div class="no">${esc(t.no)}</div><div style="font-size:11.5px;color:${PR_CLR[t.priority] || '#555'};font-weight:700">● ${esc(t.priority)}</div></div>
      <div style="min-width:0"><div class="sb">${esc(t.subject)}</div><div class="pv">${esc(preview(t))}</div></div>
      <div style="font-size:13px">${t.clientName ? '🏢 ' + esc(t.clientName) : '<i style="color:var(--mut)">Internal</i>'}<div style="font-size:12px;color:var(--mut)">${esc(t.category)}${t.via ? ' · via ' + esc(t.via) : ''}</div></div>
      <div style="font-size:12.5px;color:var(--mut)">${t.assigneeId ? '👤 ' + esc(memberName(t.assigneeId)) : '<i>Unassigned</i>'}${t.jobNo ? '<br>🛠 ' + esc(t.jobNo) : ''}</div>
      <div style="text-align:right">${pill(t.status)}<div style="font-size:11.5px;color:var(--mut);margin-top:4px">${when(t.lastMsgAt || t.createdAt)}</div></div></div>`).join('') : `<div class="card" style="text-align:center;color:var(--mut);padding:34px">${L0.length ? 'No tickets here.' : 'No tickets yet. Log a complaint or request from a customer or your team with “New ticket”.'}</div>`}
    <p style="font-size:12px;color:var(--mut);margin-top:14px">ℹ️ In this version tickets are kept in this app. Log what customers or the team send you (WhatsApp, calls, email) and your replies. In the MongoDB server version, customers and the team send and receive messages themselves from their phones.</p></div>`;
  document.querySelectorAll('[data-st]').forEach(x => x.onclick = () => { filt.st = x.dataset.st; vSupport(); });
  const qi = document.getElementById('slQ'); qi.oninput = () => { filt.q = qi.value; clearTimeout(qi._t); qi._t = setTimeout(() => { vSupport(); const n = document.getElementById('slQ'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 250); };
  document.querySelectorAll('.sl-row').forEach(r => r.onclick = () => X.go('sticket', r.dataset.id));
}

/* ---------- new ticket ---------- */
let pendingFiles = [];
const attHtml = (box) => { const el = document.getElementById(box); if (el) el.innerHTML = pendingFiles.map((f, i) => `<span>📎 ${esc(f.name)}<b data-i="${i}">✕</b></span>`).join(''); el && el.querySelectorAll('b').forEach(b => b.onclick = () => { pendingFiles.splice(+b.dataset.i, 1); attHtml(box); }); };
function newTicket(pre) {
  pre = pre || {}; pendingFiles = [];
  const cls = (S().clients || []).slice().sort((a, b) => String(a.name).localeCompare(b.name));
  openModal(`<h2>➕ New support ticket</h2>
    <div class="grid g2"><label class="f" style="grid-column:span 2">Subject<input class="i" id="ntS" placeholder="e.g. Cockroaches seen again in kitchen"></label>
    <label class="f">Customer<select class="i" id="ntC"><option value="">— Internal / no customer —</option>${cls.map(c => `<option value="${esc(c.id)}"${c.id === pre.clientId ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
    <label class="f">Related job<select class="i" id="ntJ"><option value="">— None —</option>${(S().jobs || []).slice(-300).reverse().map(j => `<option value="${esc(j.id)}"${j.id === pre.jobId ? ' selected' : ''}>${esc(j.no)} – ${esc(j.title || (j.client && j.client.name) || '')}</option>`).join('')}</select></label>
    <label class="f">Category<select class="i" id="ntK">${CATS.map(c => `<option>${esc(c)}</option>`).join('')}</select></label>
    <label class="f">Priority<select class="i" id="ntP">${PRIS.map(c => `<option${c === 'Normal' ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select></label>
    <label class="f">Received via<select class="i" id="ntV">${VIA.map(c => `<option>${esc(c)}</option>`).join('')}</select></label>
    <label class="f">Assign to<select class="i" id="ntA"><option value="">— Unassigned —</option>${(S().team || []).map(m => `<option value="${esc(m.id)}">${esc(m.name)}</option>`).join('')}</select></label>
    <label class="f" style="grid-column:span 2">Message from the customer / team<textarea class="i" id="ntM" rows="5" placeholder="Paste or type what they said"></textarea></label></div>
    <div class="sl-att" id="ntAt"></div>
    <div style="display:flex;gap:8px;justify-content:space-between;margin-top:12px;flex-wrap:wrap"><label class="btn" style="cursor:pointer">📎 Attach photos / files<input type="file" multiple hidden id="ntF"></label><div style="display:flex;gap:8px"><button class="btn ghost" onclick="QP.closeModal()">Cancel</button><button class="btn pri" id="ntGo">Create ticket</button></div></div>`);
  document.getElementById('ntC').onchange = (e) => { const j = document.getElementById('ntJ'); if (!e.target.value || j.value) return; const c = S().clients.find(x => x.id === e.target.value); const jj = (S().jobs || []).filter(x => x.client && (x.client.clientId === c.id || String(x.client.name).toLowerCase() === String(c.name).toLowerCase())).pop(); if (jj) j.value = jj.id; };
  document.getElementById('ntF').onchange = (e) => { pendingFiles = pendingFiles.concat([...e.target.files]); e.target.value = ''; attHtml('ntAt'); };
  document.getElementById('ntGo').onclick = async () => {
    const subj = document.getElementById('ntS').value.trim(); if (!subj) return toast('Please write a subject');
    const btn = document.getElementById('ntGo'); btn.disabled = true;
    try {
      const files = await store(pendingFiles);
      const cid = document.getElementById('ntC').value, c = cid ? S().clients.find(x => x.id === cid) : null;
      const jid = document.getElementById('ntJ').value, j = jid ? S().jobs.find(x => x.id === jid) : null;
      const via = document.getElementById('ntV').value, aid = document.getElementById('ntA').value;
      const t = { id: uid(), no: nextNo(), subject: subj, category: document.getElementById('ntK').value, priority: document.getElementById('ntP').value, status: 'Open', via,
        clientId: c ? c.id : '', clientName: c ? c.name : '', jobId: j ? j.id : '', jobNo: j ? j.no : '', assigneeId: aid, messages: [], createdAt: Date.now(), updatedAt: Date.now(), lastMsgAt: Date.now() };
      const txt = document.getElementById('ntM').value.trim();
      if (txt || files.length) addMsg(t, c ? 'customer' : 'team', txt, files, via);
      if (aid) event(t, 'Assigned to ' + memberName(aid));
      P().tickets.push(t); X.save(true); closeModal(); toast('Ticket ' + t.no + ' created'); X.go('sticket', t.id);
    } catch (e) { toast(e.message); btn.disabled = false; }
  };
}

/* ---------- one ticket ---------- */
function vTicket(id) {
  const t = T(id); if (!t) return X.go('support');
  const job = t.jobId && (S().jobs || []).find(j => j.id === t.jobId);
  const msgs = t.messages.map(m => m.kind === 'event' ? `<div class="sl-ev"><span>${esc(m.text)} · ${when(m.at)}</span></div>` :
    `<div class="sl-m ${m.from === 'office' ? 'out' : ''} ${m.from === 'note' ? 'note' : ''}"><div class="b"><div class="h"><b>${esc(m.by)}</b>${whoTag(m.from)} · ${when(m.at)}${m.via ? ' · via ' + esc(m.via) : ''}</div>${m.text ? `<div class="t">${esc(m.text)}</div>` : ''}${filesHtml(m.files)}</div></div>`).join('');
  const cl = t.clientId && (S().clients || []).find(c => c.id === t.clientId);
  const phone = cl ? String(cl.phone || cl.mainPhone || '').replace(/[^\d]/g, '') : '';
  document.getElementById('main').innerHTML = `<div class="top"><h1>🎧 ${esc(t.no)} ${pill(t.status)}</h1><button class="btn" onclick="QP.go('support')">← All tickets</button><button class="btn danger" onclick="SUP.del('${t.id}')">🗑</button></div>
  <div class="wrap"><div class="sl-lay"><div>
    <div class="card" style="margin-bottom:12px"><div style="font-size:18px;font-weight:800">${esc(t.subject)}</div><div style="font-size:13px;color:var(--mut);margin-top:3px">${esc(t.category)}${t.via ? ' · received via ' + esc(t.via) : ''} · opened ${when(t.createdAt)}</div></div>
    <div class="sl-thread" id="slTh">${msgs || '<div style="color:var(--mut);text-align:center">No messages yet.</div>'}</div>
    <div class="sl-reply"><textarea id="slTx" placeholder="Write a reply, or log what the customer / team said…"></textarea><div class="sl-att" id="slAt"></div>
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><label class="btn" style="cursor:pointer">📎 Attach<input type="file" multiple hidden id="slF"></label>
      <select class="i" id="slFrom" style="width:auto">${CHANNELS.map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select>
      <select class="i" id="slVia" style="width:auto"><option value="">— via —</option>${VIA.map(v => `<option>${esc(v)}</option>`).join('')}</select>
      <span style="flex:1"></span>${t.status !== 'Resolved' ? '<button class="btn" id="slRes">✓ Save & resolve</button>' : ''}<button class="btn pri" id="slSend">Add ➤</button></div>
      ${phone ? `<div style="font-size:12px;color:var(--mut);margin-top:8px">💬 Send your reply to the customer on WhatsApp: <a href="https://wa.me/${esc(phone)}" target="_blank" rel="noopener">wa.me/${esc(phone)}</a> (copy the text first)</div>` : ''}</div>
  </div><div class="sl-side">
    <div class="card"><h3 style="margin-top:0">Ticket</h3>
      <label>Status</label><select class="i" id="slSt">${STATUSES.map(s => `<option${s === t.status ? ' selected' : ''}>${esc(s)}</option>`).join('')}</select>
      <label>Priority</label><select class="i" id="slPr">${PRIS.map(s => `<option${s === t.priority ? ' selected' : ''}>${esc(s)}</option>`).join('')}</select>
      <label>Category</label><select class="i" id="slCa">${CATS.map(s => `<option${s === t.category ? ' selected' : ''}>${esc(s)}</option>`).join('')}</select>
      <label>Assigned to</label><select class="i" id="slAs"><option value="">— Unassigned —</option>${(S().team || []).map(m => `<option value="${esc(m.id)}"${m.id === t.assigneeId ? ' selected' : ''}>${esc(m.name)}</option>`).join('')}</select></div>
    <div class="card"><h3 style="margin-top:0">Customer</h3>${t.clientName ? `<b>🏢 ${esc(t.clientName)}</b>${cl && (cl.phone || cl.mainPhone) ? `<div style="font-size:13px;margin-top:4px">📞 ${esc(cl.phone || cl.mainPhone)}</div>` : ''}` : '<i style="color:var(--mut)">Internal ticket</i>'}
      ${job ? `<div style="margin-top:10px;font-size:13px">🛠 Job: <a href="#" id="slJob">${esc(job.no)}</a> – ${esc(job.title || '')} (${esc(job.status)})</div>` : ''}
      ${t.clientId ? `<button class="btn" id="slCl" style="width:100%;margin-top:10px">👤 Open client</button>` : ''}</div>
  </div></div></div>`;
  const th = document.getElementById('slTh'); hydrate(th); th.scrollTop = th.scrollHeight;
  pendingFiles = [];
  document.getElementById('slF').onchange = (e) => { pendingFiles = pendingFiles.concat([...e.target.files]); e.target.value = ''; attHtml('slAt'); };
  const send = async (resolve) => {
    const tx = document.getElementById('slTx').value.trim(); if (!tx && !pendingFiles.length && !resolve) return toast('Write a message');
    try {
      if (tx || pendingFiles.length) addMsg(t, document.getElementById('slFrom').value, tx, await store(pendingFiles), document.getElementById('slVia').value);
      if (resolve) { event(t, 'Status: ' + t.status + ' → Resolved'); t.status = 'Resolved'; }
      X.save(true); vTicket(t.id);
    } catch (e) { toast(e.message); }
  };
  document.getElementById('slSend').onclick = () => send(false);
  const rs = document.getElementById('slRes'); if (rs) rs.onclick = () => send(true);
  document.getElementById('slTx').onkeydown = (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) send(false); };
  const set = (k, v, label) => { if (t[k] === v) return; t[k] = v; event(t, label); X.save(true); vTicket(t.id); };
  document.getElementById('slSt').onchange = (e) => set('status', e.target.value, 'Status: ' + t.status + ' → ' + e.target.value);
  document.getElementById('slPr').onchange = (e) => set('priority', e.target.value, 'Priority: ' + e.target.value);
  document.getElementById('slCa').onchange = (e) => set('category', e.target.value, 'Category: ' + e.target.value);
  document.getElementById('slAs').onchange = (e) => set('assigneeId', e.target.value, e.target.value ? 'Assigned to ' + memberName(e.target.value) : 'Unassigned');
  const jb = document.getElementById('slJob'); if (jb) jb.onclick = (e) => { e.preventDefault(); window.JOB && JOB.edit(t.jobId); };
  const cb = document.getElementById('slCl'); if (cb) cb.onclick = () => X.go('cledit', t.clientId);
}
function del(id, sure) {
  const t = T(id); if (!t) return;
  if (!sure) return openModal(`<h2>Delete ticket ${esc(t.no)}?</h2><p>The ticket, its messages and attachments will be removed.</p><div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn ghost" onclick="QP.closeModal()">Cancel</button><button class="btn danger" onclick="QP.closeModal();SUP.del('${t.id}',1)">Delete</button></div>`);
  const d = DB(); t.messages.forEach(m => (m.files || []).forEach(f => d && d.del(f.id)));
  P().tickets = P().tickets.filter(x => x.id !== id); X.save(true); toast('Ticket deleted'); X.go('support');
}

  /* ---------- support links on the client list menu, quick view and client page ---------- */
  function clientHooks(H) {
    const esc2 = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const CLR = { 'Open': ['#eff0f0', '#4d5257'], 'In Progress': ['#fff3d6', '#8a5a00'], 'Waiting on customer': ['#eff0f0', '#5f666d'], 'Resolved': ['#e3f4e9', '#1e7a40'], 'Closed': ['#f1f2f2', '#4d5257'] };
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

/* ---------- plug in (the MongoDB server version has its own shared support module) ---------- */
function init() {
  if (window.BPSYNC) return;
  X.VIEWS.support = vSupport;
  X.VIEWS.sticket = vTicket;
  window.SUP = { new: newTicket, del, open: (id) => X.go('sticket', id), forClient: (cid) => { try { document.querySelectorAll('.clmenu,.cl-menu').forEach(m => m.remove()); } catch (e) { } newTicket({ clientId: cid }); } };
  clientHooks({ list: (cid) => P().tickets.filter(t => t.clientId === cid).sort((a, b) => (b.lastMsgAt || b.createdAt) - (a.lastMsgAt || a.createdAt)), open: (id) => X.go('sticket', id), create: (cid) => newTicket({ clientId: cid }), all: (c) => { filt = { st: 'all', q: c.name }; X.go('support'); } });
  const nav = document.getElementById('nav');
  if (nav && !nav.querySelector('a[data-v="support"]')) {
    const g = document.createElement('div'); g.className = 'nav-g';
    g.innerHTML = '<div class="nav-h"><span>Support</span><span class="cv">▼</span></div><a data-v="support">🎧 <span>Technical Support</span></a>';
    const setup = [...nav.querySelectorAll('.nav-g')].find(x => /Setup/i.test(x.textContent));
    nav.insertBefore(g, setup || null);
  }
  const badge = () => { const a = nav && nav.querySelector('a[data-v="support"]'); if (!a) return; const n = P().tickets.filter(t => t.status === 'Open').length; let b = a.querySelector('.sl-badge'); if (!n) { if (b) b.remove(); return; } if (!b) { b = document.createElement('span'); b.className = 'sl-badge'; b.style.cssText = 'margin-left:auto;background:#c0392b;color:#fff;border-radius:999px;font-size:10.5px;font-weight:800;padding:1px 7px'; a.appendChild(b); } b.textContent = n; };
  new MutationObserver(() => { const a = nav && nav.querySelector('a[data-v="support"]'); if (a) a.classList.toggle('on', X.view === 'support' || X.view === 'sticket'); badge();
    // "Support ticket" button on a client page and a job page
    const top = document.querySelector('#main .top');
    if (top && !top.querySelector('.slHook') && (X.view === 'jobedit')) { const h = top.querySelector('h1'); const no = h ? (h.textContent || '').replace(/^\W+/, '').split(' ')[0] : ''; const j = (S().jobs || []).find(x => x.no === no); if (j) { const b = document.createElement('button'); b.className = 'btn slHook'; b.innerHTML = '🎧 Support ticket'; b.onclick = () => newTicket({ jobId: j.id, clientId: j.client && j.client.clientId }); top.appendChild(b); } }
  }).observe(document.getElementById('main'), { childList: true });
  badge();
}
window.addEventListener('load', () => setTimeout(init, 400));
})();
