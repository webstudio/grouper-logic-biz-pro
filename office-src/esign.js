/* ================= Digital signatures: company signature & stamp, on-screen signing, customer acceptance, verification code + QR ================= */
(function () {
'use strict';
const X = window.QPX; if (!X) return;
const { esc, $, $$, toast, openModal, closeModal, today, fdate } = X;
const S = () => X.S, co = (id) => X.co(id) || S().companies[0];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const p2 = (n) => String(n).padStart(2, '0');
const dt = (t) => { if (!t) return ''; const d = new Date(t); return `${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}, ${p2(d.getHours())}:${p2(d.getMinutes())}`; };
const okImg = (s) => typeof s === 'string' && /^data:image\/(png|jpe?g);base64,/.test(s) ? s : '';
const set = () => { const s = S().settings; s.esign = s.esign || { verify: true }; return s.esign; };

/* ---------- which document, its source record, fingerprint ---------- */
const KLBL = { quote: 'Quotation', invoice: 'Invoice', proposal: 'Proposal', receipt: 'Payment receipt' };
const PRE = { quote: 'QT', invoice: 'IN', proposal: 'PR', receipt: 'RC' };
function kindOf(o) {
  if (o && o._doc && /RECEIPT/i.test(o._doc.title || '')) return 'receipt';
  if ((S().proposals || []).some(x => x.id === o.id)) return 'proposal';
  if ((S().invoices || []).some(x => x.id === o.id)) return 'invoice';
  return 'quote';
}
function srcOf(o, kind) {
  kind = kind || kindOf(o);
  if (kind === 'receipt') { for (const v of S().invoices || []) { const p = (v.payments || []).find(x => x.id === o.id); if (p) return p; } return null; }
  const L = kind === 'proposal' ? S().proposals : kind === 'invoice' ? S().invoices : S().quotes;
  return (L || []).find(x => x.id === o.id) || null;
}
const grandOf = (kind, o) => { try { if (kind === 'receipt') return Number((o.items && o.items[0] && o.items[0].rate) || o.amount || 0); return X.calc(o).grand; } catch (e) { return 0; } };
function fnv(s) { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(36).toUpperCase(); }
const mny = (kind, o) => { const c = co(o.companyId), cur = o.currency || c.currency || S().settings.currency || 'Rs.'; return cur + ' ' + Number(grandOf(kind, o) || 0).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 }); };
const clientName = (o) => String((o.client && o.client.name) || '').trim();
const digest = (kind, o) => fnv([kind, o.no || '', o.date || '', clientName(o), Number(grandOf(kind, o) || 0).toFixed(2)].join('|'));
const AL = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function newCode(kind) { const r = new Uint32Array(8); (window.crypto || {}).getRandomValues ? crypto.getRandomValues(r) : r.forEach((_, i) => r[i] = Math.random() * 1e9); const s = [...r].map(n => AL[n % AL.length]).join(''); return PRE[kind] + '-' + s.slice(0, 4) + '-' + s.slice(4); }
let saveT = 0; const later = () => { clearTimeout(saveT); saveT = setTimeout(() => X.save(true), 400); };

/* our signature for a document: an explicit one, or the company's automatic signature */
function ours(o) {
  const kind = kindOf(o), src = srcOf(o, kind) || o, c = co(o.companyId); let e = src.esign;
  if ((!e || e.auto) && c.autoSign && okImg(c.sigImg)) {
    const d = digest(kind, o);
    if (!e || e.digest !== d || e.by !== (o.signName || '')) { e = src.esign = { auto: true, sig: 'company', stamp: c.autoStamp !== false && !!okImg(c.stampImg), by: o.signName || '', title: o.signTitle || '', at: Date.now(), code: (e && e.code) || newCode(kind), digest: d }; later(); }
  } else if (e && e.auto && !(c.autoSign && okImg(c.sigImg))) { delete src.esign; later(); e = null; }
  if (!e) return null;
  return { img: e.sig === 'company' ? okImg(c.sigImg) : okImg(e.sig), stamp: e.stamp ? okImg(c.stampImg) : '', by: e.by || o.signName || '', title: e.title || o.signTitle || '', at: e.at, code: e.code, kind, changed: !e.auto && e.digest && e.digest !== digest(kind, o) };
}
function cust(o) { const src = srcOf(o) || o, s = src.custSign; return s && okImg(s.sig) ? { img: s.sig, name: s.name || '', at: s.at, via: s.via } : null; }
const has = (o) => { try { return !!(ours(o) || cust(o)); } catch (e) { return false; } };

/* ---------- verification text, link, QR ---------- */
const onServer = () => !!(window.BPSYNC && BPSYNC.st && BPSYNC.st.on && /^https?:/.test(location.protocol));
// a link in the QR code only when it reaches the Biz Pro server from any phone: the address set in Signatures & stamps,
// or the office app's own address when it is a public website (not a preview, this computer or a local network)
const isPublic = (u) => /^https?:\/\/[^/]+/i.test(u) && !/^https?:\/\/(localhost|127\.|0\.0\.0\.0|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|\[)|claudeusercontent|claude\.ai|\.local(:|\/|$)|^app:|^file:/i.test(u);
function verifyBase() { const s = set(); if (s.url && isPublic(s.url)) return s.url.replace(/\/+$/, ''); if (onServer() && isPublic(location.origin)) return location.origin; return ''; }
const verifyUrl = (code) => verifyBase() + '/verify/' + encodeURIComponent(code);
function verifyText(o, g) {
  if (verifyBase()) return verifyUrl(g.code);
  const c = co(o.companyId);
  return ['DIGITALLY SIGNED DOCUMENT', c.name, KLBL[g.kind] + ' ' + (o.no || ''), 'Date: ' + fdate(o.date), 'Client: ' + clientName(o), 'Amount: ' + mny(g.kind, o), 'Signed by: ' + g.by + ', ' + dt(g.at), 'Code: ' + g.code].join('\n');
}
const qrCache = {};
function qr(text) {
  if (qrCache[text]) return qrCache[text];
  try {
    const q = window.QRGEN(0, /^https?:/.test(text) ? 'M' : 'L'); q.addData(text); q.make();
    const n = q.getModuleCount(), sc = 8, pad = 2, cv = document.createElement('canvas'); cv.width = cv.height = (n + pad * 2) * sc;
    const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.fillStyle = '#0b3d22';
    for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) x.fillRect((k + pad) * sc, (r + pad) * sc, sc, sc);
    return (qrCache[text] = cv.toDataURL('image/png'));
  } catch (e) { return ''; }
}
// width / height read straight from the PNG / JPEG header, so the first PDF already fits signatures correctly
function sizeOf(src) {
  try {
    const b64 = String(src).split(',')[1] || '';
    if (/^data:image\/png/.test(src)) { const h = atob(b64.slice(0, 44)); const u = (i) => (h.charCodeAt(i) << 24 | h.charCodeAt(i + 1) << 16 | h.charCodeAt(i + 2) << 8 | h.charCodeAt(i + 3)) >>> 0; return [u(16) || 3, u(20) || 1]; }
    const h = atob(b64.slice(0, Math.min(b64.length, 120000)).replace(/=+$/, '').slice(0, Math.floor(Math.min(b64.length, 120000) / 4) * 4));
    for (let i = 2; i < h.length - 9;) { if (h.charCodeAt(i) !== 0xFF) { i++; continue; } const m = h.charCodeAt(i + 1), len = h.charCodeAt(i + 2) << 8 | h.charCodeAt(i + 3);
      if (m >= 0xC0 && m <= 0xC3) return [h.charCodeAt(i + 7) << 8 | h.charCodeAt(i + 8), h.charCodeAt(i + 5) << 8 | h.charCodeAt(i + 6)]; i += 2 + len; }
  } catch (e) { }
  return [3, 1];
}
function fit(src, w, h) { const [iw, ih] = sizeOf(src), r = Math.min(w / iw, h / ih); return [iw * r, ih * r]; }
const fmtOf = (s) => /^data:image\/png/.test(s) ? 'PNG' : 'JPEG';

/* ---------- PDF (jsPDF) ---------- */
// L = { rx, rw, lx, lw, y, showLeft } – the right line is ours, the left line the customer's; y = line position
function pdfSign(doc, o, L) {
  const g = ours(o), cs = cust(o);
  if (g && g.stamp) { try { doc.saveGraphicsState(); doc.setGState(new doc.GState({ opacity: .85 })); } catch (e) { } const [w, h] = fit(g.stamp, 27, 27); try { doc.addImage(g.stamp, fmtOf(g.stamp), L.rx - w * .62, L.y - h - 1.5, w, h); } catch (e) { } try { doc.restoreGraphicsState(); } catch (e) { } }
  if (g && g.img) { const [w, h] = fit(g.img, L.rw - 6, 16); try { doc.addImage(g.img, fmtOf(g.img), L.rx + (L.rw - w) / 2, L.y - h - 0.8, w, h); } catch (e) { } }
  if (g) { doc.setFont('helvetica', 'normal'); doc.setFontSize(6.6); doc.setTextColor(0, 105, 56); doc.text('Digitally signed ' + dt(g.at).replace(',', ''), L.rx + L.rw / 2, L.y + 12, { align: 'center' }); }
  if (cs) {
    if (!L.showLeft) { doc.setDrawColor(70); doc.setLineWidth(.3); doc.line(L.lx, L.y, L.lx + L.lw, L.y); doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor(40); doc.text('Accepted by customer', L.lx + L.lw / 2, L.y + 4.5, { align: 'center' }); }
    const [w, h] = fit(cs.img, L.lw - 6, 16); try { doc.addImage(cs.img, fmtOf(cs.img), L.lx + (L.lw - w) / 2, L.y - h - 0.8, w, h); } catch (e) { }
    doc.setFont('helvetica', 'normal'); doc.setFontSize(6.6); doc.setTextColor(0, 105, 56);
    doc.text((cs.name ? cs.name + ' – ' : '') + 'signed ' + dt(cs.at).replace(',', '') + (cs.via === 'customer-app' ? ' (online)' : ''), L.lx + L.lw / 2, L.y + 12, { align: 'center' });
  }
  doc.setTextColor(40);
}
function pdfVerify(doc, o, x, y, w) {
  const g = ours(o); if (!g || set().verify === false) return 0;
  const W = w || 182, img = qr(verifyText(o, g));
  doc.setDrawColor(198, 201, 204); doc.setLineWidth(.25); doc.setFillColor(246, 250, 247); doc.roundedRect(x, y, W, 25, 2, 2, 'FD');
  if (img) try { doc.addImage(img, 'PNG', x + 1.5, y + 1.5, 22, 22); } catch (e) { }
  doc.setFont('helvetica', 'bold'); doc.setFontSize(8.4); doc.setTextColor(0, 105, 56); doc.text('Digitally signed document', x + 27, y + 7);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(7.4); doc.setTextColor(60);
  doc.text(`Signed by ${g.by}${g.title ? ', ' + g.title : ''} on ${dt(g.at)}.`, x + 27, y + 11.6);
  doc.text('Verification code: ', x + 27, y + 16); const cw = doc.getTextWidth('Verification code: '); doc.setFont('courier', 'bold'); doc.setFontSize(8.6); doc.setTextColor(0, 105, 56); doc.text(g.code, x + 27 + cw, y + 16);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(6.8); doc.setTextColor(110);
  doc.text(verifyBase() ? 'Scan the QR code or open ' + verifyUrl(g.code).replace(/^https?:\/\//, '') + ' to check this document.' : 'Scan the QR code to read the signed details, or ask us to confirm the code.', x + 27, y + 20.4, { maxWidth: W - 30 });
  doc.setTextColor(40);
  return 29;
}

/* ---------- HTML preview / print ---------- */
function htmlSign(o, showLeft, leftLabel, leftSmall) {
  const g = ours(o), cs = cust(o);
  const sig = (src, h) => src ? `<img src="${src}" style="position:absolute;left:50%;bottom:100%;transform:translateX(-50%);max-width:92%;max-height:${h || 16}mm;margin-bottom:1mm">` : '';
  const left = cs ? `<div style="position:relative">${sig(cs.img)}<b>${esc(cs.name || 'Customer')}</b><br><small style="color:#006938">Accepted ${esc(dt(cs.at))}${cs.via === 'customer-app' ? ' (online)' : ''}</small></div>`
    : showLeft ? `<div>${esc(leftLabel || '')}<br><small style="color:#777">${esc(leftSmall || 'Signature & Stamp')}</small></div>` : '<span></span>';
  const right = `<div style="position:relative">${g && g.stamp ? `<img src="${g.stamp}" style="position:absolute;left:-17mm;bottom:calc(100% - 4mm);width:27mm;opacity:.85">` : ''}${g ? sig(g.img) : ''}<b>${esc(g ? g.by : o.signName || '')}</b><br><small style="color:#777">${esc(g ? g.title : o.signTitle || '')}</small>${g ? `<br><small style="color:#006938;font-size:7pt">Digitally signed ${esc(dt(g.at))}</small>` : ''}</div>`;
  return `<div class="sign" style="${g || cs ? 'margin-top:22mm' : ''}">${left}${right}</div>${htmlVerify(o)}`;
}
function htmlVerify(o) {
  const g = ours(o); if (!g || set().verify === false) return '';
  const img = qr(verifyText(o, g));
  return `<div style="display:flex;gap:3mm;align-items:center;margin-top:7mm;border:1px solid #c6c9cc;background:#f6faf7;border-radius:2mm;padding:2mm 3mm;page-break-inside:avoid">${img ? `<img src="${img}" style="width:22mm;height:22mm">` : ''}
    <div style="font-size:7.6pt;line-height:1.5;color:#444"><b style="color:#006938;font-size:8.6pt">Digitally signed document</b><br>Signed by ${esc(g.by)}${g.title ? ', ' + esc(g.title) : ''} on ${esc(dt(g.at))}.<br>Verification code: <b style="font-family:Consolas,monospace;color:#006938;font-size:9pt">${esc(g.code)}</b><br><span style="color:#777">${verifyBase() ? 'Scan the QR code or open ' + esc(verifyUrl(g.code).replace(/^https?:\/\//, '')) + ' to check this document.' : 'Scan the QR code to read the signed details, or ask us to confirm the code.'}</span></div></div>`;
}

/* ---------- signature pad ---------- */
function pad(cv) {
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = r.width * dpr; cv.height = r.height * dpr;
  const x = cv.getContext('2d'); x.scale(dpr, dpr); x.lineWidth = 2.6; x.lineCap = x.lineJoin = 'round'; x.strokeStyle = '#0b3d22';
  let on = false, used = false, lx = 0, ly = 0; const pt = (e) => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  cv.onpointerdown = (e) => { on = used = true; [lx, ly] = pt(e); cv.setPointerCapture(e.pointerId); x.beginPath(); x.arc(lx, ly, 1.2, 0, 7); x.fill(); };
  cv.onpointermove = (e) => { if (!on) return; const [a, b] = pt(e); x.beginPath(); x.moveTo(lx, ly); x.lineTo(a, b); x.stroke(); lx = a; ly = b; };
  cv.onpointerup = cv.onpointercancel = () => { on = false; };
  cv.style.touchAction = 'none';
  return { used: () => used, clear: () => { x.clearRect(0, 0, cv.width, cv.height); used = false; }, png: () => trim(cv) };
}
function trim(cv) { // crop to the ink
  const x = cv.getContext('2d'), { width: W, height: H } = cv, d = x.getImageData(0, 0, W, H).data; let t = H, l = W, r = 0, b = 0;
  for (let y = 0; y < H; y++) for (let k = 0; k < W; k++) if (d[(y * W + k) * 4 + 3] > 10) { if (y < t) t = y; if (y > b) b = y; if (k < l) l = k; if (k > r) r = k; }
  if (r <= l) return cv.toDataURL('image/png');
  const m = 6, o = document.createElement('canvas'); o.width = r - l + m * 2; o.height = b - t + m * 2; o.getContext('2d').drawImage(cv, l - m, t - m, o.width, o.height, 0, 0, o.width, o.height);
  return o.toDataURL('image/png');
}
// uploaded photo of a signature / stamp: make the white paper transparent and keep it small
function cleanUpload(file, maxW, keepColour) {
  return new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => { const im = new Image(); im.onload = () => {
    const sc = Math.min(1, maxW / im.width), cv = document.createElement('canvas'); cv.width = Math.round(im.width * sc); cv.height = Math.round(im.height * sc);
    const x = cv.getContext('2d'); x.drawImage(im, 0, 0, cv.width, cv.height); const id = x.getImageData(0, 0, cv.width, cv.height), d = id.data;
    for (let i = 0; i < d.length; i += 4) { const br = (d[i] + d[i + 1] + d[i + 2]) / 3; if (br > 215) d[i + 3] = 0; else if (br > 170) d[i + 3] = Math.round(d[i + 3] * (215 - br) / 45); if (!keepColour && d[i + 3]) { d[i] = Math.min(d[i], 40); d[i + 1] = Math.min(d[i + 1], 60); d[i + 2] = Math.min(d[i + 2], 50); } }
    x.putImageData(id, 0, 0); res(trim(cv)); }; im.onerror = () => rej(new Error('Not an image')); im.src = fr.result; }; fr.readAsDataURL(file); });
}
const pickFile = () => new Promise(r => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/png,image/jpeg'; i.onchange = () => r(i.files[0]); i.click(); });

/* ---------- automatic round company stamp ---------- */
function makeStamp(c) {
  const N = 600, cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d'), col = c.color || '#006938', cx = N / 2;
  x.strokeStyle = x.fillStyle = col; x.lineWidth = 14; x.beginPath(); x.arc(cx, cx, 284, 0, 7); x.stroke(); x.lineWidth = 5; x.beginPath(); x.arc(cx, cx, 258, 0, 7); x.stroke(); x.beginPath(); x.arc(cx, cx, 168, 0, 7); x.stroke();
  const arc = (txt, r, top, size) => { x.font = `bold ${size}px Arial, Helvetica, sans-serif`; const chars = [...txt], ws = chars.map(ch => x.measureText(ch).width), tot = ws.reduce((a, b) => a + b, 0) + chars.length * size * .08, ang = tot / r; let a = (top ? -Math.PI / 2 : Math.PI / 2) - (top ? ang : -ang) / 2;
    chars.forEach((ch, i) => { const w = ws[i] + size * .08, mid = a + (top ? 1 : -1) * w / 2 / r; x.save(); x.translate(cx + r * Math.cos(mid), cx + r * Math.sin(mid)); x.rotate(mid + (top ? Math.PI / 2 : -Math.PI / 2)); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ch, 0, 0); x.restore(); a += (top ? 1 : -1) * w / r; }); };
  let name = String(c.name || '').toUpperCase().replace(/&/g, 'AND'), size = 40; x.font = `bold ${size}px Arial`; while (size > 20 && x.measureText(name).width > 2 * Math.PI * 213 * .58) { size -= 1; x.font = `bold ${size}px Arial`; }
  if (x.measureText(name).width > 2 * Math.PI * 213 * .6) name = name.slice(0, 48) + '…';
  arc(name, 213, true, size);
  const addr = String(c.address || ''), place = /dubai/i.test(addr) ? 'DUBAI - U.A.E' : /abu dhabi/i.test(addr) ? 'ABU DHABI - U.A.E' : /sharjah/i.test(addr) ? 'SHARJAH - U.A.E' : /rawalpindi/i.test(addr) ? 'RAWALPINDI - PAKISTAN' : /islamabad/i.test(addr) ? 'ISLAMABAD - PAKISTAN' : /lahore/i.test(addr) ? 'LAHORE - PAKISTAN' : /pakistan|pk\b/i.test(addr + (c.currency || '')) || /rs/i.test(c.currency || '') ? 'PAKISTAN' : 'U.A.E';
  arc('★  ' + place + '  ★', 213, false, 32);
  const ini = String(c.initials || c.name.split(/\s+/).map(w => w[0]).join('').slice(0, 3)).toUpperCase();
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'bold 104px Georgia, serif'; x.fillText(ini, cx, cx - 18);
  x.font = 'bold 28px Arial'; x.fillText('COMPANY STAMP', cx, cx + 66); x.fillRect(cx - 110, cx + 40, 220, 4);
  // slightly worn ink
  const id = x.getImageData(0, 0, N, N), d = id.data; for (let i = 3; i < d.length; i += 4) if (d[i] && Math.random() < .07) d[i] = Math.round(d[i] * (.35 + Math.random() * .5)); x.putImageData(id, 0, 0);
  return cv.toDataURL('image/png');
}

/* ---------- set-up page: signatures & stamps per company ---------- */
function vSetup() {
  const L = S().companies, sv = set();
  $('#main').innerHTML = `<div class="top"><h1>✍️ Signatures & stamps</h1><button class="btn" onclick="QPSIG.verifyTool()">🔎 Verify a document</button></div><div class="wrap">
    <p class="muted" style="margin-top:0">Add each company's signature and stamp once. Then sign quotations, invoices and proposals with the <b>✍️ Sign</b> button, or let them be signed automatically. Signed PDFs carry a verification code and a QR code.</p>
    <div class="card" style="display:flex;gap:18px;flex-wrap:wrap;align-items:center;margin-bottom:14px"><label style="display:flex;gap:8px;align-items:center;cursor:pointer"><input type="checkbox" id="esV" ${sv.verify !== false ? 'checked' : ''}> Show the verification code & QR code on signed PDFs</label>
      <div style="flex:1 1 100%;display:flex;gap:8px;align-items:flex-end;flex-wrap:wrap"><label class="f" style="margin:0;flex:1;min-width:260px"><span>Verification website (your Biz Pro server)</span><input class="i" id="esU" placeholder="https://biz.yourcompany.com" value="${esc(sv.url || '')}"></label><button class="btn" id="esUs">Save</button><button class="btn" id="esUt">Test link</button></div>
      <div class="muted" style="flex:1 1 100%;font-size:12.5px;margin-top:-6px">${verifyBase() ? `QR codes open <b>${esc(verifyBase())}/verify/…</b> – anyone can check a document from their phone.` : 'No public server address yet, so QR codes carry the signed details (company, document no., date, client, amount, signer, code) as text that any phone camera shows. Add your server address to make QR codes open the online verification page.'}</div></div>
    ${L.map(c => `<div class="card" style="margin-bottom:14px"><div style="display:flex;gap:12px;align-items:center;margin-bottom:12px"><img src="${X.logoOf(c)}" style="width:42px;height:42px;object-fit:contain;border-radius:8px"><div style="flex:1"><h3 style="margin:0">${esc(c.name)}</h3><div class="muted" style="font-size:12.5px">Signatory: ${esc(c.signName || '—')}${c.signTitle ? ' · ' + esc(c.signTitle) : ''} <a style="color:var(--g);cursor:pointer;font-weight:600" onclick="QPSIG.names('${c.id}')">edit</a></div></div></div>
      <div class="grid g2">
        <div><b style="font-size:13px">Signature</b><div class="es-box">${okImg(c.sigImg) ? `<img src="${c.sigImg}">` : '<span class="muted">No signature yet</span>'}</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn sm" onclick="QPSIG.drawCo('${c.id}')">✍️ Draw</button><button class="btn sm" onclick="QPSIG.upCo('${c.id}','sigImg')">📤 Upload photo</button>${okImg(c.sigImg) ? `<button class="btn sm ghost" onclick="QPSIG.rmCo('${c.id}','sigImg')">Remove</button>` : ''}</div></div>
        <div><b style="font-size:13px">Company stamp</b><div class="es-box">${okImg(c.stampImg) ? `<img src="${c.stampImg}" style="max-height:110px">` : '<span class="muted">No stamp yet</span>'}</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn sm" onclick="QPSIG.autoStamp('${c.id}')">⚙️ Make stamp</button><button class="btn sm" onclick="QPSIG.upCo('${c.id}','stampImg')">📤 Upload stamp</button>${okImg(c.stampImg) ? `<button class="btn sm ghost" onclick="QPSIG.rmCo('${c.id}','stampImg')">Remove</button>` : ''}</div></div></div>
      <div style="display:flex;gap:18px;flex-wrap:wrap;margin-top:12px;font-size:13.5px"><label style="display:flex;gap:7px;align-items:center;cursor:pointer"><input type="checkbox" data-co="${c.id}" data-k="autoSign" ${c.autoSign ? 'checked' : ''} ${okImg(c.sigImg) ? '' : 'disabled'}> Sign every quotation, invoice, proposal & receipt automatically</label>
        <label style="display:flex;gap:7px;align-items:center;cursor:pointer"><input type="checkbox" data-co="${c.id}" data-k="autoStamp" ${c.autoStamp !== false ? 'checked' : ''} ${okImg(c.stampImg) ? '' : 'disabled'}> Add the stamp to automatic signatures</label></div></div>`).join('')}
  </div>`;
  $('#esV').onchange = (e) => { set().verify = e.target.checked; X.save(true); toast('Saved'); };
  const urlIn = () => { let u = $('#esU').value.trim(); if (u && !/^https?:\/\//i.test(u)) u = 'https://' + u; return u.replace(/\/+$/, ''); };
  $('#esUs').onclick = () => { const u = urlIn(); if (u && !isPublic(u)) return toast('Use the public internet address of your server (not localhost or a local network address)'); set().url = u; X.save(true); toast(u ? 'Saved – QR codes now open ' + u : 'Saved – QR codes carry the details as text'); vSetup(); };
  $('#esUt').onclick = () => { const u = urlIn() || verifyBase(); if (!u) return toast('Enter the server address first'); window.open(u + '/verify/TEST-CODE-0000', '_blank'); };
  $$('[data-co]').forEach(i => i.onchange = () => { const c = co(i.dataset.co); c[i.dataset.k] = i.checked; X.save(true); toast('Saved'); });
}
const css = document.createElement('style'); css.textContent = `.es-box{height:120px;border:1.5px dashed var(--line);border-radius:10px;display:flex;align-items:center;justify-content:center;margin:6px 0 8px;background:#fafbfa}.es-box img{max-width:90%;max-height:96px;object-fit:contain}
.es-pad{width:100%;height:170px;border:1.5px dashed #9fb3a7;border-radius:10px;background:#fff;display:block;cursor:crosshair}.es-tabs{display:flex;gap:6px;margin:4px 0 14px;border-bottom:1px solid var(--line)}.es-tabs button{border:0;background:none;padding:9px 14px;font:inherit;font-weight:700;color:var(--mut);border-bottom:3px solid transparent;cursor:pointer}.es-tabs button.on{color:var(--g);border-bottom-color:var(--g)}
.es-ban{display:flex;gap:10px;align-items:center;flex-wrap:wrap;background:#eef7f1;border:1px solid #bcdcc6;border-radius:10px;padding:8px 12px;margin:0 0 12px;font-size:13px}.es-ban img{height:30px;max-width:90px;object-fit:contain;background:#fff;border-radius:4px}.es-ban.warn{background:#fff6e0;border-color:#f0d48a}
.btn.esBtn{border-color:var(--g);color:var(--g);font-weight:700}`;
document.head.appendChild(css);
function drawModal(title, note, onSave) {
  openModal(`<h2>${esc(title)}</h2><p class="s">${esc(note || 'Sign with a mouse, stylus or finger inside the box.')}</p><canvas class="es-pad" id="esPad"></canvas>
    <div style="display:flex;gap:10px;justify-content:space-between;margin-top:12px"><button class="btn" id="esClr">Clear</button><div style="display:flex;gap:10px"><button class="btn ghost" onclick="QP.closeModal()">Cancel</button><button class="btn pri" id="esOk">✓ Use this signature</button></div></div>`);
  const P = pad($('#esPad')); $('#esClr').onclick = P.clear; $('#esOk').onclick = () => { if (!P.used()) return toast('Please sign in the box first'); onSave(P.png()); closeModal(); };
}
function drawCo(id) { const c = co(id); drawModal('Signature – ' + c.name, 'This signature is used on documents signed for ' + c.name + '.', (png) => { c.sigImg = png; X.save(true); toast('Signature saved'); vSetup(); }); }
async function upCo(id, k) { const f = await pickFile(); if (!f) return; try { co(id)[k] = await cleanUpload(f, k === 'stampImg' ? 700 : 900, k === 'stampImg'); X.save(true); toast(k === 'stampImg' ? 'Stamp saved' : 'Signature saved – white background removed'); vSetup(); } catch (e) { toast(e.message); } }
function rmCo(id, k) { if (!confirm('Remove this ' + (k === 'stampImg' ? 'stamp' : 'signature') + '?')) return; const c = co(id); delete c[k]; if (k === 'sigImg') c.autoSign = false; X.save(true); vSetup(); }
function autoStamp(id) { const c = co(id); c.stampImg = makeStamp(c); X.save(true); toast('Stamp made from the company name – you can upload your real stamp instead'); vSetup(); }
function names(id) {
  const c = co(id);
  openModal(`<h2>Signatory – ${esc(c.name)}</h2><div class="grid g2"><label class="f">Name<input class="i" id="esN" value="${esc(c.signName || '')}"></label><label class="f">Designation<input class="i" id="esT" value="${esc(c.signTitle || '')}"></label></div>
    <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:12px"><button class="btn ghost" onclick="QP.closeModal()">Cancel</button><button class="btn pri" id="esOk">Save</button></div>`);
  $('#esOk').onclick = () => { c.signName = $('#esN').value.trim(); c.signTitle = $('#esT').value.trim(); X.save(true); closeModal(); vSetup(); };
}

/* ---------- ✍️ Sign button in the quotation, invoice and proposal editors ---------- */
const EDIT = { edit: 'quote', invedit: 'invoice', predit: 'proposal' };
function curDoc() {
  const kind = EDIT[X.view]; if (!kind) return null;
  const html = ($('#main .top') || {}).innerHTML || '', m = /'pdf',\s*'([^']+)'/.exec(html); if (!m) return null;
  const L = kind === 'proposal' ? S().proposals : kind === 'invoice' ? S().invoices : S().quotes, o = (L || []).find(x => x.id === m[1]);
  return o ? { kind, o } : null;
}
const docObj = (kind, o) => kind === 'invoice' && window.INV && INV._doc ? INV._doc(o) : o;
function refresh() { const d = curDoc(); if (d) X.go(X.view, d.o.id); }
function signModal(tab) {
  const d = curDoc(); if (!d) return; const { kind, o } = d, c = co(o.companyId), g = ours(docObj(kind, o)), cs = cust(o);
  const hasCo = !!okImg(c.sigImg), canAccept = kind !== 'invoice';
  openModal(`<h2>✍️ Sign ${KLBL[kind].toLowerCase()} ${esc(o.no || '')}</h2>
    <div class="es-tabs"><button data-t="co" class="${tab !== 'cu' ? 'on' : ''}">🏢 Company signature</button>${canAccept ? `<button data-t="cu" class="${tab === 'cu' ? 'on' : ''}">🤝 Customer signs here</button>` : ''}</div>
    <div id="esCo" style="${tab === 'cu' ? 'display:none' : ''}">
      ${g ? `<div class="es-ban"><b>✓ Signed</b> by ${esc(g.by)} · ${esc(dt(g.at))} · code <b style="font-family:monospace">${esc(g.code)}</b>${g.changed ? ' · <span style="color:#a76800">changed after signing</span>' : ''}</div>` : ''}
      <div class="grid g2"><label class="f">Signed by<input class="i" id="esBy" value="${esc((g && g.by) || o.signName || c.signName || '')}"></label><label class="f">Designation / company<input class="i" id="esTi" value="${esc((g && g.title) || o.signTitle || c.signTitle || c.name)}"></label></div>
      <div style="display:flex;gap:16px;flex-wrap:wrap;margin:6px 0 8px;font-size:13.5px"><label style="display:flex;gap:6px;align-items:center;cursor:pointer"><input type="radio" name="esW" value="company" ${hasCo ? 'checked' : 'disabled'}> Company signature ${hasCo ? `<img src="${c.sigImg}" style="height:28px;vertical-align:middle;background:#fff;border:1px solid var(--line);border-radius:4px">` : '<span class="muted">(not set up yet)</span>'}</label>
        <label style="display:flex;gap:6px;align-items:center;cursor:pointer"><input type="radio" name="esW" value="draw" ${hasCo ? '' : 'checked'}> Sign now on screen</label></div>
      <div id="esDrawBox" style="${hasCo ? 'display:none' : ''}"><canvas class="es-pad" id="esPad2"></canvas><div style="text-align:right;margin-top:4px"><button class="btn sm" id="esClr2">Clear</button></div></div>
      <label style="display:flex;gap:7px;align-items:center;margin:8px 0;cursor:pointer;font-size:13.5px"><input type="checkbox" id="esSt" ${okImg(c.stampImg) ? 'checked' : 'disabled'}> Add company stamp ${okImg(c.stampImg) ? `<img src="${c.stampImg}" style="height:34px;vertical-align:middle">` : '<span class="muted">(no stamp yet)</span>'}</label>
      ${!hasCo || !okImg(c.stampImg) ? `<p class="muted" style="font-size:12.5px;margin:4px 0">Set up the company signature and stamp once in <a style="color:var(--g);cursor:pointer;font-weight:600" onclick="QP.closeModal();QPX.go('esign')">✍️ Signatures & stamps</a>.</p>` : ''}
      <div style="display:flex;gap:10px;justify-content:space-between;margin-top:12px;flex-wrap:wrap">${g && !g.auto ? '<button class="btn danger" id="esRm">Remove signature</button>' : '<span></span>'}<div style="display:flex;gap:10px"><button class="btn ghost" onclick="QP.closeModal()">Close</button><button class="btn pri" id="esSign">✍️ Sign document</button></div></div></div>
    ${canAccept ? `<div id="esCu" style="${tab === 'cu' ? '' : 'display:none'}">
      ${cs ? `<div class="es-ban"><img src="${cs.img}"><span><b>✓ Accepted</b> by ${esc(cs.name)} · ${esc(dt(cs.at))}${cs.via === 'customer-app' ? ' · signed online in the customer app' : ''}</span></div>` : ''}
      <p class="s" style="margin-top:0">Hand the screen to the customer: they type their name and sign to accept this ${KLBL[kind].toLowerCase()}.</p>
      <label class="f">Customer name<input class="i" id="esCn" value="${esc((cs && cs.name) || (o.client && (o.client.contact || o.client.name)) || '')}"></label>
      <canvas class="es-pad" id="esPad3"></canvas><div style="text-align:right;margin-top:4px"><button class="btn sm" id="esClr3">Clear</button></div>
      <label style="display:flex;gap:7px;align-items:center;margin:8px 0;cursor:pointer;font-size:13.5px"><input type="checkbox" id="esAcc" checked> Mark the ${KLBL[kind].toLowerCase()} as <b>Accepted</b></label>
      <div style="display:flex;gap:10px;justify-content:space-between;margin-top:12px">${cs ? '<button class="btn danger" id="esRmC">Remove customer signature</button>' : '<span></span>'}<div style="display:flex;gap:10px"><button class="btn ghost" onclick="QP.closeModal()">Close</button><button class="btn pri" id="esCuOk">🤝 Save customer signature</button></div></div></div>` : ''}`);
  $$('.es-tabs button').forEach(b => b.onclick = () => { $$('.es-tabs button').forEach(x => x.classList.toggle('on', x === b)); $('#esCo').style.display = b.dataset.t === 'co' ? '' : 'none'; if ($('#esCu')) $('#esCu').style.display = b.dataset.t === 'cu' ? '' : 'none'; if (b.dataset.t === 'cu' && !P3) { P3 = pad($('#esPad3')); $('#esClr3').onclick = P3.clear; } });
  let P2 = null, P3 = null;
  const showDraw = () => { const dr = (document.querySelector('input[name=esW]:checked') || {}).value === 'draw'; $('#esDrawBox').style.display = dr ? '' : 'none'; if (dr && !P2) { P2 = pad($('#esPad2')); $('#esClr2').onclick = P2.clear; } };
  $$('input[name=esW]').forEach(r => r.onchange = showDraw); showDraw();
  if (tab === 'cu' && $('#esPad3')) { P3 = pad($('#esPad3')); $('#esClr3').onclick = P3.clear; }
  $('#esSign').onclick = () => {
    const w = (document.querySelector('input[name=esW]:checked') || {}).value; if (!w) return toast('Choose a signature');
    if (w === 'draw' && (!P2 || !P2.used())) return toast('Please sign in the box first');
    const by = $('#esBy').value.trim(); if (!by) return toast('Enter the name of the person signing');
    o.esign = { sig: w === 'company' ? 'company' : P2.png(), stamp: $('#esSt').checked, by, title: $('#esTi').value.trim(), at: Date.now(), code: newCode(kind), digest: digest(kind, docObj(kind, o)), user: (window.BPSYNC && BPSYNC.st.user && BPSYNC.st.user.name) || '' };
    o.updatedAt = Date.now(); X.save(true); closeModal(); toast('✍️ Signed – code ' + o.esign.code); refresh();
  };
  if ($('#esRm')) $('#esRm').onclick = () => { if (!confirm('Remove the signature from this document?')) return; delete o.esign; X.save(true); closeModal(); refresh(); };
  if ($('#esCuOk')) $('#esCuOk').onclick = () => {
    if (!P3 || !P3.used()) return toast('The customer must sign in the box first');
    const nm = $('#esCn').value.trim(); if (!nm) return toast('Enter the customer name');
    o.custSign = { name: nm, sig: P3.png(), at: Date.now(), via: 'office' }; if ($('#esAcc').checked) { o.status = 'Accepted'; o.acceptedAt = Date.now(); }
    o.updatedAt = Date.now(); X.save(true); closeModal(); toast('🤝 Customer signature saved'); refresh();
  };
  if ($('#esRmC')) $('#esRmC').onclick = () => { if (!confirm('Remove the customer signature?')) return; delete o.custSign; o.custSignRemovedAt = Date.now(); X.save(true); closeModal(); refresh(); };
}
// add the button and a status line to the editors
new MutationObserver(() => {
  const d = curDoc(); if (!d) return; const top = $('#main .top'); if (!top || top.querySelector('.esBtn')) return;
  const g = ours(docObj(d.kind, d.o)), cs = cust(d.o);
  const b = document.createElement('button'); b.className = 'btn esBtn'; b.innerHTML = g ? '✅ Signed' : '✍️ Sign'; b.title = 'Digital signature'; b.onclick = () => signModal();
  const ex = [...top.querySelectorAll('.dd')].pop(); if (ex) ex.before(b); else top.appendChild(b);
  const wrap = $('#main .wrap') || $('#main .ed') || null, host = wrap && (wrap.querySelector('.card') || wrap.firstElementChild);
  if (host && !$('#main .es-ban.top') && (g || cs)) {
    const ban = document.createElement('div'); ban.className = 'es-ban top' + (g && g.changed ? ' warn' : '');
    ban.innerHTML = `${g ? `${g.img ? `<img src="${g.img}">` : ''}<span><b>✍️ Signed</b> by ${esc(g.by)} · ${esc(dt(g.at))} · <span style="font-family:monospace">${esc(g.code)}</span>${g.auto ? ' · automatic' : ''}${g.changed ? ' · <b style="color:#a76800">changed after signing – sign again</b>' : ''}</span>` : ''}${cs ? `<span style="margin-left:${g ? '14px' : '0'}"><img src="${cs.img}"> <b>🤝 Accepted</b> by ${esc(cs.name)} · ${esc(dt(cs.at))}${cs.via === 'customer-app' ? ' (online)' : ''}</span>` : ''}<a style="margin-left:auto;color:var(--g);cursor:pointer;font-weight:700" onclick="QPSIG.sign()">Manage</a>`;
    host.parentNode.insertBefore(ban, host);
  }
}).observe($('#main'), { childList: true, subtree: true });

/* ---------- verify a code (offline) ---------- */
function findCode(code) {
  code = String(code || '').trim().toUpperCase(); if (!code) return null;
  const chk = (kind, src, o) => src && src.esign && String(src.esign.code).toUpperCase() === code ? { kind, src, o } : null;
  for (const q of S().quotes || []) { const r = chk('quote', q, q); if (r) return r; }
  for (const p of S().proposals || []) { const r = chk('proposal', p, p); if (r) return r; }
  for (const v of S().invoices || []) { const r = chk('invoice', v, docObj('invoice', v)); if (r) return r; for (const p of v.payments || []) { if (p.esign && String(p.esign.code).toUpperCase() === code) return { kind: 'receipt', src: p, o: { id: p.id, no: p.no, date: p.date, client: v.client, items: [{ rate: p.amount }], companyId: v.companyId, _doc: { title: 'PAYMENT RECEIPT' } }, inv: v }; } }
  return null;
}
function verifyTool() {
  openModal(`<h2>🔎 Verify a signed document</h2><p class="s">Type the verification code printed on the PDF (for example QT-AB12-CD34).</p><div style="display:flex;gap:8px"><input class="i" id="esQ" placeholder="QT-XXXX-XXXX" style="font-family:monospace;text-transform:uppercase"><button class="btn pri" id="esGo">Check</button></div><div id="esR" style="margin-top:14px"></div>`);
  const go = () => { const r = findCode($('#esQ').value), out = $('#esR');
    if (!r) { out.innerHTML = '<div class="es-ban warn"><b>✗ Not found</b> – no document with this code exists in this app.</div>'; return; }
    const e = r.src.esign, ok = e.auto || !e.digest || e.digest === digest(r.kind, r.o), c = co(r.o.companyId);
    out.innerHTML = `<div class="es-ban ${ok ? '' : 'warn'}"><b>${ok ? '✓ Genuine' : '⚠ Changed after signing'}</b> – ${ok ? 'the document matches what was signed.' : 'the amount, date or client changed after it was signed.'}</div>
      <table class="list"><tbody><tr><td>Document</td><td><b>${KLBL[r.kind]} ${esc(r.o.no || '')}</b></td></tr><tr><td>Company</td><td>${esc(c.name)}</td></tr><tr><td>Date</td><td>${fdate(r.o.date)}</td></tr><tr><td>Client</td><td>${esc(clientName(r.o))}</td></tr><tr><td>Amount</td><td>${esc(mny(r.kind, r.o))}</td></tr><tr><td>Signed by</td><td>${esc(e.by)}${e.title ? ', ' + esc(e.title) : ''}<br><small class="muted">${esc(dt(e.at))}</small></td></tr>${r.src.custSign ? `<tr><td>Accepted by</td><td>${esc(r.src.custSign.name)} <small class="muted">${esc(dt(r.src.custSign.at))}</small></td></tr>` : ''}</tbody></table>`; };
  $('#esGo').onclick = go; $('#esQ').onkeydown = (e) => { if (e.key === 'Enter') go(); };
}

/* ---------- nav ---------- */
X.VIEWS.esign = vSetup;
(function nav() { const n = $('#nav'); if (!n || n.querySelector('a[data-v="esign"]')) return; const s = n.querySelector('a[data-v="settings"]') || n.querySelector('a[data-v="companies"]'); const a = document.createElement('a'); a.dataset.v = 'esign'; a.innerHTML = '✍️ <span>Signatures & stamps</span>'; if (s) s.after(a); else n.appendChild(a); })();
new MutationObserver(() => { const a = $('#nav a[data-v="esign"]'); if (a) a.classList.toggle('on', X.view === 'esign'); }).observe($('#main'), { childList: true });

window.QPSIG = { has, ours, cust, pdfSign, pdfVerify, htmlSign, htmlVerify, sign: signModal, verifyTool, drawCo, upCo, rmCo, autoStamp, names, find: findCode, _digest: digest, _fnv: fnv, _makeStamp: makeStamp };
})();
