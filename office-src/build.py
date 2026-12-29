s=open('/home/claude/biz/v21_before_acct.html').read()
mk="<script>\n/* ================= Sidebar menu grouped under headings ================= */"
assert s.count(mk)==1
js=''.join("<script>\n"+open('/home/claude/work/'+f).read()+"\n</script>\n" for f in ['acc.js','acc2.js','acc3.js','cstmt.js','psr.js','wtc_imgs.js','wtc.js','acr.js','acrd.js','dsr.js','sir.js','do.js','comp.js','vendors.js','support_local.js','credit.js','qrgen.js','esign.js','send.js','brandfix.js','addr.js','psrpv.js','lh.js','rsign.js','stamp.js','conn.js','tinv.js','msq_imgs.js','msq.js','ext.js'])
s=s.replace(mk,js+mk)
a="  ['Accounts & Stock', ['invoices', 'finance', 'rep_fin', 'inventory', 'rep_inv']],\n"
assert s.count(a)==1
s=s.replace(a,"  ['Purchases & Stock', ['vendors', 'acct_sup', 'inventory', 'rep_inv']],\n  ['Sales Accounts', ['invoices', 'acct_stm', 'acct_cn', 'finance', 'rep_fin']],\n  ['Accounting', ['acct', 'acct_vat', 'acct_rec', 'acct_je', 'acct_coa', 'acct_gl', 'acct_tb', 'acct_bs', 'acct_pl', 'acct_close']],\n")
a="  S.insp = S.insp || { reports: [], tpls: [] };\n"; assert s.count(a)==1
s=s.replace(a,a+"  S.acct = S.acct || {};\n")
a="        if (d.insp) { S.insp = S.insp || {};"; assert s.count(a)==1
s=s.replace(a,"        if (d.acct) { S.acct = S.acct || {}; ['coa', 'journals', 'suppliers', 'bills', 'creditNotes', 'recons', 'closings', 'vatReturns'].forEach(k => { if (d.acct[k]) S.acct[k] = mergeBy(S.acct[k] || [], d.acct[k], 'id'); }); ['catMap', 'obCompany', 'locks', 'counters', 'vat'].forEach(k => { if (d.acct[k]) S.acct[k] = Object.assign({}, S.acct[k] || {}, d.acct[k]); }); ['fyStart', 'obDate'].forEach(k => { if (d.acct[k] && !S.acct[k]) S.acct[k] = d.acct[k]; }); }\n"+a)
a="'insp', 'newsletters'"
assert s.count(a)==1, 'grp'
s=s.replace(a,"'insp', 'sir', 'psr', 'wtc', 'acr', 'dsr', 'certs', 'dos', 'tinvs', 'newsletters'")
a="['jobs', 'calendar', 'team', 'certs', 'rep_jobs']"; assert s.count(a)==1, 'jobs grp'
s=s.replace(a,"['jobs', 'calendar', 'team', 'rep_jobs']")
a="  S.acct = S.acct || {};\n"; s=s.replace(a,a+"  S.psr = S.psr || { reports: [] };\n")
a="        if (d.acct) {"; assert s.count(a)==1
s=s.replace(a,"        if (d.acr) { S.acr = S.acr || {}; S.acr.docs = mergeBy(S.acr.docs || [], d.acr.docs || [], 'id'); }\n        if (d.dos) { S.dos = S.dos || {}; S.dos.docs = mergeBy(S.dos.docs || [], d.dos.docs || [], 'id'); }\n        if (d.sir) { S.sir = S.sir || {}; S.sir.docs = mergeBy(S.sir.docs || [], d.sir.docs || [], 'id'); S.sir.clientLogos = Object.assign({}, d.sir.clientLogos || {}, S.sir.clientLogos || {}); ['actions', 'locations', 'descriptions'].forEach(k => { if (d.sir[k]) S.sir[k] = mergeBy(S.sir[k] || [], d.sir[k], 'id'); }); }\n        if (d.dsr) { S.dsr = S.dsr || {}; S.dsr.docs = mergeBy(S.dsr.docs || [], d.dsr.docs || [], 'id'); S.dsr.lic = Object.assign({}, d.dsr.lic || {}, S.dsr.lic || {}); ['areas', 'spots'].forEach(k => { if (d.dsr[k]) S.dsr[k] = mergeBy(S.dsr[k] || [], d.dsr[k], 'id'); }); }\n        if (d.payPlans) { S.payPlans = S.payPlans || {}; S.payPlans.plans = mergeBy(S.payPlans.plans || [], d.payPlans.plans || [], 'id'); }\n        if (d.wtc) { S.wtc = S.wtc || {}; S.wtc.docs = mergeBy(S.wtc.docs || [], d.wtc.docs || [], 'id'); S.wtc.lh = Object.assign({}, S.wtc.lh || {}, d.wtc.lh || {}); }\n        if (d.support) { S.support = S.support || {}; S.support.tickets = mergeBy(S.support.tickets || [], d.support.tickets || [], 'id'); S.support.seq = Math.max(S.support.seq || 0, d.support.seq || 0); }\n        if (d.psr) { S.psr = S.psr || {}; S.psr.reports = mergeBy(S.psr.reports || [], d.psr.reports || [], 'id'); S.psr.ar = Object.assign({}, S.psr.ar || {}, d.psr.ar || {}); if (d.psr.opts) { S.psr.opts = S.psr.opts || {}; Object.entries(d.psr.opts).forEach(([k, L]) => { if (Array.isArray(L)) S.psr.opts[k] = [...new Set((Array.isArray(S.psr.opts[k]) ? S.psr.opts[k] : []).concat(L))]; else S.psr.opts[k] = S.psr.opts[k] || L; }); } }\n"+a)
a="return groups.map(([cur, ids]) => ({ v: 'cur:' + cur, label: `All ${cur} companies (${ids.length})`"; assert s.count(a)==1
s=s.replace(a,"return groups.filter(([, ids]) => ids.length > 1).map(([cur, ids]) => ({ v: 'cur:' + cur, label: `All ${cur} companies (${ids.length})`")
a="return Object.entries(byCur).sort((a, b) => b[1].length - a[1].length).map(([cur, ids]) =>"; assert s.count(a)==2
s=s.replace(a,"return Object.entries(byCur).sort((a, b) => b[1].length - a[1].length).filter(([, ids]) => ids.length > 1).map(([cur, ids]) =>")

FIT = [
 ("function calc(q) {", "window.QPfit = function (doc, txt, maxW, max, min) { let f = max; doc.setFontSize(f); while (f > (min || 9) && doc.getTextWidth(txt) > maxW) { f -= .25; doc.setFontSize(f); } return f; };\nfunction calc(q) {"),
 ("let nfs = 18; doc.setFont('helvetica', 'bold'); doc.setFontSize(nfs);\n    while (nfs > 11 &&", "let nfs = 15; doc.setFont('helvetica', 'bold'); doc.setFontSize(nfs);\n    while (nfs > 9 &&"),
 ("doc.setFont('helvetica', 'bold'); doc.setFontSize(17); doc.setTextColor(...col); doc.text(clean(c.name), M + 22, 18.5);", "doc.setFont('helvetica', 'bold'); QPfit(doc, clean(c.name), W - 2 * M - 22 - 52, 15); doc.setTextColor(...col); doc.text(clean(c.name), M + 22, 18.5);"),
 ("doc.setFont('helvetica', 'bold'); doc.setFontSize(19); doc.text(clean(c.name), M + 27, 32);", "doc.setFont('helvetica', 'bold'); QPfit(doc, clean(c.name), W - 2 * M - 27, 17); doc.text(clean(c.name), M + 27, 32);"),
 ("doc.setFont('helvetica', 'bold'); doc.setFontSize(18); doc.setTextColor(...col); doc.text(clean(c.name), M + 23, 19.5);", "doc.setFont('helvetica', 'bold'); QPfit(doc, clean(c.name), W - 2 * M - 23 - 52, 15); doc.setTextColor(...col); doc.text(clean(c.name), M + 23, 19.5);"),
 ("doc.setFont('helvetica', 'bold'); doc.setFontSize(15); doc.text(clean(c.name), M + 20, 12);", "doc.setFont('helvetica', 'bold'); QPfit(doc, clean(c.name), W - 2 * M - 20 - 42, 14); doc.text(clean(c.name), M + 20, 12);"),
 ("doc.setFont('helvetica', 'bold'); doc.setFontSize(24); doc.text(clean(c.name), M + 27, y + 9);", "doc.setFont('helvetica', 'bold'); QPfit(doc, clean(c.name), CW - 27, 17); doc.text(clean(c.name), M + 27, y + 9);"),
 ("doc.setFont('helvetica', 'bold'); doc.setFontSize(15); doc.text(multi ? d.sc.label.replace(/\\s*\\(\\d+\\)$/, '') : c.name, M, 11);", "doc.setFont('helvetica', 'bold'); QPfit(doc, multi ? d.sc.label.replace(/\\s*\\(\\d+\\)$/, '') : c.name, W - 2 * M, 14); doc.text(multi ? d.sc.label.replace(/\\s*\\(\\d+\\)$/, '') : c.name, M, 11);"),
 (".doc .lh .nm{font-size:21pt;", ".doc .lh .nm{font-size:16pt;"),
 (".wcc .hd h1{margin:0;font-size:24pt;", ".wcc .hd h1{margin:0;font-size:17pt;"),
]
# ---- jobs: Rejected status (technicians can reject a job in the team app) + job numbers never reused
JR = [
  ("const STATUSES = ['New', 'Assigned', 'In Progress', 'On Hold', 'Completed', 'Cancelled'];", "const STATUSES = ['New', 'Assigned', 'In Progress', 'On Hold', 'Completed', 'Rejected', 'Cancelled'];", 1),
  ("const isOpen = (j) => !['Completed', 'Cancelled'].includes(j.status);", "const isOpen = (j) => !['Completed', 'Cancelled', 'Rejected'].includes(j.status);", 4),
  ("  ct[k] = (ct[k] || 0) + 1; return `${c.prefix || c.initials || 'JOB'}-JOB-${y}-${String(ct[k]).padStart(4, '0')}`;",
   "  const used = new Set(S().jobs.map(j => j.no)); let no;\n  do { ct[k] = (ct[k] || 0) + 1; no = `${c.prefix || c.initials || 'JOB'}-JOB-${y}-${String(ct[k]).padStart(4, '0')}`; } while (used.has(no));\n  return no;", 1),
  (".jb-st.Cancelled{background:#f4f4f4;color:#999;text-decoration:line-through}", ".jb-st.Cancelled{background:#f4f4f4;color:#999;text-decoration:line-through}\n.jb-st.Rejected{background:#fbe5e2;color:#c0392b}", 1),
]
JR.append(("      const cols = flt.status && flt.status !== 'open' ? [flt.status] : BOARD;", "      const cols = flt.status && flt.status !== 'open' ? [flt.status] : BOARD.concat(L.some(j => j.status === 'Rejected') ? ['Rejected'] : []);", 1))
for a, b, n in JR:
    assert s.count(a) == n, ('JR', s.count(a), a[:60])
    s = s.replace(a, b)
# ---- company stamp on reports + long company names in signature boxes (certificate, inspection) ----
ST = [
  ("  y += 4; const SH = 34; if (y + SH > 287) { doc.addPage(); y = 16; }",
   "  y += 4; doc.setFont('helvetica', 'bold'); let lfs = 8.8; const labT = clean(c.name) + ' Representative'; doc.setFontSize(lfs); let lab = doc.splitTextToSize(labT, CW / 4 - 6);\n  while (lab.length > 2 && lfs > 7) { lfs -= 0.3; doc.setFontSize(lfs); lab = doc.splitTextToSize(labT, CW / 4 - 6); }\n  const labH = lab.length * lfs * 0.42; const SH = 30 + labH; if (y + SH > 287) { doc.addPage(); y = 16; }"),
  ("  const ly = y + SH - 8; doc.setDrawColor(60);", "  const ly = y + SH - labH - 2.5; doc.setDrawColor(60);"),
  ("  doc.text(doc.splitTextToSize(clean(c.name) + ' Representative', q2 - 6), rx + q2 / 2, ly + 4, { align: 'center' }); doc.text('Signature', rx + q2 * 1.5, ly + 4, { align: 'center' });",
   "  doc.setFontSize(lfs); doc.text(lab, rx + q2 / 2, ly + 3.6, { align: 'center' }); doc.setFontSize(8.8); doc.text('Signature', rx + q2 * 1.5, ly + 3.6, { align: 'center' });"),
  ("  if (ct.repSign) img(ct.repSign, rx + q2 * 1.5, ly - 15, q2 - 8, 14);",
   "  if (window.QPSTAMP) QPSTAMP.pdf(doc, QPSTAMP.src(ct, c), rx + q2 + 12, ly - 10.5, 24);\n  if (ct.repSign) img(ct.repSign, rx + q2 * 1.5, ly - 15, q2 - 8, 14);"),
  ("${sig('customerSign', \"Customer's signature\")}${sig('repSign', 'Representative signature')}</div>",
   "${sig('customerSign', \"Customer's signature\")}${sig('repSign', 'Representative signature')}</div>${window.QPSTAMP ? QPSTAMP.toggle(CERT._cur(), QPX.co(CERT._cur().companyId), '[CERT._cur(), CERT._preview]') : ''}"),
  # inspection: HTML sign-off (classic / modern / corporate / minimal) and the PDF drawn page
  ("<tr><td>Signature:</td><td>${sg(pr.signId)}</td></tr></table>\n",
   "<tr><td>Signature:</td><td style=\"position:relative\">${sg(pr.signId)}${window.QPSTAMP ? QPSTAMP.html(QPSTAMP.src(r, c), 'left:52mm;top:-7mm;width:28mm') : ''}</td></tr></table>\n"),
  ("      await block('Prepared and submitted by:', pr); y += 26;",
   "      const ys = y; await block('Prepared and submitted by:', pr); if (window.QPSTAMP) QPSTAMP.pdf(doc, QPSTAMP.src(r, QPX.co(r.companyId)), L + 105, ys + 26, 30); y += 26;"),
  ("    <p class=\"hint\">Leave the approval empty — the client signs it. When they return it signed, fill it in and set status to Approved.</p></div>",
   "    <p class=\"hint\">Leave the approval empty — the client signs it. When they return it signed, fill it in and set status to Approved.</p>${window.QPSTAMP ? QPSTAMP.toggle(r, QPX.co(r.companyId), '[INSP._cur(), INSP._preview]') : ''}</div>"),
]
for a, b in ST:
    assert s.count(a) == 1, ('ST', s.count(a), a[:70])
    s = s.replace(a, b)
# ---- tax invoice (UAE format) for invoices ----
TI = [
  ("    if (kind === 'pdf') X.buildPDF(d).save(X.fileBase(d) + '.pdf');",
   "    const TX = !!(window.TINV && TINV.isTax(v));\n    if (kind === 'pdf') { if (TX) return TINV.pdf(v); X.buildPDF(d).save(X.fileBase(d) + '.pdf'); }"),
  ("      const blob = X.buildPDF(d).output('blob'), file = new File([blob], X.fileBase(d) + '.pdf', { type: 'application/pdf' });",
   "      const blob = TX ? await TINV.blob(v) : X.buildPDF(d).output('blob'), file = new File([blob], (TX ? TINV.fileName(v) : X.fileBase(d)) + '.pdf', { type: 'application/pdf' });"),
  ("  const v = invOf(id); if (!v) return X.go('invoices'); cur = v;", "  const v = invOf(id); if (!v) return X.go('invoices'); cur = v; window.__INVCUR = v;"),
  ("    if (kind === 'print') X.printQuote(d);", "    if (kind === 'print') { if (TX) return TINV.pdf(v); X.printQuote(d); }"),
  ("    <div class=\"card\"><h3>Bill To</h3><div class=\"grid g2\">${F('Client / Company', 'client.name', v.client.name, { list: 'ivClients' })}",
   "    ${window.TINV ? TINV.card(v) : ''}<div class=\"card\"><h3>Bill To</h3><div class=\"grid g2\">${F('Client / Company', 'client.name', v.client.name, { list: 'ivClients' })}"),
]
# ---- Multi site quotation layout ----
MSQP = [
  ("function docHTML(q) { CURO = curOf(q); try {", "function docHTML(q) { if (window.MSQ && MSQ.is(q)) return MSQ.html(q); CURO = curOf(q); try {"),
  ("function exportPDF(q) { const d = buildPDF(q);", "function exportPDF(q) { if (window.MSQ && MSQ.is(q)) return MSQ.save(q); const d = buildPDF(q);"),
  ("  const blob = buildPDF(q).output('blob');", "  const blob = (window.MSQ && MSQ.is(q)) ? await MSQ.blob(q) : buildPDF(q).output('blob');"),
  ("function printQuote(q) {\n", "function printQuote(q) {\n  if (window.MSQ && MSQ.is(q)) return MSQ.print(q);\n"),
  ("${F('Quotation type', 'type', q.type)}\n    </div></div>\n", "${F('Quotation type', 'type', q.type)}\n    </div></div>\n    ${window.MSQ ? MSQ.card(q) : ''}\n"),
  ("    sections: clone(t.sections || []), showBank:", "    qfmt: t.qfmt || '', ms: t.ms ? clone(t.ms) : undefined, sections: clone(t.sections || []), showBank:"),
  ("showTotals: t.showTotals, companyId:", "showTotals: t.showTotals, qfmt: t.qfmt, ms: t.ms, companyId:"),
]
for a, b in MSQP:
    assert s.count(a) == 1, ('MSQ', s.count(a), a[:60])
    s = s.replace(a, b)
for a, b in TI:
    assert s.count(a) == 1, ('TI', s.count(a), a[:60])
    s = s.replace(a, b)
for a, b in FIT:
    assert s.count(a) == 1, ('FIT', s.count(a), a[:60])
    s = s.replace(a, b)

DZ = [
 # certificate
 ("    w.innerHTML = certHTML(cur);\n", "    w.innerHTML = window.QPD ? QPD.certHtml(cur, certHTML) : certHTML(cur);\n"),
 ("<style>${$('#certCss').textContent}@page{size:A4;margin:0}", "<style>${$('#certCss').textContent}${window.QPD ? QPD.css() : ''}@page{size:A4;margin:0}"),
 ("<body>${certHTML(ct)}</body>", "<body>${window.QPD ? QPD.certHtml(ct, certHTML) : certHTML(ct)}</body>"),
 ("function pdf(id) { const ct = S().certs.find(c => c.id === id); if (!ct) return; buildPDF(ct).save(fileName(ct));", "function pdf(id) { const ct = S().certs.find(c => c.id === id); if (!ct) return; if (window.QPD && QPD.designOf('cert', ct) !== 'classic') return QPD.certPdf(ct, fileName(ct)); buildPDF(ct).save(fileName(ct));"),
 ("  new: newCert, forJob, promptFor, edit: (id) => X.go('certedit', id), pdf, print, share, settings, sign, _build: buildPDF, _html: certHTML,", "  new: newCert, forJob, promptFor, edit: (id) => X.go('certedit', id), pdf, print, share, settings, sign, _build: buildPDF, _html: certHTML, _set: set, _curLabel: curLabel, _cur: () => cur, _preview: () => preview(),"),
 # inspection
 ("w.innerHTML = `<div class=\"ip-pages\">${pagesHTML(cur)}</div>`;", "w.innerHTML = `<div class=\"${window.QPD ? QPD.inspWrap(cur) : 'ip-pages'}\">${pagesHTML(cur)}</div>`;"),
 (".ip-pg{margin:0;box-shadow:none;height:297mm}</style></head><body>${pagesHTML(r)}</body></html>`);", ".ip-pg{margin:0;box-shadow:none;height:297mm}${window.QPD ? QPD.css() : ''}</style></head><body><div class=\"${window.QPD ? QPD.inspWrap(r) : 'ip-pages'}\">${pagesHTML(r)}</div></body></html>`);"),
 ("async function pdf(id) { const r = P().reports.find(x => x.id === id); toast('Building PDF…'); const d = await buildPDF(r); d.save(fileName(r)); }", "async function pdf(id) { const r = P().reports.find(x => x.id === id); if (window.QPD && QPD.designOf('insp', r) !== 'classic') return QPD.inspPdf(r, async () => { await preload(mediaIds(r)); return pagesHTML(r); }, fileName(r)); toast('Building PDF…'); const d = await buildPDF(r); d.save(fileName(r)); }"),
 ("  new: (clientId) => newPicker(clientId), bulk, edit: (id) => X.go('inspedit', id), pdf, print, send, tpls: tplList, dupTpl,", "  new: (clientId) => newPicker(clientId), bulk, edit: (id) => X.go('inspedit', id), pdf, print, send, tpls: tplList, dupTpl, _cur: () => (isTpl ? null : cur), _preview: () => preview(),"),
]
for a, b in DZ:
    assert s.count(a) == 1, ('DZ', s.count(a), a[:70])
    s = s.replace(a, b)
h2c = open('/home/claude/lib/package/dist/html2canvas.min.js').read()
mk = "<script>\n/* ================= Sidebar menu grouped under headings ================= */"
a = "${window.JOB ? `<a onclick=\"JOB.create('',{client:QPX.S.clients.find(x=>x.id==='${id}')})\">🛠 Assign job</a>` : ''}<hr>"
assert s.count(a) == 1, 'client menu anchor'
s = s.replace(a, a.replace("<hr>", "${window.SUP ? `<a onclick=\"SUP.forClient('${id}')\">🎧 Support ticket</a>` : ''}<hr>"))
a = """  async function saveBlob(blob, name) {
    const d = await getDl();
    if (!d) { msg('File downloads are not available in this preview — they work in the installed app.'); return; }
    try { await d.save({ filename: name, data: blob }); }
    catch (e) { if (e && e.code !== 'declined') msg('Could not save file (' + (e.code || e.message) + ').'); }
  }"""
assert s.count(a) == 1, 'saveBlob anchor'
s = s.replace(a, """  // when a file took a while to build (PDFs with photos), ask for one more click so the viewer's save always opens
  let lastAct = 0;
  ['pointerdown', 'keydown'].forEach(ev => window.addEventListener(ev, () => { lastAct = Date.now(); }, true));
  const cleanName = (n) => { const m = /\\.([A-Za-z0-9]{2,5})$/.exec(n || ''); const ext = m ? m[1].toLowerCase() : 'pdf'; let b = String(n || 'file').replace(/\\.[A-Za-z0-9]{2,5}$/, ''); b = b.replace(/[\\/\\\\:*?"<>|#%&{}$!'`@=+^~\\[\\];,]/g, ' ').replace(/\\.+/g, ' ').replace(/\\s+/g, ' ').trim() || 'file'; return b.slice(0, 120) + '.' + ext; };
  async function doSave(d, blob, name) {
    try { await d.save({ filename: name, data: blob }); return true; }
    catch (e) {
      const c = e && e.code;
      if (c === 'declined') return true;
      if (c === 'rate_limited') { msg('Another download is waiting for your confirmation – finish it, then try again.'); return false; }
      if (c === 'host_unavailable') { msg('This Claude app cannot save files. Open the app in a web browser or on a computer to download.'); return true; }
      msg('Could not save file (' + (c || (e && e.message) || 'error') + ').'); return false;
    }
  }
  function readyBox(d, blob, name) {
    const o = document.createElement('div');
    o.style.cssText = 'position:fixed;inset:0;z-index:100000;background:rgba(10,25,18,.45);display:flex;align-items:center;justify-content:center;padding:16px;font-family:inherit';
    o.innerHTML = '<div style="background:#fff;border-radius:14px;padding:22px 22px 18px;max-width:420px;width:100%;box-shadow:0 20px 60px rgba(0,0,0,.3)"><div style="font-size:30px">📄</div><h3 style="margin:6px 0 4px;font-size:17px;color:#12291c">Your file is ready</h3><p style="margin:0 0 14px;color:#5b6777;font-size:13px;word-break:break-word"></p><div style="display:flex;gap:8px;justify-content:flex-end"><button data-x style="border:1px solid #d5dbe2;background:#fff;border-radius:9px;padding:10px 14px;cursor:pointer;font:inherit">Cancel</button><button data-go style="border:0;background:#1f7a46;color:#fff;border-radius:9px;padding:10px 16px;cursor:pointer;font:inherit;font-weight:700">⬇ Download</button></div></div>';
    o.querySelector('p').textContent = name + ' · ' + Math.max(1, Math.round(blob.size / 1024)) + ' KB';
    o.querySelector('[data-x]').onclick = () => o.remove();
    o.onclick = (e) => { if (e.target === o) o.remove(); };
    o.querySelector('[data-go]').onclick = async () => { o.remove(); await doSave(d, blob, name); };
    document.body.appendChild(o);
    setTimeout(() => { const b = o.querySelector('[data-go]'); b && b.focus(); }, 30);
  }
  async function saveBlob(blob, name) {
    const d = await getDl();
    if (!d) { msg('File downloads are not available in this preview — they work in the installed app.'); return; }
    name = cleanName(name);
    if (d.__bridge) { await doSave(d, blob, name); return; }
    if (Date.now() - lastAct > 2500) return readyBox(d, blob, name);
    if (!(await doSave(d, blob, name))) readyBox(d, blob, name);
  }""")
a = "  const getDl = () => { if (!dlP) dlP = (window.claude && window.claude.use) ? window.claude.use('downloads').catch(() => null) : Promise.resolve(null); return dlP; };"
assert s.count(a) == 1, 'getDl anchor'
s = s.replace(a, """  // ask this page's viewer for downloads; when this page runs inside another page (the live demo), ask the outer page
  const getDl = () => { if (!dlP) dlP = (async () => {
    let d = null;
    // inside the live demo page: the outer page shows its own Download button and saves the file
    try { if (window.parent !== window && window.parent.__demoSave) return { __bridge: 1, save: (o) => window.parent.__demoSave(o.data, o.filename) }; } catch (e) { }
    try { if (window.claude && window.claude.use) d = await window.claude.use('downloads'); } catch (e) { d = null; }
    if (!d && window.parent !== window) { try { if (window.parent.claude && window.parent.claude.use) d = await window.parent.claude.use('downloads'); } catch (e) { d = null; } }
    if (!d) dlP = null; // try again next time
    return d;
  })(); return dlP; };""")
s = s.replace(mk, "<script>\n" + h2c + "\n</script>\n<script>\n" + open('/home/claude/work/qpd.js').read() + "\n</script>\n" + mk)

# ---- digital signatures in the quotation / invoice / receipt and proposal documents ----
ES = [
 ("  if (y > 297 - BOT - 26) { doc.addPage(); y = TOP + 2; }\n  y += 14; doc.setDrawColor(70); doc.setLineWidth(.3);",
  "  const _sg = window.QPSIG && QPSIG.has(q);\n  if (y > 297 - BOT - (_sg ? 62 : 26)) { doc.addPage(); y = TOP + 2; }\n  y += _sg ? 24 : 14; doc.setDrawColor(70); doc.setLineWidth(.3);"),
 ("  if (S.settings.showClientSign) doc.text('Signature & Stamp', M + 30, y + 8.5, { align: 'center' }); doc.text(clean(q.signTitle), W - M - 30, y + 8.5, { align: 'center' });\n",
  "  if (S.settings.showClientSign) doc.text('Signature & Stamp', M + 30, y + 8.5, { align: 'center' }); doc.text(clean(q.signTitle), W - M - 30, y + 8.5, { align: 'center' });\n  if (_sg) { QPSIG.pdfSign(doc, q, { rx: W - M - 60, rw: 60, lx: M, lw: 60, y, showLeft: S.settings.showClientSign }); y += 17; y += QPSIG.pdfVerify(doc, q, M, y, W - 2 * M); }\n"),
 ("""<div class="sign">${S.settings.showClientSign ? `<div>${esc(dSignLbl(q))}<br><small style="color:#777">Signature & Stamp</small></div>` : '<span></span>'}<div><b>${esc(q.signName)}</b><br><small style="color:#777">${esc(q.signTitle)}</small></div></div>""",
  """${window.QPSIG ? QPSIG.htmlSign(q, S.settings.showClientSign, dSignLbl(q), 'Signature & Stamp') : `<div class="sign">${S.settings.showClientSign ? `<div>${esc(dSignLbl(q))}<br><small style="color:#777">Signature & Stamp</small></div>` : '<span></span>'}<div><b>${esc(q.signName)}</b><br><small style="color:#777">${esc(q.signTitle)}</small></div></div>`}"""),
 ("  need(62); doc.setDrawColor(210); doc.setLineWidth(.3); doc.roundedRect(M, y, CW, 56, 2, 2);",
  "  const _sg = window.QPSIG && QPSIG.has(p);\n  need(_sg ? 90 : 62); doc.setDrawColor(210); doc.setLineWidth(.3); doc.roundedRect(M, y, CW, 56, 2, 2);"),
 ("doc.text(clean(p.signTitle), W - M - 38, sy + 8.5, { align: 'center' });\n",
  "doc.text(clean(p.signTitle), W - M - 38, sy + 8.5, { align: 'center' });\n  if (_sg) { QPSIG.pdfSign(doc, p, { rx: W - M - 70, rw: 64, lx: M + 6, lw: 64, y: sy, showLeft: true }); QPSIG.pdfVerify(doc, p, M, y + 60, CW); }\n"),
 ("""<div class="sign" style="margin-top:14mm"><div>For ${esc(p.client?.name || 'Client')}<br><small style="color:#777">Name, Signature, Stamp & Date</small></div><div><b>${esc(p.signName)}</b><br><small style="color:#777">${esc(p.signTitle)}</small></div></div>""",
  """${window.QPSIG ? QPSIG.htmlSign(p, true, 'For ' + (p.client?.name || 'Client'), 'Name, Signature, Stamp & Date') : ''}"""),
]
for a, b in ES:
    assert s.count(a) == 1, ('ES', s.count(a), a[:70])
    s = s.replace(a, b)

# ---- inspection report: read the choices before the dialog closes; clear document names for files & WhatsApp ----
NM = [
 ("""    const cid = $('#nrC').value; if (!cid) return alert('Choose the client.');
    const last = latestFor(cid), m = $('#nrM').value + '-01';
    closeModal();
    if (last) return nextFrom(last, m, $('#nrCo').value);
    newReport({ clientId: cid, month: m, companyId: $('#nrCo').value, tplId: $('#nrT').value });""",
  """    const cid = $('#nrC').value; if (!cid) return alert('Choose the client.');
    const last = latestFor(cid), m = ($('#nrM').value || today().slice(0, 7)) + '-01', coId = $('#nrCo').value, tplId = $('#nrT').value;
    closeModal();
    if (last) return nextFrom(last, m, coId);
    newReport({ clientId: cid, month: m, companyId: coId, tplId });"""),
 ("const fileBase = (q) => safeName(q.no + ' ' + (q.client?.name || '') );",
  "const fileBase = (q) => { const t = q._doc && q._doc.title ? String(q._doc.title).toLowerCase().replace(/(^|\\s)\\S/g, (m) => m.toUpperCase()) : 'Quotation'; return String(t + ' ' + (q.no || '') + (q.client?.name ? ' - ' + q.client.name : '')).replace(/[\\/\\\\:*?\"<>|&]+/g, ' ').replace(/\\s+/g, ' ').trim() || 'Quotation'; };"),
 ("const fname = (p) => String(p.no + ' Proposal ' + (p.client?.name || '')).replace(/[^\\w\\- ]+/g, '').trim().replace(/\\s+/g, '_');",
  "const fname = (p) => String('Proposal ' + p.no + (p.client?.name ? ' - ' + p.client.name : '')).replace(/[\\/\\\\:*?\"<>|&]+/g, ' ').replace(/\\s+/g, ' ').trim();"),
 ("X.buildPDF(d).save(String(p.no + ' Receipt ' + (v.client?.name || '')).replace(/[^\\w\\- ]+/g, '').trim().replace(/\\s+/g, '_') + '.pdf');",
  "X.buildPDF(d).save(String('Payment Receipt ' + p.no + (v.client?.name ? ' - ' + v.client.name : '')).replace(/[\\/\\\\:*?\"<>|&]+/g, ' ').replace(/\\s+/g, ' ').trim() + '.pdf');"),
]
for a, b in NM:
    assert s.count(a) == 1, ('NM', s.count(a), a[:70])
    s = s.replace(a, b)
import re as _re
_m = _re.search(r"const fileName = \(ct\) => [^\n]*\n", s); assert _m
s = s.replace(_m.group(0), "const fileName = (ct) => ('Completion Certificate ' + ct.no + (ct.client?.name ? ' - ' + ct.client.name : '')).replace(/[\\/\\\\:*?\"<>|&]+/g, ' ').replace(/\\s+/g, ' ').trim() + '.pdf';\n")
_m = _re.search(r"const fileName = \(r\) => \(r\.accountName [^\n]*\n", s); assert _m
s = s.replace(_m.group(0), "const fileName = (r) => ('Inspection Report ' + (r.no || '') + ' - ' + (r.accountName || '') + (r.site ? ' ' + r.site : '') + ' - ' + (r.reportTitle || 'Report') + ' ' + MONTHS[+r.periodFrom.slice(5, 7) - 1] + ' ' + r.periodFrom.slice(0, 4)).replace(/[\\/\\\\:*?\"<>|&]+/g, ' ').replace(/\\s+/g, ' ').trim() + '.pdf';\n")

# ---- WhatsApp numbers: UAE numbers (05x mobile / 0x landline, 9-10 digits) get 971, Pakistani numbers (03x, 11 digits) get 92 ----
_WA_OLD = "  if (d.startsWith('0')) d = '92' + d.slice(1);\n  return d;\n}"
_WA_NEW = "  if (d.startsWith('0')) d = ((/^05\\d{8}$/.test(d) || /^0[2-9]\\d{7}$/.test(d)) && !/^03\\d{9}$/.test(d) ? '971' : '92') + d.slice(1);\n  else if (/^5\\d{8}$/.test(d)) d = '971' + d;\n  else if (/^3\\d{9}$/.test(d)) d = '92' + d;\n  return d;\n}"
assert s.count(_WA_OLD) == 1; s = s.replace(_WA_OLD, _WA_NEW)
_WL_OLD = "  if (d.startsWith('0')) d = (curOfCo(cid) === 'AED' ? '971' : '92') + d.slice(1);\n  return 'https://wa.me/'"
_WL_NEW = "  if (d.startsWith('0')) d = (/^03\\d{9}$/.test(d) ? '92' : /^05\\d{8}$/.test(d) ? '971' : curOfCo(cid) === 'AED' ? '971' : '92') + d.slice(1);\n  return 'https://wa.me/'"
assert s.count(_WL_OLD) == 1; s = s.replace(_WL_OLD, _WL_NEW)

# ---- inspection reports: extra structure used by the Professional / Executive layouts (hidden in the older layouts) ----
IX = [
 ("  const page = (inner) => `<div class=\"ip-pg\"><div class=\"in\"><div class=\"body\">${inner}</div><div class=\"ft\"><div>${compLogo ? `<img src=\"${compLogo}\">` : ''}<div class=\"pn\">${++n}</div></div>${cliLogo ? `<img src=\"${cliLogo}\">` : '<span></span>'}</div></div></div>`;",
  "  const hdx = `<div class=\"ipx-hd\"><div class=\"l\">${compLogo ? `<img src=\"${compLogo}\">` : ''}<div><b>${esc(c.name)}</b><small>${esc([c.phone, c.email].filter(Boolean).join('  ·  '))}</small></div></div><div class=\"r\"><b>${esc((r.serviceType ? r.serviceType + ' – ' : '') + (r.reportTitle || 'Inspection Report'))}</b><small>${esc(r.accountName || '')}${r.site ? ' · ' + esc(r.site) : ''}</small><small>${esc(v.period)}</small></div></div>`;\n  const ftx = (k) => `<div class=\"ipx-ft\"><span>${esc(c.name)}${c.website ? ' · ' + esc(c.website) : ''}</span><span>${esc(r.no || '')}</span><span>Page ${k} of __NP__</span></div>`;\n  const page = (inner, cls) => { const k = ++n; return `<div class=\"ip-pg${cls ? ' ' + cls : ''}\"><div class=\"in\">${cls === 'cvpg' ? '' : hdx}<div class=\"body\">${inner}</div><div class=\"ft\"><div>${compLogo ? `<img src=\"${compLogo}\">` : ''}<div class=\"pn\">${k}</div></div>${cliLogo ? `<img src=\"${cliLogo}\">` : '<span></span>'}</div>${cls === 'cvpg' ? '' : ftx(k)}</div></div>`; };"),
 ("  out.push(page(`<div class=\"ip-cv\"><div style=\"background:${r.coverColor}\">",
  "  const cvImg = r.coverId && MEDIA[r.coverId] ? MEDIA[r.coverId] : '';\n  const cvx = `<div class=\"ipx-cv\"><div class=\"top\">${compLogo ? `<img src=\"${compLogo}\">` : ''}<div><b>${esc(c.name)}</b><small>${esc([c.phone, c.email, c.website].filter(Boolean).join('  ·  '))}</small></div>${cliLogo ? `<img class=\"cl\" src=\"${cliLogo}\">` : ''}</div><div class=\"ttl\"><span class=\"k\">${esc(r.serviceType || 'Inspection')}</span><h1>${esc(r.reportTitle || 'Inspection Report')}</h1><h2>${esc(r.accountName || r.client?.name || '')}${r.site ? '<small>' + esc(r.site) + '</small>' : ''}</h2></div><div class=\"img\">${cvImg ? `<img src=\"${cvImg}\">` : '<span>Cover photo</span>'}</div><div class=\"meta\"><div><small>Prepared for</small><b>${esc(r.accountName || r.client?.name || '')}</b></div><div><small>Report period</small><b>${esc(v.period)}</b></div><div><small>Report no.</small><b>${esc(r.no || '')}</b></div><div><small>Prepared by</small><b>${esc(c.name)}</b></div></div><div class=\"band\"></div></div>`;\n  out.push(page(`<div class=\"ip-cv\"><div style=\"background:${r.coverColor}\">"),
 ("    <div class=\"ip-sub\">Submitted By,<br>${esc(c.name).toUpperCase().replace(' & TANKS CLEANING SERVICES', ' & Tanks Cleaning Services')}</div>`));",
  "    <div class=\"ip-sub\">Submitted By,<br>${esc(c.name).toUpperCase().replace(' & TANKS CLEANING SERVICES', ' & Tanks Cleaning Services')}</div>${cvx}`, 'cvpg'));"),
 ("${sg(ap.signId)}</td></tr></table></div>`));",
  "${sg(ap.signId)}</td></tr></table></div><div class=\"ipx-sg\">${[['Prepared and submitted by', pr], [fill(ap.label, v) || 'Approved by', ap]].map(([t, o]) => `<div class=\"c\"><h4>${esc(t)}</h4><div class=\"s\" style=\"position:relative\">${sg(o.signId)}${o === pr && window.QPSTAMP ? QPSTAMP.html(QPSTAMP.src(r, c), 'right:2mm;top:1mm;width:24mm') : ''}</div><table><tr><td>Name</td><td>${esc(o.name || '')}</td></tr><tr><td>Position</td><td>${esc(o.position || '')}</td></tr><tr><td>Date</td><td>${o.date ? esc(o.date.split('-').reverse().join('/')) : ''}</td></tr></table></div>`).join('')}</div>`));"),
 ("  flush();\n  return out.join('');\n}\nconst mediaIds = (r) =>", "  flush();\n  return out.join('').replace(/__NP__/g, n);\n}\nconst mediaIds = (r) =>"),
]
for a, b in IX:
    assert s.count(a) == 1, ('IX', s.count(a), a[:80])
    s = s.replace(a, b)
_m = _re.search(r"(\n        out\.push\(page\(`\$\{i === 0 \?[^\n]*?</table>)(`\)\);)", s); assert _m, 'IX photos'
s = s.replace(_m.group(0), _m.group(1) + "<div class=\"ipx-ph\">${grp.map((p, k) => `<figure><div>${MEDIA[p.id] ? `<img src=\"${MEDIA[p.id]}\">` : ''}</div><figcaption><b>${i + k + 1}</b><span>${esc(p.caption || r.defaultCaption || '')}</span></figcaption></figure>`).join('')}</div>" + _m.group(2))

# ---- clients: new Address + Location fields, filled from Excel imports ----
AD = [
 ("    address: '', shipTo: '', sameShip: true, currency: 'PKR',", "    address: '', shipTo: '', sameShip: true, addr: '', location: '', currency: 'PKR',"),
 ("      <h4>Address details</h4>\n      <div class=\"claddr\">",
  "      <h4>📍 Address &amp; location</h4>\n      <div class=\"grid g2\">${L('Address', TA('addr', 2, 'Building / villa / office no., street, area, city'))}${L('Location', `<div style=\"display:flex;gap:6px\">${I('location', { ph: 'Area, city — or paste a Google Maps link' })}<button class=\"btn\" type=\"button\" title=\"Open in Google Maps\" onclick=\"CLADDR.openMap(document.querySelector('[data-c=location]').value, document.querySelector('[data-c=addr]').value)\">🗺️ Map</button></div>`)}</div>\n      <p class=\"hint\" style=\"margin-top:4px\">Imported from the Address / Location columns of your Excel sheet. If the sheet only has Bill to lines, the address is taken from them.</p>\n      <h4>Bill to / Ship to <small class=\"muted\" style=\"font-weight:400\">(printed on quotations and invoices)</small></h4>\n      <div class=\"claddr\">"),
 ("  w.address = [1, 2, 3, 4, 5].map(i => String(w['bill' + i] || '').trim()).filter(Boolean).join('\\n');\n  w.shipTo",
  "  w.addr = String(w.addr || '').trim(); w.location = String(w.location || '').trim();\n  if (!w.addr && window.CLADDR) w.addr = CLADDR.fromBill(w);\n  if (![1, 2, 3, 4, 5].some(i => String(w['bill' + i] || '').trim()) && w.addr) { const AL = w.addr.split('\\n').map(x => x.trim()).filter(Boolean); [1, 2, 3, 4, 5].forEach(i => { w['bill' + i] = AL[i - 1] || ''; if (w.sameShip) w['ship' + i] = w['bill' + i]; }); }\n  w.address = [1, 2, 3, 4, 5].map(i => String(w['bill' + i] || '').trim()).filter(Boolean).join('\\n');\n  w.shipTo"),
 ("const EXTRA = [['Mobile / WhatsApp', 'phone'],", "const EXTRA = [['Address', 'addr'], ['Location', 'location'], ['Mobile / WhatsApp', 'phone'],"),
 ("  const H = rows[hi].map(h => HMAP[String(h || '').trim().toLowerCase()] || null);",
  "  let seenName = false;\n  const H = rows[hi].map((h, ci) => { const t = String(h || '').trim().toLowerCase().replace(/\\s+/g, ' '); let k = HMAP[t] || null;\n    if (!k) { if (/^(full |site |street |billing |customer |client |postal |mailing |office |physical |delivery )?(address|addr\\.?)( line)?( ?\\d)?$|^street( address| name)?$|^(building|villa|flat|apartment|plot|house)( no\\.?| number| name)?$|^p\\.?o\\.? ?box$/.test(t)) k = '_addr' + ci;\n      else if (/^(location|site location|area|city|emirate|state|province|region|district|community|town|sector|country|zone|google ?maps?( link| location| url)?|maps?( link| url| location)?|location link|coordinates|lat ?\\/ ?long|latitude ?, ?longitude|gps( location)?|pin location)$/.test(t)) k = '_loc' + ci;\n      else if (/^(customer name|client|client name|name|company name|account name|party name)$/.test(t)) k = 'name';\n      else if (/^(phone|mobile|mobile no\\.?|mobile number|cell|contact no\\.?|contact number|phone no\\.?|phone number|whatsapp|whatsapp no\\.?|tel|telephone)$/.test(t)) k = 'phone';\n      else if (/^(e-?mail|email address|e-mail address)$/.test(t)) k = 'email';\n      else if (/^(contact|contact person|contact name|attention)$/.test(t)) k = 'primaryContact'; }\n    if (k === 'name') { if (seenName) return null; seenName = true; } return k; });"),
 ("    o.address = [1, 2, 3, 4, 5].map(i => o['bill' + i] || '').filter(Boolean).join('\\n');\n    o.shipTo = [1, 2, 3, 4, 5].map(i => o['ship' + i] || '').filter(Boolean).join('\\n');",
  "    const AK = Object.keys(o).filter(k => /^_addr\\d+$/.test(k)).sort((a, b) => a.slice(5) - b.slice(5)), LK = Object.keys(o).filter(k => /^_loc\\d+$/.test(k)).sort((a, b) => a.slice(4) - b.slice(4));\n    const aParts = AK.map(k => String(o[k]).trim()).filter(Boolean), lParts = LK.map(k => String(o[k]).trim()).filter(Boolean); AK.concat(LK).forEach(k => delete o[k]);\n    { const full = aParts.slice(); lParts.forEach(x => { if (window.CLADDR && CLADDR.isUrl(x)) return; if (/^-?\\d{1,2}\\.\\d+\\s*,\\s*-?\\d{1,3}\\.\\d+$/.test(x)) return; if (!full.join(', ').toLowerCase().includes(x.toLowerCase())) full.push(x); }); if (full.length) o.addr = full.join(', '); }\n    const lUrl = lParts.find(x => window.CLADDR && CLADDR.isUrl(x)), lTxt = lParts.filter(x => x !== lUrl);\n    if (lTxt.length || lUrl) o.location = [lTxt.filter((x, i, A) => A.findIndex(y => y.toLowerCase() === x.toLowerCase()) === i).join(', '), lUrl].filter(Boolean).join(' — ');\n    if (o.addr && ![1, 2, 3, 4, 5].some(i => o['bill' + i])) { const parts = o.addr.split(/\\s*,\\s*/); const L5 = parts.length > 5 ? parts.slice(0, 4).concat(parts.slice(4).join(', ')) : parts; L5.forEach((x, i) => o['bill' + (i + 1)] = x); }\n    o.address = [1, 2, 3, 4, 5].map(i => o['bill' + i] || '').filter(Boolean).join('\\n');\n    o.shipTo = [1, 2, 3, 4, 5].map(i => o['ship' + i] || '').filter(Boolean).join('\\n');\n    if (!o.addr && window.CLADDR) o.addr = CLADDR.fromBill(o);\n    if (!o.location && window.CLADDR) { const ct = CLADDR.city([o.addr, o.address].join('\\n')); if (ct) { const co = CLADDR.country(ct); o.location = co && co !== ct && !new RegExp(co, 'i').test(o.addr || '') ? ct + ', ' + co : ct; } }\n    o._addrV = 1;"),
 ("<th>Main Email</th><th>TRN</th><th>Terms</th><th style=\"text-align:right\">Balance</th></tr></thead><tbody>",
  "<th>Main Email</th><th>Address</th><th>Location</th><th>TRN</th><th style=\"text-align:right\">Balance</th></tr></thead><tbody>"),
 ("<td>${esc(o.email || '')}</td><td>${esc(o.trn || '')}</td><td>${esc(o.terms || '')}</td><td style=\"text-align:right\">${esc(fm2(o.openingBal))}</td></tr>`).join('')}",
  "<td>${esc(o.email || '')}</td><td style=\"min-width:200px\">${esc(o.addr || '')}</td><td style=\"min-width:120px\">${esc((o.location || '').replace(/\\s—\\s.*$/, ''))}${o.location && / — /.test(o.location) ? ' 🗺️' : ''}</td><td>${esc(o.trn || '')}</td><td style=\"text-align:right\">${esc(fm2(o.openingBal))}</td></tr>`).join('')}"),
 ("    <div class=\"qv-sec\"><h4>Billing</h4>${row('Bill to',",
  "    ${c.addr || c.location ? `<div class=\"qv-sec\"><h4>Address &amp; location</h4>${row('Address', esc(c.addr || '').replace(/\\n/g, '<br>'))}${row('Location', esc(window.CLADDR && CLADDR.isUrl(c.location) ? 'Map link' : (c.location || '').replace(/\\s—\\s.*$/, '')))}${row('', `<a href=\"${esc(window.CLADDR ? CLADDR.mapUrl(c.location, c.addr) : '#')}\" target=\"_blank\" rel=\"noopener\">🗺️ Open in Google Maps</a>`)}</div>` : ''}\n    <div class=\"qv-sec\"><h4>Billing</h4>${row('Bill to',"),
 ("c.trn, c.address, c.rep, c.terms, c.site].join(' ').toLowerCase().includes(f)));",
  "c.trn, c.address, c.addr, c.location, c.rep, c.terms, c.site].join(' ').toLowerCase().includes(f)));"),
 ("${!parent && !(c.company && key(c.company) !== key(short)) ? esc((c.address || '').split('\\n').filter(l => key(l) !== key(nm) && !/TRN/i.test(l)).slice(0, 1).join('') || '') : ''}</small>",
  "${!parent && !(c.company && key(c.company) !== key(short)) && !(c.addr || c.location) ? esc((c.address || '').split('\\n').filter(l => key(l) !== key(nm) && !/TRN/i.test(l)).slice(0, 1).join('') || '') : ''}${c.addr || c.location ? `<span class=\"cl-loc\" title=\"${esc(c.addr || '')}\">📍 ${esc([c.location && !(window.CLADDR && CLADDR.isUrl(c.location)) ? c.location.replace(/\\s—\\s.*$/, '') : '', !c.location || (window.CLADDR && CLADDR.isUrl(c.location)) ? (c.addr || '').split(/,|\\n/).slice(0, 2).join(',') : ''].filter(Boolean).join(''))}</span>` : ''}</small>"),
 ("Search customer, company, contact, phone, email, TRN, address…", "Search customer, company, contact, phone, email, TRN, address, location…"),
]
for a, b in AD:
    assert s.count(a) == 1, ('AD', s.count(a), a[:90])
    s = s.replace(a, b)
s = s.replace('</style>', '.cl-loc{display:block;color:#5f6b66;font-size:11.5px;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:320px}\n</style>', 1)

AD2 = [
 ("if (rows.slice(0, 10).some(r => r.some(v => String(v).trim().toLowerCase() === 'customer'))) best = rows; });\n  return best || [];",
  "if (rows.slice(0, 10).some(r => r.some(v => NAMEHDR.test(String(v).trim().toLowerCase().replace(/\\s+/g, ' '))))) best = rows; });\n  return best || [];"),
 ("  const hi = rows.findIndex(r => r.some(v => String(v).trim().toLowerCase() === 'customer')); if (hi < 0) return { err: 'Could not find a \"Customer\" column in the file.' };",
  "  const hi = rows.slice(0, 15).findIndex(r => r.some(v => NAMEHDR.test(String(v).trim().toLowerCase().replace(/\\s+/g, ' ')))); if (hi < 0) return { err: 'Could not find a customer name column in the file. Please name the column \"Customer\" (or \"Name\" / \"Client Name\").' };"),
 ("async function readRows(file) {", "const NAMEHDR = /^(customer|customer name|client|client name|name|company name|account name|party name)$/;\nasync function readRows(file) {"),
]
for a, b in AD2:
    assert s.count(a) == 1, ('AD2', s.count(a), a[:90])
    s = s.replace(a, b)

_mp = "<td>${esc(o.contact || '')}</td><td>${esc(o.mainPhone || '')}</td><td>${esc(o.email || '')}</td><td style=\"min-width:200px\">"
assert s.count(_mp) == 1, ('mp', s.count(_mp))
s = s.replace(_mp, _mp.replace("esc(o.mainPhone || '')", "esc(o.mainPhone || o.phone || '')"))

# ---- letterhead heading (size / bold / colour, Arabic & Urdu) on quotations, invoices, receipts, proposals, newsletters ----
def _between(src, a, b, new, tag):
    i = src.find(a); assert i >= 0 and src.find(a, i + 1) < 0, (tag, 'start', src.count(a))
    j = src.find(b, i); assert j > i, (tag, 'end')
    return src[:i] + new + src[j + len(b):]
s = _between(s, "    try { doc.addImage(logo, 'PNG', M, 11, 19, 19); } catch (e) { }\n    const ct = [c.phone && 'Ph: ' + c.phone,",
  "    doc.setFillColor(...acc); doc.rect(M, 35.2, W - 2 * M, .6, 'F');\n",
  "    if (window.QPLH) QPLH.header(doc, c, { M, W, logo, ly: 11, ls: 19, nx: M + 23, ny: 19.5, ty: 25, tsz: 8.3, cy: 14, barY: 33, bars: [[33, 1.6], [35.2, .6, 'acc']], clean, ct: [c.phone && 'Ph: ' + c.phone, c.email, c.web, c.ntn && (c.taxIdLabel || 'NTN') + ': ' + c.ntn].filter(Boolean) });\n", 'LHq')
s = _between(s, "    try { doc.addImage(logo, 'PNG', M, 10, 18, 18); } catch (e) { }\n    doc.setFont('helvetica', 'bold'); QPfit(doc, clean(c.name), W - 2 * M - 22 - 52, 15);",
  "doc.setFillColor(...acc); doc.rect(M, 33, CW, .5, 'F');\n",
  "    if (window.QPLH) QPLH.header(doc, c, { M, W, logo, ly: 10, ls: 18, nx: M + 22, ny: 18.5, ty: 24, tsz: 8.2, cy: 13, barY: 31, bars: [[31, 1.4], [33, .5, 'acc']], clean, ct: [c.phone && 'Ph: ' + c.phone, c.email, c.web].filter(Boolean) });\n", 'LHn')
s = _between(s, "    try { doc.addImage(logo, 'PNG', M, 11, 19, 19); } catch (e) { }\n    doc.setFont('helvetica', 'bold'); QPfit(doc, clean(c.name), W - 2 * M - 23 - 52, 15);",
  "doc.setFillColor(...acc); doc.rect(M, 35.2, CW, .6, 'F');\n",
  "    if (window.QPLH) QPLH.header(doc, c, { M, W, logo, ly: 11, ls: 19, nx: M + 23, ny: 19.5, ty: 25, tsz: 8.3, cy: 14, barY: 33, bars: [[33, 1.6], [35.2, .6, 'acc']], clean, ct: [c.phone && 'Ph: ' + c.phone, c.email, c.web].filter(Boolean) });\n", 'LHp')
for k, f in [('__F_NASKH_R__','NotoNaskhArabic-Regular'),('__F_NASKH_B__','NotoNaskhArabic-Bold'),('__F_NAST_R__','NotoNastaliqUrdu-Regular'),('__F_NAST_B__','NotoNastaliqUrdu-Bold')]:
    import base64 as _b64
    assert s.count(k) == 1, k
    s = s.replace(k, _b64.b64encode(open('/home/claude/fonts/' + f + '.woff2','rb').read()).decode())

# ---- signatures page on inspection (classic) and certificate (classic) PDFs ----
for a, b in [("async function buildPDF(r) {\n  await preload(mediaIds(r));", "async function buildPDF(r) { const d = await buildPDF0(r); if (window.QPRS) QPRS.append(d, r, 'insp'); return d; }\nasync function buildPDF0(r) {\n  await preload(mediaIds(r));"),
             ("function buildPDF(ct) {\n", "function buildPDF(ct) { const d = buildPDF0(ct); if (window.QPRS) QPRS.append(d, ct, 'cert'); return d; }\nfunction buildPDF0(ct) {\n")]:
    assert s.count(a) == 1, ('SG', s.count(a), a[:50]); s = s.replace(a, b)

# ---- "Inspection Reports" renamed "Monthly Inspection Reports" ----
for a, b, n in [
  ("`<a onclick=\"INSP.new('${id}')\">🔍 Inspection report</a>`", "`<a onclick=\"INSP.new('${id}')\">🔍 Monthly inspection report</a>`", 1),
  ('<a data-v="insp">🔍 <span>Inspection Reports</span></a>', '<a data-v="insp">🔍 <span>Monthly Inspection Reports</span></a>', 1),
  ("openModal(`<h2>New inspection report</h2>", "openModal(`<h2>New monthly inspection report</h2>", 1),
  ("const fileName = (r) => ('Inspection Report ' +", "const fileName = (r) => ('Monthly Inspection Report ' +", 1),
  ("<div class=\"top\"><h1>🔍 Inspection Reports</h1>", "<div class=\"top\"><h1>🔍 Monthly Inspection Reports</h1>", 1),
  ("b.innerHTML = '🔍 Inspection report';", "b.innerHTML = '🔍 Monthly inspection report';", 1),
  ("<h4>🔍 Inspection reports (${L.length})</h4>", "<h4>🔍 Monthly inspection reports (${L.length})</h4>", 1),
  (">🔍 New inspection report</button>", ">🔍 New monthly inspection report</button>", 1),
  ("['Inspection reports', s.insp && s.insp.reports]", "['Monthly inspection reports', s.insp && s.insp.reports]", 1),
  ("reportTitle || 'Inspection Report'", "reportTitle || 'Monthly Inspection Report'", 2),
  ("t.reportTitle = 'Inspection Report';", "t.reportTitle = 'Monthly Inspection Report';", 1),
]:
    assert s.count(a) == n, ('MIR', s.count(a), a[:60]); s = s.replace(a, b)
import sys; sys.path.insert(0,'/home/claude/tools'); from brand import recolor
s=s.replace("'Heading bar (navy)'","'Heading bar (green)'")
s,_n=recolor(s)
print('recoloured',_n)
open('/home/claude/biz/index.html','w').write(s)
print('built')
