/* Letterhead heading: English name, tagline, Arabic and Urdu headings – size, bold and colour per company.
   One function draws the heading for quotations, invoices, receipts, proposals and newsletters, and for the preview. */
(function () {
  const X = window.QPX; if (!X) return;
  const { esc, $, toast } = X;
  const S = () => X.S;
  /* embedded fonts, so Arabic and Urdu look right on every computer and in the offline app */
  const FF = { naskh: '"QP Naskh", "Noto Naskh Arabic", "Segoe UI", Tahoma, sans-serif', nastaliq: '"QP Nastaliq", "Noto Nastaliq Urdu", "Jameel Noori Nastaleeq", "Urdu Typesetting", "QP Naskh", sans-serif' };
  const st = document.createElement('style');
  st.textContent = `@font-face{font-family:"QP Naskh";font-weight:400;src:url(data:font/woff2;base64,__F_NASKH_R__) format("woff2")}@font-face{font-family:"QP Naskh";font-weight:700;src:url(data:font/woff2;base64,__F_NASKH_B__) format("woff2")}@font-face{font-family:"QP Nastaliq";font-weight:400;src:url(data:font/woff2;base64,__F_NAST_R__) format("woff2")}@font-face{font-family:"QP Nastaliq";font-weight:700;src:url(data:font/woff2;base64,__F_NAST_B__) format("woff2")}
.lhx-grid{display:grid;grid-template-columns:150px 1fr;gap:10px 14px;align-items:center}.lhx-grid>b{font-size:13px}.lhx-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.lhx-row input[type=number]{width:74px}.lhx-row input[type=color]{width:42px;height:34px;padding:2px;border:1px solid var(--line);border-radius:8px;background:#fff;cursor:pointer}
.lhx-tg{display:inline-flex;align-items:center;gap:5px;font-size:12.5px;border:1px solid var(--line);border-radius:8px;padding:6px 9px;cursor:pointer;user-select:none;background:#fff}.lhx-tg input{margin:0}
.lhx-sw{display:inline-flex;gap:4px}.lhx-sw i{width:20px;height:20px;border-radius:50%;cursor:pointer;border:2px solid #fff;box-shadow:0 0 0 1px #c9cfcb;display:inline-block}
.lhx-pv{background:#e9ece9;border-radius:10px;padding:10px;margin:4px 0 14px}.lhx-pv canvas{width:100%;display:block;background:#fff;box-shadow:0 1px 4px rgba(0,0,0,.15)}
.lhx-sec{font-size:11px;text-transform:uppercase;letter-spacing:.8px;color:var(--g,#006938);font-weight:800;margin:14px 0 6px;grid-column:1/-1;border-top:1px solid var(--line);padding-top:12px}`;
  document.head.appendChild(st);
  const fontsReady = Promise.all(['400 20px "QP Naskh"', '700 20px "QP Naskh"', '400 20px "QP Nastaliq"', '700 20px "QP Nastaliq"'].map(f => document.fonts.load(f, 'ابجد اردو').catch(() => 0)));

  const DEF = { en: { size: 0, bold: true, color: '' }, tag: { size: 0, bold: false, color: '' }, ar: { text: '', size: 13, bold: true, color: '', font: 'naskh' }, ur: { text: '', size: 14, bold: true, color: '', font: 'nastaliq' }, pos: 'right' };
  function get(c) {
    const o = c.lhx || {}, m = JSON.parse(JSON.stringify(DEF));
    ['en', 'tag', 'ar', 'ur'].forEach(k => Object.assign(m[k], o[k] || {})); m.pos = o.pos || DEF.pos;
    return m;
  }
  const rgb = (h) => X.hex2rgb ? X.hex2rgb(h) : [0, 0, 0];
  const colOf = (c, v, fb) => v || fb || c.color || '#006938';

  /* Arabic / Urdu text → PNG (the browser shapes the letters; jsPDF can't) */
  const CACHE = {};
  function rtl(text, pt, bold, color, font) {
    const k = [text, pt, bold, color, font].join('|'); if (CACHE[k]) return CACHE[k];
    const px = pt * 4.2, cv = document.createElement('canvas'), g = cv.getContext('2d');
    const f = `${bold ? 700 : 400} ${px}px ${FF[font] || FF.naskh}`; g.font = f;
    const m = g.measureText(text), w = Math.ceil(m.width + px * .3), asc = m.actualBoundingBoxAscent || px * .9, des = m.actualBoundingBoxDescent || px * .5;
    cv.width = Math.max(4, w); cv.height = Math.ceil(asc + des + px * .16);
    g.font = f; g.fillStyle = color; g.direction = 'rtl'; g.textAlign = 'right'; g.textBaseline = 'alphabetic';
    g.fillText(text, cv.width - px * .15, asc + px * .08);
    return (CACHE[k] = { data: cv.toDataURL('image/png'), w: cv.width, h: cv.height, mmH: cv.height / 4.2 * 25.4 / 72, mmW: cv.width / 4.2 * 25.4 / 72 });
  }

  /* draw the whole letterhead heading. L = positions of the document's own layout */
  function header(doc, c, L) {
    const s = get(c), M = L.M, W = L.W, clean = L.clean || ((t) => String(t ?? '').replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, ''));
    const main = c.color || '#006938';
    if (L.logo) try { doc.addImage(L.logo, 'PNG', M, L.ly, L.ls, L.ls); } catch (e) { }
    // Arabic / Urdu block
    const B = ['ar', 'ur'].filter(k => String(s[k].text || '').trim()).map(k => rtl(String(s[k].text).trim(), s[k].size || 13, s[k].bold !== false, colOf(c, s[k].color, main), s[k].font));
    const maxBW = s.pos === 'center' ? 80 : 92;
    B.forEach(b => { if (b.mmW > maxBW) { const k = maxBW / b.mmW; b.dw = maxBW; b.dh = b.mmH * k; } else { b.dw = b.mmW; b.dh = b.mmH; } });
    let blockW = Math.max(0, ...B.map(b => b.dw)), blockH = B.reduce((a, b) => a + b.dh, 0) + (B.length > 1 ? 1 : 0);
    const top = L.ly - 1, bottom = L.barY - 2, hasCt = (L.ct || []).length;
    const cap = s.pos !== 'center' && hasCt ? bottom - top - 2 * 3.5 - 2.6 : bottom - top;
    if (blockH > cap) { const k = cap / blockH; B.forEach(b => { b.dw *= k; b.dh *= k; }); blockW *= k; blockH = cap; }
    if (blockH > bottom - top) { const k = (bottom - top) / blockH; B.forEach(b => { b.dw *= k; b.dh *= k; }); blockW *= k; blockH = bottom - top; }
    // contact lines (right)
    doc.setFont('helvetica', 'normal'); doc.setFontSize(8);
    let ct = (L.ct || []).map(clean), cy = L.cy, step = 4, csz = 8;
    if (B.length && s.pos !== 'center') {
      let y = top; B.forEach(b => { try { doc.addImage(b.data, 'PNG', W - M - b.dw, y, b.dw, b.dh); } catch (e) { } y += b.dh + 1; });
      cy = y + 2.6; csz = 7.4; step = 3.5; const room = Math.max(0, Math.floor((bottom - cy + 3) / step)); ct = ct.slice(0, room);
    }
    doc.setFontSize(csz); const ctW = Math.max(0, ...ct.map(l => doc.getTextWidth(l)));
    let rightEdge = W - M - Math.max(ctW, B.length && s.pos !== 'center' ? blockW : 0) - 5;
    if (B.length && s.pos === 'center') {
      // the name's own width at its size, then the Arabic / Urdu block in the gap between the name and the contact lines
      doc.setFont('helvetica', s.en.bold === false ? 'normal' : 'bold'); doc.setFontSize(s.en.size || L.nsz || 15); let nameW = doc.getTextWidth(clean(c.name));
      if (c.tagline) { doc.setFont('helvetica', s.tag.bold ? 'bold' : 'normal'); doc.setFontSize(s.tag.size || L.tsz || 8.3); nameW = Math.max(nameW, Math.min(L.tagMax || 95, doc.getTextWidth(clean(c.tagline)))); }
      const gapL = L.nx + nameW + 5, gapR = W - M - ctW - 5, room = gapR - gapL;
      if (blockW > room) { const k = Math.max(.55, room / blockW); B.forEach(b => { b.dw *= k; b.dh *= k; }); blockW *= k; blockH *= k; }
      const cx = room >= blockW ? (gapL + gapR) / 2 : gapR - blockW / 2; let y = top + (bottom - top - blockH) / 2;
      B.forEach(b => { try { doc.addImage(b.data, 'PNG', cx - b.dw / 2, y, b.dw, b.dh); } catch (e) { } y += b.dh + 1; }); rightEdge = cx - blockW / 2 - 4;
      doc.setFont('helvetica', 'normal'); doc.setFontSize(csz);
    }
    const nmMax = Math.max(30, rightEdge - L.nx);
    // English name
    let nfs = s.en.size || L.nsz || 15; doc.setFont('helvetica', s.en.bold === false ? 'normal' : 'bold'); doc.setFontSize(nfs);
    while (nfs > 8 && doc.getTextWidth(clean(c.name)) > nmMax) { nfs -= .5; doc.setFontSize(nfs); }
    doc.setTextColor(...(L.dark ? [255, 255, 255] : rgb(colOf(c, s.en.color, main))));
    const big = Math.max(0, (nfs - 15) * .22);
    doc.text(clean(c.name), L.nx, L.ny + big * .6);
    // tagline
    if (c.tagline) { doc.setFont('helvetica', s.tag.bold ? 'bold' : 'normal'); doc.setFontSize(s.tag.size || L.tsz || 8.3); doc.setTextColor(...(s.tag.color ? rgb(s.tag.color) : [95, 95, 95])); doc.text(doc.splitTextToSize(clean(c.tagline), Math.min(L.tagMax || 95, nmMax)), L.nx, L.ty + big); }
    // contacts
    doc.setFont('helvetica', 'normal'); doc.setFontSize(csz); doc.setTextColor(70);
    ct.forEach((l, i) => doc.text(l, W - M, cy + i * step, { align: 'right' }));
    // bars
    if (L.bars) L.bars.forEach(([y, h, k]) => { doc.setFillColor(...rgb(k === 'acc' ? (c.accent || '#c6c9cc') : main)); doc.rect(M, y, W - 2 * M, h, 'F'); });
  }
  const QUOTE = (c, logo) => ({ M: 15, W: 210, logo, ly: 11, ls: 19, nx: 15 + 23, ny: 19.5, ty: 25, tsz: 8.3, cy: 14, barY: 33, bars: [[33, 1.6], [35.2, .6, 'acc']] });

  /* ---------- settings window (Companies / Letterheads) ---------- */
  function preview(c, s) {
    const cv = $('#lhxPv'); if (!cv || !window.QPCDoc) return;
    const tmp = Object.assign({}, c, { lhx: s }), doc = new QPCDoc({ format: 'a4' }); doc.H = 44;
    header(doc, tmp, Object.assign(QUOTE(tmp, X.logoOf(c)), { clean: (t) => String(t ?? '').replace(/[–—]/g, '-').replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF\u2022]/g, ''), ct: [c.phone && 'Ph: ' + c.phone, c.email, c.web, c.ntn && (c.taxIdLabel || 'NTN') + ': ' + c.ntn].filter(Boolean) }));
    doc.render(6).then(([p]) => { const ctx = cv.getContext('2d'); cv.width = p.width; cv.height = p.height; ctx.drawImage(p, 0, 0); });
  }
  async function open(cid) {
    await fontsReady; const c = X.co(cid); if (!c) return; const s = get(c);
    const main = c.color || '#006938', acc = c.accent || '#c6c9cc';
    const sw = (k, f) => `<span class="lhx-sw">${[['Main colour', main], ['Accent colour', acc], ['Black', '#1f1f1f'], ['Dark grey', '#555555'], ['White', '#ffffff']].map(([t, v]) => `<i title="${t}" style="background:${v}" data-sw="${k}.${f}" data-v="${v}"></i>`).join('')}</span>`;
    const row = (k, label, o = {}) => `<b>${label}</b><div class="lhx-row">${o.text ? `<input class="i" data-k="${k}.text" dir="rtl" placeholder="${o.ph || ''}" value="${esc(s[k].text || '')}" style="flex:1;min-width:220px;font-family:${FF[s[k].font] || FF.naskh};font-size:17px">` : ''}
      <label style="font-size:12px;display:flex;align-items:center;gap:5px">Size<input class="i" type="number" step="0.5" min="6" max="40" data-k="${k}.size" value="${s[k].size || ''}" placeholder="${o.auto || 'Auto'}"></label>
      <label class="lhx-tg"><input type="checkbox" data-k="${k}.bold" ${(k === 'tag' ? s[k].bold : s[k].bold !== false) ? 'checked' : ''}><b>B</b> Bold</label>
      <input type="color" data-k="${k}.color" value="${s[k].color || (k === 'tag' ? '#5f5f5f' : main)}" title="Colour">${sw(k, 'color')}
      ${o.font ? `<select class="i" data-k="${k}.font" style="width:auto"><option value="nastaliq" ${s[k].font === 'nastaliq' ? 'selected' : ''}>Nastaliq (Urdu style)</option><option value="naskh" ${s[k].font === 'naskh' ? 'selected' : ''}>Naskh (Arabic style)</option></select>` : ''}</div>`;
    X.openModal(`<h2>✒️ Letterhead heading – ${esc(c.name)}</h2><p class="s">Size, bold and colour of the company heading, plus an Arabic and an Urdu heading. Used on quotations, invoices, receipts, proposals and newsletters. Leave colours as they are to keep the company colour scheme.</p>
      <div class="lhx-pv"><canvas id="lhxPv"></canvas></div>
      <div class="lhx-grid">
        <div class="lhx-sec">English</div>${row('en', 'Company name', { auto: 'Auto' })}${row('tag', 'Tagline / services line', { auto: '8.3' })}
        <div class="lhx-sec">Arabic &amp; Urdu</div>${row('ar', 'Arabic heading', { text: 1, font: 1, ph: 'اسم الشركة بالعربية', auto: '13' })}${row('ur', 'Urdu heading', { text: 1, font: 1, ph: 'کمپنی کا نام اردو میں', auto: '14' })}
        <b>Position</b><div class="lhx-row"><label class="lhx-tg"><input type="radio" name="lhxPos" value="right" ${s.pos !== 'center' ? 'checked' : ''}> Top right (contact details move under it)</label><label class="lhx-tg"><input type="radio" name="lhxPos" value="center" ${s.pos === 'center' ? 'checked' : ''}> Centre of the heading</label></div>
      </div>
      <div style="display:flex;gap:10px;margin-top:18px;flex-wrap:wrap"><button class="btn" id="lhxReset" title="Company colours, automatic sizes – keeps your Arabic and Urdu text">↺ Default colours &amp; sizes</button><span style="flex:1"></span><button class="btn ghost" onclick="QP.closeModal()">Cancel</button><button class="btn pri" id="lhxOk">💾 Save heading</button></div>`);
    const m = $('.modal'); if (m) m.style.maxWidth = '860px';
    const cur = JSON.parse(JSON.stringify(c.lhx || {})); ['en', 'tag', 'ar', 'ur'].forEach(k => cur[k] = Object.assign({}, s[k], cur[k] || {})); cur.pos = s.pos;
    const setK = (path, v) => { const [a, b] = path.split('.'); cur[a][b] = v; };
    const read = () => {
      m.querySelectorAll('[data-k]').forEach(el => { const p = el.dataset.k; if (el.type === 'checkbox') setK(p, el.checked); else if (el.type === 'number') setK(p, el.value === '' ? 0 : +el.value); else if (el.type === 'color') { /* colour kept only once it is changed */ } else setK(p, el.value); });
      cur.pos = (m.querySelector('[name=lhxPos]:checked') || {}).value || 'right';
      ['ar', 'ur'].forEach(k => { const t = m.querySelector(`[data-k="${k}.text"]`); if (t) t.style.fontFamily = FF[cur[k].font] || FF.naskh; });
      preview(c, cur);
    };
    m.querySelectorAll('[data-k]').forEach(el => el.addEventListener(el.type === 'color' ? 'input' : el.tagName === 'SELECT' || el.type === 'checkbox' ? 'change' : 'input', () => { if (el.type === 'color') setK(el.dataset.k, el.value); read(); }));
    m.querySelectorAll('[name=lhxPos]').forEach(el => el.onchange = read);
    m.querySelectorAll('[data-sw]').forEach(el => el.onclick = () => { const [k, f] = el.dataset.sw.split('.'); setK(el.dataset.sw, el.dataset.v === main && k !== 'tag' ? '' : el.dataset.v); const inp = m.querySelector(`[data-k="${k}.${f}"]`); if (inp) inp.value = el.dataset.v; read(); });
    $('#lhxReset').onclick = () => { ['en', 'tag', 'ar', 'ur'].forEach(k => { cur[k].color = ''; cur[k].size = DEF[k].size; cur[k].bold = DEF[k].bold; }); m.querySelectorAll('[data-k$=".color"]').forEach(el => el.value = el.dataset.k.startsWith('tag') ? '#5f5f5f' : main); m.querySelectorAll('[data-k$=".size"]').forEach(el => { const k = el.dataset.k.split('.')[0]; el.value = DEF[k].size || ''; }); m.querySelectorAll('[data-k$=".bold"]').forEach(el => { el.checked = DEF[el.dataset.k.split('.')[0]].bold; }); read(); toast('Default colours and sizes restored – press Save to keep them'); };
    $('#lhxOk').onclick = () => { read(); c.lhx = cur; X.save(true); X.closeModal(); toast('Letterhead heading saved'); };
    read();
  }
  /* button on each company card */
  new MutationObserver(() => {
    if (X.view !== 'companies') return;
    document.querySelectorAll('#main .co-card').forEach((card, i) => {
      if (card.querySelector('.lhxB')) return; const c = S().companies[i]; if (!c) return;
      const lg = card.querySelector('.lg'); if (!lg) return;
      const b = document.createElement('button'); b.className = 'btn sm lhxB'; b.innerHTML = '✒️ Heading fonts &amp; colours'; b.onclick = () => open(c.id); lg.appendChild(b);
    });
  }).observe($('#main'), { childList: true, subtree: true });

  window.QPLH = { header, get, rtl, open, ready: fontsReady, QUOTE };
})();
