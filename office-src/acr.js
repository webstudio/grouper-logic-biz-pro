/* ================= After Completion Report (water tank cleaning – before & after photos, checklist, certificate) ================= */
(function () {
'use strict';
const X = window.QPX; if (!X) return;
const { esc, $, $$, toast, download, openModal, closeModal, uid, clone, today, fdate } = X;
const S = () => X.S;
const co = (id) => X.co(id) || S().companies[0];
const key = (s) => String(s || '').toLowerCase().replace(/\s+/g, ' ').trim();
const DB = () => (window.INSP && INSP._db) || null;
const MEDIA = {};
async function mput(id, v) { MEDIA[id] = v; const d = DB(); if (d) await d.put(id, v).catch(() => { }); }
async function mget(id) { if (!id) return ''; if (MEDIA[id]) return MEDIA[id]; const d = DB(); const v = d ? await d.get(id).catch(() => '') : ''; if (v) MEDIA[id] = v; return v || ''; }
function P() { const s = S(); s.acr = s.acr || {}; s.acr.docs = s.acr.docs || []; return s.acr; }
const defaultCo = () => (S().companies.find(c => c.id === 'alarfa') || S().companies[0]).id;
const nextSeq = () => { const n = P().docs.map(d => +d.seq || 0); return n.length ? Math.max(...n) + 1 : 1; };
const addMonths = (d, m) => { const t = new Date((d || today()) + 'T00:00:00'); t.setMonth(t.getMonth() + m); t.setDate(t.getDate() - 1); return new Date(t.getTime() - t.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
const dmy = (d) => { if (!d) return ''; const [y, m, dd] = String(d).slice(0, 10).split('-'); return `${dd}/${m}/${y}`; };

/* the checklist from the "Water Tank Cleaning After Service Report" */
const TYPES = ['Concrete Uncoated', 'Molded Fiber', 'G.R.P.', 'Steel Panel', 'Concrete Coated', 'Galvanized', 'Polyurethane', 'Others'];
const CHECK = [
  ['qty', 'Water Quantity', ['Full', 'Half', 'Empty']],
  ['cond', 'Tank Condition Before Cleaning', ['Clean', 'Dirty', 'Very Dirty']],
  ['bio', 'Bio Film', ['Yes', 'No']],
  ['sed', 'Sediment', ['Yes', 'No']],
  ['mold', 'Mold/Algae', ['Yes', 'No']],
  ['stain', 'Stains', ['Yes', 'No']],
  ['lid', 'Lid Covers Fitted', ['Yes', 'No', 'Damaged']],
  ['leak', 'Leaks', ['Yes', 'No']],
  ['vent', 'Vent Screen Present', ['Yes', 'No', 'N/A']],
  ['pump', 'Pump Condition', ['OK', 'Not OK']],
  ['valve', 'Valves Working', ['Yes', 'No']],
  ['drain', 'Tank Fitted with a Drain', ['Yes', 'No']],
  ['ladIn', 'Access: Ladder Inside', ['Yes', 'No']],
  ['ladOut', 'Ladder Outside', ['Yes', 'No', 'Damaged']],
  ['pipes', 'Pipes Disinfected', ['Yes', 'No']]
];
const CHK0 = { qty: 'Empty', cond: 'Dirty', bio: 'No', sed: 'No', mold: 'No', stain: 'Yes', lid: 'Yes', leak: 'No', vent: 'N/A', pump: 'OK', valve: 'Yes', drain: 'Yes', ladIn: 'Yes', ladOut: 'Yes', pipes: 'Yes' };

function blank(clientId) {
  const c = (S().clients || []).find(x => x.id === clientId) || {}, seq = nextSeq(), d = today(), yy = d.slice(2, 4);
  const addr = [c.bill1, c.bill2, c.bill3].filter(Boolean).join(', ') || c.address || '';
  return { id: uid(), seq, no: 'ACR-' + d.slice(0, 4) + '-' + String(seq).padStart(4, '0'), companyId: defaultCo(), status: 'Draft', date: d,
    clientId: c.id || '', clientName: c.name || '', contact: c.contact || c.primaryContact || '', phone: c.phone || c.mainPhone || '', address: addr,
    title: 'Water Tanks Cleaning & Disinfection Report', coverLine: '', projectLocation: addr, tankLocation: 'Ground',
    tankType: 'RCC', types: ['G.R.P.'], gallons: '', dimension: '', chk: clone(CHK0),
    groups: [{ id: uid(), title: '5000 USG GRP Tank', before: '', after: '', bCap: 'Before cleaning', aCap: 'After Cleaning' }],
    cert: { ref: 'WTC' + String(seq).padStart(4, '0') + '/AA/' + yy, property: (c.name || '') + (c.city ? ', ' + c.city : ''), address: addr, tankDesc: '', disinfectant: 'HYGIENX', observation: 'Please see attached file', cleanedOn: d, validUntil: addMonths(d, 6) },
    design: ((S().settings || {}).designs || {}).acr || 'professional', extras: [], show: { cover: true, photos: true, check: true, cert: true, extras: true }, sentLog: [], createdAt: Date.now(), updatedAt: Date.now() };
}
const ofClient = (c) => P().docs.filter(d => d.clientId === c.id || (!d.clientId && key(d.clientName) === key(c.name)));
const clientRec = (r) => (S().clients || []).find(c => c.id === r.clientId) || null;
const fileName = (r) => ('After Completion Report ' + r.no + (r.clientName ? ' - ' + r.clientName : '')).replace(/[\/\\:*?"<>|&]+/g, ' ').replace(/\s+/g, ' ').trim() + '.pdf';

/* photos: made smaller before saving (phone photos are very large) */
function readImg(file, max) {
  return new Promise((res, rej) => { const fr = new FileReader(); fr.onerror = () => rej(new Error('Could not read the file')); fr.onload = () => { const im = new Image(); im.onerror = () => rej(new Error('This file is not a picture')); im.onload = () => {
    const k = Math.min(1, (max || 1600) / Math.max(im.width, im.height)), cv = document.createElement('canvas'); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k);
    const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.drawImage(im, 0, 0, cv.width, cv.height); res(cv.toDataURL('image/jpeg', .84)); }; im.src = fr.result; }; fr.readAsDataURL(file); });
}
const loadImg = (src) => new Promise(r => { if (!src) return r(null); const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });
// crop to fill a box (like the photos in the Word report), returned as JPEG
async function coverCrop(src, w, h) { const im = await loadImg(src); if (!im) return null; const cv = document.createElement('canvas'), k = 6; cv.width = Math.round(w * k * 2); cv.height = Math.round(h * k * 2); const x = cv.getContext('2d'), s = Math.max(cv.width / im.width, cv.height / im.height); x.drawImage(im, (cv.width - im.width * s) / 2, (cv.height - im.height * s) / 2, im.width * s, im.height * s); return cv.toDataURL('image/jpeg', .86); }
const fmtOf = (s) => /^data:image\/png/.test(s) ? 'PNG' : 'JPEG';

const css = document.createElement('style');
css.textContent = `.ac-g{border:1px solid var(--line);border-radius:12px;padding:12px;margin-bottom:12px;background:#fbfcfb}
.ac-gh{display:flex;gap:8px;align-items:center;margin-bottom:10px}.ac-gh input{flex:1;font-weight:700;background:#006938;color:#fff;border-color:#006938;text-align:center}.ac-gh button{border:1px solid var(--line);background:#fff;border-radius:8px;width:32px;height:32px;cursor:pointer}
.ac-pair{display:grid;grid-template-columns:1fr 1fr;gap:0;border:1.5px solid #1f2a24}.ac-pair>div{display:flex;flex-direction:column}.ac-pair>div+div{border-left:1.5px solid #1f2a24}
.ac-cap{background:#0b3d22;color:#fff;text-align:center;font-size:12.5px;font-weight:700;padding:3px;border:0;width:100%;font-family:inherit}
.ac-slot{position:relative;aspect-ratio:4/3.4;margin:6px;border:2px dashed #9fb3a7;border-radius:8px;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:6px;cursor:pointer;background:#fff;color:#4d5257;font-size:13px;font-weight:600;text-align:center;overflow:hidden}
.ac-slot:hover,.ac-slot.drag{border-color:#006938;background:#eef7f1}.ac-slot b{font-size:30px}.ac-slot img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.ac-slot.has{border-style:solid;border-color:#c6c9cc}.ac-slot .ac-tools{position:absolute;right:6px;bottom:6px;display:flex;gap:6px;z-index:2}.ac-slot .ac-tools button{border:0;border-radius:7px;padding:5px 9px;font:inherit;font-size:12px;font-weight:700;cursor:pointer;background:rgba(255,255,255,.94);box-shadow:0 1px 4px rgba(0,0,0,.25)}
.ac-chk{display:grid;grid-template-columns:minmax(170px,1fr) 2fr;gap:6px 12px;align-items:center;font-size:13.5px}.ac-opts{display:flex;gap:6px;flex-wrap:wrap}.ac-opts button{border:1px solid var(--line);background:#fff;border-radius:8px;padding:5px 12px;font:inherit;font-size:13px;cursor:pointer}.ac-opts button.on{background:#006938;border-color:#006938;color:#fff;font-weight:700}
.ac-types{display:flex;flex-wrap:wrap;gap:6px 16px;font-size:13.5px}.ac-types label{display:flex;gap:6px;align-items:center;cursor:pointer}
.ac-ex{display:flex;gap:10px;align-items:center;border:1px solid var(--line);border-radius:10px;padding:8px;margin-bottom:8px;background:#fff}.ac-ex img{width:70px;height:90px;object-fit:cover;border-radius:6px;border:1px solid var(--line)}`;
document.head.appendChild(css);

/* ================= list ================= */
const fq = { q: '' };
function vList() {
  const L0 = P().docs, m = today().slice(0, 7);
  $('#main').innerHTML = `<div class="top"><h1>✅ After Completion Reports</h1><button class="btn pri" onclick="ACR.new()">➕ New after completion report</button></div>
  <div class="wrap"><div class="stats"><div class="stat"><span>Reports</span><b>${L0.length}</b></div><div class="stat"><span>This month</span><b>${L0.filter(d => (d.date || '').slice(0, 7) === m).length}</b></div><div class="stat"><span>Sent</span><b>${L0.filter(d => d.status === 'Sent').length}</b></div><div class="stat"><span>Photos</span><b>${L0.reduce((a, d) => a + d.groups.reduce((b, g) => b + (g.before ? 1 : 0) + (g.after ? 1 : 0), 0), 0)}</b></div></div>
  <input class="i" id="acQ" placeholder="🔍 Search report no., client, location…" style="margin:14px 0" value="${esc(fq.q)}"><div id="acL"></div></div>`;
  const draw = () => {
    const q = key(fq.q), L = L0.filter(d => !q || key([d.no, d.clientName, d.projectLocation, d.cert && d.cert.ref].join(' ')).includes(q)).sort((a, b) => String(b.date).localeCompare(String(a.date)) || (b.seq || 0) - (a.seq || 0));
    $('#acL').innerHTML = L.length ? `<table class="list"><thead><tr><th>Report</th><th>Date</th><th>Client</th><th>Tanks / photos</th><th>Cleaned on</th><th>Status</th><th></th></tr></thead><tbody>${L.map(d => { const cr = clientRec(d); return `<tr>
      <td><a href="#" onclick="ACR.edit('${d.id}');return false" style="font-weight:700;color:var(--ink)">${esc(d.no)}</a><br><small class="muted">${esc(d.cert && d.cert.ref || '')}</small></td><td>${fdate(d.date)}</td>
      <td>${cr ? `<a href="#" onclick="CL.edit('${cr.id}');return false" style="color:var(--ink);font-weight:600">${esc(d.clientName)}</a>` : `<b>${esc(d.clientName || '—')}</b>`}<br><small class="muted">${esc(d.projectLocation || '')}</small></td>
      <td>${d.groups.length} tank(s) · ${d.groups.reduce((a, g) => a + (g.before ? 1 : 0) + (g.after ? 1 : 0), 0)} photo(s)</td><td>${fdate(d.cert && d.cert.cleanedOn)}</td>
      <td><span class="pill ${esc(d.status)}">${esc(d.status)}</span></td><td style="white-space:nowrap"><button class="btn sm" onclick="ACR.pdf('${d.id}')" title="PDF">📄</button> <button class="btn sm" onclick="ACR.send('${d.id}')" title="Send">📤</button> <button class="btn sm" onclick="ACR.dup('${d.id}')" title="Copy for next visit">⧉</button></td></tr>`; }).join('')}</tbody></table>`
      : `<div class="card empty"><div style="font-size:42px">✅</div><p>${L0.length ? 'No reports match.' : 'No after completion reports yet. Make one after each tank cleaning job – before & after photos, the after-service checklist and the cleaning & disinfection certificate, in your report format.'}</p><button class="btn pri" onclick="ACR.new()">➕ New after completion report</button></div>`;
  };
  $('#acQ').oninput = () => { fq.q = $('#acQ').value; draw(); }; draw();
}

/* ================= editor ================= */
let W = null;
function vEdit(id) {
  const old = P().docs.find(d => d.id === id); if (!old && !W) return X.go('acr');
  if (old && (!W || W.id !== old.id)) W = clone(old);
  const r = W, isNew = !P().docs.some(d => d.id === r.id), cls = (S().clients || []).slice().sort((a, b) => String(a.name).localeCompare(b.name));
  const slot = (g, side, i) => `<div class="ac-slot${g[side] ? ' has' : ''}" data-slot="${i}:${side}" title="${g[side] ? 'Click to replace the photo' : 'Click or drop a photo here'}">${g[side] ? `<img data-mid="${esc(g[side])}" alt=""><div class="ac-tools"><button data-rep="${i}:${side}">🔄 Replace</button><button data-rm="${i}:${side}">✕</button></div>` : `<b>📷</b>Upload ${side === 'before' ? 'BEFORE' : 'AFTER'} photo<span style="font-weight:400;font-size:11.5px">click, take a photo or drop it here</span>`}</div>`;
  $('#main').innerHTML = `<div class="top"><h1>✅ After completion report <span class="wt-ref">${esc(r.no)}</span></h1><button class="btn" onclick="QP.go('acr')">← All reports</button><button class="btn" onclick="ACR.pdfCur()">📄 PDF</button>${!isNew ? `<button class="btn" onclick="ACR.send('${r.id}')">📤 Send</button>` : ''}<button class="btn pri" onclick="ACR.save()">💾 Save</button></div>
  <div class="wrap"><div class="ps-lay"><div>
    <div class="ps-card"><h3>Report details</h3><div class="grid g3">
      <label class="f">Company<select class="i" data-f="companyId">${S().companies.map(c => `<option value="${c.id}"${c.id === r.companyId ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
      <label class="f">Report no.<input class="i" data-f="no" value="${esc(r.no)}"></label>
      <label class="f">Report date<input class="i" type="date" data-f="date" value="${esc(r.date)}"></label>
      <label class="f" style="grid-column:span 2">Client (Name)<select class="i" data-f="clientId"><option value="">— choose client —</option>${cls.map(c => `<option value="${c.id}"${c.id === r.clientId ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
      <label class="f">Contact person<input class="i" data-f="contact" value="${esc(r.contact)}"></label>
      <label class="f" style="grid-column:span 2">Client name on the report<input class="i" data-f="clientName" value="${esc(r.clientName)}"></label>
      <label class="f">Contact details<input class="i" data-f="phone" value="${esc(r.phone)}"></label>
      <label class="f" style="grid-column:span 2">Address<input class="i" data-f="address" value="${esc(r.address)}"></label>
      <label class="f">Tank location<input class="i" data-f="tankLocation" value="${esc(r.tankLocation)}" list="acLoc"><datalist id="acLoc"><option>Ground</option><option>Underground</option><option>Roof / Overhead</option></datalist></label>
      <label class="f" style="grid-column:span 3">Project location<input class="i" data-f="projectLocation" value="${esc(r.projectLocation)}"></label>
      <label class="f" style="grid-column:span 2">Cover title<input class="i" data-f="title" value="${esc(r.title)}"></label>
      <label class="f">Cover 3rd line (optional)<input class="i" data-f="coverLine" value="${esc(r.coverLine)}" placeholder="e.g. Al Quoz, Dubai – April 2026"></label></div></div>

    <div class="ps-card"><h3 style="display:flex;justify-content:space-between;align-items:center">📷 Before & after photos <small class="muted" style="text-transform:none;letter-spacing:0;font-weight:500">2 tanks per page – like your report</small></h3>
      <input type="file" accept="image/*" id="acFile" hidden>
      ${r.groups.map((g, i) => `<div class="ac-g"><div class="ac-gh"><input class="i" data-g="${i}" data-k="title" value="${esc(g.title)}" placeholder="Tank name, e.g. 10000 USG Tank"><button title="Move up" data-mv="${i}:-1">▲</button><button title="Move down" data-mv="${i}:1">▼</button><button title="Remove this tank" data-gd="${i}">✕</button></div>
        <div class="ac-pair"><div><input class="ac-cap" data-g="${i}" data-k="bCap" value="${esc(g.bCap)}">${slot(g, 'before', i)}</div><div><input class="ac-cap" data-g="${i}" data-k="aCap" value="${esc(g.aCap)}">${slot(g, 'after', i)}</div></div></div>`).join('')}
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" onclick="ACR.addGroup()">＋ Add tank (before & after)</button><button class="btn" onclick="ACR.addGroup(true)">⧉ Same tank, another view</button></div></div>

    <div class="ps-card"><h3>Water tank cleaning after service report</h3>
      <div class="grid g3"><label class="f">Tank type<input class="i" data-f="tankType" value="${esc(r.tankType)}" placeholder="RCC"></label><label class="f">Tank size – gallons<input class="i" data-f="gallons" value="${esc(r.gallons)}" placeholder="(1x10000 & 1x5000 gal)"></label><label class="f">Dimension<input class="i" data-f="dimension" value="${esc(r.dimension)}"></label></div>
      <div class="ac-types" style="margin:6px 0 14px">${TYPES.map(t => `<label><input type="checkbox" data-ty="${esc(t)}" ${r.types.includes(t) ? 'checked' : ''}> ${esc(t)}</label>`).join('')}</div>
      <div class="ac-chk">${CHECK.map(([k, l, o]) => `<span>${esc(l)}</span><div class="ac-opts">${o.map(v => `<button class="${r.chk[k] === v ? 'on' : ''}" data-ck="${k}" data-v="${esc(v)}">${esc(v)}</button>`).join('')}</div>`).join('')}</div></div>

    <div class="ps-card"><h3>Certificate – water tank cleaning & disinfection</h3><div class="grid g3">
      <label class="f">REF<input class="i" data-c="ref" value="${esc(r.cert.ref)}"></label><label class="f">Cleaned & disinfected on<input class="i" type="date" data-c="cleanedOn" value="${esc(r.cert.cleanedOn)}"></label><label class="f">No further cleaning until<input class="i" type="date" data-c="validUntil" value="${esc(r.cert.validUntil)}"></label>
      <label class="f" style="grid-column:span 3">Property<input class="i" data-c="property" value="${esc(r.cert.property)}"></label>
      <label class="f" style="grid-column:span 3">Address<input class="i" data-c="address" value="${esc(r.cert.address)}"></label>
      <label class="f" style="grid-column:span 2">Tank description<input class="i" data-c="tankDesc" value="${esc(r.cert.tankDesc)}" placeholder="RCC Underground Tanks (1x10000 & 1x5000gal)"></label><label class="f">Disinfectant<input class="i" data-c="disinfectant" value="${esc(r.cert.disinfectant)}"></label>
      <label class="f" style="grid-column:span 3">Observation<input class="i" data-c="observation" value="${esc(r.cert.observation)}"></label></div>
      <p class="hint" style="margin:6px 0 0">The signature comes from ✍️ Signatures & stamps (or the water tank letterhead signature).</p>${window.QPSTAMP ? QPSTAMP.toggle(r, co(r.companyId), '[ACR._cur(), window.ACRD && ACRD.queue]') : ''}</div>

    <div class="ps-card"><h3>Extra pages <small class="muted" style="text-transform:none;letter-spacing:0;font-weight:500">e.g. the signed work completion certificate</small></h3>
      ${(r.extras || []).map((x, i) => `<div class="ac-ex"><img data-mid="${esc(x.id)}" alt=""><input class="i" data-x="${i}" value="${esc(x.caption || '')}" placeholder="Caption (optional)" style="flex:1"><button class="btn sm ghost" data-xd="${i}">✕</button></div>`).join('')}
      <label class="btn">📎 Add a page (photo or scan)<input type="file" accept="image/*" id="acEx" hidden multiple></label></div>
  </div>
  <div class="ps-side"><div class="ps-card"><h3>Status</h3><select class="i" data-f="status">${['Draft', 'Sent'].map(s => `<option ${r.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
    <button class="btn pri" style="width:100%;margin-top:12px" onclick="ACR.save()">💾 Save report</button><button class="btn" style="width:100%;margin-top:8px" onclick="ACR.savePdf()">📄 Save & PDF</button></div>
    <div class="ps-card"><h3>Pages in the PDF</h3>${[['cover', 'Cover page'], ['photos', 'Before & after photos'], ['check', 'After service checklist'], ['cert', 'Cleaning & disinfection certificate'], ['extras', 'Extra pages']].map(([k, l]) => `<label style="display:flex;gap:8px;align-items:center;padding:4px 0;font-size:13.5px;cursor:pointer"><input type="checkbox" data-sh="${k}" ${r.show[k] !== false ? 'checked' : ''}> ${l}</label>`).join('')}</div>
    ${(r.sentLog || []).length ? `<div class="ps-card"><h3>Sent</h3>${r.sentLog.map(s => `<div style="font-size:12.5px;padding:3px 0">📤 ${esc(s.via)} · ${new Date(s.at).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</div>`).join('')}</div>` : ''}
  </div></div></div>`;
  $$('img[data-mid]').forEach(async im => { const v = await mget(im.dataset.mid); if (v) im.src = v; });
  $$('[data-f]').forEach(el => el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', () => {
    const f = el.dataset.f; r[f] = el.value;
    if (f === 'clientId' && el.value) { const c = S().clients.find(x => x.id === el.value); if (c) { const a = [c.bill1, c.bill2, c.bill3].filter(Boolean).join(', ') || c.address || ''; Object.assign(r, { clientName: c.name, contact: r.contact || c.contact || c.primaryContact || '', phone: r.phone || c.phone || c.mainPhone || '', address: r.address || a, projectLocation: r.projectLocation || a }); r.cert.property = r.cert.property || c.name + (c.city ? ', ' + c.city : ''); r.cert.address = r.cert.address || a; fresh(); } }
  }));
  $$('[data-c]').forEach(el => el.oninput = () => { r.cert[el.dataset.c] = el.value; if (el.dataset.c === 'cleanedOn' && el.value) { r.cert.validUntil = addMonths(el.value, 6); const v = $('[data-c="validUntil"]'); if (v) v.value = r.cert.validUntil; } });
  $$('[data-g]').forEach(el => el.oninput = () => { r.groups[+el.dataset.g][el.dataset.k] = el.value; });
  $$('[data-ty]').forEach(el => el.onchange = () => { const t = el.dataset.ty; r.types = r.types.filter(x => x !== t); if (el.checked) r.types.push(t); });
  $$('[data-ck]').forEach(b => b.onclick = () => { r.chk[b.dataset.ck] = b.dataset.v; $$(`[data-ck="${b.dataset.ck}"]`).forEach(x => x.classList.toggle('on', x === b)); });
  $$('[data-sh]').forEach(el => el.onchange = () => { r.show[el.dataset.sh] = el.checked; });
  $$('[data-x]').forEach(el => el.oninput = () => { r.extras[+el.dataset.x].caption = el.value; });
  $$('[data-xd]').forEach(b => b.onclick = () => { r.extras.splice(+b.dataset.xd, 1); fresh(); });
  $$('[data-gd]').forEach(b => b.onclick = () => { if (!confirm('Remove this tank and its photos?')) return; r.groups.splice(+b.dataset.gd, 1); fresh(); });
  $$('[data-mv]').forEach(b => b.onclick = () => { const [i, d] = b.dataset.mv.split(':').map(Number), j = i + d; if (j < 0 || j >= r.groups.length) return; [r.groups[i], r.groups[j]] = [r.groups[j], r.groups[i]]; fresh(); });
  // photo slots: click, replace, remove, drag & drop – the photo goes exactly where it is shown
  let target = null; const inp = $('#acFile');
  const put = async (file, i, side) => { if (!file) return; try { toast('Adding photo…'); const v = await readImg(file, 1600), id = 'acr_' + uid(); await mput(id, v); r.groups[i][side] = id; fresh(); } catch (e) { toast(e.message); } };
  inp.onchange = () => { const f = inp.files[0]; inp.value = ''; if (target) put(f, ...target); };
  $$('[data-slot]').forEach(s => {
    const [i, side] = s.dataset.slot.split(':'); const ix = +i;
    s.onclick = (e) => { if (e.target.closest('[data-rm]')) return; target = [ix, side]; inp.click(); };
    s.ondragover = (e) => { e.preventDefault(); s.classList.add('drag'); }; s.ondragleave = () => s.classList.remove('drag');
    s.ondrop = (e) => { e.preventDefault(); s.classList.remove('drag'); const f = e.dataTransfer.files && e.dataTransfer.files[0]; if (f) put(f, ix, side); };
  });
  $$('[data-rm]').forEach(b => b.onclick = (e) => { e.stopPropagation(); const [i, side] = b.dataset.rm.split(':'); r.groups[+i][side] = ''; fresh(); });
  if (window.ACRD) ACRD.mount(r);
  $('#acEx').onchange = async (e) => { for (const f of [...e.target.files]) { try { const v = await readImg(f, 2000), id = 'acr_' + uid(); await mput(id, v); r.extras.push({ id, caption: '' }); } catch (er) { toast(er.message); } } fresh(); };
}
const fresh = () => { const y = $('#main').scrollTop || window.scrollY; vEdit(); try { $('#main').scrollTop = y; window.scrollTo(0, y); } catch (e) { } };
function save() {
  const r = W; if (!r) return false;
  if (!String(r.clientName || '').trim()) { toast('Choose the client'); return false; }
  const out = clone(r); out.updatedAt = Date.now();
  const i = P().docs.findIndex(x => x.id === out.id); if (i < 0) P().docs.push(out); else P().docs[i] = out;
  X.save(true); toast('After completion report ' + out.no + ' saved'); W = clone(out); vEdit(out.id); return true;
}
function newDoc(clientId) { W = blank(typeof clientId === 'string' ? clientId : ''); X.go('acredit'); }
function dup(id) { const o = P().docs.find(d => d.id === id); if (!o) return; const r = clone(o), b = blank(o.clientId); Object.assign(r, { id: b.id, seq: b.seq, no: b.no, date: today(), status: 'Draft', sentLog: [], createdAt: Date.now(), updatedAt: Date.now() }); r.cert = Object.assign({}, o.cert, { ref: b.cert.ref, cleanedOn: today(), validUntil: addMonths(today(), 6) }); r.groups = o.groups.map(g => Object.assign({}, g, { id: uid(), before: '', after: '' })); r.extras = []; W = r; X.go('acredit'); toast('Copy made for the next visit – add the new photos and save'); }

/* ================= PDF (US Letter, like the Word report) ================= */
async function headImg(cid) {
  const L = (S().wtc && S().wtc.lh && S().wtc.lh[cid]) || {};
  if (L.headId) { const v = await mget(L.headId); if (v) return v; }
  if (L.noHead) return '';
  return (window.__WTC_LH && window.__WTC_LH[cid] && window.__WTC_LH[cid].head) || '';
}
async function signImg(c) {
  if (c.sigImg && /^data:image\//.test(c.sigImg)) return c.sigImg;
  const L = (S().wtc && S().wtc.lh && S().wtc.lh[c.id]) || {}; return L.signId ? await mget(L.signId) : '';
}
async function buildPDF(r) { return window.ACRD ? ACRD.pdf(r) : legacyPDF(r); }
async function legacyPDF(r) {
  const { jsPDF } = window.jspdf, doc = new jsPDF({ unit: 'mm', format: 'letter' }), W0 = 215.9, H0 = 279.4, M = 18, c = co(r.companyId);
  const GREEN = [0, 105, 56], DARK = [11, 61, 34], LIGHT = [112, 173, 71];
  const clean = (s) => String(s ?? '').replace(/[–—]/g, '-').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, '');
  const logo = X.logoOf(c), logoImg = await loadImg(logo);
  const lg = (x, y, s) => { try { if (logo) doc.addImage(logo, fmtOf(logo), x, y, s, s); } catch (e) { } };
  let first = true; const page = () => { if (!first) doc.addPage(); first = false; };
  const upper = (s) => clean(s).toUpperCase();

  // 1. cover
  if (r.show.cover !== false) {
    page();
    doc.setDrawColor(40); doc.setLineWidth(.5); doc.rect(M, 16, W0 - 2 * M, 44);
    const bar = (y, h, txt, sz) => { doc.setFillColor(...LIGHT); doc.rect(M + 3, y, W0 - 2 * M - 6, h, 'F'); if (txt) { doc.setTextColor(20, 40, 25); doc.setFont('helvetica', 'bold'); doc.setFontSize(sz); doc.text(clean(txt), W0 / 2, y + h / 2 + sz * .14, { align: 'center', maxWidth: W0 - 2 * M - 12 }); } };
    bar(19, 9, r.clientName, 14); bar(30, 9, r.title || 'Water Tanks Cleaning & Disinfection Report', 13); bar(41, 16, r.coverLine || '', 12);
    if (logoImg) lg(W0 / 2 - 62, 82, 124);
    doc.setTextColor(20); doc.setFont('helvetica', 'bold'); doc.setFontSize(14); doc.text('Submitted By,', M + 6, 232);
    doc.setFontSize(16); doc.text(doc.splitTextToSize(clean(c.name).replace(/^al arfa pest control/i, 'AL ARFA PEST CONTROL'), 120), M + 6, 244);
  }
  // 2. before & after photos – two tanks per page
  const G = r.show.photos !== false ? r.groups.filter(g => g.before || g.after || g.title) : [];
  for (let i = 0; i < G.length; i++) {
    const g = G[i], top = i % 2 === 0;
    if (top) { page(); lg(W0 / 2 - 9, 8, 18); }
    const y0 = top ? 32 : 152, bw = W0 - 2 * M, cw = bw / 2, ih = 92;
    doc.setFillColor(...GREEN); doc.setDrawColor(...DARK); doc.setLineWidth(.4); doc.rect(M, y0, bw, 8, 'FD');
    doc.setTextColor(255); doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); doc.text(clean(g.title || 'Tank'), W0 / 2, y0 + 5.5, { align: 'center' });
    const ty = y0 + 12; doc.setFillColor(...DARK); doc.rect(M, ty, bw, 6, 'F');
    doc.setFontSize(9); doc.text(clean(g.bCap || 'Before cleaning'), M + cw / 2, ty + 4.2, { align: 'center' }); doc.text(clean(g.aCap || 'After Cleaning'), M + cw * 1.5, ty + 4.2, { align: 'center' });
    doc.setDrawColor(30); doc.setLineWidth(.5); doc.rect(M, ty, bw, 6 + ih + 4); doc.line(M + cw, ty, M + cw, ty + 6 + ih + 4);
    for (const [k, x] of [['before', M], ['after', M + cw]]) {
      const src = g[k] ? await mget(g[k]) : ''; const bx = x + 2, by = ty + 8, w = cw - 4;
      if (src) { const cr = await coverCrop(src, w, ih); if (cr) try { doc.addImage(cr, 'JPEG', bx, by, w, ih); } catch (e) { } }
      else { doc.setDrawColor(200); doc.setLineWidth(.2); doc.rect(bx, by, w, ih); doc.setTextColor(170); doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.text('No photo', bx + w / 2, by + ih / 2, { align: 'center' }); }
    }
  }
  // 3. after service checklist
  if (r.show.check !== false) {
    page(); lg(W0 / 2 - 9, 8, 18);
    doc.setTextColor(20); doc.setFont('helvetica', 'bold'); doc.setFontSize(7.5); doc.text(upper(c.name).replace('SERVICES', 'SERVICE'), W0 / 2, 32, { align: 'center' });
    doc.setFontSize(7.5); doc.text('WATER TANK CLEANING AFTER SERVICE REPORT', W0 / 2, 40, { align: 'center' }); const tw = doc.getTextWidth('WATER TANK CLEANING AFTER SERVICE REPORT'); doc.setLineWidth(.2); doc.line(W0 / 2 - tw / 2, 41, W0 / 2 + tw / 2, 41);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(7.4);
    let y = 52; const L1 = M, L2 = M + 34, R1 = 118, R2 = 152;
    const kv = (k, v, x1, x2, yy) => { doc.text(clean(k), x1, yy); doc.text(doc.splitTextToSize(clean(v || ''), 60), x2, yy); };
    kv('Name:', '| ' + (r.clientName || ''), L1, L2, y); kv('Contact Person:', r.contact, R1, R2, y); y += 9;
    kv('Address:', r.address, L1, L2, y); kv('Contact Details:', r.phone, R1, R2, y); y += 9;
    kv('Project Location:', r.projectLocation, L1, L2, y); kv('Tank Location', r.tankLocation, R1, R2, y); y += 13;
    kv('Tank Type:', r.tankType, L1, L2, y); y += 8;
    const box = (x, yy, on) => { doc.setDrawColor(60); doc.setLineWidth(.25); doc.rect(x, yy - 2.6, 3, 3); if (on) { doc.setDrawColor(...GREEN); doc.setLineWidth(.6); doc.line(x + .5, yy - 1.1, x + 1.3, yy - .1); doc.line(x + 1.3, yy - .1, x + 2.7, yy - 2.3); } };
    const cols = [L1, L1 + 44, L1 + 88, L1 + 134];
    TYPES.forEach((t, i) => { const x = cols[i % 4], yy = y + Math.floor(i / 4) * 8; box(x, yy, r.types.includes(t)); doc.setTextColor(20); doc.text(clean(t), x + 6, yy); }); y += 18;
    doc.text('Tank Size', L1, y); doc.text('Gallons:', L1 + 22, y); doc.text(clean(r.gallons), L1 + 60, y); doc.text('Dimension:', L1 + 118, y); doc.text(clean(r.dimension), L1 + 138, y); y += 9;
    const OC = [L1 + 52, L1 + 88, L1 + 134];
    CHECK.forEach(([k, l, o]) => { doc.setTextColor(20); doc.text(clean(l), L1, y); o.forEach((v, j) => { const x = OC[j]; box(x, y, r.chk[k] === v); doc.text(clean(v), x + 6, y); }); y += k === 'qty' ? 11 : 8.1; });
  }
  // 4. certificate letter
  if (r.show.cert !== false) {
    page();
    const head = await headImg(c.id), hi = await loadImg(head); let y = 12;
    if (hi) { const w = W0 - 2 * M, h = Math.min(30, w * hi.height / hi.width); try { doc.addImage(head, fmtOf(head), M, y, w, h); } catch (e) { } y += h + 6; }
    else { lg(M, y, 20); doc.setTextColor(...GREEN); doc.setFont('helvetica', 'bold'); doc.setFontSize(15); doc.text(clean(c.name), M + 24, y + 9); doc.setFontSize(8.5); doc.setTextColor(90); doc.text(clean(c.tagline || ''), M + 24, y + 15); y += 28; }
    const cert = r.cert || {}; doc.setTextColor(20); doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5);
    doc.text('DATE: ' + dmy(r.date), M, y + 4); doc.text('REF: ' + clean(cert.ref), W0 - M, y + 4, { align: 'right' }); y += 22;
    doc.setFont('helvetica', 'bold'); doc.setFontSize(13); doc.text('CERTIFICATE', W0 / 2, y, { align: 'center' }); y += 16;
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); doc.text('WATER TANK CLEANING & DISINFECTION', W0 / 2, y, { align: 'center' }); y += 16;
    doc.text('TO WHOM IT MAY CONCERN', M, y); y += 16;
    const decl = 'We, the undersigned ' + upper(c.name).replace('SERVICES', 'SERVICE') + '. Declare that the following:';
    doc.splitTextToSize(decl, W0 - 2 * M).forEach(l => { doc.text(l, M, y); y += 5; }); y += 10;
    [['Property', cert.property], ['Address', cert.address], ['Tank Description', cert.tankDesc], ['Disinfectant', cert.disinfectant], ['Observation', cert.observation]].forEach(([k, v]) => { doc.text(k, M, y); doc.text(': ' + clean(v || ''), M + 48, y, { maxWidth: W0 - 2 * M - 50 }); y += 8; });
    y += 4; doc.setFont('helvetica', 'bold');
    doc.splitTextToSize(`Have been cleaned & disinfected on ${dmy(cert.cleanedOn)} and does not need further cleaning & disinfection until ${dmy(cert.validUntil)}.`, W0 - 2 * M).forEach(l => { doc.text(l, M, y); y += 5.2; });
    y += 6; const sg = await signImg(c), si = await loadImg(sg);
    if (si) { const h = 16, w = Math.min(60, h * si.width / si.height); try { doc.addImage(sg, fmtOf(sg), M, y, w, h); } catch (e) { } y += h + 3; } else y += 14;
    const st = window.QPSTAMP ? QPSTAMP.src(r, c) : (c.stampImg && /^data:image\//.test(c.stampImg) ? c.stampImg : '');
    if (st) { try { doc.saveGraphicsState(); doc.setGState(new doc.GState({ opacity: .85 })); doc.addImage(st, fmtOf(st), M + 64, y - 36, 32, 32); doc.restoreGraphicsState(); } catch (e) { } }
    doc.setFontSize(9.5); doc.text(upper(c.name).replace('SERVICES', 'SERVICE'), M, y + 2);
    // footer: contact lines and a green sweep, like the letter
    const fl = ((S().wtc && S().wtc.lh && S().wtc.lh[c.id] && S().wtc.lh[c.id].footLines) || [c.address, c.phone, c.email, c.website].filter(Boolean).join('\n')).split('\n').filter(Boolean).slice(0, 5);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(70); fl.forEach((l, i) => doc.text(clean(l), M, 240 + i * 4.2));
    doc.setFillColor(...GREEN); doc.triangle(W0 - 110, H0 - 14, W0 - M, H0 - 40, W0 - M, H0 - 14, 'F'); doc.setFillColor(...LIGHT); doc.triangle(W0 - 150, H0 - 14, W0 - M, H0 - 30, W0 - M, H0 - 22, 'F'); doc.setFillColor(20, 30, 24); doc.rect(M, H0 - 14, W0 - 2 * M, 1.6, 'F');
  }
  // 5. extra pages (signed completion certificate, etc.)
  if (r.show.extras !== false) for (const x of r.extras || []) {
    const src = await mget(x.id), im = await loadImg(src); if (!im) continue; page();
    const mw = W0 - 2 * M, mh = H0 - 2 * M - (x.caption ? 10 : 0), k = Math.min(mw / im.width, mh / im.height), w = im.width * k, h = im.height * k;
    try { doc.addImage(src, fmtOf(src), (W0 - w) / 2, M, w, h); } catch (e) { }
    if (x.caption) { doc.setFontSize(9); doc.setTextColor(60); doc.text(clean(x.caption), W0 / 2, M + h + 6, { align: 'center' }); }
  }
  if (first) { page(); doc.text('No pages selected.', M, 30); }
  if (window.QPRS) QPRS.append(doc, r, 'acr');
  return doc;
}
async function pdfOf(r) { try { toast('Building PDF…'); const d = await buildPDF(r); download(d.output('blob'), fileName(r)); return true; } catch (e) { console.error(e); toast('Could not build the PDF: ' + (e && e.message || e)); return false; } }
const pdfCur = () => W && pdfOf(W);
const pdf = (id) => { const r = P().docs.find(x => x.id === id); return r && pdfOf(r); };
async function savePdf() { if (save()) pdf(W.id); }

/* ================= send ================= */
async function send(id) {
  const r = P().docs.find(x => x.id === id); if (!r) return; const c = co(r.companyId), cr = clientRec(r) || {};
  const msg = `Dear ${r.contact || 'Sir/Madam'},\n\nPlease find attached the After Completion Report ${r.no} for the water tank cleaning & disinfection at ${r.projectLocation || r.clientName}${r.cert && r.cert.cleanedOn ? ', done on ' + dmy(r.cert.cleanedOn) : ''}.\nIt includes the before & after photos, the after service report and the cleaning & disinfection certificate (ref. ${r.cert && r.cert.ref || ''})${r.cert && r.cert.validUntil ? ', valid until ' + dmy(r.cert.validUntil) : ''}.\n\nRegards,\n${c.name}\n${c.phone || ''}`;
  const ph = X.waNumber ? X.waNumber(r.phone || cr.phone || cr.mainPhone || '') : String(r.phone || '').replace(/\D/g, '');
  openModal(`<h2>Send after completion report</h2><p class="s">The PDF is being made — attach it in WhatsApp or email. The send is recorded on the report.</p><textarea class="i" id="acMsg" rows="10">${esc(msg)}</textarea>
  <div style="display:flex;gap:10px;margin-top:12px;flex-wrap:wrap"><a class="btn pri" target="_blank" id="acWa">🟢 WhatsApp${ph ? ' (' + esc(r.phone || cr.phone) + ')' : ''}</a><a class="btn" id="acMail">✉️ Email${cr.email ? ' (' + esc(cr.email) + ')' : ''}</a><button class="btn ghost" onclick="QP.closeModal()" style="margin-left:auto">Close</button></div>`);
  const upd = () => { const m = $('#acMsg').value; $('#acWa').href = 'https://wa.me/' + ph + '?text=' + encodeURIComponent(m); $('#acMail').href = `mailto:${cr.email || ''}?subject=${encodeURIComponent('After Completion Report ' + r.no + ' – ' + c.name)}&body=${encodeURIComponent(m)}`; };
  $('#acMsg').oninput = upd; upd();
  const mark = (via) => { r.sentLog = r.sentLog || []; r.sentLog.unshift({ at: Date.now(), via }); if (r.status === 'Draft') r.status = 'Sent'; r.updatedAt = Date.now(); X.save(true); };
  $('#acWa').addEventListener('click', () => mark('WhatsApp')); $('#acMail').addEventListener('click', () => mark('Email'));
  await pdf(id);
}

/* ================= client page, client menu, nav ================= */
new MutationObserver(() => {
  if (X.view !== 'cledit') return;
  const nm = ($('[data-c="name"]') || {}).value, c = (S().clients || []).find(x => key(x.name) === key(nm)); if (!c) return;
  const bar = $('#main .top .clsend'); if (bar && !bar.querySelector('.acHook')) { const b = document.createElement('button'); b.className = 'btn acHook'; b.innerHTML = '✅ After completion report'; b.onclick = () => newDoc(c.id); bar.appendChild(b); }
  const pane = $('[data-pane="docs"]'); if (pane && !pane.querySelector('.acDocs')) {
    const L = ofClient(c).sort((a, b) => String(b.date).localeCompare(String(a.date)));
    const div = document.createElement('div'); div.className = 'acDocs';
    div.innerHTML = `<h4>✅ After completion reports (${L.length})</h4>${L.length ? `<table class="list" style="margin-bottom:6px"><thead><tr><th>Report</th><th>Date</th><th>Location</th><th>Photos</th><th>Status</th><th></th></tr></thead><tbody>${L.map(d => `<tr><td><a href="#" onclick="ACR.edit('${d.id}');return false" style="font-weight:700;color:var(--ink)">${esc(d.no)}</a></td><td>${fdate(d.date)}</td><td>${esc(d.projectLocation || '')}</td><td>${d.groups.reduce((a, g) => a + (g.before ? 1 : 0) + (g.after ? 1 : 0), 0)}</td><td><span class="pill ${esc(d.status)}">${esc(d.status)}</span></td><td style="white-space:nowrap"><button class="btn sm" onclick="ACR.pdf('${d.id}')">📄</button> <button class="btn sm" onclick="ACR.send('${d.id}')">📤</button></td></tr>`).join('')}</tbody></table>` : '<p class="muted" style="font-size:13px">None yet.</p>'}
      <button class="btn sm" onclick="ACR.new('${c.id}')">✅ New after completion report</button>`;
    const anchor = pane.querySelector('.wtDocs') || pane.querySelector('.psDocs') || pane.querySelector('.clsend'); if (anchor) pane.insertBefore(div, anchor); else pane.appendChild(div);
  }
}).observe($('#main'), { childList: true, subtree: true });
new MutationObserver(() => {
  const m = $('#clMenu'); if (!m || m.querySelector('.acM')) return;
  const id = (m.innerHTML.match(/CL\.edit\('([^']+)'\)/) || [])[1]; if (!id) return;
  const ins = m.querySelector('.wtM') || m.querySelector('.psM');
  const a = document.createElement('a'); a.className = 'acM'; a.textContent = '✅ After completion report'; a.onclick = () => { m.remove(); newDoc(id); };
  if (ins) ins.after(a); else m.appendChild(a);
}).observe(document.body, { childList: true });
const after = $('#nav a[data-v="wtc"]') || $('#nav a[data-v="psr"]') || $('#nav a[data-v="clients"]');
if (after) after.insertAdjacentHTML('afterend', '<a data-v="acr">✅ <span>After Completion Reports</span></a>');
Object.assign(X.VIEWS, { acr: vList, acredit: (id) => vEdit(id) });
window.ACR = { _cur: () => W, _h: { mget, co, headImg, signImg, TYPES, CHECK, dmy, legacy: (r) => legacyPDF(r) }, new: newDoc, edit: (id) => { W = null; X.go('acredit', id); }, save, savePdf, pdf, pdfCur, send, dup, _build: buildPDF, _P: P,
  addGroup: (same) => { const l = W.groups[W.groups.length - 1]; W.groups.push({ id: uid(), title: same && l ? l.title : '', before: '', after: '', bCap: 'Before cleaning', aCap: 'After Cleaning' }); fresh(); } };
})();
