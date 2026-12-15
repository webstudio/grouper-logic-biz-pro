/* Service report – live preview for every layout.
   CDoc draws the same commands the PDF uses onto canvases, so the Classic (paper form) layout can be previewed too. */
(function () {
  const X = window.QPX; if (!X || !window.PSR) return;
  const { $, esc } = X;

  /* ---------- a small jsPDF stand-in that records drawing and paints it on canvases ---------- */
  const PT = 25.4 / 72;
  const mctx = document.createElement('canvas').getContext('2d');
  function col(a) { if (!a.length) return '#000'; if (typeof a[0] === 'string') return a[0]; if (a.length === 1) return `rgb(${a[0]},${a[0]},${a[0]})`; return `rgb(${a[0]},${a[1]},${a[2]})`; }
  class CDoc {
    constructor(o) { const f = (o && o.format) || 'a4'; this.W = f === 'letter' ? 215.9 : 210; this.H = f === 'letter' ? 279.4 : 297; this.pages = [[]]; this.st = { ff: 'helvetica', fs: 'normal', sz: 16, tc: '#000', dc: '#000', fc: '#000', lw: .2 }; this.internal = { pageSize: { getWidth: () => this.W, getHeight: () => this.H, width: this.W, height: this.H }, scaleFactor: 72 / 25.4 }; }
    op(...a) { this.pages[this.pages.length - 1].push(a); return this; }
    font() { const s = this.st, fam = /times/i.test(s.ff) ? 'Times New Roman,serif' : /courier/i.test(s.ff) ? 'Courier New,monospace' : 'Helvetica,Arial,sans-serif'; return `${/italic/.test(s.fs) ? 'italic ' : ''}${/bold/.test(s.fs) ? 'bold ' : ''}${s.sz * PT}px ${fam}`; }
    addPage() { this.pages.push([]); return this; }
    setFont(f, s) { this.st.ff = f || this.st.ff; this.st.fs = s || 'normal'; return this.op('font', this.font()); }
    setFontSize(n) { this.st.sz = n; return this.op('font', this.font()); }
    getFontSize() { return this.st.sz; }
    setTextColor(...a) { return this.op('tc', col(a)); }
    setDrawColor(...a) { return this.op('dc', col(a)); }
    setFillColor(...a) { return this.op('fc', col(a)); }
    setLineWidth(w) { return this.op('lw', w); }
    setLineDashPattern(d) { return this.op('dash', d || []); }
    line(a, b, c, d) { return this.op('line', a, b, c, d); }
    rect(x, y, w, h, s) { return this.op('rect', x, y, w, h, s); }
    roundedRect(x, y, w, h, rx, ry, s) { return this.op('rrect', x, y, w, h, rx, s); }
    ellipse(x, y, rx, ry, s) { return this.op('ell', x, y, rx, ry, s); }
    circle(x, y, r, s) { return this.op('ell', x, y, r, r, s); }
    triangle(a, b, c, d, e, f, s) { return this.op('tri', a, b, c, d, e, f, s); }
    addImage(src, fmt, x, y, w, h) { if (src && typeof src === 'object' && src.src) src = src.src; if (typeof src === 'string' && src) this.op('img', src, x, y, w, h); return this; }
    measure(t) { mctx.font = this.font(); return mctx.measureText(String(t)).width; }
    getTextWidth(t) { return this.measure(t); }
    getStringUnitWidth(t) { return this.measure(t) / (this.st.sz * PT); }
    splitTextToSize(t, w) {
      const out = []; String(t ?? '').split('\n').forEach(par => { let cur = ''; par.split(/(\s+)/).forEach(tok => { const n = cur + tok; if (cur && this.measure(n.trimEnd()) > w && tok.trim()) { out.push(cur.trimEnd()); cur = tok.trimStart(); } else cur = n; }); out.push(cur.trimEnd()); });
      return out;
    }
    text(t, x, y, o) {
      o = o || {}; let L = Array.isArray(t) ? t : String(t ?? '').split('\n'); if (o.maxWidth) L = L.flatMap(l => this.splitTextToSize(l, o.maxWidth));
      const lh = this.st.sz * PT * 1.15; L.forEach((l, i) => this.op('text', String(l), x, y + i * lh, o.align || 'left', o.baseline || 'alphabetic')); return this;
    }
    saveGraphicsState() { return this.op('save'); } restoreGraphicsState() { return this.op('restore'); }
    setGState(g) { return this.op('alpha', g && g.opacity != null ? g.opacity : 1); } GState(o) { return o; }
    output() { return new Blob([]); } save() { }
    async render(px) {
      const imgs = {}; for (const p of this.pages) for (const o of p) if (o[0] === 'img' && !imgs[o[1]]) imgs[o[1]] = await new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = o[1]; });
      return this.pages.map(ops => {
        const cv = document.createElement('canvas'); cv.width = Math.round(this.W * px); cv.height = Math.round(this.H * px);
        const c = cv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height); c.scale(px, px); c.lineCap = 'butt';
        let tc = '#000', dc = '#000', fc = '#000';
        const paint = (s) => { s = String(s || 'S').toUpperCase(); if (s.includes('F')) { c.fillStyle = fc; c.fill(); } if (s === 'S' || s.includes('D')) { c.strokeStyle = dc; c.stroke(); } };
        for (const o of ops) {
          switch (o[0]) {
            case 'font': c.font = o[1]; break; case 'tc': tc = o[1]; break; case 'dc': dc = o[1]; break; case 'fc': fc = o[1]; break;
            case 'lw': c.lineWidth = Math.max(o[1], .06); break; case 'dash': c.setLineDash(o[1]); break;
            case 'line': c.beginPath(); c.moveTo(o[1], o[2]); c.lineTo(o[3], o[4]); c.strokeStyle = dc; c.stroke(); break;
            case 'rect': c.beginPath(); c.rect(o[1], o[2], o[3], o[4]); paint(o[5]); break;
            case 'rrect': c.beginPath(); c.roundRect ? c.roundRect(o[1], o[2], o[3], o[4], o[5]) : c.rect(o[1], o[2], o[3], o[4]); paint(o[6]); break;
            case 'ell': c.beginPath(); c.ellipse(o[1], o[2], Math.abs(o[3]), Math.abs(o[4]), 0, 0, Math.PI * 2); paint(o[5]); break;
            case 'tri': c.beginPath(); c.moveTo(o[1], o[2]); c.lineTo(o[3], o[4]); c.lineTo(o[5], o[6]); c.closePath(); paint(o[7]); break;
            case 'img': { const im = imgs[o[1]]; if (im) try { c.drawImage(im, o[2], o[3], o[4], o[5]); } catch (e) { } break; }
            case 'text': c.fillStyle = tc; c.textAlign = o[4]; c.textBaseline = o[5]; c.fillText(o[1], o[2], o[3]); break;
            case 'save': c.save(); break; case 'restore': c.restore(); break; case 'alpha': c.globalAlpha = o[1]; break;
          }
        }
        return cv;
      });
    }
  }
  window.QPCDoc = CDoc;

  /* the report's pages as canvases (Classic) or HTML (other layouts) */
  async function classicCanvases(r, px) {
    const real = window.jspdf; window.jspdf = Object.assign({}, real, { jsPDF: CDoc });
    let doc; try { doc = await PSR._build(r); } finally { window.jspdf = real; }
    return doc.render(px);
  }
  function frame(html, box, k) {
    return new Promise(res => {
      const f = document.createElement('iframe'); f.style.cssText = 'width:100%;border:0;display:block;height:400px;position:absolute;visibility:hidden'; box.appendChild(f);
      const d = f.contentDocument; d.open();
      d.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><style>html,body{margin:0;background:transparent}body{zoom:${k}}.dz{margin:0 auto!important;box-shadow:0 1px 4px rgba(0,0,0,.2)}${QPD.css()}</style></head><body>${html}</body></html>`); d.close();
      const fit = () => { f.style.height = Math.ceil(d.documentElement.scrollHeight * (CSS.supports('zoom', '1') && !/Firefox/.test(navigator.userAgent) ? 1 : k)) + 4 + 'px'; };
      const done = async () => { await Promise.all([...d.images].map(im => im.complete ? 0 : new Promise(r => { im.onload = im.onerror = r; }))); fit(); f.style.position = ''; f.style.visibility = ''; setTimeout(fit, 300); res(f); };
      if (d.readyState === 'complete') done(); else f.onload = done;
    });
  }
  async function paint(r, box, width) {
    const d = (window.QPD && QPD.designOf('psr', r)) || 'classic', A4 = 210 * 3.7795;
    const tmp = document.createElement('div');
    if (d === 'classic') {
      const cvs = await classicCanvases(r, Math.max(3, Math.min(6, width * 2 / 210)));
      cvs.forEach((cv, i) => { const w = document.createElement('div'); w.className = 'pspv'; cv.style.cssText = 'width:100%;height:auto;display:block'; w.appendChild(cv); if (cvs.length > 1) w.insertAdjacentHTML('beforeend', `<span>${i + 1}</span>`); tmp.appendChild(w); });
      box.replaceChildren(...tmp.childNodes); return cvs.length;
    }
    const html = await PSR._html(r, d), old = [...box.childNodes]; const f = await frame(html, box, width / A4); old.forEach(x => x !== f && x.remove()); return 1;
  }

  /* ---------- the live preview card in the editor ---------- */
  let tmr = null, seq = 0;
  async function draw() {
    const r = PSR._cur(), box = $('#psPvL'); if (!r || !box) return;
    const my = ++seq;
    try { const n = await paint(r, box, box.clientWidth - 18); if (my !== seq || !document.body.contains(box)) return; const c = $('#psPvN'); if (c) c.textContent = n > 1 ? n + ' pages' : ''; }
    catch (e) { console.error(e); box.innerHTML = '<div class="muted" style="padding:16px;font-size:12.5px">Could not draw the preview: ' + esc(e.message || e) + '</div>'; }
  }
  const queue = () => { clearTimeout(tmr); tmr = setTimeout(draw, 500); };
  async function full() {
    const r = PSR._cur(); if (!r) return; const d = (window.QPD && QPD.designOf('psr', r)) || 'classic';
    X.openModal(`<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:10px"><h2 style="margin:0">Preview – ${esc(d[0].toUpperCase() + d.slice(1))} layout</h2><div style="display:flex;gap:8px"><button class="btn" onclick="PSR.pdfCur()">📄 PDF</button><button class="btn" onclick="QP.closeModal()">Close</button></div></div><div style="background:#e9ece9;border-radius:10px;padding:14px;max-height:76vh;overflow:auto"><div id="psFull" style="max-width:800px;margin:0 auto"><div class="muted" style="padding:30px;text-align:center">Building preview…</div></div></div>`);
    const m = $('.modal'); if (m) m.style.maxWidth = '900px';
    const box = $('#psFull'); try { await paint(r, box, box.clientWidth - 2); } catch (e) { box.textContent = 'Could not draw the preview: ' + (e.message || e); }
  }
  function mount() {
    const dz = $('#psDz'); if (!dz || dz.querySelector('.psLive')) return;
    const bar = dz.querySelector('.qpd-bar'); if (bar) { const old = bar.querySelector('button[onclick="PSR.preview()"]'); if (old) old.remove(); }
    const el = document.createElement('div'); el.className = 'ps-card psLive';
    el.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><b style="font-size:12.5px">👁 Live preview <small class="muted" id="psPvN" style="font-weight:500"></small></b><button class="btn sm" id="psFullB">🔍 Full preview</button></div><div id="psPvL" class="pspvbox"><div class="muted" style="padding:20px;text-align:center;font-size:12.5px">Building preview…</div></div>`;
    dz.appendChild(el); $('#psFullB').onclick = full;
    const main = $('#main'); if (!main.__psq) { main.__psq = 1; ['input', 'change', 'click'].forEach(ev => main.addEventListener(ev, (e) => { if (X.view === 'psredit' && !e.target.closest('.psLive')) queue(); })); }
    draw();
  }
  const st = document.createElement('style'); st.textContent = `.pspvbox{background:#e9ece9;border-radius:10px;padding:8px;max-height:62vh;overflow:auto}.pspv{position:relative;background:#fff;box-shadow:0 1px 4px rgba(0,0,0,.18);margin-bottom:8px}.pspv span{position:absolute;right:4px;bottom:4px;background:rgba(0,0,0,.55);color:#fff;font-size:10px;border-radius:8px;padding:1px 6px}#psFull .pspv{margin-bottom:14px}`;
  document.head.appendChild(st);
  window.PSRPV = { draw, full, mount, CDoc };
  PSR.preview = full;
})();
