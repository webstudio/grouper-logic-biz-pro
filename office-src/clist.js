let flt = { q: '', st: 'active', cur: '', rep: '', terms: '', bal: '', letter: '', sort: 'name', page: 1 };
const PER = 50;
const curLbl = (c) => { const x = String(c.currency || '').toUpperCase(); return !x || x === 'PKR' || x === 'RS.' || x === 'RS' ? 'Rs.' : x; };
const fmB = (n) => Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
const docName = (c) => (c.company || '').trim() || c.name;
const telOf = (c) => c.phone || c.mainPhone || c.workPhone || '';
function initialsOf(n) { return String(n || '?').replace(/[^A-Za-z0-9 ]/g, ' ').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase() || '?'; }
function avColor(n) { let h = 0; for (const ch of String(n)) h = (h * 31 + ch.charCodeAt(0)) % 360; return `hsl(${h},38%,42%)`; }
function vClients() {
  const all = S().clients;
  const rows0 = all.map(c => ({ c, b: balanceOf(c), cur: curLbl(c) }));
  const act = all.filter(c => !c.inactive).length;
  const byCur = {}; rows0.forEach(o => { if (!o.c.inactive && o.b) byCur[o.cur] = (byCur[o.cur] || 0) + o.b; });
  const withBal = rows0.filter(o => o.b > 0.004 && !o.c.inactive).length;
  const reps = [...new Set(all.map(c => (c.rep || '').trim()).filter(Boolean))].sort();
  const terms = [...new Set(all.map(c => (c.terms || '').trim()).filter(Boolean))].sort();
  const curs = [...new Set(rows0.map(o => o.cur))].sort();
  $('#main').innerHTML = `<div class="top"><h1>👥 Clients <small class="muted" style="font-size:13px;font-weight:400">${all.length} total</small></h1>
    <button class="btn" onclick="CL.exportXls()">⬇ Export Excel</button><button class="btn" onclick="CL.importXls()">📥 Import from Excel</button><button class="btn pri" onclick="CL.edit('new')">➕ New client</button></div>
  <div class="wrap">
  <div class="cl-kpis">
    <div class="cl-k"><span>Active clients</span><b>${act}</b><small>${all.length - act} inactive</small></div>
    <div class="cl-k"><span>Outstanding balance</span><b>${Object.entries(byCur).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${esc(k)} ${fmB(v)}`).join('<br>') || '0'}</b><small>opening balances + open invoices</small></div>
    <div class="cl-k"><span>Clients with a balance</span><b>${withBal}</b><small><a href="#" onclick="CL.flt({bal:'due'});return false">show them →</a></small></div>
    <div class="cl-k"><span>Missing phone / email</span><b>${all.filter(c => !c.inactive && (!telOf(c) || !c.email)).length}</b><small><a href="#" onclick="CL.flt({bal:'missing'});return false">show them →</a></small></div>
  </div>
  <div class="cl-tools">
    <div class="cl-search"><span>🔍</span><input id="clq" placeholder="Search customer, company, contact, phone, email, TRN, address…" value="${esc(flt.q)}"><button id="clqx" title="Clear" style="${flt.q ? '' : 'display:none'}">✕</button></div>
    <select class="i" id="clst"><option value="active">Active</option><option value="inactive">Inactive</option><option value="all">All statuses</option></select>
    <select class="i" id="clbal"><option value="">Any balance</option><option value="due">Owes money</option><option value="credit">In credit</option><option value="zero">Zero balance</option><option value="missing">Missing phone / email</option><option value="notrn">No TRN</option></select>
    ${curs.length > 1 ? `<select class="i" id="clcur"><option value="">All currencies</option>${curs.map(x => `<option>${esc(x)}</option>`).join('')}</select>` : ''}
    ${reps.length ? `<select class="i" id="clrep"><option value="">All reps</option>${reps.map(x => `<option>${esc(x)}</option>`).join('')}</select>` : ''}
    ${terms.length ? `<select class="i" id="clterms"><option value="">All terms</option>${terms.map(x => `<option>${esc(x)}</option>`).join('')}</select>` : ''}
    <select class="i" id="clsort"><option value="name">Sort: Name A–Z</option><option value="bal">Sort: Balance high–low</option><option value="new">Sort: Recently added</option><option value="docs">Sort: Most documents</option></select>
  </div>
  <div class="cl-az">${['', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''), '#'].map(l => `<a data-l="${l}" class="${flt.letter === l ? 'on' : ''}">${l || 'All'}</a>`).join('')}</div>
  <div id="cllst"></div></div>`;
  const set = (id, k) => { const e = $(id); if (!e) return; e.value = flt[k]; e.onchange = () => { flt[k] = e.value; flt.page = 1; draw(); }; };
  set('#clst', 'st'); set('#clbal', 'bal'); set('#clcur', 'cur'); set('#clrep', 'rep'); set('#clterms', 'terms'); set('#clsort', 'sort');
  let qt; $('#clq').oninput = () => { clearTimeout(qt); $('#clqx').style.display = $('#clq').value ? '' : 'none'; qt = setTimeout(() => { flt.q = $('#clq').value; flt.page = 1; draw(); }, 180); };
  $('#clqx').onclick = () => { $('#clq').value = ''; flt.q = ''; $('#clqx').style.display = 'none'; draw(); };
  $$('.cl-az a').forEach(a => a.onclick = () => { flt.letter = a.dataset.l; flt.page = 1; $$('.cl-az a').forEach(x => x.classList.toggle('on', x === a)); draw(); });
  const draw = () => {
    const f = key(flt.q);
    let L = rows0.filter(({ c, b, cur }) => (flt.st === 'all' || (flt.st === 'inactive') === !!c.inactive)
      && (!flt.cur || cur === flt.cur) && (!flt.rep || (c.rep || '').trim() === flt.rep) && (!flt.terms || (c.terms || '').trim() === flt.terms)
      && (!flt.bal || (flt.bal === 'due' ? b > 0.004 : flt.bal === 'credit' ? b < -0.004 : flt.bal === 'zero' ? Math.abs(b) < 0.005 : flt.bal === 'missing' ? (!telOf(c) || !c.email) : flt.bal === 'notrn' ? !c.trn : true))
      && (!flt.letter || (flt.letter === '#' ? !/^[a-z]/i.test(c.name.trim()) : c.name.trim().toUpperCase().startsWith(flt.letter)))
      && (!f || [c.name, c.company, c.contact, c.primaryContact, c.phone, c.mainPhone, c.workPhone, c.email, c.cc, c.trn, c.address, c.rep, c.terms, c.site].join(' ').toLowerCase().includes(f)));
    const dc = (c) => { const d = docsOf(c); return d.q.length + d.p.length + d.i.length + d.c.length; };
    L.sort(flt.sort === 'bal' ? (a, b) => b.b - a.b : flt.sort === 'new' ? (a, b) => (b.c.createdAt || 0) - (a.c.createdAt || 0) : flt.sort === 'docs' ? (a, b) => dc(b.c) - dc(a.c) : (a, b) => a.c.name.localeCompare(b.c.name));
    const pages = Math.max(1, Math.ceil(L.length / PER)); if (flt.page > pages) flt.page = pages;
    const P0 = L.slice((flt.page - 1) * PER, flt.page * PER);
    const tot = {}; L.forEach(o => { tot[o.cur] = (tot[o.cur] || 0) + o.b; });
    if (!L.length) { $('#cllst').innerHTML = `<div class="card empty"><div style="font-size:42px">👥</div><p>${all.length ? 'No clients match these filters.' : 'No clients yet — add one, or import your customer list from Excel.'}</p>${all.length ? '<button class="btn" onclick="CL.flt({reset:1})">Clear filters</button>' : '<button class="btn pri" onclick="CL.edit(\'new\')">➕ New client</button> <button class="btn" onclick="CL.importXls()">📥 Import from Excel</button>'}</div>`; return; }
    $('#cllst').innerHTML = `<div class="cl-meta"><span>Showing <b>${(flt.page - 1) * PER + 1}–${Math.min(flt.page * PER, L.length)}</b> of <b>${L.length}</b> client${L.length === 1 ? '' : 's'}</span><span>Total balance: <b>${Object.entries(tot).map(([k, v]) => esc(k) + ' ' + fmB(v)).join(' · ')}</b></span></div>
    <div class="cl-tbl"><table><colgroup><col style="width:30%"><col style="width:17%"><col style="width:22%"><col style="width:12%"><col style="width:11%"><col style="width:8%"></colgroup>
    <thead><tr><th>Customer</th><th>Contact</th><th>Phone &amp; email</th><th>TRN · Terms</th><th class="n">Balance</th><th></th></tr></thead><tbody>
    ${P0.map(({ c, b, cur }) => { const d = docsOf(c), nm = c.name, parent = nm.includes(':') ? nm.split(':')[0] : '', short = nm.includes(':') ? nm.split(':').slice(1).join(':') : nm, tel = telOf(c);
      return `<tr data-id="${c.id}" class="${c.inactive ? 'off' : ''}">
      <td><div class="cl-nm"><span class="cl-av" style="background:${avColor(docName(c))}">${esc(initialsOf(docName(c)))}</span><div><b>${esc(short)}</b>${c.inactive ? ' <span class="cl-pill r">Inactive</span>' : ''}
        <small>${parent ? `<span class="cl-pill">${esc(parent)}</span> ` : ''}${c.company && key(c.company) !== key(short) && key(c.company) !== key(parent) ? esc(c.company) : ''}${!parent && !(c.company && key(c.company) !== key(short)) ? esc((c.address || '').split('\n').filter(l => key(l) !== key(nm) && !/TRN/i.test(l)).slice(0, 1).join('') || '') : ''}</small></div></div></td>
      <td><div class="cl-2">${esc(c.contact || c.primaryContact || '—')}<small>${esc(c.jobTitle || '')}</small></div></td>
      <td><div class="cl-2">${tel ? `<a href="tel:${esc(tel.replace(/[^+\d]/g, ''))}" onclick="event.stopPropagation()">📞 ${esc(tel)}</a>` : '<span class="muted">—</span>'}<small>${c.email ? `<a href="mailto:${esc(c.email)}" onclick="event.stopPropagation()">${esc(c.email)}</a>` : ''}</small></div></td>
      <td><div class="cl-2"><span class="cl-mono">${c.trn ? esc(c.trn) : '<span class="muted">no TRN</span>'}</span><small>${esc(c.terms || '')}${c.rep ? ' · ' + esc(c.rep) : ''}</small></div></td>
      <td class="n"><div class="cl-2"><b class="${b > 0.004 ? 'due' : b < -0.004 ? 'cr' : 'zero'}">${b ? esc(cur) + ' ' + fmB(b) : '—'}</b><small>${[d.q.length && d.q.length + ' quote' + (d.q.length > 1 ? 's' : ''), d.i.length && d.i.length + ' inv'].filter(Boolean).join(' · ')}</small></div></td>
      <td class="n"><button class="cl-more" title="Actions" data-menu="${c.id}">⋯</button></td></tr>`; }).join('')}</tbody></table></div>
    ${pages > 1 ? `<div class="cl-pg"><button class="btn sm" ${flt.page <= 1 ? 'disabled' : ''} data-pg="${flt.page - 1}">‹ Prev</button>${Array.from({ length: pages }, (_, i) => i + 1).filter(p => p === 1 || p === pages || Math.abs(p - flt.page) <= 2).map((p, i, A) => (i && p - A[i - 1] > 1 ? '<span>…</span>' : '') + `<button class="btn sm ${p === flt.page ? 'pri' : ''}" data-pg="${p}">${p}</button>`).join('')}<button class="btn sm" ${flt.page >= pages ? 'disabled' : ''} data-pg="${flt.page + 1}">Next ›</button></div>` : ''}`;
    $$('#cllst tbody tr').forEach(tr => tr.onclick = (e) => { if (e.target.closest('a,button')) return; quick(tr.dataset.id); });
    $$('#cllst [data-menu]').forEach(bt => bt.onclick = (e) => { e.stopPropagation(); menu(bt, bt.dataset.menu); });
    $$('#cllst [data-pg]').forEach(bt => bt.onclick = () => { flt.page = +bt.dataset.pg; draw(); $('#main').scrollTo ? $('#main').scrollTo(0, 0) : 0; window.scrollTo(0, 0); });
  };
  draw();
}
/* row action menu */
function menu(btn, id) {
  closeMenu();
  const c = S().clients.find(x => x.id === id); if (!c) return;
  const tel = telOf(c), wa = tel ? X.waNumber(tel) : '';
  const m = document.createElement('div'); m.className = 'cl-menu'; m.id = 'clMenu';
  m.innerHTML = `<a onclick="CL.quick('${id}')">👁 Quick view</a><a onclick="CL.edit('${id}')">✏️ Edit client</a><hr>
    <a onclick="CL.start('q','${id}')">📋 New quotation</a><a onclick="CL.start('p','${id}')">📑 New proposal</a><a onclick="CL.start('i','${id}')">🧾 New invoice</a>
    ${window.CERT ? `<a onclick="CERT.forClient('${id}')">📜 Completion certificate</a>` : ''}${window.INSP ? `<a onclick="INSP.new('${id}')">🔍 Inspection report</a>` : ''}${window.JOB ? `<a onclick="JOB.create('',{client:QPX.S.clients.find(x=>x.id==='${id}')})">🛠 Assign job</a>` : ''}<hr>
    ${wa ? `<a href="https://wa.me/${wa}" target="_blank">🟢 WhatsApp</a>` : ''}${c.email ? `<a href="mailto:${esc(c.email)}">✉️ Email</a>` : ''}
    <a onclick="CL.toggle('${id}')">${c.inactive ? '✅ Mark active' : '⏸ Mark inactive'}</a><a class="r" onclick="CL.del('${id}')">🗑 Delete</a>`;
  document.body.appendChild(m);
  const r = btn.getBoundingClientRect(), mh = m.offsetHeight;
  m.style.top = (r.bottom + mh + 8 > window.innerHeight ? Math.max(8, r.top - mh - 4) : r.bottom + 4) + 'px';
  m.style.left = Math.max(8, r.right - m.offsetWidth) + 'px';
  m.addEventListener('click', () => setTimeout(closeMenu, 0));
  setTimeout(() => document.addEventListener('click', closeMenu, { once: true }), 0);
}
function closeMenu() { const m = $('#clMenu'); if (m) m.remove(); }
/* quick view side panel */
function quick(id) {
  closeMenu();
  const c = S().clients.find(x => x.id === id); if (!c) return;
  const b = balanceOf(c), cur = curLbl(c), d = docsOf(c), tel = telOf(c), wa = tel ? X.waNumber(tel) : '';
  const recent = [...d.q.map(x => ['📋', x.no, x.date, calc(x).grand, `QP.go('edit','${x.id}')`, x.status || 'Draft']), ...d.p.map(x => ['📑', x.no, x.date, calc(x).grand, `PR.edit('${x.id}')`, x.status || 'Draft']), ...d.i.map(x => { const f = invInfo(x); return ['🧾', x.no, x.date, f.t.grand, `INV.edit('${x.id}')`, f.st]; })].sort((a, b2) => (a[2] < b2[2] ? 1 : -1)).slice(0, 6);
  const row = (k, v) => v ? `<div class="qv-r"><span>${k}</span><div>${v}</div></div>` : '';
  let p = $('#clQv'); if (!p) { p = document.createElement('div'); p.id = 'clQv'; document.body.appendChild(p); }
  p.innerHTML = `<div class="qv-bg" onclick="CL.qclose()"></div><aside class="qv">
    <div class="qv-h"><span class="cl-av lg" style="background:${avColor(docName(c))}">${esc(initialsOf(docName(c)))}</span><div style="flex:1;min-width:0"><h3>${esc(c.name)}</h3><small>${c.company && key(c.company) !== key(c.name) ? esc(c.company) + ' · ' : ''}${c.inactive ? '<span class="cl-pill r">Inactive</span>' : '<span class="cl-pill g">Active</span>'}</small></div><button class="cl-x" onclick="CL.qclose()">✕</button></div>
    <div class="qv-bal"><div><span>Balance</span><b class="${b > 0.004 ? 'due' : ''}">${esc(cur)} ${fmB(b)}</b></div><div><span>Terms</span><b>${esc(c.terms || '—')}</b></div><div><span>Documents</span><b>${d.q.length + d.p.length + d.i.length + d.c.length}</b></div></div>
    <div class="qv-act"><button class="btn pri" onclick="CL.edit('${id}')">✏️ Edit</button><button class="btn" onclick="CL.qclose();CL.start('q','${id}')">📋 Quotation</button><button class="btn" onclick="CL.qclose();CL.start('i','${id}')">🧾 Invoice</button>${wa ? `<a class="btn" href="https://wa.me/${wa}" target="_blank">🟢</a>` : ''}${c.email ? `<a class="btn" href="mailto:${esc(c.email)}">✉️</a>` : ''}</div>
    <div class="qv-sec"><h4>Contact</h4>${row('Contact', esc(c.contact || c.primaryContact || ''))}${row('Job title', esc(c.jobTitle || ''))}${row('Main phone', c.mainPhone ? `<a href="tel:${esc(c.mainPhone.replace(/[^+\d]/g, ''))}">${esc(c.mainPhone)}</a>` : '')}${row('Mobile', c.phone && c.phone !== c.mainPhone ? esc(c.phone) : '')}${row('Alt. phone', esc(c.workPhone || ''))}${row('Fax', esc(c.fax || ''))}${row('Email', c.email ? `<a href="mailto:${esc(c.email)}">${esc(c.email)}</a>` : '')}${row('CC email', esc(c.cc || ''))}</div>
    <div class="qv-sec"><h4>Billing</h4>${row('Bill to', esc(c.address || '').replace(/\n/g, '<br>'))}${c.sameShip === false && c.shipTo ? row('Ship to', esc(c.shipTo).replace(/\n/g, '<br>')) : ''}${row('TRN', c.trn ? `<span class="cl-mono">${esc(c.trn)}</span>` : '<span class="muted">not recorded</span>')}${row('Tax', esc([c.salesTaxCode, c.taxItem].filter(Boolean).join(' · ')))}${row('Rep', esc(c.rep || ''))}${row('Credit limit', c.creditLimit ? esc(cur + ' ' + fmB(c.creditLimit)) : '')}${row('Currency', esc(c.currency || ''))}</div>
    <div class="qv-sec"><h4>Recent documents</h4>${recent.length ? recent.map(r2 => `<a class="qv-doc" onclick="CL.qclose();${r2[4]}"><span>${r2[0]} <b>${esc(r2[1])}</b><small>${fdate(r2[2])}</small></span><span style="text-align:right">${esc(fmB(r2[3]))}<small>${esc(r2[5])}</small></span></a>`).join('') : '<p class="muted" style="margin:4px 0">No documents yet.</p>'}
      ${d.q.length + d.p.length + d.i.length > 6 ? `<a onclick="CL.edit('${id}');setTimeout(()=>{const t=document.querySelector('.cltabs a[data-tab=docs]');t&&t.click()},50)" style="color:var(--g);cursor:pointer;font-size:13px">All documents →</a>` : ''}</div>
    ${c.notes ? `<div class="qv-sec"><h4>Notes</h4><p style="white-space:pre-line;margin:0;font-size:13px">${esc(c.notes)}</p></div>` : ''}
  </aside>`;
  requestAnimationFrame(() => p.classList.add('on'));
}
