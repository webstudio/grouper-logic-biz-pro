/* ================= Team submissions – reports sent from the team / customer apps (office app, server version) ================= */
(function () {
  'use strict';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const key = (s) => String(s || '').trim().toLowerCase();
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const p2 = (n) => String(n).padStart(2, '0');
  const when = (t) => { if (!t) return '—'; const d = new Date(t); return `${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}, ${p2(d.getHours())}:${p2(d.getMinutes())}`; };
  const ago = (t) => { if (!t) return ''; const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : Math.round(m / 1440) + ' d ago'; };
  const dstr = (d) => { if (!d) return '—'; const [y, m, dd] = String(d).slice(0, 10).split('-'); return `${+dd} ${MON[+m - 1]} ${y}`; };
  const TY = {
    psr: { l: 'Service report', i: '🐜', c: '#0a8a4a', bg: '#e8f5ec' },
    insp: { l: 'Monthly inspection report', i: '🔍', c: '#004d29', bg: '#dcefe3' },
    wtc: { l: 'Water tank report', i: '💧', c: '#5f666d', bg: '#eff0f0' },
    quote: { l: 'Quotation accepted', i: '📋', c: '#006938', bg: '#e3f3ea' },
    proposal: { l: 'Proposal accepted', i: '📑', c: '#006938', bg: '#e3f3ea' },
    cert: { l: 'Completion certificate', i: '📜', c: '#2f7d55', bg: '#e6f2ea' }
  };
  let X;
  const S = () => X.S;
  const src = (t) => { const s = S(); if (t === 'quote') return s.quotes || []; if (t === 'proposal') return s.proposals || []; return (t === 'psr' ? s.psr && s.psr.reports : t === 'insp' ? s.insp && s.insp.reports : t === 'wtc' ? s.wtc && s.wtc.docs : s.certs) || []; };
  const cliOf = (t, r) => t === 'wtc' ? { id: r.clientId || '', name: r.clientName || '' } : { id: (r.client && r.client.clientId) || '', name: (r.client && r.client.name) || r.accountName || '' };
  const clientRec = (c) => (S().clients || []).find(x => (c.id && x.id === c.id) || (c.name && (key(x.name) === key(c.name) || key(c.name).startsWith(key(x.name) + ',')))) || null;
  function info(t, r) {
    if (t === 'quote' || t === 'proposal') return { no: r.no, title: r.subject || r.title || (t === 'quote' ? 'Quotation' : 'Proposal'), date: r.date, st: r.status || 'Sent' };
    if (t === 'psr') return { no: r.serial, title: r.title || 'Service report', date: r.date, st: r.status || 'Draft' };
    if (t === 'insp') return { no: r.no, title: [r.serviceType, r.reportTitle].filter(Boolean).join(' – ') || 'Monthly inspection report', date: r.periodFrom || r.date, st: r.status || 'Draft' };
    if (t === 'wtc') return { no: r.ref, title: r.service || 'Water tank cleaning', date: r.date, st: r.status || 'Draft' };
    return { no: r.no, title: [...(r.jobTypes || []), r.otherType].filter(Boolean).join(', ') || 'Completion certificate', date: r.endDate || r.date, st: r.customerSign || r.status === 'Signed' ? 'Signed' : 'Not signed' };
  }
  // what came from the phone apps: who sent it and when
  function subOf(t, r) {
    if (t === 'quote' || t === 'proposal') return r.custSign && r.custSign.via === 'customer-app' ? { by: r.custSign.name || 'Customer', at: r.custSign.at, from: 'Customer app', act: 'Customer accepted & signed online' } : null;
    if (t === 'cert' && r.signedVia) { const cust = r.signedVia === 'customer-app'; return { by: (r.signedBy && r.signedBy.name) || (cust ? r.customerName : r.repName) || '—', memberId: r.signedBy && r.signedBy.memberId, at: r.signedAt || r.updatedAt, from: cust ? 'Customer app' : 'Team app', act: cust ? 'Customer signed the certificate' : 'Customer signature collected (' + (r.customerName || 'customer') + ')' }; }
    if (r.submittedBy || r.via === 'team-app') { const b = r.submittedBy || {}; const draft = (r.status || 'Draft') === 'Draft'; return { by: b.name || r.techName || r.repName || 'Team member', memberId: b.memberId, at: r.submittedAt || r.updatedAt || r.createdAt, from: 'Team app', act: draft ? 'Draft saved – not submitted yet' : 'Report completed & submitted', draft }; }
    return null;
  }
  // who made it in the office
  function madeBy(t, r) {
    const n = t === 'psr' ? r.techName : t === 'insp' ? r.prepared && r.prepared.name : t === 'cert' ? r.repName : (S().settings && S().settings.name) || '';
    return { by: n || 'Office', at: r.createdAt || r.updatedAt, from: 'Office' };
  }
  const openR = (t, id) => { if (t === 'quote') return X.go('edit', id); if (t === 'proposal') return window.PR ? PR.edit(id) : X.go('predit', id); if (t === 'psr') return window.PSR ? PSR.edit(id) : X.go('psredit', id); if (t === 'wtc') return window.WTC ? WTC.edit(id) : X.go('wtcedit', id); X.go(t === 'insp' ? 'inspedit' : 'certedit', id); };
  function all() {
    const out = [];
    Object.keys(TY).forEach(t => src(t).forEach(r => { if (!r || !r.id) return; const s = subOf(t, r); out.push(Object.assign({ t, r, s, c: cliOf(t, r) }, info(t, r))); }));
    return out;
  }
  const subs = () => all().filter(x => x.s).sort((a, b) => (b.s.at || 0) - (a.s.at || 0));
  const toReview = () => subs().filter(x => !x.r.reviewedAt && !x.s.draft);
  const member = (x) => (S().team || []).find(m => (x.s.memberId && m.id === x.s.memberId) || key(m.name) === key(x.s.by));
  const ini = (n) => String(n || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('');
  const av = (name, color) => `<span class="ts-av" style="background:${esc(color || '#006938')}">${esc(ini(name))}</span>`;
  const pill = (st) => { const g = ['Signed', 'Completed', 'Final', 'Approved', 'Accepted', 'Sent'].includes(st), y = ['Draft', 'Not signed'].includes(st); return `<span class="ts-pill" style="background:${g ? '#e3f4e9' : y ? '#fff3d6' : '#f1f2f2'};color:${g ? '#1e7a40' : y ? '#8a5a00' : '#436052'}">${esc(st)}</span>`; };
  const fromTag = (f) => `<span class="ts-from ${f === 'Office' ? 'of' : f === 'Customer app' ? 'cu' : 'tm'}">${f === 'Office' ? '🏢' : '📱'} ${esc(f)}</span>`;

  const css = document.createElement('style');
  css.textContent = `
  .ts-av{display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:50%;color:#fff;font-size:11.5px;font-weight:800;flex:none}
  .ts-pill{font-size:11px;font-weight:700;padding:2px 9px;border-radius:999px;white-space:nowrap}
  .ts-from{font-size:10.5px;font-weight:700;padding:1px 7px;border-radius:6px;white-space:nowrap}.ts-from.tm{background:#e3f3ea;color:#006938}.ts-from.cu{background:#eff0f0;color:#5f666d}.ts-from.of{background:#f1f2f2;color:#436052}
  .ts-ty{display:inline-flex;gap:5px;align-items:center;font-size:11px;font-weight:800;padding:2px 8px;border-radius:6px;white-space:nowrap}
  .ts-new{background:#c0392b;color:#fff;font-size:10px;font-weight:800;border-radius:999px;padding:1px 7px;margin-left:6px;vertical-align:middle}
  .ts-who{display:flex;gap:8px;align-items:center}.ts-who small{display:block;color:var(--mut);font-size:11.5px}
  .ts-tbl td{vertical-align:middle}.ts-tbl tr.nr td{background:#fffdf3}
  #nav a .ts-badge{margin-left:auto;background:#c0392b;color:#fff;border-radius:999px;font-size:10.5px;font-weight:800;padding:1px 7px}
  .ts-mem{display:flex;gap:8px;flex-wrap:wrap;margin:6px 0 14px}.ts-mem button{display:flex;gap:7px;align-items:center;border:1px solid var(--line);background:#fff;border-radius:999px;padding:4px 12px 4px 4px;cursor:pointer;font:inherit;font-size:12.5px}.ts-mem button.on{border-color:var(--g);background:#eef7f1}.ts-mem b{font-size:12px}
  `;
  document.head.appendChild(css);

  /* ---------- Team submissions page ---------- */
  const F = { t: '', m: '', c: '', show: 'review', q: '' };
  function view() {
    const A = subs(), t0 = new Date(); t0.setHours(0, 0, 0, 0); const wk = Date.now() - 7 * 864e5;
    const done = A.filter(x => !x.s.draft), R = toReview();
    const people = {}; done.forEach(x => { const k = x.s.by; (people[k] = people[k] || { n: 0, m: member(x), from: x.s.from }).n++; });
    $('#main').innerHTML = `<div class="top"><h1>📥 Team submissions</h1><span class="muted" style="font-size:13px">Reports sent from the team app and certificates signed on phones</span>${R.length ? `<button class="btn" id="tsAll">✓ Mark all ${R.length} as reviewed</button>` : ''}</div>
    <div class="wrap"><div class="stats"><div class="stat"><span>To review</span><b style="color:${R.length ? '#c0392b' : 'inherit'}">${R.length}</b></div><div class="stat"><span>Submitted today</span><b>${done.filter(x => x.s.at >= t0.getTime()).length}</b></div><div class="stat"><span>Last 7 days</span><b>${done.filter(x => x.s.at >= wk).length}</b></div><div class="stat"><span>Drafts on phones</span><b>${A.filter(x => x.s.draft).length}</b></div></div>
    ${Object.keys(people).length ? `<div class="ts-mem"><button class="${!F.m ? 'on' : ''}" data-m="" style="padding-left:12px"><b>Everyone</b></button>${Object.entries(people).sort((a, b) => b[1].n - a[1].n).map(([n, p]) => `<button class="${F.m === n ? 'on' : ''}" data-m="${esc(n)}">${av(n, p.m && p.m.color || (p.from === 'Customer app' ? '#5f666d' : ''))}<span>${esc(n)} <b>${p.n}</b></span></button>`).join('')}</div>` : ''}
    <div style="display:flex;gap:10px;margin:0 0 14px;flex-wrap:wrap"><input class="i" id="tsQ" placeholder="🔍 Search report no., client, team member…" style="flex:1;min-width:220px" value="${esc(F.q)}">
      <select class="i" id="tsT" style="width:auto"><option value="">All report types</option>${Object.entries(TY).map(([k, v]) => `<option value="${k}">${v.i} ${v.l}</option>`).join('')}</select>
      <select class="i" id="tsC" style="width:auto"><option value="">All clients</option>${[...new Set(A.map(x => x.c.name).filter(Boolean))].sort().map(n => `<option>${esc(n)}</option>`).join('')}</select>
      <select class="i" id="tsS" style="width:auto"><option value="review">To review</option><option value="done">All submitted</option><option value="all">Everything (incl. drafts)</option></select></div>
    <div id="tsL"></div></div>`;
    $('#tsT').value = F.t; $('#tsC').value = F.c; $('#tsS').value = F.show;
    const draw = () => {
      const q = key(F.q);
      const L = A.filter(x => (!F.t || x.t === F.t) && (!F.m || x.s.by === F.m) && (!F.c || x.c.name === F.c)
        && (F.show === 'all' || (!x.s.draft && (F.show === 'done' || !x.r.reviewedAt)))
        && (!q || key([x.no, x.title, x.c.name, x.s.by, TY[x.t].l].join(' ')).includes(q)));
      $('#tsL').innerHTML = L.length ? `<table class="list ts-tbl"><thead><tr><th>Submitted</th><th>Submitted by</th><th>Report</th><th>Client</th><th>Status</th><th></th></tr></thead><tbody>${L.map(x => {
        const T = TY[x.t], m = member(x), cr = clientRec(x.c), nr = !x.r.reviewedAt && !x.s.draft;
        return `<tr class="${nr ? 'nr' : ''}"><td style="white-space:nowrap"><b>${when(x.s.at)}</b>${nr ? '<span class="ts-new">NEW</span>' : ''}<br><small class="muted">${ago(x.s.at)}</small></td>
          <td><div class="ts-who">${av(x.s.by, m && m.color || (x.s.from === 'Customer app' ? '#5f666d' : ''))}<div><b>${esc(x.s.by)}</b><small>${m && m.role ? esc(m.role) + ' · ' : ''}${fromTag(x.s.from)}</small></div></div></td>
          <td><span class="ts-ty" style="background:${T.bg};color:${T.c}">${T.i} ${T.l}</span><br><a href="#" data-o="${x.t}|${esc(x.r.id)}" style="font-weight:700;color:var(--ink)">${esc(x.no || '—')}</a> <span class="muted" style="font-size:12.5px">${esc(x.title)}</span><br><small class="muted">${esc(x.s.act)}</small></td>
          <td>${cr ? `<a href="#" data-cl="${esc(cr.id)}" style="font-weight:600;color:var(--ink)">${esc(x.c.name)}</a>` : esc(x.c.name || '—')}<br><small class="muted">Report date ${dstr(x.date)}</small></td>
          <td>${pill(x.st)}${x.r.reviewedAt ? `<br><small class="muted">✓ Reviewed${x.r.reviewedBy ? ' by ' + esc(x.r.reviewedBy) : ''}<br>${when(x.r.reviewedAt)}</small>` : ''}</td>
          <td style="white-space:nowrap"><button class="btn sm" data-o="${x.t}|${esc(x.r.id)}">Open</button> ${nr ? `<button class="btn sm pri" data-rv="${x.t}|${esc(x.r.id)}">✓ Reviewed</button>` : ''}</td></tr>`; }).join('')}</tbody></table>`
        : `<div class="card empty"><div style="font-size:42px">📥</div><p>${A.length ? (F.show === 'review' ? 'Nothing to review – all submissions are checked. 👍' : 'No submissions match these filters.') : 'No reports have been submitted from the team app yet. When a team member completes a service report or collects a customer signature on a completion certificate, it shows here with their name and the time.'}</p></div>`;
      bindRows($('#tsL'));
    };
    $('#tsQ').oninput = () => { F.q = $('#tsQ').value; draw(); };
    $('#tsT').onchange = () => { F.t = $('#tsT').value; draw(); }; $('#tsC').onchange = () => { F.c = $('#tsC').value; draw(); }; $('#tsS').onchange = () => { F.show = $('#tsS').value; draw(); };
    $$('.ts-mem button').forEach(b => b.onclick = () => { F.m = b.dataset.m; view(); });
    if ($('#tsAll')) $('#tsAll').onclick = () => { if (!confirm('Mark all ' + R.length + ' submissions as reviewed?')) return; R.forEach(x => mark(x.r)); X.save(true); view(); };
    draw();
  }
  const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
  function mark(r) { const u = window.BPSYNC && BPSYNC.st.user; r.reviewedAt = Date.now(); r.reviewedBy = (u && u.name) || ''; }
  function bindRows(root) {
    $$('[data-o]', root).forEach(a => a.onclick = (e) => { e.preventDefault(); const [t, id] = a.dataset.o.split('|'); openR(t, id); });
    $$('[data-cl]', root).forEach(a => a.onclick = (e) => { e.preventDefault(); window.CL && CL.edit(a.dataset.cl); });
    $$('[data-rv]', root).forEach(b => b.onclick = () => { const [t, id] = b.dataset.rv.split('|'), r = src(t).find(x => x.id === id); if (!r) return; mark(r); X.save(true); X.toast('Marked as reviewed'); if (X.view === 'teamsubs') view(); else { b.remove(); badge(); } });
  }

  /* ---------- client page: every report of this client, who submitted it and when ---------- */
  function clientCard() {
    if (X.view !== 'cledit') return;
    const wrap = $('#main .wrap'); if (!wrap || wrap.querySelector('.ts-cl')) return;
    const nm = ($('[data-c="name"]') || {}).value || ''; if (!nm.trim()) return;
    const cl = (S().clients || []).find(c => key(c.name) === key(nm)); if (!cl) return;
    const L = all().filter(x => (x.t !== 'quote' && x.t !== 'proposal') || x.s).filter(x => (x.c.id && x.c.id === cl.id) || (!x.c.id && x.c.name && (key(x.c.name) === key(cl.name) || key(x.c.name).startsWith(key(cl.name) + ','))))
      .map(x => Object.assign(x, { w: x.s || madeBy(x.t, x.r) })).sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')) || (b.w.at || 0) - (a.w.at || 0));
    const cnt = (t) => L.filter(x => x.t === t).length, nr = L.filter(x => x.s && !x.s.draft && !x.r.reviewedAt).length;
    const c = document.createElement('div'); c.className = 'card ts-cl'; c.style.marginBottom = '14px';
    c.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px"><h3 style="margin:0">📋 Reports & submissions (${L.length})${nr ? `<span class="ts-new">${nr} NEW</span>` : ''}</h3>
      <div style="display:flex;gap:6px;flex-wrap:wrap">${Object.entries(TY).map(([k, v]) => `<span class="ts-ty" style="background:${v.bg};color:${v.c}">${v.i} ${cnt(k)}</span>`).join('')}</div></div>
      ${L.length ? `<table class="list ts-tbl" style="font-size:13px"><thead><tr><th>Report</th><th>Date</th><th>Submitted by</th><th>Submitted</th><th>Status</th><th></th></tr></thead><tbody>${L.slice(0, 40).map(x => {
        const T = TY[x.t], m = x.s && member(x), n = x.s && !x.s.draft && !x.r.reviewedAt;
        return `<tr class="${n ? 'nr' : ''}"><td><span class="ts-ty" style="background:${T.bg};color:${T.c}">${T.i} ${T.l}</span><br><a href="#" data-o="${x.t}|${esc(x.r.id)}" style="font-weight:700;color:var(--ink)">${esc(x.no || '—')}</a> <small class="muted">${esc(x.title)}</small></td>
          <td style="white-space:nowrap">${dstr(x.date)}</td>
          <td><div class="ts-who">${av(x.w.by, m && m.color || (x.w.from === 'Office' ? '#7f8c8d' : x.w.from === 'Customer app' ? '#5f666d' : ''))}<div><b>${esc(x.w.by)}</b><small>${fromTag(x.w.from)}</small></div></div></td>
          <td style="white-space:nowrap">${when(x.w.at)}${n ? '<span class="ts-new">NEW</span>' : ''}${x.s ? `<br><small class="muted">${esc(x.s.act)}</small>` : ''}</td>
          <td>${pill(x.st)}</td><td style="white-space:nowrap"><button class="btn sm" data-o="${x.t}|${esc(x.r.id)}">Open</button>${n ? ` <button class="btn sm pri" data-rv="${x.t}|${esc(x.r.id)}">✓</button>` : ''}</td></tr>`; }).join('')}</tbody></table>${L.length > 40 ? `<p class="muted" style="font-size:12px">Showing the latest 40 of ${L.length}.</p>` : ''}`
      : '<p class="muted" style="font-size:13px;margin:4px 0">No reports for this client yet.</p>'}`;
    const sup = wrap.querySelector('.sup-card'); wrap.insertBefore(c, sup ? sup.nextSibling : wrap.firstChild);
    bindRows(c);
  }

  /* ---------- nav badge + alert when a new submission arrives ---------- */
  function badge() {
    const a = $('#nav a[data-v="teamsubs"]'); if (!a) return; const n = toReview().length;
    let b = a.querySelector('.ts-badge'); if (!n) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement('span'); b.className = 'ts-badge'; a.appendChild(b); } b.textContent = n;
  }
  let seen = null;
  function watch() {
    badge();
    const L = toReview(), ids = new Set(L.map(x => x.t + x.r.id + (x.s.at || '')));
    if (seen) { const fresh = L.filter(x => !seen.has(x.t + x.r.id + (x.s.at || ''))); if (fresh.length) X.toast(fresh.length === 1 ? `📥 New ${TY[fresh[0].t].l.toLowerCase()} from ${fresh[0].s.by}${fresh[0].c.name ? ' – ' + fresh[0].c.name : ''}` : `📥 ${fresh.length} new submissions from the team`); if (fresh.length && X.view === 'teamsubs') view(); }
    seen = ids;
  }

  function init() {
    X = window.QPX;
    X.VIEWS.teamsubs = function () { view(); };
    const nav = document.getElementById('nav');
    if (nav && !nav.querySelector('a[data-v="teamsubs"]')) {
      const a = document.createElement('a'); a.dataset.v = 'teamsubs'; a.innerHTML = '📥 <span>Team submissions</span>';
      const after = nav.querySelector('a[data-v="jobs"]') || nav.querySelector('a[data-v="clients"]');
      if (after) after.after(a); else nav.appendChild(a);
    }
    new MutationObserver(() => { const a = nav && nav.querySelector('a[data-v="teamsubs"]'); if (a) a.classList.toggle('on', X.view === 'teamsubs'); }).observe(document.getElementById('main'), { childList: true });
    let q = 0; new MutationObserver(() => { if (q) return; q = 1; requestAnimationFrame(() => { q = 0; clientCard(); }); }).observe(document.getElementById('main'), { childList: true, subtree: true });
    watch(); setInterval(watch, 5000);
    window.TSUB = { open: () => X.go('teamsubs'), list: subs, toReview };
  }
  const wait = setInterval(() => { if (window.QPX && window.BPSYNC && BPSYNC.st.on && BPSYNC.st.user && BPSYNC.st.user.role !== 'customer') { clearInterval(wait); init(); } }, 500);
})();
