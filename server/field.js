/* ================= Field mode – the office report editors and PDFs, opened from the team app on a phone =================
   /?field=1&act=new&t=sir&client=ID      → new report for a client
   /?field=1&act=edit&t=sir&id=ID         → open a report
   /?field=1&act=pdf&t=sir&id=ID&via=wa   → build the PDF and send it (share sheet: WhatsApp, Email…) or download it
   &back=<team app hash> returns to the right screen in the team app. */
(function () {
  'use strict';
  const q = new URLSearchParams(location.search); if (!q.get('field')) return;
  const X = window.QPX; if (!X) return;
  const { esc, $, toast } = X;
  const act = q.get('act') || 'edit', t = q.get('t') || '', id = q.get('id') || '', clientId = q.get('client') || '', via = q.get('via') || '', back = q.get('back') || '#/reports';
  const S = () => X.S;
  const T = {
    insp: { m: 'INSP', l: 'Monthly inspection report', list: () => (S().insp || {}).reports || [], no: (r) => r.no, cl: (r) => r.client || {}, view: 'inspedit' },
    sir: { m: 'SIR', l: 'Site inspection report', list: () => (S().sir || {}).docs || [], no: (r) => r.no, cl: (r) => ({ clientId: r.clientId, name: r.clientName, phone: r.phone, contact: r.contact }), view: 'siredit' },
    psr: { m: 'PSR', l: 'Service report', list: () => (S().psr || {}).reports || [], no: (r) => r.serial, cl: (r) => r.client || {}, view: 'psredit' },
    wtc: { m: 'WTC', l: 'Water tank cleaning report', list: () => (S().wtc || {}).docs || [], no: (r) => r.ref, cl: (r) => ({ clientId: r.clientId, name: r.clientName, phone: r.phone, contact: r.contact }), view: 'wtcedit' },
    acr: { m: 'ACR', l: 'After completion report', list: () => (S().acr || {}).docs || [], no: (r) => r.no, cl: (r) => ({ clientId: r.clientId, name: r.clientName, phone: r.phone, contact: r.contact }), view: 'acredit' },
    dsr: { m: 'DSR', l: 'Disinfection report', list: () => (S().dsr || {}).docs || [], no: (r) => r.no, cl: (r) => ({ clientId: r.clientId, name: r.clientName, phone: r.phone, contact: r.contact }), view: 'dsredit' },
    do: { m: 'DO', l: 'Delivery order', list: () => (S().dos || {}).docs || [], no: (r) => r.no, cl: (r) => ({ clientId: r.clientId, name: r.clientName, phone: r.phone, contact: r.contact }), view: 'doedit' },
    cert: { m: 'CERT', l: 'Completion certificate', list: () => S().certs || [], no: (r) => r.no, cl: (r) => r.client || {}, view: 'certedit' },
    inv: { m: 'TINV', l: 'Tax invoice', list: () => S().invoices || [], no: (r) => r.no, cl: (r) => r.client || {}, view: 'invedit' }
  };
  const K = T[t];
  document.documentElement.classList.add('field');
  const st = document.createElement('style');
  st.textContent = `html.field .app>aside{display:none!important}html.field main{width:100%}html.field #bpChip{display:none}
html.field body{padding-top:52px;box-sizing:border-box}html.field .app{height:calc(100vh - 52px)}html.field .fbar{position:fixed;left:0;right:0;top:0;height:52px;box-sizing:border-box;z-index:50;display:flex;align-items:center;gap:10px;padding:10px 14px;background:#0b3d22;color:#fff;font:600 15px/1.2 system-ui,'Segoe UI',sans-serif}
html.field .fbar a{color:#fff;text-decoration:none;background:rgba(255,255,255,.14);border-radius:10px;padding:8px 12px;font-weight:700;white-space:nowrap}html.field .fbar span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
@media(max-width:760px){html.field .ps-lay,html.field .ip-ed,html.field [class$="-lay"],html.field [class$="-ed"]{grid-template-columns:minmax(0,1fr)!important}html.field .ip-ed>*,html.field .ps-lay>*,html.field .ps-card{min-width:0}html.field .ps-card{overflow-x:auto}html.field .card .h{flex-wrap:wrap}html.field .grid{grid-template-columns:minmax(0,1fr)!important}html.field .grid>*{min-width:0;grid-column:1/-1!important}html.field input,html.field select,html.field textarea{max-width:100%;min-width:0}html.field .top{padding:10px 12px;gap:6px}html.field .top h1{font-size:17px;width:100%}html.field .top .btn{padding:8px 10px;font-size:13px}html.field .wrap{padding:10px}html.field .grid.g3,html.field .grid.g2{grid-template-columns:1fr!important}html.field .ps-card{padding:12px}
 html.field .si-row{grid-template-columns:1fr!important}html.field .si-slot{width:100%!important;height:180px!important}html.field .ds-ph{grid-template-columns:1fr 1fr!important}html.field .do-it th:nth-child(6),html.field .do-it td:nth-child(6){display:none}html.field .modal{width:96vw!important;max-width:96vw!important}}
.fsend{max-width:560px;margin:18px auto;padding:0 14px;font-family:system-ui,'Segoe UI',sans-serif}.fsend .card{background:#fff;border:1px solid #e2e7e4;border-radius:14px;padding:16px;margin-bottom:12px}
.fsend h2{margin:0 0 4px;font-size:19px}.fsend .muted{color:#6b7378;font-size:13px}.fsend .file{display:flex;gap:12px;align-items:center;background:#f4f7f5;border-radius:12px;padding:12px;margin:12px 0}.fsend .file b{display:block;font-size:14px;word-break:break-word}
.fsend .file i{font-style:normal;font-size:30px}.fsend textarea{width:100%;box-sizing:border-box;border:1px solid #d9ddda;border-radius:10px;padding:10px;font:14px/1.45 system-ui,sans-serif;min-height:150px}
.fsend .b{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;box-sizing:border-box;border:0;border-radius:12px;padding:14px;font:700 15px system-ui,sans-serif;margin-top:10px;cursor:pointer;text-decoration:none}
.fsend .wa{background:#25d366;color:#fff}.fsend .em{background:#0b3d22;color:#fff}.fsend .sh{background:#006938;color:#fff}.fsend .dl{background:#fff;color:#0b3d22;border:1.5px solid #0b3d22}.fsend .on{box-shadow:0 0 0 4px rgba(0,105,56,.25)}
.fload{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;min-height:60vh;font:600 15px system-ui,sans-serif;color:#0b3d22}.fload i{width:38px;height:38px;border:4px solid #cfe3d7;border-top-color:#006938;border-radius:50%;animation:fsp 1s linear infinite}@keyframes fsp{to{transform:rotate(360deg)}}`;
  document.head.appendChild(st);
  const teamUrl = '/team/' + (back.startsWith('#') ? back : '#' + back);
  const bar = document.createElement('div'); bar.className = 'fbar';
  bar.innerHTML = `<a href="${esc(teamUrl)}">‹ Team app</a><span>${esc(K ? K.l : 'Reports')}</span>${K && act !== 'pdf' ? '<a href="#" id="fSendTop" style="background:#25d366">📤 Send</a>' : ''}`;
  document.body.prepend(bar);
  const sendTop = bar.querySelector('#fSendTop');
  if (sendTop) sendTop.onclick = (e) => {
    e.preventDefault();
    const M = window[K.m], cur = M && (typeof M._cur === 'function' ? M._cur() : M._cur), r = cur && cur.id && K.list().find(x => x.id === cur.id);
    if (!r) { toast('Save the report first, then send it'); return; }
    try { const sv = document.querySelector('#main .top .btn.go, #main .top button[onclick*="save"]'); if (sv && /save/i.test(sv.textContent)) sv.click(); } catch (er) { }
    const go = () => { location.href = location.pathname + '?field=1&act=pdf&t=' + t + '&id=' + encodeURIComponent(r.id) + '&back=' + encodeURIComponent(back); };
    setTimeout(async () => { try { if (window.BPSYNC && BPSYNC.push) await BPSYNC.push(); } catch (er) { } go(); }, 1200);
  };
  const host = document.createElement('div'); const ov = document.createElement('div'); ov.id = 'fOv'; ov.style.cssText = 'position:fixed;left:0;right:0;top:52px;bottom:0;z-index:40;background:#f3f5f4;overflow:auto;display:none';
  document.body.appendChild(ov);
  const OV = (html) => { ov.style.display = 'block'; ov.innerHTML = html; };
  const loading = (txt) => OV(`<div class="fload"><i></i>${esc(txt)}</div>`);
  loading('Loading your company data…');
  const doneLoading = () => { if (act !== 'pdf') { ov.style.display = 'none'; ov.innerHTML = ''; } };

  /* wait until the server data is in */
  function ready() {
    return new Promise((res) => {
      let n = 0; const tm = setInterval(() => {
        const s = window.BPSYNC && BPSYNC.st;
        if ((s && s.on && s.rev > 0 && (s.status === 'synced' || s.status === 'pending')) || ++n > 120) { clearInterval(tm); setTimeout(res, 300); }
      }, 250);
    });
  }
  /* catch the PDF the report builds instead of downloading it */
  let cap = null;
  const AP = HTMLAnchorElement.prototype, c0 = AP.click, d0 = EventTarget.prototype.dispatchEvent;
  // remember the file behind each temporary blob address, so a revoked address can still be read
  const BL = new Map(), oc = URL.createObjectURL;
  URL.createObjectURL = function (b) { const u = oc.apply(URL, arguments); try { if (b instanceof Blob) { BL.set(u, b); if (BL.size > 30) BL.delete(BL.keys().next().value); } } catch (e) { } return u; };
  const grab = (a) => { if (!cap) return false; const href = a.href || '', name = a.getAttribute('download'); if (name === null || !/^blob:/i.test(href) || !/\.pdf$/i.test(name)) return false; const k = cap; cap = null;
    const b0 = BL.get(href); if (b0) { setTimeout(() => k({ blob: b0, name }), 0); return true; }
    fetch(href).then(r => r.blob()).then(b => k({ blob: b, name })).catch(() => k({ blob: new Blob([]), name })); return true; };
  AP.click = function () { if (grab(this)) return; return c0.apply(this, arguments); };
  // jsPDF's own save (some reports call it directly)
  try { const J = window.jspdf.jsPDF.API, js0 = J.save; J.save = function (name) { if (cap) { const k = cap; cap = null; const nm = name || 'document.pdf'; const b = this.output('blob'); setTimeout(() => k({ blob: b, name: /\.pdf$/i.test(nm) ? nm : nm + '.pdf' }), 0); return this; } return js0.apply(this, arguments); }; } catch (e) { }
  EventTarget.prototype.dispatchEvent = function (ev) { if (this instanceof HTMLAnchorElement && ev && ev.type === 'click' && grab(this)) return true; return d0.apply(this, arguments); };
  function buildPdf(r) {
    return new Promise((res, rej) => {
      const M = window[K.m]; if (!M || !M.pdf) return rej(new Error('This report type cannot make a PDF here'));
      const tm = setTimeout(() => { cap = null; rej(new Error('The PDF took too long')); }, 90000);
      cap = (x) => { clearTimeout(tm); res(x); };
      try { const p = M.pdf(r.id); if (p && p.catch) p.catch(e => { clearTimeout(tm); cap = null; rej(e); }); } catch (e) { clearTimeout(tm); cap = null; rej(e); }
    });
  }
  const phoneOf = (r) => { const c = K.cl(r) || {}, cr = (S().clients || []).find(x => x.id === c.clientId || (c.name && String(x.name).toLowerCase() === String(c.name).toLowerCase())) || {}; return { phone: c.phone || cr.phone || cr.mainPhone || '', email: c.email || cr.email || '', contact: c.contact || cr.contact || cr.primaryContact || '', name: c.name || cr.name || '' }; };
  const wa = (p) => X.waNumber ? X.waNumber(p) : String(p || '').replace(/\D/g, '');
  async function sendScreen(r) {
    loading('Making the PDF…');
    let f; try { f = await buildPdf(r); } catch (e) { OV(`<div class="fsend"><div class="card"><h2>Could not make the PDF</h2><p class="muted">${esc(e.message || e)}</p><a class="b dl" href="${esc(teamUrl)}">‹ Back to the team app</a></div></div>`); return; }
    const c = X.co(r.companyId) || S().companies[0] || {}, who = phoneOf(r), no = K.no(r) || '';
    const msg = `Dear ${who.contact || 'Sir/Madam'},\n\nPlease find attached the ${K.l} ${no}${who.name ? ' for ' + who.name : ''}.\n\nRegards,\n${(window.BPSYNC && BPSYNC.st.user && BPSYNC.st.user.name) || ''}\n${c.name || ''}${c.phone ? '\n' + c.phone : ''}`.replace(/\n\n\n/g, '\n\n');
    const file = new File([f.blob], f.name, { type: 'application/pdf' });
    const APP = window.BizApp && typeof BizApp.shareFile === 'function'; // inside the Biz Pro Team Android app
    const canShare = APP || !!(navigator.canShare && navigator.canShare({ files: [file] }));
    let b64 = null; const getB64 = () => b64 ? Promise.resolve(b64) : new Promise((res) => { const fr = new FileReader(); fr.onload = () => { b64 = String(fr.result).split(',')[1]; res(b64); }; fr.readAsDataURL(f.blob); });
    const subj = K.l + ' ' + no + ' – ' + (c.name || '');
    const url = URL.createObjectURL(f.blob);
    OV(`<div class="fsend"><div class="card"><h2>📄 ${esc(K.l)} ${esc(no)}</h2><div class="muted">${esc(who.name)}</div>
      <div class="file"><i>📄</i><div><b>${esc(f.name)}</b><span class="muted">${(f.blob.size / 1024 / 1024).toFixed(2)} MB · PDF</span></div></div>
      <label class="muted" style="display:block;margin-bottom:6px">Message</label><textarea id="fMsg">${esc(msg)}</textarea>
      ${canShare ? `<button class="b sh${via === 'share' ? ' on' : ''}" id="fShare">📤 Send PDF… <span style="font-weight:500">(WhatsApp, Email, …)</span></button>` : ''}
      <button class="b wa${via === 'wa' ? ' on' : ''}" id="fWa">🟢 WhatsApp${who.phone ? ' ' + esc(who.phone) : ''}</button>
      <button class="b em${via === 'mail' ? ' on' : ''}" id="fMail">✉️ Email${who.email ? ' ' + esc(who.email) : ''}</button>
      <a class="b dl" id="fDl" href="${url}" download="${esc(f.name)}">⬇ Download PDF</a>
      <p class="muted" id="fHint" style="margin:12px 2px 0">${APP ? 'WhatsApp opens the client’s chat with the PDF attached; Email opens your email app with the PDF attached.' : canShare ? 'WhatsApp and Email open the share sheet with the PDF attached – pick WhatsApp or your email app.' : 'The PDF downloads first – attach it from Downloads in WhatsApp or your email.'}</p></div>
      <a class="b dl" href="${esc(teamUrl)}">‹ Back to the team app</a></div>`);
    const text = () => $('#fMsg').value;
    const log = (v) => { r.sentLog = r.sentLog || []; r.sentLog.unshift({ at: Date.now(), via: v + ' (team app)', by: (window.BPSYNC && BPSYNC.st.user && BPSYNC.st.user.name) || '' }); if (r.status === 'Draft' && ['sir', 'dsr', 'acr', 'wtc'].includes(t)) r.status = 'Sent'; r.updatedAt = Date.now(); X.save(true); };
    const share = async (v) => { try { await navigator.share({ files: [file], title: f.name.replace(/\.pdf$/i, ''), text: text() }); log(v); toast('Sent'); } catch (e) { if (e && e.name !== 'AbortError') toast('Could not open the share sheet: ' + e.message); } };
    const appSend = (v, target) => getB64().then(d => { BizApp.shareFile(d, f.name, 'application/pdf', text(), target, who.phone ? wa(who.phone) : '', who.email || '', subj); log(v); });
    if (APP) $('#fDl').onclick = (e) => { e.preventDefault(); getB64().then(d => BizApp.saveFile(d, f.name, 'application/pdf')); };
    const dl = () => { const a = document.createElement('a'); a.href = url; a.download = f.name; document.body.appendChild(a); c0.call(a); a.remove(); };
    if (!APP) $('#fDl').onclick = (e) => { e.preventDefault(); dl(); log('Download'); };
    if ($('#fShare')) $('#fShare').onclick = () => APP ? appSend('Share', 'any') : share('Share');
    // inside another page (the live demo, or a claude.ai preview) a link cannot replace this page: open a new tab, and show the link in case the tab was blocked
    const inFrame = (() => { try { return window.top !== window; } catch (e) { return true; } })();
    const openOut = (u, label) => {
      if (!inFrame) { location.href = u; return; }
      if (window.QPEXT && QPEXT.nested) { QPEXT.box(u); return; }
      let w = null; try { w = window.open(u, '_blank'); } catch (e) { }
      $('#fHint').innerHTML = `The PDF is downloading. ${w ? '' : 'If nothing opened, '}<a href="${esc(u)}" target="_blank" rel="noopener" style="color:#006938;font-weight:700">tap here to open ${esc(label)}</a>, then attach the PDF from your downloads.`;
    };
    const waUrl = () => 'https://wa.me/' + wa(who.phone) + '?text=' + encodeURIComponent(text() + '\n\n📎 ' + f.name);
    const mailUrl = () => `mailto:${who.email || ''}?subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(text())}`;
    $('#fWa').onclick = () => { if (APP) return appSend('WhatsApp', 'wa'); if (canShare) return share('WhatsApp'); if (inFrame) { openOut(waUrl(), 'WhatsApp'); dl(); } else { dl(); setTimeout(() => openOut(waUrl(), 'WhatsApp'), 600); } log('WhatsApp'); };
    $('#fMail').onclick = () => { if (APP) return appSend('Email', 'mail'); if (canShare) return share('Email'); if (inFrame) { openOut(mailUrl(), 'your email app'); dl(); } else { dl(); setTimeout(() => openOut(mailUrl(), 'your email app'), 600); } log('Email'); };
  }
  async function run() {
    if (!K) { toast('Unknown report type'); return; }
    await ready(); doneLoading();
    const M = window[K.m]; if (!M) { loading('This report type is not available'); return; }
    if (act === 'new') { if (t === 'cert') { if (clientId && M.forClient) M.forClient(clientId); else M.new(); } else M.new(clientId); }
    else {
      const r = K.list().find(x => x.id === id); if (!r) { OV(`<div class="fsend"><div class="card"><h2>Report not found</h2><p class="muted">It may still be syncing. Try again in a moment.</p><a class="b dl" href="${esc(teamUrl)}">‹ Back to the team app</a></div></div>`); return; }
      if (act === 'pdf') return sendScreen(r);
      M.edit(id);
    }
  }
  if (document.readyState === 'complete') run(); else window.addEventListener('load', run);
})();
