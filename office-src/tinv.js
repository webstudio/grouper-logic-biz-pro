/* ================= TAX INVOICE – UAE format (Al Arfa sample) for any invoice =================
   An invoice uses this layout when its "Invoice layout" is set to Tax invoice. New invoices of companies
   whose tax ID is a TRN start in this layout. Works from the invoice editor, the client page and the phone apps. */
(function () {
  'use strict';
  const X = window.QPX; if (!X) return;
  const { esc, $, toast, co, calc, today, fdate } = X;
  const S = () => X.S;
  const num = (v) => { const n = parseFloat(String(v ?? '').replace(/,/g, '')); return isFinite(n) ? n : 0; };
  const f2 = (v) => num(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const clean = (s) => String(s || '').replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/[\u2013\u2014]/g, '-').replace(/[^\x09\x0a\x0d\x20-\x7e\xa0-\xff]/g, '');
  const invOf = (id) => (S().invoices || []).find(v => v.id === id);
  const defLayout = (c) => (String(c.taxIdLabel || '').toUpperCase() === 'TRN' || String(c.currency || '').toUpperCase() === 'AED') ? 'tax' : 'standard';
  const isTax = (v) => !!v && (v.layout ? v.layout === 'tax' : defLayout(co(v.companyId) || {}) === 'tax');
  const dmy = (d) => { if (!d) return ''; const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d); if (!m) return d; return `${m[3]}-${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sept', 'Oct', 'Nov', 'Dec'][+m[2] - 1]}-${m[1]}`; };
  const termsOf = (v) => v.terms || (v.dueDays !== '' && v.dueDays != null && num(v.dueDays) > 0 ? 'Net ' + num(v.dueDays) : (v.dueDays === 0 || v.dueDays === '0' ? 'Due on receipt' : ''));
  const DEF_NOTE = 'This is system generated invoice, no need for stamp or signature';
  const fileName = (v) => 'Tax Invoice ' + (v.no || '') + (v.client && v.client.name ? ' - ' + v.client.name : '');
  async function imgData(src) {
    if (!src) return null;
    if (/^data:image\//.test(src)) return src;
    try { const r = await fetch(src); const b = await r.blob(); return await new Promise(res => { const f = new FileReader(); f.onload = () => res(f.result); f.readAsDataURL(b); }); } catch (e) { return null; }
  }

  /* ---------- the PDF (A4) ---------- */
  // image sizes, so the same drawing works on the canvas preview (which cannot read sizes by itself)
  const DIMS = new Map();
  const dimsOf = (src) => new Promise(res => { if (!src) return res(); if (DIMS.has(src)) return res(); const i = new Image(); i.onload = () => { DIMS.set(src, { width: i.naturalWidth || 1, height: i.naturalHeight || 1 }); res(); }; i.onerror = () => res(); i.src = src; });
  if (window.QPCDoc && !QPCDoc.prototype.getImageProperties) QPCDoc.prototype.getImageProperties = function (src) { const d = DIMS.get(src); if (!d) throw new Error('size unknown'); return d; };
  async function doc(v, opt) {
    opt = opt || {};
    const d = opt.canvas && window.QPCDoc ? new QPCDoc({ format: 'a4' }) : new (window.jspdf.jsPDF)({ unit: 'mm', format: 'a4' });
    const c = co(v.companyId) || {}, cl = v.client || {}, t = calc(v), cur = c.currency || S().settings.currency || 'AED';
    const logo = await imgData(X.logoOf(c));
    if (opt.canvas) { const c3 = co(v.companyId) || {}; await Promise.all([logo, window.QPSTAMP ? QPSTAMP.src(v, c3) : '', c3.sigImg].map(dimsOf)); }
    const L = 8, R = 202, W = R - L, BLK = [0, 0, 0];
    const box = (x, y, w, h) => { d.setDrawColor(0); d.setLineWidth(0.25); d.rect(x, y, w, h); };
    const txt = (s, x, y, o = {}) => { d.setFont('helvetica', o.b ? 'bold' : 'normal'); d.setFontSize(o.s || 8.5); d.setTextColor(...(o.c || BLK)); d.text(s, x, y, o.a ? { align: o.a } : undefined); };
    const tim = (s, x, y, o = {}) => { d.setFont('times', o.b ? 'bold' : 'normal'); d.setFontSize(o.s || 8.5); d.setTextColor(...(o.c || BLK)); d.text(s, x, y, o.a ? { align: o.a } : undefined); };
    const items = (v.items || []).filter(i => i && (i.type === 'head' || i.desc || num(i.qty) || num(i.rate)));
    const taxable = num(v.taxPct) > 0, taxLbl = v.taxLabel || c.taxLabel || 'VAT';
    // column layout of the item table
    const COL = [{ k: 'Item', w: 22 }, { k: 'Description', w: 85 }, { k: 'Quantity', w: 23 }, { k: 'Rate', w: 35 }, { k: 'Amount', w: 29 }];
    let cx = L; COL.forEach(col => { col.x = cx; cx += col.w; });
    // rows: wrap description
    d.setFont('times', 'normal'); d.setFontSize(8.5);
    let rows0 = 0; const rows = items.map((i, n) => {
      if (i.type === 'head') return { head: true, lines: d.splitTextToSize(clean(i.desc).toUpperCase(), COL[1].w - 3), h: 0 };
      const desc = d.splitTextToSize(clean(i.desc).toUpperCase(), COL[1].w - 3), spec = i.spec ? d.splitTextToSize(clean(i.spec), COL[1].w - 3) : [];
      return { i, code: clean(i.code || i.item || String(rows0++ + 1)), desc, spec, h: 0 };
    });
    rows.forEach(r => { r.h = Math.max(1, (r.desc ? r.desc.length : r.lines.length) + (r.spec ? r.spec.length : 0)) * 3.6 + 2.4; });
    const TOP_FIRST = 128, TOP_NEXT = 52, BOT = 238 - (num(calc(v).disc) > 0 ? 18 : 0);
    // split rows into pages
    const pages = [[]]; let y = TOP_FIRST + 8;
    rows.forEach(r => { if (y + r.h > BOT && pages[pages.length - 1].length) { pages.push([]); y = TOP_NEXT + 8; } pages[pages.length - 1].push(r); y += r.h; });
    const header = (first) => {
      // logo
      if (logo) { try { const p = d.getImageProperties(logo), s = Math.min(70 / p.width, 26 / p.height); d.addImage(logo, 'PNG', 12, 9, p.width * s, p.height * s, undefined, 'FAST'); } catch (e) { } }
      // company name box
      box(100, 5, 99, 13); tim(clean(c.name).toUpperCase(), 149.5, 13, { b: true, s: 9.5, a: 'center' });
      d.setFont('helvetica', 'bold'); d.setFontSize(20); d.text('TAX INVOICE', 102, 31.5);
      // date / invoice no
      box(150, 24, 22, 6); box(172, 24, 30, 6); box(150, 30, 22, 9); box(172, 30, 30, 9);
      txt('Date', 161, 28.3, { s: 8, a: 'center' }); txt('Invoice #', 187, 28.3, { s: 8, a: 'center' });
      tim(dmy(v.date), 161, 35.6, { s: 8.5, a: 'center' });
      let ns = 8.5; d.setFont('times', 'normal'); while (ns > 6 && (d.setFontSize(ns), d.getTextWidth(clean(v.no))) > 28) ns -= 0.3; tim(clean(v.no), 187, 35.6, { s: ns, a: 'center' });
      if (!first) return;
      // company address
      box(8, 37, 89, 14);
      const ad = d.splitTextToSize(clean(String(c.address || '').replace(/\n/g, ', ')).toUpperCase(), 84).slice(0, 3);
      tim(ad, 52.5, 42 - (ad.length > 2 ? 1.5 : 0), { s: 8.5, a: 'center' });
      if (c.ntn) tim((c.taxIdLabel || 'TRN') + '#' + clean(c.ntn), 108, 44, { b: true, s: 8.5 });
      // bill to
      box(8, 51, 89, 6); txt('Bill To', 12, 55.2, { s: 8.5 });
      box(8, 57, 89, 30);
      const bl = [clean(cl.name).toUpperCase()].concat(String(cl.address || '').split('\n').map(s => clean(s).toUpperCase()).filter(Boolean));
      if (cl.trn) bl.splice(Math.min(2, bl.length), 0, (cl.trnLabel || 'TRN') + ' # ' + clean(cl.trn));
      if (cl.phone && bl.length < 6) bl.push('TEL: ' + clean(cl.phone));
      let by = 61; bl.forEach(l => d.splitTextToSize(l, 85).forEach(s => { if (by < 86) { tim(s, 10, by, { s: 8.5 }); by += 3.6; } }));
      // P.O. / terms / project
      const px = 101, pw = [32, 34, 34];
      let xx = px; ['P.O. No.', 'Terms', 'Project'].forEach((h, i) => { box(xx, 94, pw[i], 6.5); txt(h, xx + pw[i] / 2, 98.4, { s: 8, a: 'center' }); box(xx, 100.5, pw[i], 12); xx += pw[i]; });
      const pv = [clean(v.po || ''), clean(termsOf(v)), clean(v.project || v.subject || '')];
      xx = px; pv.forEach((s, i) => { const L2 = d.splitTextToSize(s, pw[i] - 3).slice(0, 2); tim(L2, xx + pw[i] / 2, 105.5, { s: 8, a: 'center' }); xx += pw[i]; });
    };
    const tableFrame = (top) => {
      // header row
      COL.forEach(col => { box(col.x, top, col.w, 7); txt(col.k, col.x + col.w / 2, top + 4.8, { s: 8, a: 'center' }); });
      // body columns down to the bottom
      COL.forEach(col => box(col.x, top + 7, col.w, BOT - top - 7));
    };
    pages.forEach((P, pi) => {
      if (pi) d.addPage();
      const first = pi === 0, top = first ? TOP_FIRST - 7 + 0 : TOP_NEXT;
      header(first);
      tableFrame(top);
      let ry = top + 11;
      P.forEach(r => {
        if (r.head) { tim(r.lines, COL[1].x + 1.5, ry, { b: true, s: 8.5 }); ry += r.h; return; }
        const i = r.i, amt = num(i.qty) * num(i.rate);
        tim(r.code, COL[0].x + 1.5, ry, { s: 8.5 });
        tim(r.desc, COL[1].x + 1.5, ry, { s: 8.5 });
        if (r.spec.length) tim(r.spec, COL[1].x + 1.5, ry + r.desc.length * 3.6, { s: 7.5, c: [70, 70, 70] });
        tim(String(+num(i.qty).toFixed(3)), COL[2].x + COL[2].w - 1.5, ry, { s: 8.5, a: 'right' });
        tim(f2(i.rate), COL[3].x + COL[3].w - 1.5, ry, { s: 8.5, a: 'right' });
        tim(f2(amt) + (taxable ? 'T' : ''), COL[4].x + COL[4].w - 1.5, ry, { s: 8.5, a: 'right' });
        ry += r.h;
      });
      if (pi < pages.length - 1) { txt('Continued on next page…', R, BOT + 5, { s: 7.5, a: 'right', c: [90, 90, 90] }); txt('Page ' + (pi + 1) + ' of ' + pages.length, L, 292, { s: 7, c: [120, 120, 120] }); }
    });
    // totals block on the last page
    let ty = BOT;
    const tx = COL[3].x, tw = COL[3].w, vx = COL[4].x, vw = COL[4].w;
    const trow = (label, value, big) => { const h = big ? 12 : 9; box(tx, ty, tw, h); box(vx, ty, vw, h); txt(label, tx + 3, ty + (big ? 8.2 : 6.2), { b: true, s: big ? 13 : 10.5 }); tim(value, vx + vw - 1.5, ty + (big ? 7.6 : 5.9), { s: 8.5, a: 'right' }); ty += h; return h; };
    if (num(t.disc) > 0) { trow('Subtotal', cur + ' ' + f2(t.sub)); trow('Discount', '- ' + cur + ' ' + f2(t.disc)); }
    if (taxable) trow(taxLbl + ' (' + (+num(v.taxPct).toFixed(2)) + '%)', cur + ' ' + f2(t.tax));
    // note + total
    const noteH = 12; box(L, ty, tx - L, noteH);
    tim(d.splitTextToSize(clean(v.taxNote !== undefined ? v.taxNote : DEF_NOTE), tx - L - 4).slice(0, 3), L + 1.5, ty + 3.8, { s: 7.8 });
    trow('Total', cur + ' ' + f2(t.grand), true);
    if (num(v.paidShown) > 0) { }
    // signatures
    const sy = Math.min(Math.max(ty + 24, 278), 290);
    const c2 = co(v.companyId) || {};
    const stp = window.QPSTAMP ? QPSTAMP.src(v, c2) : '';
    if (v.showSign && c2.sigImg) { try { const p = d.getImageProperties(c2.sigImg), s = Math.min(40 / p.width, 14 / p.height); d.addImage(c2.sigImg, 'PNG', R - 42, sy - 17, p.width * s, p.height * s, undefined, 'FAST'); } catch (e) { } }
    if (stp) QPSTAMP.pdf(d, stp, R - 62, sy - 10, 22);
    txt('CUSTOMER SIGNATURE', 12, sy, { s: 7.5 }); txt('MANAGER', R - 8, sy, { s: 7.5, a: 'right' });
    if (pages.length > 1) txt('Page ' + pages.length + ' of ' + pages.length, L, 292, { s: 7, c: [120, 120, 120] });
    if (d.setProperties) d.setProperties({ title: fileName(v) });
    return d;
  }
  async function pdf(id) { const v = typeof id === 'object' ? id : invOf(id); if (!v) return; toast('Building tax invoice…'); try { X.upsertClient && X.upsertClient(v.client); } catch (e) { } const d = await doc(v); d.save(fileName(v) + '.pdf'); }
  async function blob(v) { return (await doc(v)).output('blob'); }

  /* ---------- editor card (inside the invoice editor) ---------- */
  function card(v) {
    const c = co(v.companyId) || {}, lay = v.layout || defLayout(c);
    return `<div class="card"><h3>🧾 Invoice layout</h3><div class="grid g3">
      <label class="f">Layout<select class="i" data-v="layout"><option value="tax" ${lay === 'tax' ? 'selected' : ''}>Tax invoice (UAE format)</option><option value="standard" ${lay === 'standard' ? 'selected' : ''}>Standard invoice</option></select></label>
      <label class="f">Terms<input class="i" data-v="terms" value="${esc(v.terms || '')}" placeholder="${esc(termsOf(Object.assign({}, v, { terms: '' })) || 'e.g. Net 30')}"></label>
      <label class="f">Project<input class="i" data-v="project" value="${esc(v.project || '')}" placeholder="optional"></label>
      <label class="f" style="grid-column:span 3">Note under the items<input class="i" data-v="taxNote" value="${esc(v.taxNote !== undefined ? v.taxNote : DEF_NOTE)}"></label>
      <label class="f" style="grid-column:span 3;flex-direction:row;align-items:center;gap:8px"><input type="checkbox" data-v="showSign" ${v.showSign ? 'checked' : ''} style="width:auto"> Show the manager signature from ✍️ Signatures &amp; stamps</label></div>
      ${window.QPSTAMP ? QPSTAMP.toggle(v, c, `[(QPX.S.invoices||[]).find(x=>x.id==='${v.id}'), null]`) : ''}
      <p class="hint">Tax invoice uses the layout of your Al Arfa tax invoice: company TRN, Bill To with the client's TRN, P.O. No. / Terms / Project, item table, ${esc(c.taxLabel || 'VAT')} and total. ${!c.ntn ? '<b>Add the company TRN in Companies so it prints on the invoice.</b>' : ''}</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn pri" onclick="TINV.pdf('${v.id}')">📄 Tax invoice PDF</button></div></div>`;
  }

  /* ---------- new tax invoice for a client ---------- */
  function newFor(clientId) {
    const cl = (S().clients || []).find(c => c.id === clientId);
    const C = S().companies || [];
    const last = (S().invoices || []).filter(v => v.client && (v.client.clientId === clientId || (cl && v.client.name === cl.name))).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))[0];
    const go = (cid) => {
      X.closeModal();
      const n0 = (S().invoices || []).length; INV.create(cid);
      const v = S().invoices[S().invoices.length - 1]; if (!v || S().invoices.length === n0) return;
      v.layout = 'tax';
      if (cl) { v.client = Object.assign({}, v.client, X.clientDoc(cl)); const td = X.termsDays ? X.termsDays(cl.terms) : null; if (td !== null && td !== undefined) v.dueDays = td; }
      v.updatedAt = Date.now(); X.save(true); X.go('invedit', v.id);
    };
    const tax = C.filter(c => defLayout(c) === 'tax');
    if (last && C.find(c => c.id === last.companyId)) return go(last.companyId);
    if (C.length === 1) return go(C[0].id);
    X.openModal(`<h2>Tax invoice from which company?</h2><p class="s">${cl ? 'For <b>' + esc(cl.name) + '</b>. ' : ''}The invoice uses this company's TRN, logo and numbering.</p>
      <div class="choose">${(tax.length ? tax.concat(C.filter(c => !tax.includes(c))) : C).map(c => `<div class="opt" onclick="TINV._go('${c.id}')"><img src="${X.logoOf(c)}"><b style="color:${c.color}">${esc(c.name)}</b></div>`).join('')}</div>
      <div style="text-align:right;margin-top:16px"><button class="btn ghost" onclick="QP.closeModal()">Cancel</button></div>`);
    TINV._go = go;
  }

  /* ---------- client page: tax invoices of this client ---------- */
  const key = (s) => String(s || '').trim().toLowerCase();
  const ofClient = (c) => (S().invoices || []).filter(v => v.client && (v.client.clientId === c.id || (!v.client.clientId && key(v.client.name) === key(c.name))));
  new MutationObserver(() => {
    if (X.view !== 'cledit') return;
    const nm = ($('[data-c="name"]') || {}).value, c = (S().clients || []).find(x => key(x.name) === key(nm)); if (!c) return;
    const bar = $('#main .top .clsend'); if (bar && !bar.querySelector('.tiHook')) { const b = document.createElement('button'); b.className = 'btn tiHook'; b.innerHTML = '🧾 Tax invoice'; b.onclick = () => newFor(c.id); bar.appendChild(b); }
    const pane = $('[data-pane="docs"]'); if (pane && !pane.querySelector('.tiDocs')) {
      const L = ofClient(c).sort((a, b) => String(b.date).localeCompare(String(a.date)));
      const div = document.createElement('div'); div.className = 'tiDocs';
      const cur = (v) => (co(v.companyId) || {}).currency || '';
      div.innerHTML = `<h4>🧾 Tax invoices (${L.length})</h4>${L.length ? `<table class="list" style="margin-bottom:6px"><thead><tr><th>Invoice #</th><th>Date</th><th>Project / subject</th><th style="text-align:right">Total</th><th>Layout</th><th></th></tr></thead><tbody>${L.map(v => `<tr><td><a href="#" onclick="INV.edit('${v.id}');return false" style="font-weight:700;color:var(--ink)">${esc(v.no)}</a></td><td>${fdate(v.date)}</td><td>${esc(v.project || v.subject || '')}</td><td style="text-align:right;font-weight:700">${esc(cur(v))} ${f2(calc(v).grand)}</td><td>${isTax(v) ? 'Tax invoice' : 'Standard'}</td><td style="white-space:nowrap"><button class="btn sm" onclick="TINV.pdf('${v.id}')">📄 Tax invoice PDF</button></td></tr>`).join('')}</tbody></table>` : '<p class="muted" style="margin:4px 0 8px">No invoices for this client yet.</p>'}
        <button class="btn sm" onclick="TINV.new('${c.id}')">🧾 New tax invoice</button>`;
      const anchor = pane.querySelector('.doDocs') || pane.querySelector('.siDocs') || pane.querySelector('.clsend'); if (anchor) pane.insertBefore(div, anchor); else pane.appendChild(div);
    }
  }).observe($('#main'), { childList: true, subtree: true });
  new MutationObserver(() => {
    const m = $('#clMenu'); if (!m || m.querySelector('.tiM')) return;
    const id = (m.innerHTML.match(/CL\.edit\('([^']+)'\)/) || [])[1]; if (!id) return;
    const a = document.createElement('a'); a.className = 'tiM'; a.textContent = '🧾 Tax invoice'; a.onclick = () => { m.remove(); newFor(id); };
    const ins = m.querySelector('.doM'); if (ins) ins.after(a); else m.appendChild(a);
  }).observe(document.body, { childList: true });

  /* ---------- live preview in the invoice editor ---------- */
  let pvSeq = 0, pvT = 0;
  async function drawPv() {
    const box = $('#ivpv'), v = window.__INVCUR; if (!box || X.view !== 'invedit' || !v || !isTax(v) || !window.QPCDoc) return;
    const my = ++pvSeq;
    try {
      const d = await doc(v, { canvas: true }), w = Math.max(300, box.clientWidth - 24), cv = await d.render(Math.max(2.5, w * 2 / 210));
      if (my !== pvSeq || X.view !== 'invedit') return;
      const wrap = document.createElement('div'); wrap.className = 'tivpv';
      wrap.innerHTML = `<div class="tivpv-h"><b>🧾 Tax invoice preview</b><span>${cv.length} page${cv.length > 1 ? 's' : ''}</span><button class="btn sm pri" onclick="TINV.pdf(window.__INVCUR)">📄 PDF</button></div>`;
      cv.forEach(c => { c.style.width = '100%'; c.style.height = 'auto'; c.style.display = 'block'; c.style.margin = '0 0 12px'; c.style.boxShadow = '0 2px 10px rgba(0,0,0,.12)'; c.style.background = '#fff'; wrap.appendChild(c); });
      box.replaceChildren(wrap);
    } catch (e) { console.error(e); }
  }
  const queuePv = () => { clearTimeout(pvT); pvT = setTimeout(drawPv, 350); };
  const pvCss = document.createElement('style');
  pvCss.textContent = `.tivpv{padding:4px}.tivpv-h{display:flex;align-items:center;gap:10px;margin:0 0 10px}.tivpv-h b{flex:1}.tivpv-h span{color:var(--mut,#6b7378);font-size:12px}`;
  document.head.appendChild(pvCss);
  new MutationObserver(() => {
    if (X.view !== 'invedit') return; const box = $('#ivpv'); if (!box) return;
    const v = window.__INVCUR; if (!v || !isTax(v)) return;
    if (box.firstElementChild && box.firstElementChild.classList.contains('tivpv') && !box._tivDirty) return;
    box._tivDirty = false; queuePv();
  }).observe(document.body, { childList: true, subtree: true });
  // typing in the editor changes the invoice: draw again
  document.addEventListener('input', (e) => { if (X.view === 'invedit' && e.target.closest && e.target.closest('#main .form')) { const b = $('#ivpv'); if (b) b._tivDirty = true; queuePv(); } }, true);
  document.addEventListener('change', (e) => { if (X.view === 'invedit' && e.target.closest && e.target.closest('#main .form')) { const b = $('#ivpv'); if (b) b._tivDirty = true; queuePv(); } }, true);

  /* ---------- list in the left menu: Sales & Clients → Tax Invoices ---------- */
  const TF = { q: '', st: '', co: '' };
  const stOf = (v) => { try { return INV._info(v).st; } catch (e) { return ''; } };
  const STL = { paid: 'Paid', partial: 'Partially paid', overdue: 'Overdue', unpaid: 'Unpaid', draft: 'Draft', cancelled: 'Cancelled' };
  function vList() {
    const all = (S().invoices || []).filter(v => isTax(v));
    X.$('#main').innerHTML = `<div class="top"><h1>🧾 Tax Invoices</h1><button class="btn" onclick="QP.go('invoices')">All invoices</button><button class="btn pri" onclick="TINV.pickClient()">➕ New tax invoice</button></div>
    <div class="wrap"><div class="stats" id="tiSt"></div>
      <div class="filters" style="display:flex;gap:10px;margin:14px 0;flex-wrap:wrap"><input class="i" id="tiQ" placeholder="🔍 Search invoice #, client, project, PO…" style="flex:1;min-width:220px" value="${esc(TF.q)}">
        <select class="i" id="tiC" style="width:auto"><option value="">All companies</option>${S().companies.map(c => `<option value="${c.id}"${TF.co === c.id ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}</select>
        <select class="i" id="tiS" style="width:auto"><option value="">All statuses</option>${['Unpaid', 'Partial', 'Overdue', 'Paid', 'Draft', 'Cancelled'].map(s => `<option value="${s.toLowerCase()}"${TF.st === s.toLowerCase() ? ' selected' : ''}>${s}</option>`).join('')}</select></div>
      <div id="tiL"></div>
      <p class="hint">Tax invoices are your invoices in the UAE tax invoice layout (company TRN, Bill To with the client's TRN, P.O. No. / Terms / Project, VAT and total). They count in the customer statement and accounts like every invoice. To turn a standard invoice into a tax invoice, open it and set <b>Invoice layout</b> to Tax invoice.</p></div>`;
    const draw = () => {
      TF.q = X.$('#tiQ').value; TF.co = X.$('#tiC').value; TF.st = X.$('#tiS').value; const q = key(TF.q);
      const L = all.filter(v => (!TF.co || v.companyId === TF.co) && (!TF.st || String(stOf(v)).toLowerCase() === TF.st) && (!q || key([v.no, v.client && v.client.name, v.project, v.subject, v.po, v.ref].join(' ')).includes(q)))
        .sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(b.no).localeCompare(String(a.no)));
      const sum = (arr, f) => arr.reduce((t, v) => { try { return t + f(INV._info(v)); } catch (e) { return t; } }, 0);
      const curs = [...new Set(L.map(v => (co(v.companyId) || {}).currency || ''))], cur = curs.length === 1 ? curs[0] + ' ' : '';
      X.$('#tiSt').innerHTML = `<div class="stat"><span>Tax invoices</span><b>${L.length}</b></div><div class="stat"><span>Total (incl. VAT)</span><b>${esc(cur)}${f2(sum(L, i => i.t.grand))}</b></div><div class="stat"><span>VAT</span><b>${esc(cur)}${f2(sum(L, i => i.t.tax))}</b></div><div class="stat"><span>Balance due</span><b style="color:#b3261e">${esc(cur)}${f2(sum(L, i => Math.max(0, i.bal)))}</b></div>`;
      X.$('#tiL').innerHTML = L.length ? `<table class="list"><thead><tr><th>Invoice #</th><th>Date</th><th>Client</th><th>Project / PO</th><th>Company</th><th style="text-align:right">VAT</th><th style="text-align:right">Total</th><th>Status</th><th></th></tr></thead><tbody>${L.map(v => { const c = co(v.companyId) || {}, t = calc(v), st = stOf(v); return `<tr>
        <td><a href="#" onclick="INV.edit('${v.id}');return false" style="font-weight:700;color:var(--ink)">${esc(v.no)}</a></td><td>${fdate(v.date)}</td>
        <td>${esc((v.client && v.client.name) || '—')}${v.client && v.client.trn ? `<br><small class="muted">TRN ${esc(v.client.trn)}</small>` : ''}</td><td>${esc([v.project || v.subject, v.po && 'PO ' + v.po].filter(Boolean).join(' · '))}</td>
        <td><span style="color:${esc(c.color || '#333')};font-weight:600">${esc(c.name || '')}</span></td><td style="text-align:right">${f2(t.tax)}</td><td style="text-align:right;font-weight:700">${esc(c.currency || '')} ${f2(t.grand)}</td>
        <td><span class="pill ${esc(st)}">${esc(STL[String(st).toLowerCase()] || st || '')}</span></td>
        <td style="white-space:nowrap"><button class="btn sm" onclick="TINV.pdf('${v.id}')">📄 PDF</button> <button class="btn sm" onclick="INV.out('send','${v.id}')">📤 Send</button></td></tr>`; }).join('')}</tbody></table>`
        : `<div class="card empty"><div style="font-size:42px">🧾</div><p>No tax invoices yet. Create one for a client, or open any invoice and set its layout to Tax invoice.</p><button class="btn pri" onclick="TINV.pickClient()">➕ New tax invoice</button></div>`;
    };
    X.$('#tiQ').oninput = draw; X.$('#tiC').onchange = draw; X.$('#tiS').onchange = draw; draw();
  }
  function pickClient() {
    const L = (S().clients || []).slice().sort((a, b) => String(a.name).localeCompare(String(b.name)));
    X.openModal(`<h2>🧾 New tax invoice</h2><p class="s">Choose the client.</p><input class="i" id="tiPq" placeholder="Search clients…" style="margin-bottom:10px">
      <div id="tiPl" style="max-height:50vh;overflow:auto;display:flex;flex-direction:column;gap:6px">${L.map(c => `<a class="btn" data-s="${esc(key([c.name, c.phone, c.location].join(' ')))}" onclick="TINV.new('${c.id}')" style="justify-content:flex-start"><b>${esc(c.name)}</b>${c.trn ? `<small class="muted" style="margin-left:auto">TRN ${esc(c.trn)}</small>` : ''}</a>`).join('') || '<p class="muted">No clients yet.</p>'}</div>
      <div style="display:flex;justify-content:space-between;margin-top:14px"><button class="btn" onclick="QP.closeModal();INV.new()">Without a client</button><button class="btn ghost" onclick="QP.closeModal()">Cancel</button></div>`);
    const q = X.$('#tiPq'); setTimeout(() => q.focus(), 50); q.oninput = () => { const v = key(q.value); X.$$('#tiPl a').forEach(a => a.style.display = !v || a.dataset.s.includes(v) ? '' : 'none'); };
  }
  X.VIEWS.tinvs = vList;
  const after = X.$('#nav a[data-v="dos"]') || X.$('#nav a[data-v="certs"]') || X.$('#nav a[data-v="clients"]');
  if (after && !X.$('#nav a[data-v="tinvs"]')) after.insertAdjacentHTML('afterend', '<a data-v="tinvs">🧾 <span>Tax Invoices</span></a>');

  window.TINV = { pickClient, isTax, doc, pdf, blob, card, new: newFor, edit: (id) => INV.edit(id), fileName, defLayout, _go: null, _cur: () => (X.view === 'invedit' ? window.__INVCUR || null : null) };
})();
