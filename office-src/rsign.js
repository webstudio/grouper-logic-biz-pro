/* Report signatures from every user – team members (team app), customers (customer app) and the office.
   Shown in every report editor and added to every report PDF as a "Signatures" page. */
(function () {
  const X = window.QPX; if (!X) return;
  const { esc, $, $$, toast } = X;
  const S = () => X.S;
  const KINDS = {
    psredit: { t: 'psr', cur: () => window.PSR && PSR._cur && PSR._cur(), list: () => (S().psr || {}).reports || [], title: 'Service report', no: (r) => r.serial, client: (r) => (r.client && r.client.name) || '' },
    inspedit: { t: 'insp', cur: () => window.INSP && INSP._cur && INSP._cur(), list: () => (S().insp || {}).reports || [], title: 'Monthly inspection report', no: (r) => r.no, client: (r) => r.accountName || (r.client && r.client.name) || '' },
    wtcedit: { t: 'wtc', cur: () => window.WTC && WTC._cur && WTC._cur(), list: () => (S().wtc || {}).docs || [], title: 'Water tank cleaning report', no: (r) => r.ref, client: (r) => r.clientName || '' },
    acredit: { t: 'acr', cur: () => window.ACR && ACR._cur && ACR._cur(), list: () => (S().acr || {}).docs || [], title: 'After completion report', no: (r) => r.no, client: (r) => r.clientName || '' },
    doedit: { t: 'do', cur: () => window.DO && DO._cur && DO._cur(), list: () => (S().dos || {}).docs || [], title: 'Delivery order', no: (r) => r.no, client: (r) => r.clientName || '' },
    siredit: { t: 'sir', cur: () => window.SIR && SIR._cur && SIR._cur(), list: () => (S().sir || {}).docs || [], title: 'Site inspection report', no: (r) => r.no, client: (r) => r.clientName || '' },
    dsredit: { t: 'dsr', cur: () => window.DSR && DSR._cur && DSR._cur(), list: () => (S().dsr || {}).docs || [], title: 'Disinfection report', no: (r) => r.no, client: (r) => r.clientName || '' },
    certedit: { t: 'cert', cur: () => window.CERT && CERT._cur && CERT._cur(), list: () => S().certs || [], title: 'Completion certificate', no: (r) => r.no, client: (r) => (r.client && r.client.name) || '' }
  };
  const BY_T = {}; Object.values(KINDS).forEach(k => BY_T[k.t] = k);
  const ok = (s) => s && typeof s.img === 'string' && /^data:image\/(png|jpe?g);base64,/.test(s.img);
  const list = (r) => ((r && r.signs) || []).filter(ok).sort((a, b) => (a.at || 0) - (b.at || 0));
  const via = (s) => s.via === 'customer-app' ? 'Customer app' : s.via === 'office' ? 'Office' : 'Team app';
  const when = (t) => t ? new Date(t).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';
  function dims(u) { // width/height from the PNG or JPEG header
    try { const b = atob(u.slice(u.indexOf(',') + 1, u.indexOf(',') + 1 + 60000)), n = (i) => b.charCodeAt(i);
      if (n(1) === 80 && n(2) === 78) return { width: (n(16) << 24 | n(17) << 16 | n(18) << 8 | n(19)) >>> 0, height: (n(20) << 24 | n(21) << 16 | n(22) << 8 | n(23)) >>> 0 };
      for (let i = 2; i < b.length - 9;) { if (n(i) !== 255) return null; const m = n(i + 1), L = n(i + 2) << 8 | n(i + 3); if (m >= 0xC0 && m <= 0xC3) return { height: n(i + 5) << 8 | n(i + 6), width: n(i + 7) << 8 | n(i + 8) }; i += 2 + L; }
    } catch (e) { } return null;
  }
  const ROLES = ['Technician', 'Supervisor', 'Team leader', 'Site engineer', 'Manager', 'Customer', 'Customer representative', 'Witness'];

  /* ---------- the "Signatures" page in the PDF ---------- */
  function append(doc, r, t) {
    const L = list(r); if (!L.length || !doc) return doc;
    const K = BY_T[t] || {}, c = X.co(r.companyId) || S().companies[0] || {};
    const W = doc.internal && doc.internal.pageSize ? (doc.internal.pageSize.getWidth ? doc.internal.pageSize.getWidth() : doc.internal.pageSize.width) : 210;
    const H = doc.internal && doc.internal.pageSize ? (doc.internal.pageSize.getHeight ? doc.internal.pageSize.getHeight() : doc.internal.pageSize.height) : 297;
    const M = 16, col = X.hex2rgb ? X.hex2rgb(c.color || '#006938') : [0, 105, 56];
    const clean = (s) => String(s ?? '').replace(/[–—]/g, '-').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, '');
    const head = () => {
      doc.addPage(); doc.setFillColor(...col); doc.rect(0, 0, W, 4, 'F');
      const lg = X.logoOf ? X.logoOf(c) : ''; if (lg) try { doc.addImage(lg, /png/i.test(lg.slice(0, 30)) ? 'PNG' : 'JPEG', M, 11, 14, 14); } catch (e) { }
      doc.setTextColor(...col); doc.setFont('helvetica', 'bold'); doc.setFontSize(17); doc.text('Signatures', M + 18, 19);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(95);
      doc.text(clean([(K.title || 'Report') + ' ' + ((K.no && K.no(r)) || ''), K.client && K.client(r), c.name].filter(Boolean).join('  ·  ')), M + 18, 24.5, { maxWidth: W - 2 * M - 18 });
      doc.setDrawColor(...col); doc.setLineWidth(.5); doc.line(M, 30, W - M, 30);
      return 37;
    };
    let y = head(); const gap = 6, cw = (W - 2 * M - gap) / 2, ch = 50;
    L.forEach((s, i) => {
      const col2 = i % 2, x = M + col2 * (cw + gap);
      if (col2 === 0 && i > 0) y += ch + gap;
      if (y + ch > H - 18) { y = head(); }
      doc.setDrawColor(205, 211, 207); doc.setLineWidth(.3); doc.rect(x, y, cw, ch);
      doc.setFillColor(...col); doc.rect(x, y, 1.6, ch, 'F');
      // signature image, fitted
      let iw = cw - 12, ih = 24; try { const p = dims(s.img); if (p && p.width && p.height) { const k = Math.min(iw / p.width, ih / p.height); iw = p.width * k; ih = p.height * k; } } catch (e) { }
      try { doc.addImage(s.img, /png/i.test(s.img.slice(0, 30)) ? 'PNG' : 'JPEG', x + 6, y + 4 + (24 - ih), iw, ih); } catch (e) { }
      doc.setDrawColor(150); doc.setLineWidth(.25); doc.line(x + 6, y + 29.5, x + cw - 6, y + 29.5);
      doc.setTextColor(30); doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); doc.text(clean(s.name || ''), x + 6, y + 35.5, { maxWidth: cw - 12 });
      doc.setTextColor(...col); doc.setFontSize(8.8); doc.text(clean(s.role || ''), x + 6, y + 40.5, { maxWidth: cw - 12 });
      doc.setTextColor(120); doc.setFont('helvetica', 'normal'); doc.setFontSize(7.6); doc.text(clean('Signed ' + when(s.at) + ' · ' + via(s)), x + 6, y + 45.5, { maxWidth: cw - 12 });
    });
    doc.setFont('helvetica', 'normal'); doc.setFontSize(7.4); doc.setTextColor(140);
    doc.text('Signatures captured electronically in ' + clean(c.name || 'Biz Pro') + "'s report system.", W / 2, H - 10, { align: 'center' });
    return doc;
  }
  /* the same page as HTML, for layouts made from HTML (After completion report) */
  function html(r, t, PW, PH) {
    const L = list(r); if (!L.length) return '';
    const K = BY_T[t] || {}, c = X.co(r.companyId) || {}, cc = c.color || '#006938', lg = X.logoOf ? X.logoOf(c) : '';
    return `<div class="acp" style="width:${PW}mm;height:${PH}mm;position:relative;overflow:hidden;background:#fff;font-family:'Segoe UI',Arial,sans-serif;color:#1f2a24;padding:0 16mm;box-sizing:border-box">
      <div style="position:absolute;left:0;right:0;top:0;height:4mm;background:${cc}"></div>
      <div style="display:flex;gap:4mm;align-items:center;margin-top:11mm">${lg ? `<img src="${lg}" style="width:14mm;height:14mm;object-fit:contain">` : ''}<div><div style="font-size:17pt;font-weight:800;color:${cc}">Signatures</div><div style="font-size:9pt;color:#5f5f5f">${esc([(K.title || 'Report') + ' ' + ((K.no && K.no(r)) || ''), K.client && K.client(r), c.name].filter(Boolean).join('  ·  '))}</div></div></div>
      <div style="border-top:.5mm solid ${cc};margin:4mm 0 6mm"></div>
      <div style="display:grid;grid-template-columns:repeat(${PW > PH ? 3 : 2},1fr);gap:6mm">${L.map(s => `<div style="border:.3mm solid #cdd3cf;border-left:1.6mm solid ${cc};padding:4mm 5mm;height:50mm;box-sizing:border-box"><div style="height:24mm;display:flex;align-items:flex-end"><img src="${s.img}" style="max-height:24mm;max-width:100%"></div><div style="border-top:.25mm solid #969696;margin-top:1.5mm;padding-top:2mm"><div style="font-weight:800;font-size:10.5pt">${esc(s.name || '')}</div><div style="color:${cc};font-weight:700;font-size:8.8pt">${esc(s.role || '')}</div><div style="color:#787878;font-size:7.6pt">Signed ${esc(when(s.at))} · ${via(s)}</div></div></div>`).join('')}</div>
      <div style="position:absolute;left:0;right:0;bottom:8mm;text-align:center;font-size:7.4pt;color:#8c8c8c">Signatures captured electronically in ${esc(c.name || 'Biz Pro')}'s report system.</div></div>`;
  }

  /* ---------- the card in every report editor ---------- */
  function stored(K, r) { return K.list().find(x => x.id === r.id) || null; }
  function card(K, r) {
    const L = list(r);
    return `<h3 style="display:flex;justify-content:space-between;align-items:center">✍️ Signatures ${L.length ? `<small class="muted" style="text-transform:none;letter-spacing:0;font-weight:600">${L.length} · added to the PDF as a signatures page</small>` : ''}</h3>
      ${L.length ? `<div class="qprs-l">${L.map(s => `<div class="qprs-i"><img src="${s.img}" alt=""><div><b>${esc(s.name || '')}</b><span>${esc(s.role || '')}</span><small>${esc(when(s.at))} · ${via(s)}${s.by && s.by.name && s.by.name !== s.name ? ' · by ' + esc(s.by.name) : ''}</small></div><button class="btn sm ghost" data-rs="${esc(s.id)}" title="Remove this signature">✕</button></div>`).join('')}</div>`
        : `<p class="muted" style="margin:0 0 10px;font-size:13px">No signatures yet. Team members sign in the team app (Reports → open the report → Sign this report), customers in the customer app, or sign here on screen.</p>`}
      <button class="btn" data-addsig>✍️ Sign on screen</button>`;
  }
  function mount() {
    const K = KINDS[X.view]; if (!K) return; const r = K.cur(); if (!r) return;
    let el = $('#main .qprs'); if (el && el.dataset.id === r.id) return;
    const host = $('#main .ps-lay > div:first-child') || $('#main .ip-ed') || $('#main .editor .form') || $('#main .wrap'); if (!host) return;
    if (!el) { el = document.createElement('div'); el.className = 'ps-card card qprs'; host.appendChild(el); }
    el.dataset.id = r.id; draw(K, r, el);
  }
  function draw(K, r, el) {
    el.innerHTML = card(K, r);
    el.querySelectorAll('[data-rs]').forEach(b => b.onclick = () => { if (!confirm('Remove this signature?')) return; const sid = b.dataset.rs; [r, stored(K, r)].filter(Boolean).forEach(o => { o.signs = (o.signs || []).filter(s => s.id !== sid); o.signsRemoved = (o.signsRemoved || []).concat(sid); }); X.save(true); draw(K, r, el); toast('Signature removed'); });
    el.querySelector('[data-addsig]').onclick = () => signModal(K, r, el);
  }
  function signModal(K, r, el) {
    const c = X.co(r.companyId) || {}, u = (S().settings && S().settings.userName) || c.signName || '';
    X.openModal(`<h2>✍️ Sign ${esc(K.title.toLowerCase())} ${esc(K.no(r) || '')}</h2><p class="s">Sign with the mouse, a touch screen or a pen. The signature is added to the report and its PDF.</p>
      <div class="grid g2"><label class="f">Name<input class="i" id="qrsN" value="${esc(u && u !== 'Authorized Signatory' ? u : '')}"></label><label class="f">Signing as<input class="i" id="qrsR" list="qrsRl" value="Manager"><datalist id="qrsRl">${ROLES.map(x => `<option>${esc(x)}</option>`).join('')}</datalist></label></div>
      <div style="margin-top:10px;border:1.5px dashed #9cc9b0;border-radius:10px;background:#fff"><canvas id="qrsC" style="width:100%;height:170px;display:block;touch-action:none;cursor:crosshair"></canvas></div>
      <div style="display:flex;gap:10px;margin-top:12px"><button class="btn" id="qrsX">Clear</button><span style="flex:1"></span><button class="btn ghost" onclick="QP.closeModal()">Cancel</button><button class="btn pri" id="qrsOk">💾 Save signature</button></div>`);
    const cv = $('#qrsC'), b = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = b.width * dpr; cv.height = b.height * dpr;
    const g = cv.getContext('2d'); g.scale(dpr, dpr); g.lineWidth = 2.4; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#0b2a6b';
    let on = false, used = false, last = null; const pt = (e) => { const q = cv.getBoundingClientRect(); return [e.clientX - q.left, e.clientY - q.top]; };
    cv.onpointerdown = (e) => { on = used = true; last = pt(e); cv.setPointerCapture(e.pointerId); g.beginPath(); g.arc(last[0], last[1], 1.1, 0, 7); g.fillStyle = '#0b2a6b'; g.fill(); };
    cv.onpointermove = (e) => { if (!on) return; const p = pt(e); g.beginPath(); g.moveTo(...last); g.lineTo(...p); g.stroke(); last = p; };
    cv.onpointerup = cv.onpointercancel = () => { on = false; };
    $('#qrsX').onclick = () => { g.clearRect(0, 0, cv.width, cv.height); used = false; };
    $('#qrsOk').onclick = () => {
      const name = $('#qrsN').value.trim(), role = $('#qrsR').value.trim() || 'Signed';
      if (!used) return toast('Please sign in the box first'); if (!name) return toast('Please enter the name');
      const img = trim(cv), sg = { id: 'sg' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), img, name, role, at: Date.now(), via: 'office', by: { name: (S().settings && S().settings.userName) || name, kind: 'office' } };
      const st = stored(K, r); [r, st].filter((o, i, A) => o && A.indexOf(o) === i).forEach(o => { o.signs = (o.signs || []).concat(sg); });
      X.save(true); X.closeModal(); draw(K, r, el); toast(st ? 'Signature added' : 'Signature added – save the report to keep it');
      if (window.ACRD && X.view === 'acredit') ACRD.queue(); if (window.PSRPV && X.view === 'psredit') PSRPV.draw(); if (window.DSR && X.view === 'dsredit') DSR.queue(); if (window.SIR && X.view === 'siredit') SIR.queue(); if (window.DO && X.view === 'doedit') DO.queue();
    };
  }
  function trim(cv) {
    const g = cv.getContext('2d'), { width: w, height: h } = cv, d = g.getImageData(0, 0, w, h).data; let x0 = w, y0 = h, x1 = 0, y1 = 0;
    for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) if (d[(y * w + x) * 4 + 3] > 10) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 <= x0) return cv.toDataURL('image/png'); const p = 8; x0 = Math.max(0, x0 - p); y0 = Math.max(0, y0 - p); x1 = Math.min(w, x1 + p); y1 = Math.min(h, y1 + p);
    const o = document.createElement('canvas'), k = Math.min(1, 700 / (x1 - x0)); o.width = Math.round((x1 - x0) * k); o.height = Math.round((y1 - y0) * k); o.getContext('2d').drawImage(cv, x0, y0, x1 - x0, y1 - y0, 0, 0, o.width, o.height); return o.toDataURL('image/png');
  }
  new MutationObserver(() => { if (KINDS[X.view]) mount(); }).observe($('#main'), { childList: true, subtree: true });
  const st = document.createElement('style'); st.textContent = `.qprs-l{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:8px;margin-bottom:10px}.qprs-i{display:flex;gap:10px;align-items:center;border:1px solid var(--line);border-radius:10px;padding:8px;background:#fff}.qprs-i img{width:110px;height:52px;object-fit:contain;border-bottom:1px dashed #b9c2bd;flex:none}.qprs-i div{flex:1;min-width:0}.qprs-i b{display:block;font-size:13.5px}.qprs-i span{display:block;font-size:12px;color:var(--g,#006938);font-weight:700}.qprs-i small{display:block;font-size:11px;color:#7a8580}`;
  document.head.appendChild(st);
  window.QPRS = { append, html, list, mount };
})();
