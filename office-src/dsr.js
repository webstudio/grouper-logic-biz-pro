/* ================= Disinfection Report (cover, summary, area photos, service provider certification) – widescreen pages ================= */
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
/* coverage areas and photo names – drop-down lists the team can add to */
const DEF_AREAS = {
  'Reception & Offices': ['Reception Area', 'Office Area', 'Meeting Room', 'Manager Office', 'Corridor', 'Prayer Room'],
  'Production Area': ['Production Floor', 'Machine Area', 'Packing Area', 'Loading Bay'],
  'Warehouse & Stores': ['Warehouse', 'Store Room', 'Racks Area', 'Dispatch Area'],
  'Kitchen & Pantry': ['Kitchen', 'Pantry', 'Dining Area', 'Mess Hall'],
  'Washrooms': ['Gents Washroom', 'Ladies Washroom', 'Changing Room'],
  'Labour Camp': ['Camp Rooms', 'Camp Corridor', 'Camp Kitchen', 'Laundry Area'],
  'Laboratory': ['Laboratory', 'Sample Room'],
  'Outside Areas': ['Main Gate', 'Parking Area', 'Security Cabin', 'Garbage Area']
};
function P() {
  const s = S(); s.dsr = s.dsr || {}; s.dsr.docs = s.dsr.docs || []; s.dsr.lic = s.dsr.lic || {};
  if (!Array.isArray(s.dsr.areas)) s.dsr.areas = Object.keys(DEF_AREAS).map(t => ({ id: uid(), text: t }));
  if (!Array.isArray(s.dsr.spots)) s.dsr.spots = [].concat(...Object.entries(DEF_AREAS).map(([a, L]) => L.map(t => ({ id: uid(), text: t, area: a }))));
  return s.dsr;
}
const defaultCo = () => (S().companies.find(c => c.id === 'alarfa') || S().companies[0]).id;
const nextSeq = () => { const n = P().docs.map(d => +d.seq || 0); return n.length ? Math.max(...n) + 1 : 1; };
const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const dot = (d) => { if (!d) return ''; const [y, m, dd] = String(d).slice(0, 10).split('-'); return `${dd}.${m}.${y}`; };
const long = (d) => { if (!d) return ''; const [y, m, dd] = String(d).slice(0, 10).split('-'); return `${+dd} ${MON[+m - 1]} ${y}`; };
const PW = 338.67, PH = 190.5;
const DES = [['deck', 'Presentation', 'Dark green cover, orange accents'], ['light', 'Light', 'White pages, company colour']];
const defs = () => { const s = S().settings; s.designs = s.designs || {}; return s.designs; };
const designOf = (r) => (r && r.design) || defs().dsr || 'deck';
const clientRec = (r) => (S().clients || []).find(c => c.id === r.clientId) || null;
const ofClient = (c) => P().docs.filter(d => d.clientId === c.id || (!d.clientId && key(d.clientName) === key(c.name)));
const fileName = (r) => ('Disinfection Report ' + r.no + (r.clientName ? ' - ' + r.clientName : '')).replace(/[\/\\:*?"<>|&]/g, ' ').replace(/\s+/g, ' ').trim() + '.pdf';

function rows(name, facilities, mat, dose) {
  return [['Site details', name || ''], ['Service request receipt / response date & time', 'N/A'], ['Disinfected facilities onsite', facilities || ''], ['Hazardous waste disposal', 'As per DM Instructions'],
    ['Precautionary measures (manpower, residents onsite)', 'Use of Dubai Municipality instructed PPE'], ['Standard adopted', 'Precautionary Disinfection Service'], ['Description of the process', `Precautionary Disinfection Service by using disinfectant ${mat || 'NADES 2.0'} @ ${dose || '50 ml / litre of water'}`]].map(([k, v]) => ({ k, v }));
}
function blank(clientId) {
  const c = (S().clients || []).find(x => x.id === clientId) || {}, seq = nextSeq(), d = today(), cid = defaultCo();
  return { id: uid(), seq, no: 'DSR-' + d.slice(0, 4) + '-' + String(seq).padStart(4, '0'), companyId: cid, status: 'Draft', date: d, design: defs().dsr || 'deck',
    clientId: c.id || '', clientName: c.name || '', contact: c.contact || c.primaryContact || '', phone: c.phone || c.mainPhone || '',
    kicker: 'PRECAUTIONARY DISINFECTION SERVICE', title: 'Cleaning & Disinfection Report', subtitle: '', facilities: '',
    startDate: d, endDate: d, manpower: '3', material: 'NADES 2.0', dose: '50 ml per litre of water', waste: '', wasteNote: 'Disposed as per DM instructions',
    rows: rows('', '', 'NADES 2.0', '50 ml / litre of water'), coverIds: ['', ''],
    sections: [{ id: uid(), title: '', photos: [] }],
    certText: '', license: P().lic[cid] || '', accent: '#f28c1e', signs: [], sentLog: [], createdAt: Date.now(), updatedAt: Date.now() };
}
const autoCert = (r) => `Precautionary disinfection of the ${r.facilities || r.clientName || 'premises'} was carried out on ${r.endDate && r.endDate !== r.startDate ? dot(r.startDate) + ' to ' + dot(r.endDate) : dot(r.startDate || r.date)} using ${r.material || 'the approved disinfectant'}${r.dose ? ' at ' + r.dose : ''}, with Dubai Municipality instructed PPE.`;

function readImg(file, max) {
  return new Promise((res, rej) => { const fr = new FileReader(); fr.onerror = () => rej(new Error('Could not read the file')); fr.onload = () => { const im = new Image(); im.onerror = () => rej(new Error('This file is not a picture')); im.onload = () => {
    const k = Math.min(1, (max || 1600) / Math.max(im.width, im.height)), cv = document.createElement('canvas'); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k);
    const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.drawImage(im, 0, 0, cv.width, cv.height); res(cv.toDataURL('image/jpeg', .84)); }; im.src = fr.result; }; fr.readAsDataURL(file); });
}
const CROP = {};
async function crop(id, w, h) { // html2canvas ignores object-fit, so photos are cropped to their frame first
  if (!id) return ''; const k = id + '|' + (w / h).toFixed(3); if (CROP[k]) return CROP[k];
  const src = await mget(id); if (!src) return '';
  const im = await new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; }); if (!im) return '';
  const cv = document.createElement('canvas'), px = 5; cv.width = Math.round(w * px); cv.height = Math.round(h * px);
  const x = cv.getContext('2d'), s = Math.max(cv.width / im.width, cv.height / im.height); x.drawImage(im, (cv.width - im.width * s) / 2, (cv.height - im.height * s) / 2, im.width * s, im.height * s);
  return (CROP[k] = cv.toDataURL('image/jpeg', .86));
}
async function signImg(c) {
  if (c.sigImg && /^data:image\//.test(c.sigImg)) return c.sigImg;
  const L = (S().wtc && S().wtc.lh && S().wtc.lh[c.id]) || {}; return L.signId ? await mget(L.signId) : '';
}

const css = document.createElement('style');
css.textContent = `.ds-an{flex:none;width:28px;height:28px;border-radius:50%;background:#f28c1e;color:#fff;font-weight:800;display:inline-flex;align-items:center;justify-content:center;font-size:13px}.ds-asel{flex:1;font-weight:800;font-size:15px;min-width:0}select.need{border-color:#f28c1e!important;background-color:#fff8f0}
.ds-p .cap select{flex:1;min-width:0;border:1px solid var(--line);border-radius:7px;padding:5px 4px;font-weight:600;font-size:12.5px;font-family:inherit;background:#fff}.ds-add.off{opacity:.75;border-color:#f2b36b;background:#fff8f0}.ds-sec.noarea{border-color:#f2b36b}
.ds-ph{align-items:start}@media(max-width:760px){.ds-ph{grid-template-columns:1fr 1fr!important}.ds-sh{flex-wrap:wrap}.ds-asel{flex:1 1 calc(100% - 40px)}.ds-sh button{flex:1}}
.ds-mr{display:flex;gap:6px;align-items:center;margin-bottom:6px}.ds-mr input{flex:1;min-width:0}.ds-mr select{width:42%;min-width:0}
.ds-sec{border:1px solid var(--line);border-radius:12px;padding:12px;margin-bottom:12px;background:#fbfcfb}.ds-sh{display:flex;gap:8px;align-items:center;margin-bottom:10px}.ds-sh input{flex:1;font-weight:800;font-size:15px}.ds-sh button{border:1px solid var(--line);background:#fff;border-radius:8px;width:32px;height:32px;cursor:pointer}
.ds-ph{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}.ds-p{border:1px solid var(--line);border-radius:10px;background:#fff;overflow:hidden;display:flex;flex-direction:column}
.ds-slot{position:relative;aspect-ratio:3/4;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:4px;cursor:pointer;background:#f4f7f5;color:#4d5257;font-size:12.5px;font-weight:600;text-align:center;overflow:hidden;border-bottom:1px solid var(--line)}
.ds-slot img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.ds-slot.drag{outline:3px solid #006938;outline-offset:-3px}.ds-slot b{font-size:26px}
.ds-slot .ds-t{position:absolute;right:5px;top:5px;display:flex;gap:4px;z-index:2}.ds-slot .ds-t button{border:0;border-radius:7px;width:26px;height:26px;cursor:pointer;background:rgba(255,255,255,.92);font-size:12px}
.ds-p .cap{display:flex;gap:6px;align-items:center;padding:6px}.ds-p .cap i{font-style:normal;background:#f28c1e;color:#fff;border-radius:50%;width:22px;height:22px;display:inline-flex;align-items:center;justify-content:center;font-size:10.5px;font-weight:800;flex:none}.ds-p .cap input{border:0;border-bottom:1px solid var(--line);font:inherit;font-size:12.5px;width:100%;padding:3px 0;background:transparent}
.ds-add{aspect-ratio:3/4.4;border:2px dashed #9fb3a7;border-radius:10px;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:6px;cursor:pointer;color:#4d5257;font-weight:700;font-size:13px;text-align:center;background:#fff}.ds-add:hover,.ds-add.drag{border-color:#006938;background:#eef7f1}.ds-add b{font-size:28px}
.ds-cv{display:grid;grid-template-columns:1fr 1fr;gap:10px}.ds-rows{display:grid;grid-template-columns:minmax(180px,1fr) 2fr 34px;gap:6px;align-items:center}.ds-rows button{border:1px solid var(--line);background:#fff;border-radius:8px;height:34px;cursor:pointer}
.ds-lay{grid-template-columns:minmax(0,1fr) 400px!important}@media(max-width:1100px){.ds-lay{grid-template-columns:1fr!important}.ds-lay .ps-side{position:static}}.ds-lay .ps-side{max-height:calc(100vh - 24px);overflow:auto}
.ds-pick{display:grid;grid-template-columns:1fr 1fr;gap:8px}.ds-pick button{background:#fff;border:1.5px solid var(--line);border-radius:10px;padding:7px;text-align:left;cursor:pointer;font:inherit}.ds-pick button.on{border-color:var(--g,#006938);box-shadow:0 0 0 3px rgba(0,105,56,.14)}.ds-pick b{display:block;font-size:12.5px}.ds-pick small{display:block;font-size:10.5px;color:#6b7378;line-height:1.3}
.ds-th{display:block;height:44px;border-radius:5px;margin-bottom:6px;position:relative;overflow:hidden;border:1px solid #d9ddda}.ds-th.deck{background:linear-gradient(90deg,#0d3f26 0 58%,#fff 58%)}.ds-th.deck:after{content:'';position:absolute;left:8%;top:62%;width:22%;height:12%;background:#f28c1e;border-radius:6px}.ds-th.deck:before{content:'';position:absolute;right:10%;top:15%;width:22%;height:66%;background:#c9d3cc;border:2px solid #fff}
.ds-th.light{background:#fff}.ds-th.light:after{content:'';position:absolute;left:0;right:0;top:0;height:16%;background:#006938}.ds-th.light:before{content:'';position:absolute;left:8%;right:8%;top:36%;height:44%;background:linear-gradient(90deg,#dfe7e2 0 30%,transparent 30% 35%,#dfe7e2 35% 65%,transparent 65% 70%,#dfe7e2 70%)}
.ds-pv{background:#e9ece9;border-radius:10px;padding:8px;max-height:64vh;overflow:auto}`;
document.head.appendChild(css);

/* ================= list ================= */
const fq = { q: '' };
const photoCount = (d) => (d.sections || []).reduce((a, s) => a + (s.photos || []).filter(p => p.id).length, 0);
function vList() {
  const L0 = P().docs, m = today().slice(0, 7);
  $('#main').innerHTML = `<div class="top"><h1>🧴 Disinfection Reports</h1><button class="btn pri" onclick="DSR.new()">➕ New disinfection report</button></div>
  <div class="wrap"><div class="stats"><div class="stat"><span>Reports</span><b>${L0.length}</b></div><div class="stat"><span>This month</span><b>${L0.filter(d => (d.date || '').slice(0, 7) === m).length}</b></div><div class="stat"><span>Sent</span><b>${L0.filter(d => d.status === 'Sent').length}</b></div><div class="stat"><span>Photos</span><b>${L0.reduce((a, d) => a + photoCount(d), 0)}</b></div></div>
  <input class="i" id="dsQ" placeholder="🔍 Search report no., client, facilities…" style="margin:14px 0" value="${esc(fq.q)}"><div id="dsL"></div></div>`;
  const draw = () => {
    const q = key(fq.q), L = L0.filter(d => !q || key([d.no, d.clientName, d.facilities, d.material].join(' ')).includes(q)).sort((a, b) => String(b.date).localeCompare(String(a.date)) || (b.seq || 0) - (a.seq || 0));
    $('#dsL').innerHTML = L.length ? `<table class="list"><thead><tr><th>Report</th><th>Date</th><th>Client</th><th>Areas / photos</th><th>Material</th><th>Status</th><th></th></tr></thead><tbody>${L.map(d => { const cr = clientRec(d); return `<tr>
      <td><a href="#" onclick="DSR.edit('${d.id}');return false" style="font-weight:700;color:var(--ink)">${esc(d.no)}</a></td><td>${fdate(d.date)}</td>
      <td>${cr ? `<a href="#" onclick="CL.edit('${cr.id}');return false" style="color:var(--ink);font-weight:600">${esc(d.clientName)}</a>` : `<b>${esc(d.clientName || '—')}</b>`}<br><small class="muted">${esc(d.facilities || '')}</small></td>
      <td>${(d.sections || []).length} area(s) · ${photoCount(d)} photo(s)</td><td>${esc(d.material || '')}</td>
      <td><span class="pill ${esc(d.status)}">${esc(d.status)}</span></td><td style="white-space:nowrap"><button class="btn sm" onclick="DSR.pdf('${d.id}')" title="PDF">📄</button> <button class="btn sm" onclick="DSR.send('${d.id}')" title="Send">📤</button> <button class="btn sm" onclick="DSR.dup('${d.id}')" title="Copy for the next visit">⧉</button> <button class="btn sm ghost" onclick="DSR.del('${d.id}')" title="Delete">🗑</button></td></tr>`; }).join('')}</tbody></table>`
      : `<div class="card empty"><div style="font-size:42px">🧴</div><p>${L0.length ? 'No reports match.' : 'No disinfection reports yet. Make one after each disinfection job – cover, summary, area photos and the service provider certification, as a widescreen PDF.'}</p>${L0.length ? '' : '<button class="btn pri" onclick="DSR.new()">➕ New disinfection report</button>'}</div>`;
  };
  $('#dsQ').oninput = () => { fq.q = $('#dsQ').value; draw(); }; draw();
}

/* ================= editor ================= */
let W = null;
const pickOpt = (x, cur) => `<option value="${esc(x.id)}"${key(x.text) === key(cur) ? ' selected' : ''}>${esc(x.text)}</option>`;
function areaSel(si, s) {
  const L = P().areas, has = L.some(a => key(a.text) === key(s.title));
  return `<select class="i ds-asel${s.title ? '' : ' need'}" data-asel="${si}"><option value="">— Choose the coverage area —</option>${!has && s.title ? `<option value="__cur" selected>${esc(s.title)}</option>` : ''}${L.map(a => pickOpt(a, s.title)).join('')}<option value="__new">＋ Add a new area…</option><option value="__manage">✏️ Manage areas…</option></select>`;
}
function nameSel(si, pi, s, p) {
  const L = P().spots, mine = L.filter(x => key(x.area) === key(s.title)), seen = new Set(mine.map(x => key(x.text)));
  const other = L.filter(x => key(x.area) !== key(s.title) && !seen.has(key(x.text)) && (seen.add(key(x.text)), true)), has = L.some(x => key(x.text) === key(p.caption));
  return `<select class="${p.id && !p.caption ? 'need' : ''}" data-nsel="${si}:${pi}" title="Photo name"><option value="">— Photo name —</option>${!has && p.caption ? `<option value="__cur" selected>${esc(p.caption)}</option>` : ''}${mine.length ? `<optgroup label="${esc(s.title || 'This area')}">${mine.map(x => pickOpt(x, p.caption)).join('')}</optgroup>` : ''}${other.length ? `<optgroup label="${mine.length ? 'Other areas' : 'Names'}">${other.map(x => pickOpt(x, p.caption)).join('')}</optgroup>` : ''}<option value="__new">＋ Add a new name…</option><option value="__manage">✏️ Manage names…</option></select>`;
}
function addItem(k, t, area) {
  const L = P()[k], ex = L.find(x => key(x.text) === key(t) && (k === 'areas' || key(x.area) === key(area || '')));
  if (ex) return ex; const a = { id: uid(), text: String(t).trim() }; if (k === 'spots') a.area = area || ''; L.push(a); return a;
}
function askText(title, ph, cb) {
  openModal(`<h2>${esc(title)}</h2><p class="s">It is added to the list, so the whole team can choose it next time.</p><input class="i" id="dsAsk" placeholder="${esc(ph)}" style="margin:6px 0 14px"><div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn" onclick="QP.closeModal()">Cancel</button><button class="btn pri" id="dsAskOk">＋ Add</button></div>`);
  const i = $('#dsAsk'); setTimeout(() => i.focus(), 60);
  const ok = () => { const v = i.value.trim(); if (!v) { toast('Type the name first'); return i.focus(); } closeModal(); cb(v); };
  $('#dsAskOk').onclick = ok; i.onkeydown = (e) => { if (e.key === 'Enter') ok(); };
}
function manage(k, area) {
  const isA = k === 'areas';
  let flt = isA ? '' : (area || '');
  const draw = () => {
    const A = P().areas, L = P()[k].map((x, i) => ({ x, i })).filter(({ x }) => isA || !flt || key(x.area) === key(flt));
    $('#dsMg').innerHTML = (L.length ? L.map(({ x, i }) => `<div class="ds-mr"><input class="i" data-mt="${i}" value="${esc(x.text)}">${isA ? '' : `<select class="i" data-ma="${i}" title="Area">${!A.some(a => key(a.text) === key(x.area)) ? `<option value="${esc(x.area || '')}">${esc(x.area || '— any area —')}</option>` : ''}${A.map(a => `<option${key(a.text) === key(x.area) ? ' selected' : ''}>${esc(a.text)}</option>`).join('')}</select>`}<button class="btn sm" data-mu="${i}" title="Move up">▲</button><button class="btn sm danger" data-md="${i}" title="Remove">✕</button></div>`).join('') : '<p class="muted">Nothing in this list yet.</p>');
    $$('#dsMg [data-mt]').forEach(el => el.onchange = () => {
      const it = P()[k][+el.dataset.mt], old = it.text, v = el.value.trim(); if (!v) { el.value = old; return; }
      it.text = v;
      if (isA) { P().spots.forEach(s => { if (key(s.area) === key(old)) s.area = v; }); if (W) W.sections.forEach(s => { if (key(s.title) === key(old)) s.title = v; }); }
      else if (W) W.sections.forEach(s => s.photos.forEach(p => { if (key(p.caption) === key(old)) p.caption = v; }));
      X.save(true);
    });
    $$('#dsMg [data-ma]').forEach(el => el.onchange = () => { P()[k][+el.dataset.ma].area = el.value; X.save(true); });
    $$('#dsMg [data-md]').forEach(b => b.onclick = () => { P()[k].splice(+b.dataset.md, 1); X.save(true); draw(); });
    $$('#dsMg [data-mu]').forEach(b => b.onclick = () => { const i = +b.dataset.mu, Lk = P()[k]; let j = i - 1; while (j >= 0 && !isA && flt && key(Lk[j].area) !== key(flt)) j--; if (j < 0) return; [Lk[i], Lk[j]] = [Lk[j], Lk[i]]; X.save(true); draw(); });
  };
  openModal(`<h2>${isA ? '📍 Coverage areas' : '🏷️ Photo names'}</h2><p class="s">${isA ? 'The areas the team chooses from. Renaming one also renames it in this report and keeps its photo names.' : 'Names the team chooses for each photo, grouped by coverage area.'}</p>
    ${isA ? '' : `<label class="f" style="margin-bottom:8px">Show names for<select class="i" id="dsMf"><option value="">All areas</option>${P().areas.map(a => `<option${key(a.text) === key(flt) ? ' selected' : ''}>${esc(a.text)}</option>`).join('')}</select></label>`}
    <div id="dsMg" style="max-height:50vh;overflow:auto"></div>
    <div style="display:flex;gap:8px;margin-top:10px"><input class="i" id="dsMn" placeholder="${isA ? 'New area, e.g. Production Area' : 'New name, e.g. Reception Area'}" style="flex:1"><button class="btn" id="dsMadd">＋ Add</button></div>
    <div style="text-align:right;margin-top:14px"><button class="btn pri" id="dsMdone">Done</button></div>`);
  const add = () => { const v = $('#dsMn').value.trim(); if (!v) return toast('Type the name first'); addItem(k, v, isA ? '' : flt); X.save(true); $('#dsMn').value = ''; draw(); };
  $('#dsMadd').onclick = add; $('#dsMn').onkeydown = (e) => { if (e.key === 'Enter') add(); };
  if ($('#dsMf')) $('#dsMf').onchange = () => { flt = $('#dsMf').value; draw(); };
  $('#dsMdone').onclick = () => { closeModal(); if (X.view === 'dsredit') fresh(); };
  draw();
}
function vEdit(id) {
  const old = P().docs.find(d => d.id === id); if (!old && !W) return X.go('dsr');
  if (old && (!W || W.id !== old.id)) W = clone(old);
  const r = W, isNew = !P().docs.some(d => d.id === r.id), cls = (S().clients || []).slice().sort((a, b) => String(a.name).localeCompare(b.name));
  let n = 0; const F = (l, f, o = {}) => `<label class="f"${o.span ? ` style="grid-column:span ${o.span}"` : ''}>${l}<input class="i"${o.type ? ` type="${o.type}"` : ''} data-f="${f}" value="${esc(r[f] ?? '')}"${o.ph ? ` placeholder="${esc(o.ph)}"` : ''}></label>`;
  const slot = (si, pi, p) => `<div class="ds-p"><div class="ds-slot" data-slot="${si}:${pi}" title="Click to replace, or drop a photo">${p.id ? `<img data-mid="${esc(p.id)}" alt=""><div class="ds-t"><button data-pl="${si}:${pi}" title="Move left">◀</button><button data-pr="${si}:${pi}" title="Move right">▶</button><button data-pd="${si}:${pi}" title="Remove">✕</button></div>` : '<b>📷</b>Upload photo'}</div><div class="cap"><i>${String(++n).padStart(2, '0')}</i>${nameSel(si, pi, r.sections[si], p)}</div></div>`;
  $('#main').innerHTML = `<div class="top"><h1>🧴 Disinfection report <span class="wt-ref">${esc(r.no)}</span></h1><button class="btn" onclick="QP.go('dsr')">← All reports</button><button class="btn" onclick="DSR.pdfCur()">📄 PDF</button>${!isNew ? `<button class="btn" onclick="DSR.send('${r.id}')">📤 Send</button>` : ''}<button class="btn pri" onclick="DSR.save()">💾 Save</button></div>
  <div class="wrap"><div class="ps-lay ds-lay"><div>
    <div class="ps-card"><h3>Report details</h3><div class="grid g3">
      <label class="f">Company<select class="i" data-f="companyId">${S().companies.map(c => `<option value="${c.id}"${c.id === r.companyId ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
      ${F('Report no.', 'no')}${F('Report date', 'date', { type: 'date' })}
      <label class="f" style="grid-column:span 2">Client<select class="i" data-f="clientId"><option value="">— choose client —</option>${cls.map(c => `<option value="${c.id}"${c.id === r.clientId ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>${F('Contact person', 'contact')}
      ${F('Client name on the report', 'clientName', { span: 2 })}${F('Contact details', 'phone')}
      ${F('Disinfected facilities', 'facilities', { span: 3, ph: 'e.g. Factory, offices, lab, warehouses and camp' })}</div></div>

    <div class="ps-card"><h3>Cover page</h3><div class="grid g3">${F('Small heading', 'kicker')}${F('Title', 'title', { span: 2 })}${F('Line under the client name (optional)', 'subtitle', { span: 3, ph: 'Defaults to the disinfected facilities' })}</div>
      <p class="hint" style="margin:8px 0 6px">Cover photos – by default the first two area photos are used.</p>
      <div class="ds-cv">${[0, 1].map(i => `<div class="ds-p"><div class="ds-slot" data-cover="${i}" style="aspect-ratio:3/4;max-height:220px">${r.coverIds[i] ? `<img data-mid="${esc(r.coverIds[i])}" alt=""><div class="ds-t"><button data-cvd="${i}" title="Use the default photo">✕</button></div>` : `<b>🖼️</b>Cover photo ${i + 1}<span style="font-weight:400;font-size:11.5px">optional</span>`}</div></div>`).join('')}</div></div>

    <div class="ps-card"><h3>Disinfection summary</h3><div class="grid g3">
      ${F('Process start', 'startDate', { type: 'date' })}${F('Process end', 'endDate', { type: 'date' })}${F('Total manpower', 'manpower', { ph: '3' })}
      ${F('Material used', 'material', { ph: 'NADES 2.0' })}${F('Dose', 'dose', { ph: '50 ml per litre of water' })}${F('Hazardous waste', 'waste', { ph: '500 gm' })}
      ${F('Waste note', 'wasteNote', { span: 3 })}</div>
      <h4 style="margin:14px 0 8px">Details table</h4><div class="ds-rows">${r.rows.map((x, i) => `<input class="i" data-rk="${i}" value="${esc(x.k)}" style="font-weight:700"><input class="i" data-rv="${i}" value="${esc(x.v)}"${x.k === 'Site details' ? ' placeholder="(client name)"' : /facilities/i.test(x.k) ? ' placeholder="(disinfected facilities)"' : ''}><button data-rd="${i}" title="Remove row">✕</button>`).join('')}</div>
      <button class="btn sm" style="margin-top:8px" data-radd>＋ Add row</button></div>

    <div class="ps-card"><h3 style="display:flex;justify-content:space-between;align-items:center">📷 Area coverage <small class="muted" style="text-transform:none;letter-spacing:0;font-weight:500">4 photos per page – 3 or fewer show larger</small></h3>
      <input type="file" accept="image/*" id="dsFile" hidden><input type="file" accept="image/*" id="dsMany" hidden multiple>
      <p class="hint" style="margin:0 0 10px">1 · Choose the coverage area &nbsp;→&nbsp; 2 · Add its photos &nbsp;→&nbsp; 3 · Choose a name for each photo. Missing an area or name? Pick <b>＋ Add a new…</b> in the list.</p>
      ${r.sections.map((s, si) => `<div class="ds-sec${s.title ? '' : ' noarea'}"><div class="ds-sh"><span class="ds-an">${si + 1}</span>${areaSel(si, s)}<button title="Move up" data-smv="${si}:-1">▲</button><button title="Move down" data-smv="${si}:1">▼</button><button title="Remove this area" data-sd="${si}">✕</button></div>
        <div class="ds-ph">${(s.photos || []).map((p, pi) => slot(si, pi, p)).join('')}${s.title ? `<div class="ds-add" data-many="${si}"><b>＋</b>Add photos<span style="font-weight:400;font-size:11.5px">${esc(s.title)} – choose several or drop them here</span></div>` : `<div class="ds-add off" data-noarea="${si}"><b>☝️</b>Choose the coverage area first<span style="font-weight:400;font-size:11.5px">then add its photos</span></div>`}</div></div>`).join('')}
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" data-sadd>＋ Add area coverage (new page)</button><button class="btn sm" onclick="DSR.lists('areas')">✏️ Areas (${P().areas.length})</button><button class="btn sm" onclick="DSR.lists('spots')">✏️ Photo names (${P().spots.length})</button></div></div>

    <div class="ps-card"><h3>Service provider certification</h3>
      <label class="f">Certification text<textarea class="i" rows="3" data-f="certText" placeholder="${esc(autoCert(r))}">${esc(r.certText || '')}</textarea></label>
      <div class="grid g3" style="margin-top:8px">${F('License number', 'license', { ph: 'e.g. 791907' })}</div>
      <p class="hint" style="margin:6px 0 0">Leave the text empty to use the automatic sentence shown in grey. The manager signature and company stamp come from ✍️ Signatures &amp; stamps.</p>${window.QPSTAMP ? QPSTAMP.toggle(r, co(r.companyId), '[DSR._cur(), DSR.queue]') : ''}</div>
  </div>
  <div class="ps-side"><div class="ps-card"><h3 style="display:flex;justify-content:space-between;align-items:center">🎨 Layout <a id="dsDef" style="font-size:11.5px;font-weight:600;color:var(--g);cursor:pointer;text-transform:none;letter-spacing:0">${designOf(r) === (defs().dsr || 'deck') ? '★ Default layout' : '☆ Make this the default'}</a></h3>
      <div class="ds-pick">${DES.map(([k, nm, s]) => `<button type="button" class="${k === designOf(r) ? 'on' : ''}" data-ds="${k}"><i class="ds-th ${k}"></i><b>${nm}</b><small>${s}</small></button>`).join('')}</div>
      <label class="f" style="margin-top:10px">Accent colour<input class="i" type="color" data-f="accent" value="${esc(r.accent || '#f28c1e')}" style="height:38px"></label>
      <div style="display:flex;justify-content:space-between;align-items:center;margin:12px 0 6px"><b style="font-size:12.5px">👁 Live preview <small class="muted" id="dsPvN" style="font-weight:500"></small></b><button class="btn sm" id="dsFullB">🔍 Full preview</button></div>
      <div class="ds-pv" id="dsPv"><div class="muted" style="padding:20px;text-align:center;font-size:12.5px">Building preview…</div></div></div>
    <div class="ps-card"><h3>Status</h3><select class="i" data-f="status">${['Draft', 'Sent'].map(s => `<option ${r.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
      <button class="btn pri" style="width:100%;margin-top:12px" onclick="DSR.save()">💾 Save report</button><button class="btn" style="width:100%;margin-top:8px" onclick="DSR.savePdf()">📄 Save & PDF</button></div>
    ${(r.sentLog || []).length ? `<div class="ps-card"><h3>Sent</h3>${r.sentLog.map(s => `<div style="font-size:12.5px;padding:3px 0">📤 ${esc(s.via)} · ${new Date(s.at).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</div>`).join('')}</div>` : ''}
  </div></div></div>`;
  $$('img[data-mid]').forEach(async im => { const v = await mget(im.dataset.mid); if (v) im.src = v; });
  $$('[data-f]').forEach(el => el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', () => {
    const f = el.dataset.f; r[f] = el.value;
    if (f === 'clientId' && el.value) { const c = S().clients.find(x => x.id === el.value); if (c) { Object.assign(r, { clientName: c.name, contact: r.contact || c.contact || c.primaryContact || '', phone: r.phone || c.phone || c.mainPhone || '' }); fresh(); } }
    if (f === 'companyId') { r.license = r.license || P().lic[el.value] || ''; }
    if (f === 'certText' || f === 'facilities' || f === 'material' || f === 'dose' || f === 'startDate' || f === 'endDate') { const t = $('[data-f="certText"]'); if (t) t.placeholder = autoCert(r); }
    queue();
  }));
  $$('[data-rk]').forEach(el => el.oninput = () => { r.rows[+el.dataset.rk].k = el.value; queue(); });
  $$('[data-rv]').forEach(el => el.oninput = () => { r.rows[+el.dataset.rv].v = el.value; queue(); });
  $$('[data-rd]').forEach(b => b.onclick = () => { r.rows.splice(+b.dataset.rd, 1); fresh(); });
  $('[data-radd]').onclick = () => { r.rows.push({ k: '', v: '' }); fresh(); };
  $$('[data-asel]').forEach(el => el.onchange = () => {
    const sec = r.sections[+el.dataset.asel], v = el.value;
    if (v === '__cur') return;
    if (v === '__new') { el.value = ''; return askText('New coverage area', 'e.g. Production Area', (t) => { const a = addItem('areas', t); sec.title = a.text; X.save(true); fresh(); }); }
    if (v === '__manage') { el.value = ''; return manage('areas'); }
    const a = P().areas.find(x => x.id === v); sec.title = a ? a.text : ''; fresh();
  });
  $$('[data-nsel]').forEach(el => el.onchange = () => {
    const [si, pi] = el.dataset.nsel.split(':').map(Number), sec = r.sections[si], ph = sec.photos[pi], v = el.value;
    if (v === '__cur') return;
    if (v === '__new') { el.value = ''; return askText('New photo name' + (sec.title ? ' – ' + sec.title : ''), 'e.g. Reception Area', (t) => { const a = addItem('spots', t, sec.title); ph.caption = a.text; X.save(true); fresh(); }); }
    if (v === '__manage') { el.value = ''; return manage('spots', sec.title); }
    const a = P().spots.find(x => x.id === v); ph.caption = a ? a.text : ''; el.classList.toggle('need', !ph.caption && !!ph.id); queue();
  });
  $$('[data-noarea]').forEach(b => b.onclick = () => { const s = $(`[data-asel="${b.dataset.noarea}"]`); toast('Choose the coverage area first'); if (s) { s.focus(); try { s.showPicker && s.showPicker(); } catch (e) { } } });
  $$('[data-sd]').forEach(b => b.onclick = () => { if (!confirm('Remove this area group and its photos?')) return; r.sections.splice(+b.dataset.sd, 1); fresh(); });
  $$('[data-smv]').forEach(b => b.onclick = () => { const [i, d] = b.dataset.smv.split(':').map(Number), j = i + d; if (j < 0 || j >= r.sections.length) return; [r.sections[i], r.sections[j]] = [r.sections[j], r.sections[i]]; fresh(); });
  $('[data-sadd]').onclick = () => { r.sections.push({ id: uid(), title: '', photos: [] }); fresh(); setTimeout(() => { const s = $(`[data-asel="${r.sections.length - 1}"]`); if (s) { s.scrollIntoView({ block: 'center' }); s.focus(); } }, 60); };
  const mv = (k, d) => { const [s, p] = k.split(':').map(Number), L = r.sections[s].photos, j = p + d; if (j < 0 || j >= L.length) return; [L[p], L[j]] = [L[j], L[p]]; fresh(); };
  $$('[data-pl]').forEach(b => b.onclick = (e) => { e.stopPropagation(); mv(b.dataset.pl, -1); });
  $$('[data-pr]').forEach(b => b.onclick = (e) => { e.stopPropagation(); mv(b.dataset.pr, 1); });
  $$('[data-pd]').forEach(b => b.onclick = (e) => { e.stopPropagation(); const [s, p] = b.dataset.pd.split(':').map(Number); r.sections[s].photos.splice(p, 1); fresh(); });
  $$('[data-cvd]').forEach(b => b.onclick = (e) => { e.stopPropagation(); r.coverIds[+b.dataset.cvd] = ''; fresh(); });
  // uploads
  const one = $('#dsFile'), many = $('#dsMany'); let target = null;
  const putOne = async (file, fn) => { try { const v = await readImg(file, 1600), id = 'dsr_' + uid(); await mput(id, v); fn(id); } catch (e) { toast(e.message); } };
  const addMany = async (files, si) => { files = [...files].filter(f => /^image\//.test(f.type)); if (!files.length) return; toast('Adding ' + files.length + ' photo(s)…'); for (const f of files) await putOne(f, (id) => r.sections[si].photos.push({ id, caption: '' })); fresh(); };
  one.onchange = async () => { const f = one.files[0]; one.value = ''; if (f && target) { await putOne(f, target); fresh(); } };
  many.onchange = async () => { const fs = [...many.files]; const si = +many.dataset.si; many.value = ''; await addMany(fs, si); };
  const dropable = (el, onFiles) => { el.ondragover = (e) => { e.preventDefault(); el.classList.add('drag'); }; el.ondragleave = () => el.classList.remove('drag'); el.ondrop = (e) => { e.preventDefault(); el.classList.remove('drag'); if (e.dataTransfer.files && e.dataTransfer.files.length) onFiles(e.dataTransfer.files); }; };
  $$('[data-slot]').forEach(s => { const [si, pi] = s.dataset.slot.split(':').map(Number); const set = (id) => { r.sections[si].photos[pi].id = id; };
    s.onclick = (e) => { if (e.target.closest('.ds-t')) return; target = set; one.click(); }; dropable(s, async (fs) => { await putOne(fs[0], set); fresh(); }); });
  $$('[data-many]').forEach(s => { const si = +s.dataset.many; s.onclick = () => { many.dataset.si = si; many.click(); }; dropable(s, (fs) => addMany(fs, si)); });
  $$('[data-cover]').forEach(s => { const i = +s.dataset.cover, set = (id) => { r.coverIds[i] = id; };
    s.onclick = (e) => { if (e.target.closest('.ds-t')) return; target = set; one.click(); }; dropable(s, async (fs) => { await putOne(fs[0], set); fresh(); }); });
  // layout
  $$('[data-ds]').forEach(b => b.onclick = () => { r.design = b.dataset.ds; $$('[data-ds]').forEach(x => x.classList.toggle('on', x === b)); $('#dsDef').textContent = r.design === (defs().dsr || 'deck') ? '★ Default layout' : '☆ Make this the default'; draw(); });
  $('#dsDef').onclick = () => { defs().dsr = designOf(r); X.save(true); $('#dsDef').textContent = '★ Default layout'; toast('New disinfection reports will use this layout'); };
  $('#dsFullB').onclick = full;
  draw();
}
const fresh = () => { const y = $('#main').scrollTop || window.scrollY; vEdit(); try { $('#main').scrollTop = y; window.scrollTo(0, y); } catch (e) { } };
function save() {
  const r = W; if (!r) return false;
  if (!String(r.clientName || '').trim()) { toast('Choose the client'); return false; }
  if (r.license) P().lic[r.companyId] = r.license;
  const out = clone(r); out.updatedAt = Date.now();
  const i = P().docs.findIndex(x => x.id === out.id); if (i < 0) P().docs.push(out); else P().docs[i] = out;
  X.save(true); toast('Disinfection report ' + out.no + ' saved'); W = clone(out); vEdit(out.id); return true;
}
function newDoc(clientId) { W = blank(typeof clientId === 'string' ? clientId : ''); X.go('dsredit'); }
function dup(id) { const o = P().docs.find(d => d.id === id); if (!o) return; const r = clone(o), b = blank(o.clientId); Object.assign(r, { id: b.id, seq: b.seq, no: b.no, date: today(), startDate: today(), endDate: today(), status: 'Draft', signs: [], signsRemoved: [], sentLog: [], createdAt: Date.now(), updatedAt: Date.now() }); r.sections = r.sections.map(s => ({ id: uid(), title: s.title, photos: s.photos.map(p => ({ id: '', caption: p.caption })) })); r.coverIds = ['', '']; W = r; X.go('dsredit'); toast('Copied – add the new photos'); }
function del(id) { const r = P().docs.find(x => x.id === id); if (!r || !confirm('Delete disinfection report ' + r.no + '?')) return; P().docs = P().docs.filter(x => x.id !== id); X.save(true); vList(); }

/* ================= pages (HTML, landscape) ================= */
async function pages(r) {
  const d = designOf(r), c = co(r.companyId), logo = X.logoOf(c), acc = r.accent || '#f28c1e', main = c.color || '#006938';
  const dark = '#0d3f26', head = d === 'deck' ? dark : main;
  const all = []; let n = 0; r.sections.forEach(s => (s.photos || []).forEach(p => { if (p.id) all.push(Object.assign({ n: ++n, sec: s }, p)); }));
  const cov = [r.coverIds[0] || (all[0] || {}).id, r.coverIds[1] || (all[1] || {}).id];
  const cvImg = [await crop(cov[0], 66, 89.4), await crop(cov[1], 66, 89.4)];
  const sign = await signImg(c), stamp = window.QPSTAMP ? QPSTAMP.src(r, c) : (c.stampImg && /^data:image\//.test(c.stampImg) ? c.stampImg : '');
  const foot = (i) => `<div class="ft"><span>${esc(r.clientName || '')}  |  ${esc(r.title || 'Cleaning & Disinfection Report')}  |  ${esc(long(r.date))}</span><span>${i}</span></div>`;
  const top = (k, t) => `<div class="hd"><div><div class="k">${esc(k)}</div><h2>${esc(t)}</h2></div>${logo ? `<img class="lg" src="${logo}">` : ''}</div>`;
  const P0 = [];
  // 1. cover
  P0.push(`<div class="dp cv ${d}"><i class="glow"></i><div class="cl"><div class="k">${esc(r.kicker || '')}</div><h1>${esc(r.title || 'Cleaning & Disinfection Report')}</h1><div class="cn">${esc(r.clientName || '')}</div><div class="cs">${esc(r.subtitle || r.facilities || '')}</div><span class="chip">${esc(long(r.startDate || r.date))}${r.endDate && r.endDate !== r.startDate ? ' – ' + esc(long(r.endDate)) : ''}</span>
    <div class="pill">${logo ? `<img src="${logo}">` : ''}<b>${esc(c.name || '')}</b></div></div>
    <div class="f1">${cvImg[0] ? `<img src="${cvImg[0]}">` : '<span>Photo</span>'}</div><div class="f2">${cvImg[1] ? `<img src="${cvImg[1]}">` : '<span>Photo</span>'}</div></div>`);
  // 2. summary
  const single = !r.endDate || r.endDate === r.startDate;
  const stats = [['Process start & end', single ? dot(r.startDate || r.date) : dot(r.startDate) + ' – ' + dot(r.endDate), single ? 'Single-day service' : 'Service period'], ['Total manpower', r.manpower || '–', 'Personnel involved'], ['Material used', r.material || '–', r.dose ? '@ ' + r.dose : ''], ['Hazardous waste', r.waste || '–', r.wasteNote || '']];
  P0.push(`<div class="dp ct ${d}">${top('Service overview', 'Disinfection Summary')}<div class="st">${stats.map((s, i) => `<div class="sc${i === 0 ? ' a' : ''}"><small>${esc(s[0])}</small><b>${esc(s[1])}</b><span>${esc(s[2])}</span></div>`).join('')}</div>
    <table class="dt">${r.rows.filter(x => x.k || x.v).map(x => `<tr><th>${esc(x.k)}</th><td>${esc(x.v || (x.k === 'Site details' ? r.clientName : /facilities/i.test(x.k) ? r.facilities : '') || '')}</td></tr>`).join('')}</table>__FT__</div>`);
  // 3. area pages – 4 photos a page, 3 or fewer larger
  for (const s of r.sections) {
    const L = all.filter(p => p.sec === s); if (!L.length) continue;
    for (let i = 0; i < L.length; i += 4) {
      const G = L.slice(i, i + 4), big = G.length <= 3, w = big ? 81.3 : 68.6, h = big ? 108.4 : 91.4;
      const im = []; for (const p of G) im.push(await crop(p.id, w, h));
      P0.push(`<div class="dp ct ${d}">${top('Area coverage', s.title || 'Area coverage')}<div class="ar${big ? ' big' : ''}">${G.map((p, k) => `<div class="pc"><div class="im">${im[k] ? `<img src="${im[k]}">` : ''}</div><div class="cp"><i>${String(p.n).padStart(2, '0')}</i><span>${esc(p.caption || '')}</span></div></div>`).join('')}</div>__FT__</div>`);
    }
  }
  // 4. certification
  P0.push(`<div class="dp ct ${d}">${top('Verification', 'Service Provider Certification')}<div class="cert"><p>${esc(r.certText || autoCert(r))}</p>
    <div class="cg"><div><small>Company name</small><b class="cn2">${esc(String(c.name || '').toUpperCase().replace('SERVICES', 'SERVICE'))}</b>${r.license ? `<small style="margin-top:9mm">License number</small><b class="lic">${esc(r.license)}</b>` : ''}</div>
    <div><small>Manager signature</small><div class="sg">${sign ? `<img src="${sign}">` : ''}</div><i class="ln"></i></div><div><small>Company stamp</small><div class="sp">${stamp ? `<img src="${stamp}">` : ''}</div></div></div></div>__FT__</div>`);
  const sg = window.QPRS ? QPRS.html(r, 'dsr', PW, PH) : ''; if (sg) P0.push(sg);
  let k = 0; return { pages: P0.map(p => { k++; return p.replace('__FT__', foot(k)); }), css: CSS(acc, head, main) };
}
const CSS = (acc, head, main) => `
.dp{width:${PW}mm;height:${PH}mm;position:relative;overflow:hidden;background:#fff;box-sizing:border-box;font-family:'Segoe UI',Inter,Arial,sans-serif;color:#1f2a24}.dp *{box-sizing:border-box}.dp img{display:block}
.acp{box-sizing:border-box}
.dp .k{font-size:7.6pt;font-weight:800;letter-spacing:2.6px;text-transform:uppercase;color:${acc}}
.cv.deck{background:${head}}.cv .glow{position:absolute;left:236mm;top:-41mm;width:142mm;height:142mm;border-radius:50%;background:rgba(255,255,255,.06)}
.cv .cl{position:absolute;left:17.8mm;top:25mm;width:166mm}.cv h1{margin:5mm 0 0;font-size:34pt;line-height:1.14;font-weight:800;color:#fff}.cv .cn{margin-top:7mm;font-size:15pt;font-weight:600;color:#fff}.cv .cs{font-size:9.5pt;color:rgba(255,255,255,.85);margin-top:1.5mm}
.cv .chip{display:inline-block;margin-top:9mm;background:${acc};color:#1f2a24;font-weight:800;font-size:9.5pt;border-radius:7mm;padding:3mm 9mm}
.cv .pill{position:absolute;top:127mm;left:0;background:#fff;border-radius:2.6mm;padding:3.4mm 6mm;display:flex;align-items:center;gap:4mm;max-width:120mm}.cv .pill img{height:15mm;width:15mm;object-fit:contain}.cv .pill b{font-size:9.5pt;color:${head}}
.cv .f1,.cv .f2{position:absolute;width:70.1mm;height:93.5mm;background:#fff;padding:2mm;box-shadow:0 2mm 6mm rgba(0,0,0,.25)}.cv .f1{left:188.5mm;top:18.3mm}.cv .f2{left:259.6mm;top:61.5mm}.cv .f1 img,.cv .f2 img{width:66mm;height:89.4mm}.cv .f1 span,.cv .f2 span{display:flex;align-items:center;justify-content:center;height:100%;background:#eef2ef;color:#9aa19c;font-size:9pt}
.cv.light{background:#fff}.cv.light .glow{background:${main};opacity:.08}.cv.light h1{color:${main}}.cv.light .cn{color:#1f2a24}.cv.light .cs{color:#5f666d}.cv.light:before{content:'';position:absolute;left:0;top:0;bottom:0;width:6mm;background:${main}}.cv.light .pill{border:.3mm solid #dfe3e0}.cv.light .chip{color:#fff}
.ct .hd{position:absolute;left:12.7mm;right:12.7mm;top:8mm;display:flex;justify-content:space-between;align-items:flex-start}.ct .hd h2{margin:2mm 0 0;font-size:21pt;font-weight:800;color:${head}}.ct .hd .lg{height:13mm;max-width:50mm;object-fit:contain}
.ct.light .hd{border-bottom:.6mm solid ${main};padding-bottom:3mm}
.ct .ft{position:absolute;left:12.7mm;right:12.7mm;bottom:5mm;display:flex;justify-content:space-between;font-size:6.6pt;color:#8a8f94}
.ct .st{position:absolute;left:12.7mm;top:38mm;width:313.2mm;display:grid;grid-template-columns:repeat(4,1fr);gap:4.4mm}.ct .sc{background:${head};color:#fff;border-radius:2.4mm;padding:3mm 4.6mm;height:33mm}.ct .sc.a{background:${acc}}
.ct .sc small{display:block;font-size:6.8pt;font-weight:800;letter-spacing:1.6px;text-transform:uppercase;opacity:.9}.ct .sc b{display:block;font-size:16pt;font-weight:800;margin:2.4mm 0 2mm;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ct .sc span{display:block;font-size:7.4pt;opacity:.9}
.ct .dt{position:absolute;left:12.7mm;top:78.7mm;width:313.2mm;border-collapse:collapse;font-size:7.6pt}.ct .dt th{width:111mm;text-align:left;background:#e3ece6;color:${head};font-weight:700;padding:2.5mm 3mm;border:.3mm solid #d2dbd5}.ct .dt td{padding:2.5mm 3mm;border:.3mm solid #d9ddda}
.ct.light .dt th{background:#f1f5f2}
.ct .ar{position:absolute;left:12.4mm;top:44.5mm;width:314mm;display:grid;grid-template-columns:repeat(4,73.7mm);gap:6.4mm}.ct .ar.big{grid-template-columns:repeat(3,86.4mm);gap:8.9mm;justify-content:center}
.ct .pc{background:#fff;border:.3mm solid #e1e5e2;border-radius:1.6mm;padding:2.5mm;box-shadow:0 .6mm 2mm rgba(0,0,0,.08)}.ct .pc .im{height:91.4mm;background:#eef2ef}.ct .ar.big .pc .im{height:108.4mm}.ct .pc img{width:100%;height:100%}
.ct .cp{display:flex;align-items:center;gap:2mm;margin-top:3.2mm;min-height:10mm}.ct .cp i{font-style:normal;flex:none;width:10.2mm;height:10.2mm;border-radius:50%;background:${acc};color:#1f2a24;font-weight:800;font-size:7.6pt;display:flex;align-items:center;justify-content:center}.ct .cp span{font-size:8pt;font-weight:700;line-height:1.25}
.ct .cert{position:absolute;left:12.7mm;top:39.4mm;width:313.2mm;height:114.3mm;border:.3mm solid #e1e5e2;border-radius:2mm;box-shadow:0 .8mm 3mm rgba(0,0,0,.08);padding:7mm 10mm}
.ct .cert p{margin:0;font-size:10pt;line-height:1.55;max-width:292mm}.ct .cert .cg{display:grid;grid-template-columns:155mm 86mm 1fr;margin-top:10mm}.ct .cert small{display:block;font-size:6.8pt;font-weight:800;letter-spacing:1.6px;text-transform:uppercase;color:${acc}}
.ct .cert .cn2{display:block;font-size:10.5pt;margin-top:2mm;max-width:140mm;color:${head}}.ct .cert .lic{display:block;font-size:14pt;margin-top:2mm}.ct .cert .sg{height:29mm;display:flex;align-items:center}.ct .cert .sg img{max-height:27mm;max-width:76mm}.ct .cert .ln{display:block;width:74mm;border-top:.4mm solid #c6c9cc;margin-top:1mm}
.ct .cert .sp{height:30mm;display:flex;align-items:center}.ct .cert .sp img{height:30mm;width:auto}`;

/* ---------- isolated frame for the preview and the PDF ---------- */
function frame(P, css, box, k) {
  return new Promise((res) => {
    const f = document.createElement('iframe'); f.setAttribute('aria-hidden', 'true');
    f.style.cssText = box ? `width:100%;border:0;display:block;height:${(PH * 3.7795 * k + 8) * P.length + 8}px` : `position:fixed;left:-16000px;top:0;width:${PW * 3.7795 + 20}px;height:${PH * 3.7795 + 20}px;border:0`;
    (box || document.body).appendChild(f);
    const d = f.contentDocument; d.open();
    d.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><style>html,body{margin:0;padding:0;background:transparent}${box ? `body{zoom:${k}}.dp,.acp{margin:0 auto 8px;box-shadow:0 1px 4px rgba(0,0,0,.2)}` : ''}${css}</style></head><body>${P.join('')}</body></html>`); d.close();
    const done = async () => { await Promise.all([...d.images].map(im => im.complete ? 0 : new Promise(r => { im.onload = im.onerror = r; }))); try { if (d.fonts && d.fonts.ready) await d.fonts.ready; } catch (e) { } res(f); };
    if (d.readyState === 'complete') done(); else f.onload = done;
  });
}
async function buildPDF(r) {
  const { pages: P0, css: cs } = await pages(r); const f = await frame(P0, cs);
  try {
    const { jsPDF } = window.jspdf, doc = new jsPDF({ unit: 'mm', format: [PW, PH], orientation: 'landscape', compress: true });
    const L = [...f.contentDocument.querySelectorAll('.dp, .acp')];
    for (let i = 0; i < L.length; i++) { const cv = await html2canvas(L[i], { scale: 2, backgroundColor: '#ffffff', logging: false }); if (i) doc.addPage([PW, PH], 'landscape'); doc.addImage(cv.toDataURL('image/jpeg', .9), 'JPEG', 0, 0, PW, PH); }
    return doc;
  } finally { f.remove(); }
}
let tmr = null, seq = 0;
async function draw() {
  const r = W, box = $('#dsPv'); if (!r || !box) return; const my = ++seq;
  const { pages: P0, css: cs } = await pages(r); if (my !== seq || !document.body.contains(box)) return;
  const k = (box.clientWidth - 18) / (PW * 3.7795), old = [...box.childNodes]; const f = await frame(P0, cs, box, k); old.forEach(x => x !== f && x.remove());
  const n = $('#dsPvN'); if (n) n.textContent = P0.length + ' pages';
}
const queue = () => { clearTimeout(tmr); tmr = setTimeout(draw, 500); };
async function full() {
  const r = W; if (!r) return; const { pages: P0, css: cs } = await pages(r);
  openModal(`<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:10px"><h2 style="margin:0">Preview – ${esc((DES.find(x => x[0] === designOf(r)) || [, ''])[1])} layout</h2><div style="display:flex;gap:8px"><button class="btn" onclick="DSR.pdfCur()">📄 PDF</button><button class="btn" onclick="QP.closeModal()">Close</button></div></div><div id="dsFull" style="background:#e9ece9;border-radius:10px;padding:14px;max-height:76vh;overflow:auto"></div>`);
  const m = $('.modal'); if (m) m.style.maxWidth = '1200px';
  const box = $('#dsFull'), k = Math.min(1, (box.clientWidth - 28) / (PW * 3.7795)); await frame(P0, cs, box, k);
}
async function pdfOf(r) { try { toast('Building PDF…'); const d = await buildPDF(r); download(d.output('blob'), fileName(r)); return true; } catch (e) { console.error(e); toast('Could not build the PDF: ' + (e && e.message || e)); return false; } }
const pdfCur = () => W && pdfOf(W);
const pdf = (id) => { const r = P().docs.find(x => x.id === id); return r && pdfOf(r); };
async function savePdf() { if (save()) pdf(W.id); }

/* ================= send ================= */
async function send(id) {
  const r = P().docs.find(x => x.id === id); if (!r) return; const c = co(r.companyId), cr = clientRec(r) || {};
  const msg = `Dear ${r.contact || 'Sir/Madam'},\n\nPlease find attached the Disinfection Report ${r.no} for the ${(r.kicker || 'disinfection service').toLowerCase()} at ${r.facilities || r.clientName}, carried out on ${dot(r.startDate || r.date)}${r.endDate && r.endDate !== r.startDate ? ' to ' + dot(r.endDate) : ''}.\nIt includes the disinfection summary, the area photos and our service provider certification.\n\nRegards,\n${c.name}\n${c.phone || ''}`;
  const ph = X.waNumber ? X.waNumber(r.phone || cr.phone || cr.mainPhone || '') : String(r.phone || '').replace(/\D/g, '');
  openModal(`<h2>Send disinfection report</h2><p class="s">The PDF is being made — attach it in WhatsApp or email. The send is recorded on the report.</p><textarea class="i" id="dsMsg" rows="10">${esc(msg)}</textarea>
  <div style="display:flex;gap:10px;margin-top:12px;flex-wrap:wrap"><a class="btn pri" target="_blank" id="dsWa">🟢 WhatsApp${ph ? ' (' + esc(r.phone || cr.phone) + ')' : ''}</a><a class="btn" id="dsMail">✉️ Email${cr.email ? ' (' + esc(cr.email) + ')' : ''}</a><button class="btn ghost" onclick="QP.closeModal()" style="margin-left:auto">Close</button></div>`);
  const upd = () => { const m = $('#dsMsg').value; $('#dsWa').href = 'https://wa.me/' + ph + '?text=' + encodeURIComponent(m); $('#dsMail').href = `mailto:${cr.email || ''}?subject=${encodeURIComponent('Disinfection Report ' + r.no + ' – ' + c.name)}&body=${encodeURIComponent(m)}`; };
  $('#dsMsg').oninput = upd; upd();
  const mark = (via) => { r.sentLog = r.sentLog || []; r.sentLog.unshift({ at: Date.now(), via }); if (r.status === 'Draft') r.status = 'Sent'; r.updatedAt = Date.now(); X.save(true); };
  $('#dsWa').addEventListener('click', () => mark('WhatsApp')); $('#dsMail').addEventListener('click', () => mark('Email'));
  await pdf(id);
}

/* ================= client page, client menu, nav ================= */
new MutationObserver(() => {
  if (X.view !== 'cledit') return;
  const nm = ($('[data-c="name"]') || {}).value, c = (S().clients || []).find(x => key(x.name) === key(nm)); if (!c) return;
  const bar = $('#main .top .clsend'); if (bar && !bar.querySelector('.dsHook')) { const b = document.createElement('button'); b.className = 'btn dsHook'; b.innerHTML = '🧴 Disinfection report'; b.onclick = () => newDoc(c.id); bar.appendChild(b); }
  const pane = $('[data-pane="docs"]'); if (pane && !pane.querySelector('.dsDocs')) {
    const L = ofClient(c).sort((a, b) => String(b.date).localeCompare(String(a.date)));
    const div = document.createElement('div'); div.className = 'dsDocs';
    div.innerHTML = `<h4>🧴 Disinfection reports (${L.length})</h4>${L.length ? `<table class="list" style="margin-bottom:6px"><thead><tr><th>Report</th><th>Date</th><th>Facilities</th><th>Photos</th><th>Status</th><th></th></tr></thead><tbody>${L.map(d => `<tr><td><a href="#" onclick="DSR.edit('${d.id}');return false" style="font-weight:700;color:var(--ink)">${esc(d.no)}</a></td><td>${fdate(d.date)}</td><td>${esc(d.facilities || '')}</td><td>${photoCount(d)}</td><td><span class="pill ${esc(d.status)}">${esc(d.status)}</span></td><td style="white-space:nowrap"><button class="btn sm" onclick="DSR.pdf('${d.id}')">📄</button> <button class="btn sm" onclick="DSR.send('${d.id}')">📤</button></td></tr>`).join('')}</tbody></table>` : '<p class="muted" style="font-size:13px;margin:4px 0 8px">No disinfection reports for this client yet.</p>'}
      <button class="btn sm" onclick="DSR.new('${c.id}')">🧴 New disinfection report</button>`;
    const anchor = pane.querySelector('.acDocs') || pane.querySelector('.wtDocs') || pane.querySelector('.psDocs') || pane.querySelector('.clsend'); if (anchor) pane.insertBefore(div, anchor); else pane.appendChild(div);
  }
}).observe($('#main'), { childList: true, subtree: true });
new MutationObserver(() => {
  const m = $('#clMenu'); if (!m || m.querySelector('.dsM')) return;
  const id = (m.innerHTML.match(/CL\.edit\('([^']+)'\)/) || [])[1]; if (!id) return;
  const ins = m.querySelector('.acM') || m.querySelector('.wtM') || m.querySelector('.psM');
  const a = document.createElement('a'); a.className = 'dsM'; a.textContent = '🧴 Disinfection report'; a.onclick = () => { m.remove(); newDoc(id); };
  if (ins) ins.after(a); else m.appendChild(a);
}).observe(document.body, { childList: true });
const after = $('#nav a[data-v="acr"]') || $('#nav a[data-v="wtc"]') || $('#nav a[data-v="clients"]');
if (after) after.insertAdjacentHTML('afterend', '<a data-v="dsr">🧴 <span>Disinfection Reports</span></a>');
Object.assign(X.VIEWS, { dsr: vList, dsredit: (id) => vEdit(id) });
window.DSR = { lists: (k) => manage(k), _cur: () => W, _P: P, _pages: pages, new: newDoc, edit: (id) => { W = null; X.go('dsredit', id); }, save, savePdf, pdf, pdfCur, send, dup, del, _build: buildPDF, queue };
})();
