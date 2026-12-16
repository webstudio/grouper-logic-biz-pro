/* ================= Company stamp on reports – one switch per report =================
   The stamp image is the company's stamp from ✍️ Signatures & stamps (c.stampImg).
   r.stamp: true / false per report; when not set, the company's "add stamp automatically" setting decides. */
(function () {
  'use strict';
  const X = window.QPX; if (!X) return;
  const ok = (s) => typeof s === 'string' && /^data:image\//.test(s);
  const img = (c) => (c && ok(c.stampImg)) ? c.stampImg : '';
  const on = (r, c) => !!img(c) && (r && r.stamp !== undefined ? !!r.stamp : (c.autoStamp !== false));
  const src = (r, c) => on(r, c) ? img(c) : '';
  function toggle(r, c, call) {
    const has = !!img(c);
    return `<label class="qps-st${has ? '' : ' off'}" title="${has ? 'Show the company stamp next to the company signature' : 'Add the company stamp in ✍️ Signatures & stamps first'}">
      <input type="checkbox" ${on(r, c) ? 'checked' : ''} ${has ? '' : 'disabled'} onchange="QPSTAMP.set(this.checked, ${call})">
      ${has ? `<img src="${img(c)}" alt="">` : '<span class="qps-no">🔵</span>'}<span><b>Company stamp</b><small>${has ? 'Show the stamp on this report' : 'No stamp yet – <a onclick="QPX.go(\'esign\')">add it in ✍️ Signatures & stamps</a>'}</small></span></label>`;
  }
  // call: a JS expression string that returns [report, refreshFn]
  let pending = null;
  function set(v, pair) {
    try { const [r, fn] = pair; if (!r) return; r.stamp = !!v; r.updatedAt = Date.now(); X.save(true); if (typeof fn === 'function') fn(); } catch (e) { console.warn(e); }
  }
  /* jsPDF: draw the stamp centred at (cx, cy), size in mm, slightly see-through */
  function pdf(doc, s, cx, cy, size) {
    if (!s) return;
    try { const p = doc.getImageProperties(s), r = Math.min(size / p.width, size / p.height), w = p.width * r, h = p.height * r;
      try { doc.saveGraphicsState(); doc.setGState(new doc.GState({ opacity: .88 })); } catch (e) { }
      doc.addImage(s, 'PNG', cx - w / 2, cy - h / 2, w, h, undefined, 'FAST');
      try { doc.restoreGraphicsState(); } catch (e) { }
    } catch (e) { }
  }
  /* HTML: absolutely placed stamp inside a position:relative box */
  // html2canvas ignores object-fit, so only the width is set and the height follows the stamp's own shape
  const html = (s, style) => s ? `<img class="qps-img" src="${s}" alt="" style="position:absolute;opacity:.9;pointer-events:none;max-width:none;max-height:none;${String(style || 'right:2mm;bottom:2mm;width:26mm').replace(/(^|;)\s*height:[^;]*/g, '')};height:auto">` : '';
  const css = document.createElement('style');
  css.textContent = `.qps-st{display:flex;gap:10px;align-items:center;border:1px solid var(--line,#dfe3e0);border-radius:10px;padding:8px 10px;margin:10px 0 0;cursor:pointer;background:#fff}
.qps-st input{width:18px;height:18px;accent-color:#006938;flex:none}.qps-st img{width:38px;height:38px;object-fit:contain;flex:none}.qps-st b{display:block;font-size:13px}.qps-st small{display:block;font-size:11.5px;color:#6b7378}.qps-st small a{color:#006938;text-decoration:underline;cursor:pointer}
.qps-st.off{opacity:.8;cursor:default}.qps-no{font-size:26px;flex:none}`;
  document.head.appendChild(css);
  window.QPSTAMP = { img, on, src, toggle, set, pdf, html };
})();
