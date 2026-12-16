/* After Completion Report – layout designs + live preview.
   Every design is built as HTML pages (US Letter). The same pages are shown in the preview and turned into the PDF, so what you see is what you get. */
(function () {
  const X = window.QPX; if (!X || !window.ACR) return;
  const { esc, $, $$, toast } = X;
  const H = () => ACR._h;
  const S = () => X.S;
  const PW = 215.9, PH = 279.4;
  const DES = [['classic', 'Classic', 'Same as your Word report'], ['professional', 'Professional', 'Header & footer on every page'], ['executive', 'Executive', 'Dark green bands, serif titles'], ['minimal', 'Minimal', 'Clean lines, lots of white']];
  const defs = () => { const s = S().settings; s.designs = s.designs || {}; return s.designs; };
  const designOf = (r) => (r && r.design) || defs().acr || 'professional';

  /* ---------- data ---------- */
  const CROP = {};
  async function crop(id, w, h) {
    if (!id) return ''; const k = id + '|' + (w / h).toFixed(3); if (CROP[k]) return CROP[k];
    const src = await H().mget(id); if (!src) return '';
    const im = await new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; }); if (!im) return '';
    const cv = document.createElement('canvas'), px = 5.2; cv.width = Math.round(w * px); cv.height = Math.round(h * px);
    const x = cv.getContext('2d'), s = Math.max(cv.width / im.width, cv.height / im.height);
    x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.imageSmoothingQuality = 'high';
    x.drawImage(im, (cv.width - im.width * s) / 2, (cv.height - im.height * s) / 2, im.width * s, im.height * s);
    return (CROP[k] = cv.toDataURL('image/jpeg', .88));
  }
  async function data(r, d) {
    const h = H(), c = h.co(r.companyId), L = (S().wtc && S().wtc.lh && S().wtc.lh[c.id]) || {};
    const head = d === 'classic' ? await h.headImg(c.id) : '';
    const sign = await h.signImg(c), stamp = window.QPSTAMP ? QPSTAMP.src(r, c) : (c.stampImg && /^data:image\//.test(c.stampImg) ? c.stampImg : '');
    const foot = (L.footLines || [c.address, c.phone, c.email, c.website].filter(Boolean).join('\n')).split('\n').filter(Boolean).slice(0, 5);
    const G = r.show.photos !== false ? r.groups.filter(g => g.before || g.after || g.title) : [];
    const pw = d === 'classic' ? 87.9 : 84, ph = d === 'classic' ? 92 : 78;
    for (const g of G) { g._b = await crop(g.before, pw, ph); g._a = await crop(g.after, pw, ph); }
    const cover = d === 'classic' ? '' : await crop((G.find(g => g.after) || {}).after || (G.find(g => g.before) || {}).before, 186, 92);
    const ex = []; if (r.show.extras !== false) for (const x of r.extras || []) { const v = await h.mget(x.id); if (v) ex.push({ src: v, caption: x.caption }); }
    return { c, logo: X.logoOf(c), head, sign, stamp, foot, G, cover, ex, coName: String(c.name || '') };
  }
  const SWEEP = 'data:image/svg+xml;base64,' + btoa('<svg xmlns="http://www.w3.org/2000/svg" width="1800" height="300" viewBox="0 0 179.9 30" preserveAspectRatio="none"><polygon points="47.9,30 179.9,14 179.9,22" fill="#70ad47"/><polygon points="87.9,30 179.9,4 179.9,30" fill="#006938"/><rect x="0" y="28.4" width="179.9" height="1.6" fill="#141e18"/></svg>');
  const upperCo = (n) => String(n || '').toUpperCase().replace('SERVICES', 'SERVICE');
  const tick = (on) => `<i class="ak${on ? ' on' : ''}"></i>`;

  /* ---------- CLASSIC: same as the Word report ---------- */
  function classic(r, D) {
    const h = H(), { c, logo } = D, P = [], cert = r.cert || {};
    const pg = (inner, cls) => P.push(`<div class="acp acd-classic ${cls || ''}">${inner}</div>`);
    const lg = (cls) => logo ? `<img class="${cls}" src="${logo}">` : '';
    if (r.show.cover !== false) pg(`<div class="cvbox"><div class="bar b1">${esc(r.clientName || '')}</div><div class="bar b2">${esc(r.title || 'Water Tanks Cleaning & Disinfection Report')}</div><div class="bar b3">${esc(r.coverLine || '')}</div></div>${lg('cvlogo')}<div class="sub">Submitted By,<b>${esc(D.coName.replace(/^al arfa pest control/i, 'AL ARFA PEST CONTROL'))}</b></div>`);
    for (let i = 0; i < D.G.length; i += 2) pg(`${lg('mini')}${D.G.slice(i, i + 2).map(g => `<div class="tk"><div class="t1">${esc(g.title || 'Tank')}</div><div class="t2"><span>${esc(g.bCap || 'Before cleaning')}</span><span>${esc(g.aCap || 'After Cleaning')}</span></div><div class="ph"><div>${g._b ? `<img src="${g._b}">` : '<em>No photo</em>'}</div><div>${g._a ? `<img src="${g._a}">` : '<em>No photo</em>'}</div></div></div>`).join('')}`);
    if (r.show.check !== false) pg(`${lg('mini')}<div class="ck"><p class="co">${esc(upperCo(D.coName))}</p><p class="ttl">WATER TANK CLEANING AFTER SERVICE REPORT</p>
      <table class="kv"><tr><td>Name:</td><td>| ${esc(r.clientName || '')}</td><td>Contact Person:</td><td>${esc(r.contact || '')}</td></tr><tr><td>Address:</td><td>${esc(r.address || '')}</td><td>Contact Details:</td><td>${esc(r.phone || '')}</td></tr><tr><td>Project Location:</td><td>${esc(r.projectLocation || '')}</td><td>Tank Location</td><td>${esc(r.tankLocation || '')}</td></tr></table>
      <div class="kv1">Tank Type: <span>${esc(r.tankType || '')}</span></div><div class="ty">${h.TYPES.map(t => `<span>${tick(r.types.includes(t))}${esc(t)}</span>`).join('')}</div>
      <div class="sz"><span>Tank Size</span><span>Gallons:</span><span class="v">${esc(r.gallons || '')}</span><span>Dimension:</span><span class="v">${esc(r.dimension || '')}</span></div>
      <table class="cl">${h.CHECK.map(([k, l, o]) => `<tr${k === 'qty' ? ' class="gap"' : ''}><td>${esc(l)}</td>${[0, 1, 2].map(j => `<td>${o[j] ? tick(r.chk[k] === o[j]) + esc(o[j]) : ''}</td>`).join('')}</tr>`).join('')}</table></div>`);
    if (r.show.cert !== false) pg(`${D.head ? `<img class="lh" src="${D.head}">` : `<div class="lhx">${lg('')}<div><b>${esc(D.coName)}</b><small>${esc(c.tagline || '')}</small></div></div>`}
      <div class="ce"><div class="dr"><span>DATE: ${esc(h.dmy(r.date))}</span><span>REF: ${esc(cert.ref || '')}</span></div><h2>CERTIFICATE</h2><h3>WATER TANK CLEANING &amp; DISINFECTION</h3><p class="to">TO WHOM IT MAY CONCERN</p>
      <p>We, the undersigned ${esc(upperCo(D.coName))}. Declare that the following:</p>
      <table>${[['Property', cert.property], ['Address', cert.address], ['Tank Description', cert.tankDesc], ['Disinfectant', cert.disinfectant], ['Observation', cert.observation]].map(([k, v]) => `<tr><td>${k}</td><td>: ${esc(v || '')}</td></tr>`).join('')}</table>
      <p class="st">Have been cleaned &amp; disinfected on ${esc(h.dmy(cert.cleanedOn))} and does not need further cleaning &amp; disinfection until ${esc(h.dmy(cert.validUntil))}.</p>
      <div class="sg">${D.sign ? `<img class="sig" src="${D.sign}">` : '<div style="height:16mm"></div>'}${D.stamp ? `<img class="stp" src="${D.stamp}">` : ''}<b>${esc(upperCo(D.coName))}</b></div></div>
      <div class="ft">${D.foot.map(l => `<div>${esc(l)}</div>`).join('')}</div><img class="sw" src="${SWEEP}">`, 'cert');
    D.ex.forEach(x => pg(`<div class="ex"><img src="${x.src}">${x.caption ? `<p>${esc(x.caption)}</p>` : ''}</div>`));
    return P;
  }

  /* ---------- PROFESSIONAL / EXECUTIVE / MINIMAL: one structure, three looks ---------- */
  function modern(r, d, D) {
    const h = H(), { c, logo } = D, cert = r.cert || {}, P = [];
    const title = r.title || 'Water Tanks Cleaning & Disinfection Report';
    const hd = `<div class="hd"><div class="l">${logo ? `<img src="${logo}">` : ''}<div><b>${esc(D.coName)}</b><small>${esc([c.phone, c.email].filter(Boolean).join('  ·  '))}</small></div></div><div class="r"><b>After Completion Report</b><small>${esc(r.clientName || '')}</small><small>${esc(r.no || '')} · ${esc(h.dmy(r.date))}</small></div></div>`;
    const pg = (inner, cls) => P.push({ inner, cls });
    const sec = (n, t) => `<div class="sec"><span>${n}</span><h3>${t}</h3></div>`;
    let sn = 0;
    if (r.show.cover !== false) pg(`<div class="cv"><div class="top">${logo ? `<img src="${logo}">` : ''}<div><b>${esc(D.coName)}</b><small>${esc([c.phone, c.email, c.website].filter(Boolean).join('  ·  '))}</small></div></div>
      <div class="ttl"><span class="k">After Completion Report</span><h1>${esc(title)}</h1><h2>${esc(r.clientName || '')}${r.coverLine ? `<small>${esc(r.coverLine)}</small>` : ''}</h2></div>
      <div class="img">${D.cover ? `<img src="${D.cover}">` : '<span>Upload an AFTER photo – it appears here</span>'}</div>
      <div class="meta"><div><small>Prepared for</small><b>${esc(r.clientName || '')}</b></div><div><small>Project location</small><b>${esc(r.projectLocation || r.address || '')}</b></div><div><small>Report no.</small><b>${esc(r.no || '')}</b></div><div><small>Date</small><b>${esc(h.dmy(r.date))}</b></div></div><div class="band"></div></div>`, 'cvpg');
    if (D.G.length) { const s = ++sn; for (let i = 0; i < D.G.length; i += 2) pg(`${i === 0 ? sec(s, 'Before &amp; after photos') : ''}${D.G.slice(i, i + 2).map((g, k) => `<div class="tk"><div class="tt"><span>${i + k + 1}</span><b>${esc(g.title || 'Tank')}</b></div><div class="pr">${[['_b', g.bCap || 'Before cleaning', 'be'], ['_a', g.aCap || 'After cleaning', 'af']].map(([f, cap, cl]) => `<figure class="${cl}"><div>${g[f] ? `<img src="${g[f]}">` : '<em>No photo</em>'}</div><figcaption><i>${cl === 'be' ? 'BEFORE' : 'AFTER'}</i>${esc(cap)}</figcaption></figure>`).join('')}</div></div>`).join('')}`); }
    if (r.show.check !== false) { const s = ++sn; pg(`${sec(s, 'After service report')}
      <div class="info">${[['Client', r.clientName], ['Contact person', r.contact], ['Address', r.address], ['Contact details', r.phone], ['Project location', r.projectLocation], ['Tank location', r.tankLocation], ['Tank type', r.tankType], ['Tank size (gallons)', r.gallons], ['Dimension', r.dimension]].map(([k, v]) => `<div><small>${k}</small><b>${esc(v || '–')}</b></div>`).join('')}</div>
      <h4>Tank material</h4><div class="chips">${h.TYPES.map(t => `<span class="${r.types.includes(t) ? 'on' : ''}">${tick(r.types.includes(t))}${esc(t)}</span>`).join('')}</div>
      <h4>Inspection checklist</h4><table class="cl"><tbody>${h.CHECK.map(([k, l, o], i) => `<tr><td class="n">${i + 1}</td><td>${esc(l)}</td><td class="o">${o.map(v => `<span class="${r.chk[k] === v ? 'on' : ''}">${r.chk[k] === v ? '✓ ' : ''}${esc(v)}</span>`).join('')}</td></tr>`).join('')}</tbody></table>`); }
    if (r.show.cert !== false) { const s = ++sn; pg(`${sec(s, 'Certificate')}<div class="ce"><div class="dr"><span>Date <b>${esc(h.dmy(r.date))}</b></span><span>Ref. <b>${esc(cert.ref || '')}</b></span></div>
      <h2>Certificate</h2><h3>Water Tank Cleaning &amp; Disinfection</h3><p class="to">To whom it may concern</p>
      <p>We, the undersigned <b>${esc(D.coName)}</b>, declare that the following:</p>
      <table>${[['Property', cert.property], ['Address', cert.address], ['Tank description', cert.tankDesc], ['Disinfectant', cert.disinfectant], ['Observation', cert.observation]].map(([k, v]) => `<tr><td>${k}</td><td>${esc(v || '')}</td></tr>`).join('')}</table>
      <div class="st">Have been cleaned &amp; disinfected on <b>${esc(h.dmy(cert.cleanedOn))}</b> and do not need further cleaning &amp; disinfection until <b>${esc(h.dmy(cert.validUntil))}</b>.</div>
      <div class="sg"><div class="sl">${D.sign ? `<img class="sig" src="${D.sign}">` : ''}${D.stamp ? `<img class="stp" src="${D.stamp}">` : ''}</div><b>${esc(D.coName)}</b><small>Authorised signatory</small></div></div>`); }
    D.ex.forEach((x, i) => pg(`${i === 0 ? sec(++sn, 'Attachments') : ''}<div class="ex"><img src="${x.src}">${x.caption ? `<p>${esc(x.caption)}</p>` : ''}</div>`, 'expg'));
    const N = P.length;
    return P.map((p, i) => p.cls === 'cvpg' ? `<div class="acp acd-${d} cvpg">${p.inner}</div>` : `<div class="acp acd-${d} ${p.cls || ''}">${hd}<div class="bd">${p.inner}</div><div class="ft"><span>${esc(D.coName)}${c.website ? ' · ' + esc(c.website) : ''}</span><span>${esc(r.no || '')}</span><span>Page ${i + 1} of ${N}</span></div></div>`);
  }

  async function pages(r, d) { d = d || designOf(r); const D = await data(r, d); const P = d === 'classic' ? classic(r, D) : modern(r, d, D); const sg = window.QPRS ? QPRS.html(r, 'acr', PW, PH) : ''; if (sg) P.push(sg); return P.length ? P : [`<div class="acp acd-${d}"><p style="padding:30mm">No pages selected.</p></div>`]; }

  /* pages are shown and rendered inside their own frame, so the app's styles never change them */
  function frame(P, box, k) {
    return new Promise((res) => {
      const f = document.createElement('iframe'); f.setAttribute('aria-hidden', 'true');
      f.style.cssText = box ? `width:100%;border:0;display:block;height:${(PH * 3.7795 * k + 10) * P.length}px` : `position:fixed;left:-14000px;top:0;width:${PW * 3.7795 + 20}px;height:${PH * 3.7795 + 20}px;border:0`;
      (box || document.body).appendChild(f);
      const d = f.contentDocument; d.open();
      d.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><style>html,body{margin:0;padding:0;background:transparent}${box ? `body{zoom:${k}}.acp{margin:0 auto 10px;box-shadow:0 1px 4px rgba(0,0,0,.2)}` : ''}${CSS}</style></head><body>${P.join('')}</body></html>`); d.close();
      const done = async () => { await Promise.all([...d.images].map(im => im.complete ? 0 : new Promise(r => { im.onload = im.onerror = r; }))); try { if (d.fonts && d.fonts.ready) await d.fonts.ready; } catch (e) { } res(f); };
      if (d.readyState === 'complete') done(); else f.onload = done;
    });
  }
  /* ---------- PDF ---------- */
  async function pdf(r) {
    if (!window.html2canvas) return H().legacy(r);
    const host = await frame(await pages(r));
    try {
      const { jsPDF } = window.jspdf, doc = new jsPDF({ unit: 'mm', format: 'letter', compress: true });
      const L = [...host.contentDocument.querySelectorAll('.acp')];
      for (let i = 0; i < L.length; i++) { const cv = await html2canvas(L[i], { scale: 2.2, backgroundColor: '#ffffff', logging: false }); if (i) doc.addPage(); doc.addImage(cv.toDataURL('image/jpeg', .9), 'JPEG', 0, 0, PW, PH); }
      return doc;
    } finally { host.remove(); }
  }

  /* ---------- design picker + live preview in the editor ---------- */
  let tmr = null, seq = 0;
  async function draw() {
    const r = ACR._cur(); const box = $('#acPv'); if (!r || !box) return;
    const my = ++seq; const P = await pages(r); if (my !== seq || !document.body.contains(box)) return;
    const k = (box.clientWidth - 18) / (PW * 3.7795);
    const old = box.querySelector('iframe'); const f = await frame(P, box, k); if (old) old.remove(); [...box.children].forEach(x => { if (x !== f) x.remove(); });
    const n = $('#acPvN'); if (n) n.textContent = P.length + ' page' + (P.length === 1 ? '' : 's');
  }
  const queue = () => { clearTimeout(tmr); tmr = setTimeout(draw, 450); };
  async function full() {
    const r = ACR._cur(); if (!r) return; const P = await pages(r);
    X.openModal(`<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:10px"><h2 style="margin:0">Preview – ${esc((DES.find(x => x[0] === designOf(r)) || [, ''])[1])} layout</h2><div style="display:flex;gap:8px"><button class="btn" onclick="ACR.pdfCur()">📄 PDF</button><button class="btn" onclick="QP.closeModal()">Close</button></div></div><div id="acFull" style="background:#e9ece9;border-radius:10px;padding:14px;max-height:76vh;overflow:auto"></div>`);
    const m = $('.modal'); if (m) m.style.maxWidth = '960px';
    const box = $('#acFull'), k = Math.min(1, (box.clientWidth - 28) / (PW * 3.7795));
    await frame(P, box, k);
  }
  function mount(r) {
    const side = $('#main .ps-side'); if (!side || side.querySelector('.acDz')) return;
    const lay = side.closest('.ps-lay'); if (lay) lay.classList.add('ac-lay');
    const cur = designOf(r), dflt = defs().acr || 'professional';
    const el = document.createElement('div'); el.className = 'ps-card acDz';
    el.innerHTML = `<h3 style="display:flex;justify-content:space-between;align-items:center">🎨 Layout <a class="acDef" style="font-size:11.5px;font-weight:600;color:var(--g);cursor:pointer;text-transform:none;letter-spacing:0">${cur === dflt ? '★ Default layout' : '☆ Make this the default'}</a></h3>
      <div class="acpick">${DES.map(([k, n, s]) => `<button type="button" class="${k === cur ? 'on' : ''}" data-ad="${k}"><i class="qpd-th th-${k}"><em></em><em></em><em></em><em></em></i><b>${n}</b><small>${s}</small></button>`).join('')}</div>
      <div style="display:flex;justify-content:space-between;align-items:center;margin:12px 0 6px"><b style="font-size:12.5px">👁 Live preview <small class="muted" id="acPvN" style="font-weight:500"></small></b><button class="btn sm" id="acFullB">🔍 Full preview</button></div>
      <div id="acPv" class="acpvbox"><div class="muted" style="padding:20px;text-align:center;font-size:12.5px">Building preview…</div></div>`;
    side.insertBefore(el, side.firstChild);
    el.querySelectorAll('[data-ad]').forEach(b => b.onclick = () => { r.design = b.dataset.ad; el.querySelectorAll('[data-ad]').forEach(x => x.classList.toggle('on', x === b)); const a = el.querySelector('.acDef'); a.textContent = r.design === (defs().acr || 'professional') ? '★ Default layout' : '☆ Make this the default'; draw(); });
    el.querySelector('.acDef').onclick = () => { defs().acr = designOf(r); X.save(true); el.querySelector('.acDef').textContent = '★ Default layout'; toast('New after completion reports will use the ' + designOf(r) + ' layout'); };
    $('#acFullB').onclick = full;
    const main = $('#main'); if (!main.__acq) { main.__acq = 1; ['input', 'change', 'click'].forEach(ev => main.addEventListener(ev, (e) => { if (X.view === 'acredit' && !e.target.closest('.acDz')) queue(); })); }
    draw();
  }

  /* ---------- styles ---------- */
  const CSS = `
.acp{width:${PW}mm;height:${PH}mm;position:relative;overflow:hidden;background:#fff;box-sizing:border-box;font-family:'Segoe UI',Inter,Arial,sans-serif;color:#1f2a24;-webkit-font-smoothing:antialiased}
.acp *{box-sizing:border-box}.acp img{display:block}
.ak{display:inline-block;width:3.4mm;height:3.4mm;border:.3mm solid #555;margin-right:1.6mm;vertical-align:-.5mm;position:relative;flex:none}
.ak.on:after{content:'';position:absolute;left:.95mm;top:.1mm;width:1.1mm;height:2.1mm;border:solid #006938;border-width:0 .55mm .55mm 0;transform:rotate(42deg)}
/* classic */
.acd-classic{padding:0 18mm;font-family:Arial,Helvetica,sans-serif}
.acd-classic .cvbox{margin-top:16mm;border:.5mm solid #282828;padding:3mm}.acd-classic .bar{background:#70ad47;color:#142819;font-weight:700;text-align:center;font-size:14pt;padding:1.6mm 3mm;margin-bottom:2mm;min-height:9mm;display:flex;align-items:center;justify-content:center}.acd-classic .b2{font-size:13pt}.acd-classic .b3{min-height:16mm;margin:0;font-size:12pt}
.acd-classic .cvlogo{width:124mm;height:124mm;object-fit:contain;margin:22mm auto 0}
.acd-classic .sub{position:absolute;left:24mm;top:226mm;font-weight:700;font-size:14pt}.acd-classic .sub b{display:block;font-size:16pt;margin-top:4mm;max-width:120mm}
.acd-classic .mini{width:18mm;height:18mm;object-fit:contain;margin:8mm auto 0}
.acd-classic .tk{margin-top:6mm}.acd-classic .tk+.tk{margin-top:10mm}
.acd-classic .t1{background:#006938;border:.4mm solid #0b3d22;color:#fff;font-weight:700;font-size:10.5pt;text-align:center;padding:1.6mm}
.acd-classic .t2{background:#0b3d22;color:#fff;font-weight:700;font-size:9pt;display:flex;margin-top:4mm}.acd-classic .t2 span{flex:1;text-align:center;padding:1.2mm}
.acd-classic .ph{display:flex;border:.5mm solid #1e1e1e;border-top:0}.acd-classic .ph>div{flex:1;height:96mm;padding:2mm;display:flex;align-items:center;justify-content:center;color:#aaa;font-size:9pt}.acd-classic .ph>div+div{border-left:.5mm solid #1e1e1e}.acd-classic .ph img{width:100%;height:92mm}
.acd-classic .ck{font-size:7.6pt;padding-top:4mm}.acd-classic .ck .co,.acd-classic .ck .ttl{text-align:center;font-weight:700;margin:2mm 0 0}.acd-classic .ck .ttl{text-decoration:underline;margin-top:4mm}
.acd-classic .kv{width:100%;margin-top:8mm;border-collapse:collapse}.acd-classic .kv td{padding:0 0 5mm;vertical-align:top}.acd-classic .kv td:nth-child(odd){width:34mm}
.acd-classic .kv1{margin:3mm 0 4mm}.acd-classic .kv1 span{margin-left:22mm}
.acd-classic .ty{display:grid;grid-template-columns:44mm 44mm 46mm 1fr;row-gap:4mm}.acd-classic .ty span{display:flex;align-items:center}
.acd-classic .sz{display:flex;gap:0;margin:8mm 0 5mm}.acd-classic .sz span{width:22mm}.acd-classic .sz .v{width:58mm}
.acd-classic .cl{border-collapse:collapse}.acd-classic .cl td{padding:0 0 3.4mm;vertical-align:middle}.acd-classic .cl td:first-child{width:52mm}.acd-classic .cl td:nth-child(2){width:36mm}.acd-classic .cl td:nth-child(3){width:46mm}.acd-classic .cl tr.gap td{padding-bottom:6mm}
.acd-classic .lh{width:100%;max-height:30mm;object-fit:contain;margin-top:12mm}.acd-classic .lhx{display:flex;gap:4mm;align-items:center;margin-top:12mm}.acd-classic .lhx img{width:20mm;height:20mm;object-fit:contain}.acd-classic .lhx b{display:block;color:#006938;font-size:15pt}.acd-classic .lhx small{color:#5a5a5a;font-size:8.5pt}
.acd-classic .ce{font-size:9.5pt}.acd-classic .ce .dr{display:flex;justify-content:space-between;margin-top:8mm}
.acd-classic .ce h2{text-align:center;font-size:13pt;margin:14mm 0 0}.acd-classic .ce h3{text-align:center;font-weight:400;font-size:9.5pt;margin:11mm 0 0}.acd-classic .ce .to{margin:11mm 0 9mm}
.acd-classic .ce table{margin:6mm 0 3mm;border-collapse:collapse}.acd-classic .ce td{padding:0 0 3.6mm}.acd-classic .ce td:first-child{width:48mm}
.acd-classic .ce .st{font-weight:700;margin:3mm 0 5mm}.acd-classic .ce .sg{position:relative}.acd-classic .sig{height:16mm;max-width:60mm;object-fit:contain}.acd-classic .stp{position:absolute;left:64mm;top:-18mm;width:32mm;height:auto;opacity:.85}.acd-classic .ce .sg b{display:block;margin-top:2mm}
.acd-classic .ft{position:absolute;left:18mm;top:226mm;font-size:7.5pt;color:#464646;line-height:1.55}
.acd-classic .sw{position:absolute;left:18mm;bottom:12.4mm;width:179.9mm;height:30mm;display:block}
.acp .ex{padding:16mm 18mm;text-align:center}.acp .ex img{max-width:100%;max-height:228mm;margin:0 auto}.acp .ex p{font-size:9pt;color:#555;margin:3mm 0 0}
/* shared modern structure */
.acd-professional,.acd-executive,.acd-minimal{display:flex;flex-direction:column}
.acp .hd{display:flex;justify-content:space-between;align-items:center;gap:6mm;padding:8mm 16mm 3.5mm}.acp .hd .l{display:flex;gap:3mm;align-items:center}.acp .hd img{width:12mm;height:12mm;object-fit:contain}
.acp .hd b{display:block;font-size:10pt}.acp .hd small{display:block;font-size:7.4pt;color:#6b7378;line-height:1.35}.acp .hd .r{text-align:right}
.acp .bd{flex:1;padding:6mm 16mm 0;min-height:0}
.acp .ft{display:flex;justify-content:space-between;gap:4mm;font-size:7.4pt;color:#6b7378;padding:3mm 16mm 7mm}.acp .ft span:last-child{font-weight:700;color:#1f2a24}
.acp .sec{display:flex;align-items:center;gap:3mm;margin:0 0 5mm}.acp .sec span{width:7.4mm;height:7.4mm;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-weight:800;font-size:9pt;flex:none}.acp .sec h3{margin:0;font-size:14pt;font-weight:800}
.acp .tk{margin-bottom:6mm}.acp .tt{display:flex;align-items:center;gap:2.6mm;margin-bottom:2.6mm}.acp .tt span{font-size:7.6pt;font-weight:800;padding:.8mm 2.4mm;border-radius:3mm}.acp .tt b{font-size:11pt}
.acp .pr{display:grid;grid-template-columns:1fr 1fr;gap:4.4mm}.acp .pr figure{margin:0;overflow:hidden}.acp .pr figure>div{height:78mm;background:#eef2ef;display:flex;align-items:center;justify-content:center;color:#9aa19c;font-size:9pt}.acp .pr img{width:100%;height:78mm}
.acp .pr figcaption{display:flex;align-items:center;gap:2.4mm;padding:2.2mm 2.6mm;font-size:8.8pt}.acp .pr figcaption i{font-style:normal;font-weight:800;font-size:6.8pt;letter-spacing:.8px;padding:.7mm 2mm;border-radius:2mm}
.acp .info{display:grid;grid-template-columns:1fr 1fr 1fr;border-radius:2.6mm;overflow:hidden}.acp .info div{padding:2.6mm 3.2mm}.acp .info small{display:block;font-size:6.9pt;text-transform:uppercase;letter-spacing:.6px;font-weight:700;margin-bottom:.8mm}.acp .info b{font-size:9.3pt;font-weight:600}
.acp h4{font-size:9.4pt;text-transform:uppercase;letter-spacing:.7px;margin:6mm 0 2.4mm}
.acp .chips{display:flex;flex-wrap:wrap;gap:2mm}.acp .chips span{display:inline-flex;align-items:center;font-size:8.6pt;padding:1.4mm 3mm 1.4mm 2mm;border-radius:4mm;border:.3mm solid #dfe3e0;color:#6b7378}.acp .chips span.on{color:#1f2a24;font-weight:700}
.acp .cl{width:100%;border-collapse:collapse;font-size:8.9pt}.acp .cl td{padding:1.85mm 2.4mm;border-bottom:.3mm solid #e6e9e7}.acp .cl td.n{width:8mm;color:#8a8f94;font-weight:700}.acp .cl td.o{text-align:right;white-space:nowrap}
.acp .cl td.o span{display:inline-block;margin-left:1.4mm;padding:.6mm 2.4mm;border-radius:3mm;font-size:7.8pt;color:#a0a6a2}.acp .cl td.o span.on{font-weight:700}
.acp .ce{font-size:10pt;line-height:1.55}.acp .ce .dr{display:flex;justify-content:space-between;font-size:9pt;color:#5f666d}.acp .ce .dr b{color:#1f2a24}
.acp .ce h2{margin:10mm 0 0;font-size:26pt;text-align:center;font-weight:800}.acp .ce h3{margin:1mm 0 0;text-align:center;font-size:12pt;font-weight:600}.acp .ce .to{margin:9mm 0 3mm;font-weight:700;text-transform:uppercase;letter-spacing:.8px;font-size:9pt}
.acp .ce table{width:100%;border-collapse:collapse;margin:4mm 0 6mm}.acp .ce td{padding:2.4mm 3.2mm;border-bottom:.3mm solid #e6e9e7;vertical-align:top}.acp .ce td:first-child{width:40mm;font-weight:700;font-size:8.6pt;text-transform:uppercase;letter-spacing:.5px}
.acp .ce .st{padding:4mm 5mm;border-radius:2.4mm;font-size:10.4pt}
.acp .ce .sg{margin-top:9mm;width:110mm;position:relative}.acp .ce .sl{height:24mm;border-bottom:.3mm solid #9aa19c;width:68mm;position:relative}.acp .ce .sig{position:absolute;left:0;bottom:1mm;height:20mm;max-width:58mm;object-fit:contain}.acp .ce .stp{position:absolute;left:74mm;top:-4mm;width:30mm;height:auto;opacity:.9}
.acp .ce .sg b{display:block;margin-top:2.4mm;font-size:10pt;max-width:68mm}.acp .ce .sg small{color:#6b7378;font-size:8.4pt}
.acp.expg .ex{padding:0}.acp.expg .ex img{max-height:200mm}
.acp .cv{display:flex;flex-direction:column;height:100%}.acp .cv .top{display:flex;align-items:center;gap:4mm;padding:10mm 16mm}.acp .cv .top img{width:19mm;height:19mm;object-fit:contain;background:#fff;border-radius:50%;padding:.8mm}.acp .cv .top b{display:block;font-size:14pt}.acp .cv .top small{display:block;font-size:8.4pt;margin-top:.6mm}
.acp .cv .ttl{padding:14mm 16mm 8mm}.acp .cv .k{display:inline-block;font-weight:700;font-size:8.6pt;letter-spacing:1.4px;text-transform:uppercase;padding:1.4mm 4mm;border-radius:10mm}
.acp .cv h1{font-size:28pt;margin:5mm 0 3mm;font-weight:800;line-height:1.12}.acp .cv h2{font-size:15pt;font-weight:600;margin:0;color:#3d4642}.acp .cv h2 small{display:block;font-size:11pt;font-weight:400;color:#7a8086;margin-top:1mm}
.acp .cv .img{height:92mm;overflow:hidden;background:#eef2ef;display:flex;align-items:center;justify-content:center;color:#9aa19c;font-size:9.5pt}.acp .cv .img img{width:100%;height:92mm}
.acp .cv .meta{display:grid;grid-template-columns:1fr 1fr;margin:8mm 16mm 0}.acp .cv .meta div{padding:3.2mm 0;border-bottom:.3mm solid #e1e5e2}.acp .cv .meta small{display:block;font-size:7.2pt;text-transform:uppercase;letter-spacing:.9px;color:#8a8f94;margin-bottom:.6mm}.acp .cv .meta b{font-size:10.4pt}
.acp .cv .band{margin-top:auto;height:9mm}
/* professional */
.acd-professional .hd{border-bottom:.7mm solid #006938}.acd-professional .hd .l b{color:#006938}.acd-professional .ft{border-top:.3mm solid #d9ddda;margin:0 16mm;padding-left:0;padding-right:0}
.acd-professional .sec span{background:#006938;color:#fff}.acd-professional .sec{border-bottom:.35mm solid #d9ddda;padding-bottom:2.6mm}
.acd-professional .tt span{background:#e3f3ea;color:#006938}.acd-professional .pr figure{border:.3mm solid #dfe3e0;border-radius:2.6mm}
.acd-professional .be figcaption{border-top:.7mm solid #c6c9cc}.acd-professional .be figcaption i{background:#eef0ef;color:#5f666d}.acd-professional .af figcaption{border-top:.7mm solid #006938}.acd-professional .af figcaption i{background:#006938;color:#fff}
.acd-professional .info{border:.3mm solid #d9ddda}.acd-professional .info div{border-bottom:.3mm solid #e6e9e7;border-right:.3mm solid #e6e9e7}.acd-professional .info div:nth-child(3n){border-right:0}.acd-professional .info div:nth-last-child(-n+3){border-bottom:0}.acd-professional .info small{color:#006938}
.acd-professional h4{color:#006938}.acd-professional .chips span.on{border-color:#006938;background:#e3f3ea}.acd-professional .cl tr:nth-child(odd) td{background:#f6f9f7}.acd-professional .cl td.o span.on{background:#006938;color:#fff}
.acd-professional .ce td:first-child{color:#006938}.acd-professional .ce h2{color:#006938}.acd-professional .ce .st{background:#e3f3ea;border-left:1.4mm solid #006938}
.acd-professional .cv .top{background:#006938;color:#fff}.acd-professional .cv .top small{opacity:.85}.acd-professional .cv .k{background:#e3f3ea;color:#006938}.acd-professional .cv .img{margin:0 16mm;border-radius:3mm}.acd-professional .cv .meta{border-top:.7mm solid #006938}.acd-professional .cv .band{background:linear-gradient(90deg,#006938 0 72%,#c6c9cc 72%)}
/* executive */
.acd-executive .hd{background:#0b3d22;color:#fff;border-bottom:1.4mm solid #c6c9cc}.acd-executive .hd img{background:#fff;border-radius:50%;padding:.5mm}.acd-executive .hd small{color:#c6c9cc}.acd-executive .ft{background:#f1f3f2}
.acd-executive .sec{background:#0b3d22;color:#fff;padding:2.6mm 4mm;border-left:2.6mm solid #c6c9cc}.acd-executive .sec span{background:#c6c9cc;color:#0b3d22;width:6.4mm;height:6.4mm}.acd-executive .sec h3{font-family:Georgia,'Times New Roman',serif;font-weight:400;font-size:13pt}
.acd-executive .tt span{background:#0b3d22;color:#fff}.acd-executive .tt b{font-family:Georgia,serif;font-weight:400;font-size:12pt}.acd-executive .pr figure{border:.3mm solid #c6c9cc}
.acd-executive .pr figcaption{background:#0b3d22;color:#fff}.acd-executive .be figcaption i{background:#c6c9cc;color:#0b3d22}.acd-executive .af figcaption i{background:#fff;color:#0b3d22}
.acd-executive .info{border:.3mm solid #c6c9cc;border-radius:0}.acd-executive .info div{border-bottom:.3mm solid #d9ddda;border-right:.3mm solid #d9ddda}.acd-executive .info small{color:#5f666d}
.acd-executive h4{color:#0b3d22;font-family:Georgia,serif;text-transform:none;letter-spacing:0;font-size:11pt;border-bottom:.3mm solid #d9ddda;padding-bottom:1mm}.acd-executive .chips span{border-radius:0}.acd-executive .chips span.on{border-color:#0b3d22}
.acd-executive .cl td.o span.on{background:#0b3d22;color:#fff;border-radius:0}.acd-executive .ce h2{font-family:Georgia,serif;font-weight:400;color:#0b3d22;font-size:30pt}.acd-executive .ce h3{font-family:Georgia,serif;font-weight:400}.acd-executive .ce td:first-child{color:#0b3d22}
.acd-executive .ce .st{border:.3mm solid #0b3d22;border-left:2.6mm solid #0b3d22;border-radius:0;background:#f4f6f5}
.acd-executive .cv .top{background:#0b3d22;color:#fff;border-bottom:1.6mm solid #c6c9cc}.acd-executive .cv .top small{color:#c6c9cc}.acd-executive .cv .k{background:#0b3d22;color:#fff}.acd-executive .cv h1{font-family:Georgia,'Times New Roman',serif;font-weight:400;font-size:30pt;color:#0b3d22}
.acd-executive .cv .img{height:100mm}.acd-executive .cv .img img{height:100mm}.acd-executive .cv .meta{grid-template-columns:repeat(4,1fr);margin:auto 0 0;background:#0b3d22;color:#fff;padding:6mm 16mm;gap:4mm}.acd-executive .cv .meta div{border:0;padding:0}.acd-executive .cv .meta small{color:#c6c9cc}.acd-executive .cv .meta b{font-size:9.4pt}.acd-executive .cv .band{background:#c6c9cc;height:5mm;margin-top:0}
/* minimal */
.acd-minimal .hd{padding-top:10mm}.acd-minimal .hd img{width:10mm;height:10mm}.acd-minimal .hd b{font-weight:600}.acd-minimal .ft{border-top:.2mm solid #e1e5e2;margin:0 16mm;padding-left:0;padding-right:0}
.acd-minimal .sec span{border:.3mm solid #006938;color:#006938;font-weight:600}.acd-minimal .sec h3{font-weight:300;font-size:17pt;letter-spacing:-.2px}
.acd-minimal .tt span{color:#006938;padding:0}.acd-minimal .tt b{font-weight:600}.acd-minimal .pr figcaption{padding-left:0;color:#5f666d}.acd-minimal .pr figcaption i{padding:0;color:#9aa19c}.acd-minimal .af figcaption i{color:#006938}
.acd-minimal .info div{border-bottom:.2mm solid #e6e9e7;padding-left:0}.acd-minimal .info small{color:#9aa19c;font-weight:600}
.acd-minimal h4{color:#9aa19c;font-weight:600;font-size:8.4pt}.acd-minimal .chips span{border:0;padding-left:0}.acd-minimal .cl td{border-bottom-color:#eef0ef}.acd-minimal .cl td.o span.on{color:#006938;border:.3mm solid #006938}
.acd-minimal .ce h2{font-weight:300;font-size:28pt;letter-spacing:-.4px}.acd-minimal .ce td:first-child{color:#9aa19c;font-weight:600}.acd-minimal .ce .st{border-top:.3mm solid #006938;border-bottom:.3mm solid #006938;border-radius:0;padding-left:0}
.acd-minimal .cv .top{padding-top:14mm}.acd-minimal .cv .top b{font-weight:600}.acd-minimal .cv .k{border:.3mm solid #006938;color:#006938}.acd-minimal .cv h1{font-weight:300;font-size:30pt;letter-spacing:-.6px}.acd-minimal .cv .img{margin:0 16mm}.acd-minimal .cv .band{height:1.2mm;background:#006938;margin:auto 16mm 12mm}
`;
  const UI = document.createElement('style'); UI.textContent = `
.ps-lay.ac-lay{grid-template-columns:minmax(0,1fr) 380px}@media(max-width:1100px){.ps-lay.ac-lay{grid-template-columns:1fr}.ps-lay.ac-lay .ps-side{position:static}}
.acpick{display:grid;grid-template-columns:1fr 1fr;gap:8px}.acpick button{background:#fff;border:1.5px solid var(--line);border-radius:10px;padding:7px;text-align:left;cursor:pointer;font:inherit}.acpick button b{display:block;font-size:12.5px}.acpick button small{display:block;font-size:10.5px;color:var(--mut,#6b7378);line-height:1.3}
.acpick button.on{border-color:var(--g,#006938);box-shadow:0 0 0 3px rgba(0,105,56,.14)}.acpick .qpd-th{height:46px}
.acpvbox{background:#e9ece9;border-radius:10px;padding:8px;max-height:62vh;overflow:auto}.acpv{position:relative;overflow:hidden;background:#fff;box-shadow:0 1px 4px rgba(0,0,0,.18);margin-bottom:8px}.acpv span{position:absolute;right:4px;bottom:4px;background:rgba(0,0,0,.55);color:#fff;font-size:10px;border-radius:8px;padding:1px 6px}
.acpv.big{margin:0 auto 14px}.ps-lay.ac-lay .ps-side{max-height:calc(100vh - 24px);overflow:auto}
.th-classic{border:1px solid #333!important}`;
  document.head.appendChild(UI);
  window.ACRD = { pdf, pages, mount, queue, draw, designOf, DES };
})();
