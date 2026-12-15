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
