/* ================= Multi site quotation =================
   A quotation layout made from the Al Arfa "various sites" quotation:
   page 1 = covering letter (date, Our Ref, M/S, Mob, Attention, Reference, letter, signature),
   page 2 onwards = scope, area, the sites table (Sr. / Description / Frequency / per treatment / per year),
   note, exclusion, terms and the help desk numbers. Letterhead on every page.
   A quotation uses it when q.qfmt === 'multisite'. The extra wording lives in q.ms. */
(function () {
  'use strict';
  const X = window.QPX; if (!X) return;
  const { esc, $, toast } = X;
  const S = () => X.S;
  const co = (id) => X.co(id) || {};
  const num = (v) => { const n = parseFloat(String(v ?? '').replace(/,/g, '')); return isFinite(n) ? n : 0; };
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const BUILT = () => window.__MSQ_LH || {};
  const is = (q) => !!(q && q.qfmt === 'multisite' && !q._doc);
  const MONF = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const ldate = (d) => { if (!d) return ''; const [Y, M, D] = String(d).split('-'); return `${D} ${MONF[+M - 1] || ''}, ${Y}.`; };

  /* ---------- default wording ---------- */
  const LETTER = 'On behalf of **{company}**, please find enclosed our Proposal in response to your request to provide **{service}**.\n'
    + 'As a UAE-established company, we pride ourselves on offering our clients integrated end-to-end facilities management solutions. Our staff are highly trained in each of their areas. We have built longstanding partnerships with all our clients due to our products, technology and attention to detail that we have in our business. We await the opportunity to provide our services to you. If you have any questions with regards to our submission, or require any clarification, please do contact on {phone}.\n\n'
    + 'Please note that mobilization and deployment of staff will only be confirmed once {company} has received your official LPO confirmation.\n'
    + 'Thank you for extending the invitation to quote to {company} and we look forward to a positive response.';
  const wl = (cid) => { const s = S(); return (s.wtc && s.wtc.lh && s.wtc.lh[cid]) || {}; };
  function defs(q) {
    const c = co(q.companyId), w = wl(c.id), A = c.id === 'alarfa';
    const ph = String(c.phone || '').split('/').map(x => x.trim()).filter(Boolean);
    return {
      service: 'Pest Control Services', letter: LETTER, closing: 'Yours sincerely', phone: A ? '+971 52 9668821' : (ph[ph.length - 1] || ''),
      helpTitle: 'Help Desk;',
      helpText: `At ${A ? 'AL ARFA Pest control & Tanks cleaning Services' : (c.name || 'our company')}, we maintain and operate 24 hours Help Desk service in addition to our personalised service provided by the management cadres. Following are the telephone numbers to help us serve you better:`,
      helpLines: [['Head Office', w.office || (A ? '04 5646596' : (ph[0] || ''))], ['Managing Director – Operations', w.mdPhone || (A ? '0529668821' : '')]].filter(r => r[1]).map(r => r.join(' | ')).join('\n'),
      showSign: true, lh: 'auto'
    };
  }
  function signDefaults(q) {
    const c = co(q.companyId), w = wl(c.id);
    if (!q.signName || q.signName === c.signName) q.signName = w.signName || (c.id === 'alarfa' ? 'Muhammad Sajjad' : (q.signName || ''));
    if (!q.signTitle || q.signTitle === c.signTitle || q.signTitle === c.name) q.signTitle = c.id === 'alarfa' ? 'Managing Director' : (q.signTitle || '');
  }
  function ensure(q) { q.ms = q.ms || {}; const d = defs(q); Object.keys(d).forEach(k => { if (q.ms[k] === undefined) q.ms[k] = d[k]; }); if (!q.ms._sd) { q.ms._sd = 1; signDefaults(q); } return q.ms; }
  const code = (n) => {
    const w = String(n || '').replace(/^(m\/s;?\s*|the\s+)/i, '').split(/[^A-Za-z]+/).filter(x => x && !/^(of|and|the|llc|co|fze|fzc|est)$/i.test(x));
    if (!w.length) return 'CLT'; return (w.length > 1 ? w.map(x => x[0]).join('').slice(0, 5) : w[0].slice(0, 3)).toUpperCase();
  };
  const autoRef = (q) => { const c = co(q.companyId); return `${c.initials || 'AA'}/${code(q.client && q.client.name)}/MS/${String(q.no || '').replace(/[^A-Za-z0-9]/g, '')}/${String(q.date || '').slice(2, 4)}`; };
  const autoReference = (q) => 'QUOTATION FOR ' + String(q.subject || 'services').toUpperCase().replace(/^QUOTATION\s+FOR\s+/, '').replace(/\.*$/, '') + '.';
  const tok = (t, q, ms) => { const c = co(q.companyId); return String(t || '').replace(/\{company\}/g, c.name || '').replace(/\{service\}/g, ms.service || '').replace(/\{phone\}/g, ms.phone || c.phone || '').replace(/\{client\}/g, (q.client && q.client.name) || ''); };

  /* ---------- letterhead ---------- */
  function lhSrc(q) {
    const c = co(q.companyId), b = BUILT()[c.id] || {}, m = (q.ms || {}).lh || 'auto';
    if (m === 'simple') return {};
    return { head: c.msqHead || b.head || '', foot: c.msqFoot || b.foot || '', logo: c.msqLogo || b.logo || '' };
  }
  async function imgData(src) {
    if (!src) return null; if (/^data:image\//.test(src)) return src;
    try { const r = await fetch(src); const bl = await r.blob(); return await new Promise(res => { const f = new FileReader(); f.onload = () => res(f.result); f.readAsDataURL(bl); }); } catch (e) { return null; }
  }
  const DIMS = new Map();
  const dimsOf = (src) => new Promise(res => { if (!src || DIMS.has(src)) return res(); const i = new Image(); i.onload = () => { DIMS.set(src, { width: i.naturalWidth || 1, height: i.naturalHeight || 1 }); res(); }; i.onerror = () => res(); i.src = src; });
  const dim = (s) => DIMS.get(s) || { width: 1, height: 1 };
  const fmtOf = (s) => /^data:image\/png/.test(s) ? 'PNG' : 'JPEG';

  /* ---------- table columns ---------- */
  const CDEF = { sr: ['Sr.No.', 13], building: ['Building', 30], desc: ['Description', 0], freq: ['Frequency', 26], unit: ['Unit', 16], qty: ['Qty', 14], rate: ['Total Amount Per Treatment (AED)', 28], amount: ['Total Amount Per year (AED)', 30] };
  const MSCOLS = [{ k: 'sr', label: 'Sr.No.', w: 13, align: 'c' }, { k: 'desc', label: 'Description', w: 0, align: 'c' }, { k: 'freq', label: 'Frequency', w: 26, align: 'c' },
    { k: 'rate', label: 'Total Amount Per Treatment (AED)', w: 28, align: 'c', bold: true }, { k: 'amount', label: 'Total Amount Per year (AED)', w: 30, align: 'c', bold: true }];
  function cols(q, CW) {
    const src = (q.cols && q.cols.length ? q.cols : MSCOLS).filter(c => CDEF[c.k]);
    const L = src.map(c => ({ k: c.k, label: c.label || CDEF[c.k][0], w: (c.w === '' || c.w == null) ? CDEF[c.k][1] : +c.w || 0, align: c.align || 'c', bold: c.bold !== undefined ? !!c.bold : (c.k === 'rate' || c.k === 'amount') }));
    let fixed = L.reduce((a, c) => a + c.w, 0), flex = L.filter(c => !c.w);
    if (!flex.length) { const k = CW / (fixed || 1); L.forEach(c => c.w *= k); return L; }
    let rest = CW - fixed; if (rest < 34) { const k = (CW - 34 * flex.length) / fixed; L.forEach(c => c.w *= k); rest = 34 * flex.length; }
    flex.forEach(c => c.w = rest / flex.length);
    return L;
  }

  /* ---------- the document (jsPDF, or the canvas stand-in for the preview) ---------- */
  async function draw(q, opt) {
    opt = opt || {};
    const d = opt.canvas && window.QPCDoc ? new QPCDoc({ format: 'letter' }) : new (window.jspdf.jsPDF)({ unit: 'mm', format: 'letter' });
    if (opt.canvas) d.getImageProperties = (s) => dim(s);
    const PW = 215.9, PH = 279.4, L = 19, R = PW - 19, CW = R - L;
    const c = co(q.companyId), ms = Object.assign(defs(q), q.ms || {}), cl = q.client || {};
    const I = lhSrc(q), logo = await imgData(X.logoOf(c));
    const sig = ms.showSign !== false && c.sigImg ? c.sigImg : '', stp = window.QPSTAMP ? QPSTAMP.src(q, c) : '';
    await Promise.all([I.head, I.foot, I.logo, logo, sig, stp].map(dimsOf));
    const INK = [0, 0, 0], G = hexRgb(c.color || '#006938');
    const font = (b, s, col) => { d.setFont('helvetica', b ? 'bold' : 'normal'); d.setFontSize(s || 10.5); d.setTextColor(...(col || INK)); };
    const img = (s, x, y, w, h) => { if (!s) return; try { d.addImage(s, fmtOf(s), x, y, w, h, undefined, 'FAST'); } catch (e) { } };
    // footer and header sizes
    let footY, BOT;
    if (I.foot) { const fw = 196, fh = fw * dim(I.foot).height / dim(I.foot).width; footY = 268 - fh; BOT = footY - 4; }
    else { footY = PH - 19; BOT = footY - 5; }
    let first = true, y = 0, TOP = 0;
    const frame = () => {
      if (first) {
        if (I.head) { const w = 178, h = w * dim(I.head).height / dim(I.head).width; img(I.head, (PW - w) / 2, 4, w, h); TOP = Math.max(38, 4 + h + 13); }
        else {
          if (logo) img(logo, L, 9, 17, 17 * dim(logo).height / dim(logo).width);
          font(1, 15, G); d.text(c.name || '', L + (logo ? 21 : 0), 17); font(0, 8.5, [90, 90, 90]); d.text(c.tagline || '', L + (logo ? 21 : 0), 22.5);
          d.setDrawColor(...G); d.setLineWidth(0.6); d.line(L, 29, R, 29); TOP = 40;
        }
      } else {
        const lg = I.logo || (I.head ? '' : logo);
        if (lg) { const h = 21, w = h * dim(lg).width / dim(lg).height; img(lg, (PW - w) / 2, 3, w, h); TOP = 29; }
        else if (I.head) { const w = 120, h = w * dim(I.head).height / dim(I.head).width; img(I.head, (PW - w) / 2, 4, w, h); TOP = 4 + h + 8; }
        else { font(1, 11, G); d.text(c.name || '', PW / 2, 12, { align: 'center' }); d.setDrawColor(...G); d.setLineWidth(0.4); d.line(L, 15.5, R, 15.5); TOP = 23; }
      }
      if (I.foot) { const fw = 196, fh = fw * dim(I.foot).height / dim(I.foot).width; img(I.foot, (PW - fw) / 2, footY, fw, fh); }
      else {
        d.setDrawColor(...G); d.setLineWidth(0.5); d.line(L, footY, R, footY);
        font(0, 8, [70, 70, 70]);
        [String(c.address || '').replace(/\n/g, ', '), [c.phone, c.email, c.web].filter(Boolean).join('   |   ')].filter(Boolean).forEach((t, i) => d.text(t, PW / 2, footY + 5 + i * 4.2, { align: 'center', maxWidth: CW }));
      }
      y = TOP;
    };
    const newPage = () => { d.addPage(); first = false; frame(); };
    const need = (h) => { if (y + h > BOT) newPage(); };
    // a line of text with **bold** parts, wrapped to the width
    // measured letter by letter: jsPDF's getTextWidth applies kerning, but the text it writes is not kerned
    const CWC = new Map();
    const wid = (t, b, s) => { font(b, s); let w = 0; for (const ch of String(t)) { const k = (b ? 'b' : 'n') + s + ch; let v = CWC.get(k); if (v === undefined) { v = d.getTextWidth(ch); CWC.set(k, v); } w += v; } return w; };
    function rich(text, o) {
      o = o || {}; const s = o.s || 10.5, lh = o.lh || 5.0, x0 = o.x || L, W = o.w || (R - x0);
      String(text ?? '').split('\n').forEach(line => {
        let x = x0, w = W, arrow = false;
        const m = line.match(/^\s*[➢➤►]\s*/); if (m) { arrow = true; line = line.slice(m[0].length); x += 5; w -= 5; }
        const toks = []; let bold = !!o.b;
        line.split(/(\*\*)/).forEach(p => { if (p === '**') { bold = !bold; return; } p.split(/(\s+)/).forEach(t => { if (t) toks.push({ t, b: bold || !!o.b }); }); });
        const lines = [[]]; let lw = 0;
        toks.forEach(t => {
          const sp = /^\s+$/.test(t.t), tw = wid(sp ? ' ' : t.t, t.b, s), cur = lines[lines.length - 1];
          if (sp) { if (cur.length) { cur.push({ t: ' ', b: t.b }); lw += tw; } return; }
          if (lw + tw > w && cur.length) { while (cur.length && cur[cur.length - 1].t === ' ') cur.pop(); lines.push([]); lw = 0; }
          lines[lines.length - 1].push(t); lw += tw;
        });
        lines.forEach((ln, li) => {
          need(lh);
          if (arrow && li === 0) { d.setFillColor(...INK); d.triangle(x0 + 0.6, y - 3, x0 + 0.6, y - 0.2, x0 + 3.2, y - 1.6, 'F'); }
          let cx = x; while (ln.length && ln[ln.length - 1].t === ' ') ln.pop();
          const runs = []; ln.forEach(t => { const r = runs[runs.length - 1]; if (r && r.b === t.b) r.t += t.t; else runs.push({ t: t.t, b: t.b }); });
          runs.forEach(r => { font(r.b, s, o.col); d.text(r.t, cx, y); cx += wid(r.t, r.b, s); });
          y += lh;
        });
      });
    }

    /* ----- page 1: covering letter ----- */
    frame();
    const gap = 3.6;
    rich(ldate(q.date)); y += gap;
    rich(`**Our Ref**: ${ms.ourRef || autoRef(q)}`); y += gap;
    if (cl.name) { rich(`M/S; ${cl.name}`); y += gap; }
    const mob = ms.mob !== undefined && ms.mob !== '' ? ms.mob : cl.phone;
    if (mob) { rich(`Mob: ${mob}`); y += gap; }
    const att = ms.attention !== undefined && ms.attention !== '' ? ms.attention : cl.contact;
    if (att) { rich(`**Attention**:   ${String(att).replace(/\.*$/, '')}.`); y += gap; }
    rich(`**Reference: ${String(ms.reference || autoReference(q)).replace(/\*\*/g, '')}**`); y += gap + 3;
    String(tok(ms.letter, q, ms)).split(/\n\s*\n/).forEach(p => { if (p.trim()) { rich(p.trim()); y += gap; } });
    need(40);
    rich(ms.closing || 'Yours sincerely'); y += 1;
    const sy = y;
    if (sig) { const p = dim(sig), k = Math.min(42 / p.width, 14 / p.height); img(sig, L, sy, p.width * k, p.height * k); }
    if (stp && window.QPSTAMP) QPSTAMP.pdf(d, stp, L + 62, sy + 7, 24);
    y = sy + 17;
    if (q.signName) { rich(q.signName); y += gap + 3; }
    if (q.signTitle) rich(q.signTitle);

    /* ----- page 2: scope, sites table, terms ----- */
    newPage();
    const secs = (q.sections || []).filter(s => (s.title || s.text));
    const sec = (s) => {
      const t = tok(s.text, q, ms);
      if (s.inline && s.title) rich(`**${s.title}**   ${t}`);
      else { if (s.title) { need(12); rich(`**${s.title}**`); } if (t) rich(t); }
      y += gap;
    };
    secs.filter(s => s.pos === 'before').forEach(sec);
    // the table
    y += 1.5;
    const C = cols(q, CW), X0 = L;
    const xs = []; C.reduce((x, c) => { xs.push(x); return x + c.w; }, X0);
    const thBg = hexRgb(q.thBg || '#a8d08d');
    const head = () => {
      font(1, 9.5); const H = Math.max(...C.map(c => d.splitTextToSize(c.label, c.w - 3).length)) * 4.1 + 5;
      need(H + 14);
      C.forEach((c, i) => {
        d.setFillColor(...thBg); d.setDrawColor(0); d.setLineWidth(0.3); d.rect(xs[i], y, c.w, H, 'FD');
        font(1, 9.5); const ls = d.splitTextToSize(c.label, c.w - 3); const ty = y + (H - ls.length * 4.1) / 2 + 3.1;
        ls.forEach((l, j) => d.text(l, xs[i] + c.w / 2, ty + j * 4.1, { align: 'center' }));
      });
      y += H;
    };
    const fmt = (v) => X.fmt(v);
    const cell = (k, r, n) => {
      switch (k) {
        case 'sr': return String(n); case 'desc': return [r.desc, r.spec].filter(Boolean).join('\n'); case 'building': return r.building || '';
        case 'freq': return r.freq || ''; case 'unit': return r.unit || ''; case 'qty': return num(r.qty) ? X.fmtQ(r.qty) : '';
        case 'rate': return num(r.rate) ? fmt(r.rate) : ''; case 'amount': return (num(r.qty) * num(r.rate)) ? fmt(num(r.qty) * num(r.rate)) : '';
      }
      return '';
    };
    const drawRow = (vals, o) => {
      o = o || {};
      font(0, 9.3); const LS = vals.map((v, i) => { font(C[i].bold || o.b, 9.3); return d.splitTextToSize(String(v || ''), C[i].w - 4); });
      const H = Math.max(13, Math.max(...LS.map(l => l.length)) * 4.2 + 8);
      if (y + H > BOT) { newPage(); head(); }
      C.forEach((c, i) => {
        d.setDrawColor(0); d.setLineWidth(0.3); d.rect(xs[i], y, c.w, H);
        font(c.bold || o.b, 9.3); const ls = LS[i], ty = y + (H - ls.length * 4.2) / 2 + 3.1;
        ls.forEach((l, j) => { const a = c.align === 'l' ? 'left' : c.align === 'r' ? 'right' : 'center'; const tx = a === 'left' ? xs[i] + 2 : a === 'right' ? xs[i] + c.w - 2 : xs[i] + c.w / 2; d.text(l, tx, ty + j * 4.2, { align: a }); });
      });
      y += H;
    };
    head();
    let n = 0;
    (q.items || []).forEach(r => {
      if (r.type === 'head') {
        font(1, 9.5); const ls = d.splitTextToSize(r.desc || '', CW - 4), H = ls.length * 4.2 + 5;
        if (y + H > BOT) { newPage(); head(); }
        d.setFillColor(242, 247, 238); d.setDrawColor(0); d.setLineWidth(0.3); d.rect(X0, y, CW, H, 'FD'); font(1, 9.5); ls.forEach((l, j) => d.text(l, X0 + 2, y + 4.4 + j * 4.2)); y += H; return;
      }
      if (!(r.desc || r.spec || num(r.rate) || r.freq)) return;
      n++; drawRow(C.map(c => cell(c.k, r, n)));
    });
    if (q.showTotals) {
      const it = (q.items || []).filter(r => r.type !== 'head');
      const sumR = it.reduce((a, r) => a + num(r.rate), 0), sumA = it.reduce((a, r) => a + num(r.qty) * num(r.rate), 0);
      const fi = C.findIndex(c => c.k === 'rate' || c.k === 'amount' || c.k === 'qty');
      drawRow(C.map((c, i) => c.k === 'rate' ? fmt(sumR) : c.k === 'amount' ? fmt(sumA) : (i === Math.max(0, fi - 1) ? 'TOTAL' : '')), { b: true });
    }
    y += 6;
    secs.filter(s => s.pos !== 'before').forEach(sec);
    // help desk
    const HL = String(ms.helpLines || '').split('\n').map(l => l.split('|').map(x => x.trim())).filter(l => l[0] || l[1]);
    if (ms.helpTitle || ms.helpText || HL.length) {
      y += 8; need(24 + HL.length * 9);
      if (ms.helpTitle) { rich(`**${ms.helpTitle}**`); y += gap; }
      if (ms.helpText) { rich(tok(ms.helpText, q, ms)); y += gap + 3; }
      HL.forEach(l => { need(9); font(1, 10.5); d.text(l[0] || '', L, y); font(0, 10.5); d.text(l[1] || '', L + 62, y); y += 9; });
    }
    if (d.setProperties) d.setProperties({ title: fileName(q) });
    return d;
  }
  function hexRgb(h) { h = String(h || '#000').replace('#', ''); if (h.length === 3) h = h.split('').map(x => x + x).join(''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) || 0); }
  const fileName = (q) => String('Quotation ' + (q.no || '') + (q.client && q.client.name ? ' - ' + q.client.name : '')).replace(/[\/\\:*?"<>|&]+/g, ' ').replace(/\s+/g, ' ').trim();

  async function save(q) { toast('Building quotation…'); try { (await draw(q)).save(fileName(q) + '.pdf'); } catch (e) { console.error(e); alert('Could not build the PDF: ' + (e && e.message || e)); } }
  async function blob(q) { return (await draw(q)).output('blob'); }
  async function print(q) {
    try {
      toast('Preparing to print…');
      const cv = await (await draw(q, { canvas: true })).render(8);
      const pages = cv.map(c => c.toDataURL('image/png'));
      const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'; document.body.appendChild(f);
      const w = f.contentWindow.document;
      w.open(); w.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(fileName(q))}</title><style>@page{size:letter;margin:0}body{margin:0}img{display:block;width:215.9mm;height:279.4mm;page-break-after:always}img:last-child{page-break-after:auto}</style></head><body>${pages.map(p => `<img src="${p}">`).join('')}</body></html>`); w.close();
      setTimeout(() => { f.contentWindow.focus(); f.contentWindow.print(); setTimeout(() => f.remove(), 3000); }, 500);
    } catch (e) { console.error(e); save(q); }
  }

  /* ---------- preview: docHTML returns a placeholder; the pages are drawn into it ---------- */
  let LAST = null, LASTCV = null, seq = 0;
  function html(q) { LAST = q; return `<div class="msq-ph" style="width:${(210 * 3.7795).toFixed(1)}px;min-height:${Math.round(279.4 * 210 / 215.9 * 3.7795)}px;background:#fff"></div>`; }
  async function fill(ph) {
    const q = LAST; if (!q) return; ph._msq = 1; const my = ++seq;
    if (LASTCV) { ph.replaceChildren(...LASTCV.map(c0 => { const c = document.createElement('canvas'); c.width = c0.width; c.height = c0.height; c.getContext('2d').drawImage(c0, 0, 0); return c; })); style(ph); }
    try {
      const cv = await (await draw(q, { canvas: true })).render(5.6);
      if (my !== seq || !ph.isConnected) return;
      LASTCV = cv; ph.replaceChildren(...cv); style(ph);
    } catch (e) { console.error(e); }
  }
  function style(ph) {
    [...ph.children].forEach(c => { c.style.cssText = 'width:100%;height:auto;display:block;margin:0 0 14px;box-shadow:0 2px 10px rgba(0,0,0,.14);background:#fff'; });
    ph.style.background = 'transparent'; ph.style.minHeight = '0';
    const el = ph.closest('.pv-scale'); if (el) { const m = /scale\(([\d.]+)\)/.exec(el.style.transform || ''), sc = m ? +m[1] : 1; el.style.height = (ph.offsetHeight * sc) + 'px'; }
  }
  new MutationObserver(() => { document.querySelectorAll('.msq-ph').forEach(ph => { if (!ph._msq) fill(ph); }); }).observe(document.body, { childList: true, subtree: true });

  /* ---------- editor card (inside the quotation editor) ---------- */
  function card(q) {
    const on = is(q);
    const sel = `<label class="f">Quotation layout<select class="i" onchange="MSQ.setLayout('${q.id}', this.value)"><option value="" ${on ? '' : 'selected'}>Standard quotation</option><option value="multisite" ${on ? 'selected' : ''}>Multi site quotation</option></select></label>`;
    if (!on) return `<div class="card"><h3>📐 Layout</h3><div class="grid g3">${sel}<div class="muted" style="grid-column:span 2;font-size:12.5px;align-self:center">Choose <b>Multi site quotation</b> for a covering letter plus a table of sites, frequency, price per treatment and price per year.</div></div></div>`;
    CURID = q.id;
    const ms = ensure(q), c = co(q.companyId), b = BUILT()[c.id] || {}, hasImg = !!(c.msqHead || b.head);
    const F = (l, f, v, o = {}) => `<label class="f"${o.span ? ` style="grid-column:span ${o.span}"` : ''}>${l}${o.ta ? `<textarea class="i" data-f="ms.${f}" rows="${o.rows || 3}" placeholder="${esc(o.ph || '')}">${esc(v ?? '')}</textarea>` : `<input class="i" data-f="ms.${f}" value="${esc(v ?? '')}" placeholder="${esc(o.ph || '')}">`}</label>`;
    return `<div class="card msq-card"><h3>📐 Multi site quotation</h3><div class="grid g3">${sel}
      <label class="f">Letterhead<select class="i" data-f="ms.lh"><option value="auto" ${ms.lh !== 'simple' ? 'selected' : ''}>${hasImg ? 'Letterhead images' : 'Letterhead images (none yet – logo and name)'}</option><option value="simple" ${ms.lh === 'simple' ? 'selected' : ''}>Simple – logo and company name</option></select></label>
      <div class="f" style="justify-content:flex-end"><span class="muted" style="font-size:12px">Own images for ${esc(c.name || 'this company')}:</span><div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn sm" onclick="MSQ.upload('${c.id}','msqHead')">🖼 Header</button><button class="btn sm" onclick="MSQ.upload('${c.id}','msqLogo')">🔘 Small logo</button><button class="btn sm" onclick="MSQ.upload('${c.id}','msqFoot')">🖼 Footer</button>${c.msqHead || c.msqFoot || c.msqLogo ? `<button class="btn sm" onclick="MSQ.clearImgs('${c.id}')">↺ Default</button>` : ''}</div></div>
      ${F('Our Ref', 'ourRef', ms.ourRef, { ph: autoRef(q) + '  (automatic)' })}${F('Attention', 'attention', ms.attention, { ph: (q.client && q.client.contact) || 'Contact person (from Client)' })}${F('Mob', 'mob', ms.mob, { ph: (q.client && q.client.phone) || 'Phone (from Client)' })}
      ${F('Reference line', 'reference', ms.reference, { ph: autoReference(q) + '  (from Subject)', span: 3 })}
      ${F('Service name {service}', 'service', ms.service)}${F('Contact phone {phone}', 'phone', ms.phone)}${F('Closing', 'closing', ms.closing)}
      ${F('Covering letter – use **bold**, {company}, {service}, {phone}; blank line = new paragraph', 'letter', ms.letter, { ta: 1, rows: 7, span: 3 })}
      <label class="f" style="grid-column:span 3;flex-direction:row;align-items:center;gap:8px"><input type="checkbox" data-f="ms.showSign" ${ms.showSign !== false ? 'checked' : ''} style="width:auto"> Show the signature from ✍️ Signatures &amp; stamps ${c.sigImg ? '' : '<span class="muted">(no signature saved for this company yet)</span>'}</label>
      <label class="f" style="grid-column:span 3;flex-direction:row;align-items:center;gap:8px"><input type="checkbox" data-f="showTotals" ${q.showTotals ? 'checked' : ''} style="width:auto"> Add a TOTAL row under the sites table</label>
      <div style="grid-column:span 3">${window.QPSTAMP ? QPSTAMP.toggle(q, c, `[(QPX.S.quotes||[]).find(x=>x.id==='${q.id}'), () => MSQ.refresh()]`) : ''}</div>
      ${F('Help desk heading', 'helpTitle', ms.helpTitle)}${F('Help desk text', 'helpText', ms.helpText, { ta: 1, rows: 3, span: 2 })}
      ${F('Help desk numbers – one per line: Name | Number', 'helpLines', ms.helpLines, { ta: 1, rows: 3, span: 3 })}
      <div class="muted" style="grid-column:span 3;font-size:12px">Sites go in <b>Items &amp; Pricing</b>: Description = site name, Frequency, Qty × = visits per year (e.g. 12 for monthly), Rate = price per treatment. Per year = Qty × Rate. Scope, area, note, exclusion and terms are in <b>Terms, Scope &amp; Conditions</b> (Before table / After table). Signatory name and designation are in <b>Signature &amp; Options</b>.</div>
    </div></div>`;
  }
  let CURID = '';
  const curQ = () => (S().quotes || []).find(x => x.id === CURID);
  function refresh() { const inp = document.querySelector('#main [data-f="subject"]'); if (inp) inp.dispatchEvent(new Event('input', { bubbles: true })); }
  function setLayout(id, v) {
    const q = (S().quotes || []).find(x => x.id === id); if (!q) return;
    q.qfmt = v === 'multisite' ? 'multisite' : '';
    if (q.qfmt) {
      ensure(q);
      q.cols = clone(MSCOLS);
      q.showTotals = false;
    }
    q.updatedAt = Date.now(); X.save(true); X.go('edit', id);
    toast(q.qfmt ? 'Multi site quotation layout' : 'Standard quotation layout');
  }
  function upload(cid, key) {
    const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*';
    i.onchange = () => { const f = i.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => { const c = co(cid); if (!c.id) return; c[key] = r.result; X.save(true); toast('Image saved for ' + (c.name || 'company')); const q = curQ(); if (q) X.go('edit', q.id); }; r.readAsDataURL(f); };
    i.click();
  }
  function clearImgs(cid) { const c = co(cid); delete c.msqHead; delete c.msqFoot; delete c.msqLogo; X.save(true); toast('Default letterhead restored'); const q = curQ(); if (q) X.go('edit', q.id); }

  /* ---------- the "Multi site quotation" format ---------- */
  const TPL = {
    id: 'multi-site', name: 'Multi site quotation', icon: '🏢', qfmt: 'multisite', validDays: 30, taxLabel: 'VAT', taxPct: 0,
    subject: 'General Pest Control Services at Various Sites in UAE', intro: '',
    tstyle: 'boxed', thBg: '#a8d08d', tableTitle: '', showTotals: false, cols: clone(MSCOLS),
    items: [
      { type: 'item', desc: 'SAMPLE SITE A – MAIN BUILDING & WAREHOUSE', spec: '', freq: 'Monthly', unit: 'Treatment', qty: 12, rate: 1500 },
      { type: 'item', desc: 'SAMPLE SITE B – OFFICES & STAFF ACCOMMODATION', spec: '', freq: 'Monthly', unit: 'Treatment', qty: 12, rate: 1200 },
      { type: 'item', desc: 'SAMPLE SITE C – STORE', spec: '', freq: 'Monthly', unit: 'Treatment', qty: 12, rate: 900 }
    ],
    sections: [
      { title: 'SCOPE OF SERVICE:', text: 'General Pest control and rodent control service for various sites.', pos: 'before', inline: true },
      { title: 'AREA COVERED:', text: 'Entire Internal and External area of the sites.', pos: 'before', inline: true },
      { title: 'Note:', text: 'Government Taxes / VAT will be Included at the Time of Invoice' },
      { title: 'Exclusion:', text: 'Birds & Termite control is excluded.' },
      { title: 'TERMS & CONDITIONS', text: '**1. Validity of this quotation**: 30 days from date of submission.\n**2. Payment Terms**: 30 days\n**3. General Terms:**\n➢ The quoted cost is inclusive 1-year price for pest control services.\n➢ Any required changes in color or pattern to the staff uniform will be borne by the client.\n➢ The proposal is inclusive of all labor requirements (e.g. visas, labor cards, etc.)' },
      { title: '', text: 'Without prejudice to any other rights and remedies which the contractor may have, either party shall be eligible to terminate this contract for any reason whatsoever by giving one-month notice period to the other party.' }
    ],
    ms: { service: 'Pest Control Services' }
  };
  try { if (window.QP_DEFAULT_TEMPLATES && !QP_DEFAULT_TEMPLATES.some(t => t.id === TPL.id)) QP_DEFAULT_TEMPLATES.push(clone(TPL)); } catch (e) { }
  const addTpl = () => { const s = X.S; if (!s || !Array.isArray(s.templates)) return false; if (!s.templates.some(t => t.id === TPL.id)) { s.templates.push(clone(TPL)); try { X.save(true); } catch (e) { } } return true; };
  if (!addTpl()) { const t = setInterval(() => { if (addTpl()) clearInterval(t); }, 400); setTimeout(() => clearInterval(t), 20000); }

  const css = document.createElement('style');
  css.textContent = `.msq-card{border-top:3px solid var(--g,#006938)}.msq-card .grid textarea{font-size:13px}`;
  document.head.appendChild(css);

  window.MSQ = { is, html, draw, save, blob, print, card, setLayout, upload, clearImgs, refresh, fileName, ensure, TPL, _autoRef: autoRef };
})();
