/* ================= Site Inspection Report – dynamic chapters (text, numbered lists, photos with recommendations), auto table of contents,
   company logo bottom-left and client logo bottom-right on every page, live preview ================= */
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
function P() { const s = S(); s.sir = s.sir || {}; s.sir.docs = s.sir.docs || []; s.sir.clientLogos = s.sir.clientLogos || {}; Object.keys(LISTS).forEach(f => { const k = LISTS[f].key; if (!Array.isArray(s.sir[k])) s.sir[k] = LISTS[f].def.map(t => ({ id: X.uid(), text: t })); }); return s.sir; }
/* the Action list: saved once, chosen from a drop-down in every finding, editable at any time */
const DEF_ACT = ['Needs to be regularly trimmed and regular cleaning of shrubs and leaves debris required.', 'Stagnant water needs to be drained immediately', 'Maintenance required by closing gaps with covers',
  'Excessive watering of indoor plants should be avoided and bottom trays for water collection must be emptied on regular basis.', 'Maintenance required to close the doors gaps which are main source of mosquitoes and flies entry.',
  'Stagnant water needs to be drained immediately and gaps closed with covers', 'Regular cleaning and removal of food waste required', 'Garbage bins must be kept closed and emptied daily'];
const DEF_LOC = ['Outside landscape areas', 'Water Fountains', 'Outside Buildings perimeter', 'Indoors Plants', 'Stagnant Water', 'Entrance Doors', 'Outside areas', 'Kitchen', 'Store room', 'Washrooms', 'Garbage area', 'Drainage / manholes'];
const DEF_DSC = ['There is stagnant water which is main source of Mosquitoes and other flying insects as well', 'There are drainage holes without covers which are main entry source for rodent and snakes as well',
  'Excessive watering of indoor plants accumulates water in bottom trays which becomes stagnant and flies breeding starts', 'Most of doors have gaps',
  'Overgrown vegetation having moisture in the depth, causing the hiding and breeding source for flying and crawling insects', 'Food waste and debris found, attracting cockroaches and flies', 'Garbage bins found open and overflowing'];
const LISTS = { location: { key: 'locations', one: 'location', many: 'Locations', def: DEF_LOC, ph: 'e.g. Seal the kitchen…' }, description: { key: 'descriptions', one: 'description', many: 'Descriptions', def: DEF_DSC }, action: { key: 'actions', one: 'action', many: 'Actions', def: DEF_ACT } };
const lst = (f) => P()[LISTS[f].key];
const acts = () => lst('action');
/* a field of a finding: drop-down of the saved list + editable text */
function pickField(f, x, ci, ri, ph) {
  const L = lst(f), idk = f + 'Id', cut = (t) => t.length > 60 ? t.slice(0, 58) + '…' : t;
  return `<div><span class="lbl">${LISTS[f].one[0].toUpperCase() + LISTS[f].one.slice(1)}</span><select class="i" data-pick="${f}:${ci}:${ri}" style="margin-bottom:4px;font-size:12.5px"><option value="">— choose ${f === 'action' ? 'an' : 'a'} ${LISTS[f].one} —</option>${L.map(a => `<option value="${esc(a.id)}"${(x[idk] === a.id || (!x[idk] && x[f] && x[f] === a.text)) ? ' selected' : ''}>${esc(cut(a.text))}</option>`).join('')}<option value="__new">＋ Save this text as a new ${LISTS[f].one}</option><option value="__manage">✏️ Manage ${LISTS[f].many.toLowerCase()}…</option></select><textarea class="i" data-rw="${ci}:${ri}:${f}" placeholder="${esc(ph)}">${esc(x[f] || '')}</textarea></div>`;
}
const defaultCo = () => (S().companies.find(c => c.id === 'alarfa') || S().companies[0]).id;
const nextSeq = () => { const n = P().docs.map(d => +d.seq || 0); return n.length ? Math.max(...n) + 1 : 1; };
const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const dmy = (d) => { if (!d) return ''; const [y, m, dd] = String(d).slice(0, 10).split('-'); return `${dd}/${m}/${y}`; };
const long = (d) => { if (!d) return ''; const [y, m, dd] = String(d).slice(0, 10).split('-'); return `${MON[+m - 1]} ${+dd}, ${y}`; };
const PW = 215.9, PH = 279.4;
const DES = [['classic', 'Classic', 'Same as your Word report'], ['modern', 'Modern', 'Header band, cards, cleaner tables']];
const defs = () => { const s = S().settings; s.designs = s.designs || {}; return s.designs; };
const designOf = (r) => (r && r.design) || defs().sir || 'classic';
const clientRec = (r) => (S().clients || []).find(c => c.id === r.clientId) || null;
const ofClient = (c) => P().docs.filter(d => d.clientId === c.id || (!d.clientId && key(d.clientName) === key(c.name)));
const fileName = (r) => ('Site Inspection Report ' + r.no + (r.clientName ? ' - ' + r.clientName : '')).replace(/[\/\\:*?"<>|&]/g, ' ').replace(/\s+/g, ' ').trim() + '.pdf';

/* ---------- the text of the Word report, used for every new report (all editable) ---------- */
const DEF_CH = () => [
  { id: uid(), type: 'text', title: 'Executive Summary', blocks: [
    { id: uid(), h: 'INTRODUCTION:', t: 'The purpose of this inspection report is to provide detailed information on pest control and Rodent control activities Inspection carried out by {company} on {date}.' },
    { id: uid(), h: 'VISION:', t: 'Providing our society Pest Free livings, with our professional services. Doing our services internationally.' },
    { id: uid(), h: 'MISSION:', t: "Creating such a strong professional network to provide all kinds of maintenance services at our client's doorstep." },
    { id: uid(), h: 'ABOUT US:', t: "We are providing our best professional services from a long time to do our role for the betterment of our society environment. Our qualified and trained staff every time ready to do their best to manage the pests causing nuisance for you and your family. The damage caused by the pests may destroy your belongings and structures; we are always adopting new and modern techniques to get rid of these elements. We are always following best ethics, never compromising on quality of services provided and objects used.\nWe are always providing best awareness to our customers regarding the management of such troubling issues. We are focusing on the awareness educational programs not only for our staff but also for our valued clients also so we both can move ahead to get our desired results.\nWe always do our service keeping in mind the protection of environment, human beings and pets and other useful living organisms. All of our methods of doing the services are according to the international standards of health and safety. All kinds of products used under the authority of states where we are working.\nWe are sure that you will always refer us to your friends due to our quality of services and attitude.\nOur company is located in Dubai, and has sister concern companies in other areas of UAE." },
    { id: uid(), h: 'REPORT PURPOSE', t: 'The purpose of this report is to provide detailed information on pest control activities carried out by {company}.\nThis report is for your kind information; we are always looking for better business relations with you. It is our utmost duty to maintain the satisfaction level of our valued clients.\nWe hope our activities will provide you the desired results; in case of any confusion we are always available to assist you.' }] },
  { id: uid(), type: 'photos', title: 'Photos with Recommendations', rows: [] },
  { id: uid(), type: 'text', title: 'General Recommendations For Pest Control Activity', blocks: [
    { id: uid(), h: 'Preparation – Before Pest Control Treatment:', list: true, t: 'Inform the pest control operator if you have any particular pest problem\nPets and Birds should be removed from premises during Treatment.\nFloor area around the skirting boards should be clear\nPremises in general should be in clean and tidy state\nWater tanks should be covered and aerator pump turned off.' },
    { id: uid(), h: 'After Pest Control Treatment:', list: true, t: 'Areas treated not to be entered before minimum 3-4 hours after treatment.\nAir out premises before re-entry after times set by technicians.\nAsthmatic people should not enter treated area before minimum of 3-4 hours.\nClean premises only 12 hours after treatment to allow the chemicals to dry and leave residual effect.\nIf necessary excess chemicals may be mopped with a dry cloth or paper towels. These should be disposed off.\nAll food utensils should be washed before re-using.\nPets and birds to be returned to the premises minimum 3-4 hours after the Treatment\nIf you have any queries, please ask our technicians, they are trained to help you.' }] }
];
function blank(clientId) {
  const c = (S().clients || []).find(x => x.id === clientId) || {}, seq = nextSeq(), d = today(), cid = defaultCo(), cc = co(cid);
  const last = P().docs.slice().sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))[0];
  const ch = last ? clone(last.chapters).map(x => Object.assign(x, { id: uid() }, x.type === 'photos' ? { rows: [] } : { blocks: (x.blocks || []).map(b => Object.assign(b, { id: uid() })) })) : DEF_CH();
  return { id: uid(), seq, no: 'SIR-' + d.slice(0, 4) + '-' + String(seq).padStart(4, '0'), companyId: cid, status: 'Draft', date: d, design: defs().sir || 'classic',
    clientId: c.id || '', clientName: c.name || '', site: c.addr || '', contact: c.contact || c.primaryContact || '', phone: c.phone || c.mainPhone || '',
    title: (c.name ? c.name.toUpperCase() : 'CLIENT') + '\nINSPECTION REPORT', coverId: '', clientLogoId: (c.id && P().clientLogos[c.id]) || '', submittedBy: '',
    chapters: ch, showToc: true,
    prepared: { name: (last && last.prepared && last.prepared.name) || (cc.signName && cc.signName !== 'Authorized Signatory' ? cc.signName : ''), position: (last && last.prepared && last.prepared.position) || cc.signTitle || '', date: d, sig: '', useCo: true },
    approved: { label: 'Client Representative', name: c.contact || '', position: '', date: '', sig: '' },
    signs: [], sentLog: [], createdAt: Date.now(), updatedAt: Date.now() };
}
const fill = (r, s) => String(s || '').replace(/\{(\w+)\}/g, (m, k) => ({ company: co(r.companyId).name, client: r.clientName, date: long(r.date), site: r.site || r.clientName })[k] ?? m);

function readImg(file, max, png) {
  return new Promise((res, rej) => { const fr = new FileReader(); fr.onerror = () => rej(new Error('Could not read the file')); fr.onload = () => { const im = new Image(); im.onerror = () => rej(new Error('This file is not a picture')); im.onload = () => {
    const k = Math.min(1, (max || 1600) / Math.max(im.width, im.height)), cv = document.createElement('canvas'); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k);
    const x = cv.getContext('2d'); if (!png) { x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); } x.drawImage(im, 0, 0, cv.width, cv.height); res(png ? cv.toDataURL('image/png') : cv.toDataURL('image/jpeg', .84)); }; im.src = fr.result; }; fr.readAsDataURL(file); });
}
const CROP = {};
async function crop(id, w, h) {
  if (!id) return ''; const k = id + '|' + (w / h).toFixed(3); if (CROP[k]) return CROP[k];
  const src = await mget(id); if (!src) return '';
  const im = await new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; }); if (!im) return '';
  const cv = document.createElement('canvas'), px = 5; cv.width = Math.round(w * px); cv.height = Math.round(h * px);
  const x = cv.getContext('2d'), s = Math.max(cv.width / im.width, cv.height / im.height); x.drawImage(im, (cv.width - im.width * s) / 2, (cv.height - im.height * s) / 2, im.width * s, im.height * s);
  return (CROP[k] = cv.toDataURL('image/jpeg', .86));
}
async function coSign(c) {
  if (c.sigImg && /^data:image\//.test(c.sigImg)) return c.sigImg;
  const L = (S().wtc && S().wtc.lh && S().wtc.lh[c.id]) || {}; return L.signId ? await mget(L.signId) : '';
}

const css = document.createElement('style');
css.textContent = `.si-lay{grid-template-columns:minmax(0,1fr) 420px!important}@media(max-width:1150px){.si-lay{grid-template-columns:1fr!important}.si-lay .ps-side{position:static}}.si-lay .ps-side{max-height:calc(100vh - 24px);overflow:auto}
.si-ch{border:1px solid var(--line);border-radius:12px;padding:12px;margin-bottom:12px;background:#fbfcfb}.si-chh{display:flex;gap:8px;align-items:center;margin-bottom:10px}.si-chh b{background:#006938;color:#fff;border-radius:8px;padding:6px 10px;font-size:13px;flex:none}.si-chh input{flex:1;font-weight:800}
.si-ib{border:1px solid var(--line);background:#fff;border-radius:8px;width:32px;height:32px;cursor:pointer;flex:none}
.si-bk{border:1px dashed #c3cec7;border-radius:10px;padding:10px;margin-bottom:8px;background:#fff}.si-bkh{display:flex;gap:6px;align-items:center;margin-bottom:6px}.si-bkh input{flex:1;font-weight:700}.si-bkh label{font-size:12px;display:flex;gap:4px;align-items:center;white-space:nowrap}
.si-row{display:grid;grid-template-columns:150px 1fr 1.4fr 1.4fr 32px;gap:8px;align-items:stretch;border:1px solid var(--line);border-radius:10px;padding:8px;margin-bottom:8px;background:#fff}
.si-row textarea,.si-row input{font-size:13px}.si-row .lbl{font-size:11px;font-weight:700;color:#6b7378;text-transform:uppercase;letter-spacing:.5px;margin-bottom:3px}.si-row>div{display:flex;flex-direction:column}.si-row textarea{flex:1;min-height:90px;resize:vertical}
.si-slot{position:relative;width:150px;height:120px;border:2px dashed #9fb3a7;border-radius:8px;display:flex;align-items:center;justify-content:center;flex-direction:column;cursor:pointer;background:#f4f7f5;color:#4d5257;font-size:12px;font-weight:600;text-align:center;overflow:hidden}
.si-slot img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.si-slot.has{border-style:solid;border-color:#c6c9cc}.si-slot.drag{border-color:#006938;background:#eef7f1}.si-slot b{font-size:24px}
.si-mv{display:flex;flex-direction:column;gap:4px}.si-add{border:2px dashed #9fb3a7;border-radius:10px;padding:14px;text-align:center;cursor:pointer;color:#4d5257;font-weight:700;font-size:13px;background:#fff}.si-add:hover,.si-add.drag{border-color:#006938;background:#eef7f1}
.si-img{display:flex;gap:10px;align-items:center}.si-img .si-slot{width:130px;height:96px}.si-sig{height:70px;border:1px dashed #b9c2bd;border-radius:8px;display:flex;align-items:center;justify-content:center;background:#fff;margin-top:6px}.si-sig img{max-height:64px;max-width:100%}
.si-pick{display:grid;grid-template-columns:1fr 1fr;gap:8px}.si-pick button{background:#fff;border:1.5px solid var(--line);border-radius:10px;padding:7px;text-align:left;cursor:pointer;font:inherit}.si-pick button.on{border-color:var(--g,#006938);box-shadow:0 0 0 3px rgba(0,105,56,.14)}.si-pick b{display:block;font-size:12.5px}.si-pick small{display:block;font-size:10.5px;color:#6b7378}
.si-th{display:block;height:46px;border-radius:5px;margin-bottom:6px;position:relative;overflow:hidden;border:1px solid #d9ddda;background:#fff}.si-th.classic:before{content:'';position:absolute;left:12%;right:12%;top:12%;height:22%;background:#70ad47;outline:1px solid #888;outline-offset:1px}.si-th.classic:after{content:'';position:absolute;left:12%;right:12%;top:44%;height:40%;background:#c9d3cc}
.si-th.modern:before{content:'';position:absolute;left:0;right:0;top:0;height:28%;background:#006938}.si-th.modern:after{content:'';position:absolute;left:10%;right:10%;top:42%;height:40%;background:linear-gradient(90deg,#dfe7e2 0 32%,transparent 32% 36%,#eef2ef 36%)}
.si-pv{background:#e9ece9;border-radius:10px;padding:8px;max-height:66vh;overflow:auto}`;
document.head.appendChild(css);

/* ================= list ================= */
const fq = { q: '' };
const photoCount = (d) => (d.chapters || []).reduce((a, c) => a + (c.rows || []).filter(r => r.id).length, 0);
function vList() {
  const L0 = P().docs, m = today().slice(0, 7);
  $('#main').innerHTML = `<div class="top"><h1>🏢 Site Inspection Reports</h1><button class="btn pri" onclick="SIR.new()">➕ New site inspection report</button></div>
  <div class="wrap"><div class="stats"><div class="stat"><span>Reports</span><b>${L0.length}</b></div><div class="stat"><span>This month</span><b>${L0.filter(d => (d.date || '').slice(0, 7) === m).length}</b></div><div class="stat"><span>Sent</span><b>${L0.filter(d => d.status === 'Sent').length}</b></div><div class="stat"><span>Findings (photos)</span><b>${L0.reduce((a, d) => a + photoCount(d), 0)}</b></div></div>
  <input class="i" id="siQ" placeholder="🔍 Search report no., client, site…" style="margin:14px 0" value="${esc(fq.q)}"><div id="siL"></div></div>`;
  const draw = () => {
    const q = key(fq.q), L = L0.filter(d => !q || key([d.no, d.clientName, d.site].join(' ')).includes(q)).sort((a, b) => String(b.date).localeCompare(String(a.date)) || (b.seq || 0) - (a.seq || 0));
    $('#siL').innerHTML = L.length ? `<table class="list"><thead><tr><th>Report</th><th>Inspection date</th><th>Client</th><th>Findings</th><th>Status</th><th></th></tr></thead><tbody>${L.map(d => { const cr = clientRec(d); return `<tr>
      <td><a href="#" onclick="SIR.edit('${d.id}');return false" style="font-weight:700;color:var(--ink)">${esc(d.no)}</a></td><td>${fdate(d.date)}</td>
      <td>${cr ? `<a href="#" onclick="CL.edit('${cr.id}');return false" style="color:var(--ink);font-weight:600">${esc(d.clientName)}</a>` : `<b>${esc(d.clientName || '—')}</b>`}<br><small class="muted">${esc(d.site || '')}</small></td>
      <td>${photoCount(d)} photo(s)</td><td><span class="pill ${esc(d.status)}">${esc(d.status)}</span></td>
      <td style="white-space:nowrap"><button class="btn sm" onclick="SIR.pdf('${d.id}')" title="PDF">📄</button> <button class="btn sm" onclick="SIR.send('${d.id}')" title="Send">📤</button> <button class="btn sm" onclick="SIR.dup('${d.id}')" title="Copy for the next inspection">⧉</button> <button class="btn sm ghost" onclick="SIR.del('${d.id}')" title="Delete">🗑</button></td></tr>`; }).join('')}</tbody></table>`
      : `<div class="card empty"><div style="font-size:42px">🏢</div><p>${L0.length ? 'No reports match.' : 'No site inspection reports yet. Make one after each site inspection – executive summary, photos with location, description and action, recommendations and sign-off.'}</p>${L0.length ? '' : '<button class="btn pri" onclick="SIR.new()">➕ New site inspection report</button>'}</div>`;
  };
  $('#siQ').oninput = () => { fq.q = $('#siQ').value; draw(); }; draw();
}

/* ================= editor ================= */
let W = null;
function vEdit(id) {
  const old = P().docs.find(d => d.id === id); if (!old && !W) return X.go('sir');
  if (old && (!W || W.id !== old.id)) W = clone(old);
  const r = W, isNew = !P().docs.some(d => d.id === r.id), cls = (S().clients || []).slice().sort((a, b) => String(a.name).localeCompare(b.name));
  const F = (l, f, o = {}) => `<label class="f"${o.span ? ` style="grid-column:span ${o.span}"` : ''}>${l}<input class="i"${o.type ? ` type="${o.type}"` : ''} data-f="${f}" value="${esc(r[f] ?? '')}"${o.ph ? ` placeholder="${esc(o.ph)}"` : ''}></label>`;
  const img = (k, label, hint) => `<div class="si-img"><div class="si-slot${r[k] ? ' has' : ''}" data-img="${k}">${r[k] ? `<img data-mid="${esc(r[k])}" alt="">` : `<b>🖼️</b>${label}`}</div><div><b style="font-size:13px">${label}</b><div class="muted" style="font-size:12px">${hint}</div>${r[k] ? `<button class="btn sm ghost" style="margin-top:6px" data-imgx="${k}">✕ Remove</button>` : ''}</div></div>`;
  let num = 0;
  const chapter = (c, ci) => `<div class="si-ch"><div class="si-chh"><b>${++num}.</b><input class="i" data-ct="${ci}" value="${esc(c.title)}" placeholder="Chapter title"><button class="si-ib" title="Move up" data-cmv="${ci}:-1">▲</button><button class="si-ib" title="Move down" data-cmv="${ci}:1">▼</button><button class="si-ib" title="Remove chapter" data-cd="${ci}">✕</button></div>
    ${c.type === 'photos' ? `${(c.rows || []).map((x, ri) => `<div class="si-row"><div class="si-slot${x.id ? ' has' : ''}" data-ph="${ci}:${ri}" title="Click or drop a photo">${x.id ? `<img data-mid="${esc(x.id)}" alt="">` : '<b>📷</b>Photo'}</div>
        ${pickField('location', x, ci, ri, 'Choose above or type the location')}${pickField('description', x, ci, ri, 'Choose above or describe what was found')}${pickField('action', x, ci, ri, 'Choose above or type your own')}
        <div class="si-mv"><button class="si-ib" data-rmv="${ci}:${ri}:-1" title="Move up">▲</button><button class="si-ib" data-rmv="${ci}:${ri}:1" title="Move down">▼</button><button class="si-ib" data-rd="${ci}:${ri}" title="Remove row">✕</button></div></div>`).join('')}
      <div class="si-add" data-many="${ci}">📷 ＋ Add photos – one row each <span style="font-weight:400">(choose several or drop them here)</span></div>
      <div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap">${Object.keys(LISTS).map(f => `<button class="btn sm" onclick="SIR.lists('${f}')">✏️ ${LISTS[f].many} (${lst(f).length})</button>`).join('')}</div>`
    : `${(c.blocks || []).map((b, bi) => `<div class="si-bk"><div class="si-bkh"><input class="i" data-bh="${ci}:${bi}" value="${esc(b.h || '')}" placeholder="Heading, e.g. INTRODUCTION:"><label><input type="checkbox" data-bl="${ci}:${bi}" ${b.list ? 'checked' : ''}> Numbered list</label><button class="si-ib" data-bmv="${ci}:${bi}:-1" title="Move up">▲</button><button class="si-ib" data-bmv="${ci}:${bi}:1" title="Move down">▼</button><button class="si-ib" data-bd="${ci}:${bi}" title="Remove">✕</button></div>
        <textarea class="i" rows="${Math.min(10, Math.max(3, String(b.t || '').split('\n').length + 1))}" data-bt="${ci}:${bi}" placeholder="${b.list ? 'One item per line' : 'Text – new line starts a new paragraph. Use {company}, {client}, {date}'}">${esc(b.t || '')}</textarea></div>`).join('')}
      <button class="btn sm" data-badd="${ci}">＋ Add paragraph / list</button>`}</div>`;
  $('#main').innerHTML = `<div class="top"><h1>🏢 Site inspection report <span class="wt-ref">${esc(r.no)}</span></h1><button class="btn" onclick="QP.go('sir')">← All reports</button><button class="btn" onclick="SIR.pdfCur()">📄 PDF</button>${!isNew ? `<button class="btn" onclick="SIR.send('${r.id}')">📤 Send</button>` : ''}<button class="btn pri" onclick="SIR.save()">💾 Save</button></div>
  <div class="wrap"><div class="ps-lay si-lay"><div>
    <div class="ps-card"><h3>Report details</h3><div class="grid g3">
      <label class="f">Company<select class="i" data-f="companyId">${S().companies.map(c => `<option value="${c.id}"${c.id === r.companyId ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
      ${F('Report no.', 'no')}${F('Inspection date', 'date', { type: 'date' })}
      <label class="f" style="grid-column:span 2">Client<select class="i" data-f="clientId"><option value="">— choose client —</option>${cls.map(c => `<option value="${c.id}"${c.id === r.clientId ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>${F('Contact person', 'contact')}
      ${F('Client name on the report', 'clientName', { span: 2 })}${F('Contact details', 'phone')}${F('Site / location', 'site', { span: 3 })}</div></div>
    <div class="ps-card"><h3>Cover page</h3><div class="grid g3"><label class="f" style="grid-column:span 2">Cover title<textarea class="i" rows="2" data-f="title">${esc(r.title || '')}</textarea></label>${F('Submitted by (line)', 'submittedBy', { ph: co(r.companyId).name })}</div>
      <div class="grid g2" style="margin-top:10px">${img('coverId', 'Cover photo', 'Shown on the first page')}${img('clientLogoId', 'Client logo', 'Bottom-right of every page – remembered for this client')}</div>
      <label style="display:flex;gap:8px;align-items:center;margin-top:10px;font-size:13.5px"><input type="checkbox" data-chk="showToc" ${r.showToc !== false ? 'checked' : ''}> Table of contents (page numbers are filled in automatically)</label>
      <input type="file" accept="image/*" id="siFile" hidden><input type="file" accept="image/*" id="siMany" hidden multiple></div>
    <div class="ps-card"><h3 style="display:flex;justify-content:space-between;align-items:center">Chapters <small class="muted" style="text-transform:none;letter-spacing:0;font-weight:500">add, edit, move or remove anything</small></h3>
      ${r.chapters.map(chapter).join('')}
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" data-cadd="text">＋ Text chapter</button><button class="btn" data-cadd="photos">＋ Photos with recommendations</button></div></div>
    <div class="ps-card"><h3>Sign-off</h3><div class="grid g2">
      <div><b style="font-size:13px">Prepared and submitted by</b><div class="grid g3" style="margin-top:6px">${['name', 'position', 'date'].map(k => `<label class="f">${k[0].toUpperCase() + k.slice(1)}<input class="i" ${k === 'date' ? 'type="date"' : ''} data-sg="prepared:${k}" value="${esc(r.prepared[k] || '')}"></label>`).join('')}</div>
        <div class="si-sig">${r.prepared.sig ? `<img src="${r.prepared.sig}">` : r.prepared.useCo ? '<span class="muted" style="font-size:12px">Company signature (✍️ Signatures &amp; stamps)</span>' : '<span class="muted" style="font-size:12px">No signature</span>'}</div>
        <div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap"><button class="btn sm" data-sigd="prepared">✍️ Sign</button><label class="btn sm">⬆ Upload<input type="file" accept="image/*" hidden data-sigu="prepared"></label>${r.prepared.sig ? '<button class="btn sm ghost" data-sigx="prepared">✕</button>' : ''}<label style="font-size:12px;display:flex;gap:4px;align-items:center"><input type="checkbox" data-useco ${r.prepared.useCo ? 'checked' : ''}> Use company signature</label></div>${window.QPSTAMP ? QPSTAMP.toggle(r, co(r.companyId), '[SIR._cur(), SIR.queue]') : ''}<div style="display:none"></div></div>
      <div><b style="font-size:13px">Approved by</b> <input class="i" data-sg="approved:label" value="${esc(r.approved.label || '')}" style="display:inline-block;width:200px;margin-left:6px"><div class="grid g3" style="margin-top:6px">${['name', 'position', 'date'].map(k => `<label class="f">${k[0].toUpperCase() + k.slice(1)}<input class="i" ${k === 'date' ? 'type="date"' : ''} data-sg="approved:${k}" value="${esc(r.approved[k] || '')}"></label>`).join('')}</div>
        <div class="si-sig">${r.approved.sig ? `<img src="${r.approved.sig}">` : '<span class="muted" style="font-size:12px">Signed on paper, here, or by the client in the customer app</span>'}</div>
        <div style="display:flex;gap:6px;margin-top:6px"><button class="btn sm" data-sigd="approved">✍️ Sign</button><label class="btn sm">⬆ Upload<input type="file" accept="image/*" hidden data-sigu="approved"></label>${r.approved.sig ? '<button class="btn sm ghost" data-sigx="approved">✕</button>' : ''}</div></div></div></div>
  </div>
  <div class="ps-side"><div class="ps-card"><h3 style="display:flex;justify-content:space-between;align-items:center">🎨 Layout <a id="siDef" style="font-size:11.5px;font-weight:600;color:var(--g);cursor:pointer;text-transform:none;letter-spacing:0">${designOf(r) === (defs().sir || 'classic') ? '★ Default layout' : '☆ Make this the default'}</a></h3>
      <div class="si-pick">${DES.map(([k, nm, s]) => `<button type="button" class="${k === designOf(r) ? 'on' : ''}" data-ds="${k}"><i class="si-th ${k}"></i><b>${nm}</b><small>${s}</small></button>`).join('')}</div>
      <div style="display:flex;justify-content:space-between;align-items:center;margin:12px 0 6px"><b style="font-size:12.5px">👁 Live preview <small class="muted" id="siPvN" style="font-weight:500"></small></b><button class="btn sm" id="siFullB">🔍 Full preview</button></div>
      <div class="si-pv" id="siPv"><div class="muted" style="padding:20px;text-align:center;font-size:12.5px">Building preview…</div></div></div>
    <div class="ps-card"><h3>Status</h3><select class="i" data-f="status">${['Draft', 'Sent'].map(s => `<option ${r.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
      <button class="btn pri" style="width:100%;margin-top:12px" onclick="SIR.save()">💾 Save report</button><button class="btn" style="width:100%;margin-top:8px" onclick="SIR.savePdf()">📄 Save & PDF</button></div>
    ${(r.sentLog || []).length ? `<div class="ps-card"><h3>Sent</h3>${r.sentLog.map(s => `<div style="font-size:12.5px;padding:3px 0">📤 ${esc(s.via)} · ${new Date(s.at).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</div>`).join('')}</div>` : ''}
  </div></div></div>`;
  $$('img[data-mid]').forEach(async im => { const v = await mget(im.dataset.mid); if (v) im.src = v; });
  const ix = (s) => s.split(':').map((x, i) => i < 2 || /^-?\d+$/.test(x) ? (/^-?\d+$/.test(x) ? +x : x) : x);
  $$('[data-f]').forEach(el => el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', () => {
    const f = el.dataset.f; r[f] = el.value;
    if (f === 'clientId' && el.value) { const c = S().clients.find(x => x.id === el.value); if (c) { const oldN = r.clientName; Object.assign(r, { clientName: c.name, contact: r.contact || c.contact || c.primaryContact || '', phone: r.phone || c.phone || c.mainPhone || '', site: r.site || c.addr || '' }); if (!r.title || /^CLIENT\n|^\n?INSPECTION REPORT$/.test(r.title) || (oldN && r.title.startsWith(oldN.toUpperCase()))) r.title = c.name.toUpperCase() + '\nINSPECTION REPORT'; if (!r.clientLogoId && P().clientLogos[c.id]) r.clientLogoId = P().clientLogos[c.id]; r.approved.name = r.approved.name || c.contact || ''; fresh(); } }
    queue();
  }));
  $$('[data-chk]').forEach(el => el.onchange = () => { r[el.dataset.chk] = el.checked; queue(); });
  $$('[data-ct]').forEach(el => el.oninput = () => { r.chapters[+el.dataset.ct].title = el.value; queue(); });
  $$('[data-bh]').forEach(el => el.oninput = () => { const [c, b] = ix(el.dataset.bh); r.chapters[c].blocks[b].h = el.value; queue(); });
  $$('[data-bt]').forEach(el => el.oninput = () => { const [c, b] = ix(el.dataset.bt); r.chapters[c].blocks[b].t = el.value; queue(); });
  $$('[data-bl]').forEach(el => el.onchange = () => { const [c, b] = ix(el.dataset.bl); r.chapters[c].blocks[b].list = el.checked; queue(); });
  $$('[data-rw]').forEach(el => el.oninput = () => { const [c, w, k] = el.dataset.rw.split(':'); const row = r.chapters[+c].rows[+w]; row[k] = el.value; const idk = k + 'Id'; if (LISTS[k] && row[idk]) { const a = lst(k).find(x => x.id === row[idk]); if (!a || a.text !== el.value) { row[idk] = ''; const sel = $(`[data-pick="${k}:${c}:${w}"]`); if (sel) sel.value = ''; } } queue(); });
  $$('[data-pick]').forEach(el => el.onchange = () => {
    const [f, c0, w0] = el.dataset.pick.split(':'), c = +c0, w = +w0, row = r.chapters[c].rows[w], v = el.value, idk = f + 'Id', L = lst(f);
    if (v === '__manage') { el.value = row[idk] || ''; return manageList(f); }
    if (v === '__new') { const t = String(row[f] || '').trim(); if (!t) { el.value = ''; return toast('Type the ' + LISTS[f].one + ' first, then save it'); } const a = L.find(x => x.text === t) || (L.push({ id: uid(), text: t }), L[L.length - 1]); row[idk] = a.id; X.save(true); toast(LISTS[f].one[0].toUpperCase() + LISTS[f].one.slice(1) + ' saved to the list'); return fresh(); }
    const a = L.find(x => x.id === v); row[idk] = a ? a.id : ''; if (a) row[f] = a.text; const ta = $(`[data-rw="${c}:${w}:${f}"]`); if (ta && a) ta.value = a.text; queue();
  });
  const swap = (L, i, d) => { const j = i + d; if (j < 0 || j >= L.length) return false; [L[i], L[j]] = [L[j], L[i]]; return true; };
  $$('[data-cmv]').forEach(b => b.onclick = () => { const [i, d] = ix(b.dataset.cmv); if (swap(r.chapters, i, d)) fresh(); });
  $$('[data-cd]').forEach(b => b.onclick = () => { if (!confirm('Remove this chapter?')) return; r.chapters.splice(+b.dataset.cd, 1); fresh(); });
  $$('[data-cadd]').forEach(b => b.onclick = () => { r.chapters.push(b.dataset.cadd === 'photos' ? { id: uid(), type: 'photos', title: 'Photos with Recommendations', rows: [] } : { id: uid(), type: 'text', title: 'New chapter', blocks: [{ id: uid(), h: '', t: '' }] }); fresh(); });
  $$('[data-badd]').forEach(b => b.onclick = () => { r.chapters[+b.dataset.badd].blocks.push({ id: uid(), h: '', t: '' }); fresh(); });
  $$('[data-bmv]').forEach(b => b.onclick = () => { const [c, i, d] = ix(b.dataset.bmv); if (swap(r.chapters[c].blocks, i, d)) fresh(); });
  $$('[data-bd]').forEach(b => b.onclick = () => { const [c, i] = ix(b.dataset.bd); r.chapters[c].blocks.splice(i, 1); fresh(); });
  $$('[data-rmv]').forEach(b => b.onclick = () => { const [c, i, d] = ix(b.dataset.rmv); if (swap(r.chapters[c].rows, i, d)) fresh(); });
  $$('[data-rd]').forEach(b => b.onclick = () => { const [c, i] = ix(b.dataset.rd); r.chapters[c].rows.splice(i, 1); fresh(); });
  $$('[data-sg]').forEach(el => el.oninput = () => { const [w, k] = el.dataset.sg.split(':'); r[w][k] = el.value; queue(); });
  $('[data-useco]').onchange = (e) => { r.prepared.useCo = e.target.checked; fresh(); };
  $$('[data-sigx]').forEach(b => b.onclick = () => { r[b.dataset.sigx].sig = ''; fresh(); });
  $$('[data-sigu]').forEach(el => el.onchange = async () => { const f = el.files[0]; if (!f) return; try { r[el.dataset.sigu].sig = await readImg(f, 700, true); fresh(); } catch (e) { toast(e.message); } });
  $$('[data-sigd]').forEach(b => b.onclick = () => pad(b.dataset.sigd === 'prepared' ? 'Prepared and submitted by' : 'Approved by', (img) => { r[b.dataset.sigd].sig = img; fresh(); }));
  // photos
  const one = $('#siFile'), many = $('#siMany'); let target = null;
  const putOne = async (file, fn) => { try { const v = await readImg(file, 1600), id = 'sir_' + uid(); await mput(id, v); fn(id); } catch (e) { toast(e.message); } };
  const addMany = async (files, ci) => { files = [...files].filter(f => /^image\//.test(f.type)); if (!files.length) return; toast('Adding ' + files.length + ' photo(s)…'); for (const f of files) await putOne(f, (id) => r.chapters[ci].rows.push({ id, location: '', description: '', action: '' })); fresh(); };
  one.onchange = async () => { const f = one.files[0]; one.value = ''; if (f && target) { await putOne(f, target); fresh(); } };
  many.onchange = async () => { const fs = [...many.files], ci = +many.dataset.ci; many.value = ''; await addMany(fs, ci); };
  const dropable = (el, onFiles) => { el.ondragover = (e) => { e.preventDefault(); el.classList.add('drag'); }; el.ondragleave = () => el.classList.remove('drag'); el.ondrop = (e) => { e.preventDefault(); el.classList.remove('drag'); if (e.dataTransfer.files && e.dataTransfer.files.length) onFiles(e.dataTransfer.files); }; };
  $$('[data-ph]').forEach(s => { const [c, i] = ix(s.dataset.ph), set = (id) => { r.chapters[c].rows[i].id = id; }; s.onclick = () => { target = set; one.click(); }; dropable(s, async (fs) => { await putOne(fs[0], set); fresh(); }); });
  $$('[data-many]').forEach(s => { const ci = +s.dataset.many; s.onclick = () => { many.dataset.ci = ci; many.click(); }; dropable(s, (fs) => addMany(fs, ci)); });
  $$('[data-img]').forEach(s => { const k = s.dataset.img, set = (id) => { r[k] = id; if (k === 'clientLogoId' && r.clientId) P().clientLogos[r.clientId] = id; };
    const put = async (f) => { try { const v = await readImg(f, k === 'clientLogoId' ? 600 : 1800, k === 'clientLogoId'), id = 'sir_' + uid(); await mput(id, v); set(id); fresh(); } catch (e) { toast(e.message); } };
    s.onclick = () => { target = null; one.onchange = async () => { const f = one.files[0]; one.value = ''; one.onchange = null; if (f) await put(f); }; one.click(); }; dropable(s, (fs) => put(fs[0])); });
  $$('[data-imgx]').forEach(b => b.onclick = () => { r[b.dataset.imgx] = ''; fresh(); });
  // layout
  $$('[data-ds]').forEach(b => b.onclick = () => { r.design = b.dataset.ds; $$('[data-ds]').forEach(x => x.classList.toggle('on', x === b)); $('#siDef').textContent = r.design === (defs().sir || 'classic') ? '★ Default layout' : '☆ Make this the default'; draw(); });
  $('#siDef').onclick = () => { defs().sir = designOf(r); X.save(true); $('#siDef').textContent = '★ Default layout'; toast('New site inspection reports will use this layout'); };
  $('#siFullB').onclick = full;
  draw();
}
function manageList(f) {
  f = LISTS[f] ? f : 'action'; const D = LISTS[f];
  const L = lst(f).map(a => Object.assign({}, a)), draw = () => {
    $('#siActL').innerHTML = L.map((a, i) => `<div style="display:flex;gap:6px;align-items:flex-start;margin-bottom:6px"><b style="font-size:12px;color:#6b7378;width:22px;padding-top:9px">${i + 1}.</b><textarea class="i" rows="2" data-ai="${i}" style="flex:1;font-size:13px">${esc(a.text)}</textarea><button class="si-ib" data-aup="${i}" title="Move up">▲</button><button class="si-ib" data-ad="${i}" title="Delete">✕</button></div>`).join('') || '<p class="muted">Nothing in the list yet.</p>';
    $$('#siActL [data-ai]').forEach(el => el.oninput = () => { L[+el.dataset.ai].text = el.value; });
    $$('#siActL [data-ad]').forEach(b => b.onclick = () => { L.splice(+b.dataset.ad, 1); draw(); });
    $$('#siActL [data-aup]').forEach(b => b.onclick = () => { const i = +b.dataset.aup; if (i > 0) { [L[i - 1], L[i]] = [L[i], L[i - 1]]; draw(); } });
  };
  openModal(`<h2>✏️ ${D.many}</h2><p class="s">These appear in the ${D.one[0].toUpperCase() + D.one.slice(1)} drop-down of every finding. Editing one here also updates the findings in this report that use it; reports already saved keep their text.</p>
    <div id="siActL" style="max-height:52vh;overflow:auto;padding-right:4px"></div>
    <div style="display:flex;gap:6px;margin-top:8px"><input class="i" id="siActN" placeholder="New ${D.one}" style="flex:1"><button class="btn" id="siActA">＋ Add</button></div>
    <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:16px"><button class="btn ghost" onclick="QP.closeModal()">Cancel</button><button class="btn pri" id="siActOk">💾 Save ${D.many.toLowerCase()}</button></div>`);
  draw();
  const add = () => { const t = $('#siActN').value.trim(); if (!t) return; L.push({ id: uid(), text: t }); $('#siActN').value = ''; draw(); };
  $('#siActA').onclick = add; $('#siActN').onkeydown = (e) => { if (e.key === 'Enter') add(); };
  $('#siActOk').onclick = () => {
    const out = L.map(a => ({ id: a.id, text: String(a.text || '').trim() })).filter(a => a.text);
    const idk = f + 'Id'; if (W) W.chapters.forEach(c => (c.rows || []).forEach(row => { if (!row[idk]) return; const a = out.find(x => x.id === row[idk]); if (a) row[f] = a.text; else row[idk] = ''; }));
    P()[D.key] = out; X.save(true); closeModal(); toast(D.many + ' saved'); if (X.view === 'siredit') fresh();
  };
}
const fresh = () => { const y = $('#main').scrollTop || window.scrollY; vEdit(); try { $('#main').scrollTop = y; window.scrollTo(0, y); } catch (e) { } };
function pad(title, cb) {
  openModal(`<h2>✍️ ${esc(title)}</h2><p class="s">Sign with the mouse, a touch screen or a pen.</p><div style="border:1.5px dashed #9cc9b0;border-radius:10px;background:#fff"><canvas id="siPad" style="width:100%;height:170px;display:block;touch-action:none;cursor:crosshair"></canvas></div>
    <div style="display:flex;gap:10px;margin-top:12px"><button class="btn" id="siPadX">Clear</button><span style="flex:1"></span><button class="btn ghost" onclick="QP.closeModal()">Cancel</button><button class="btn pri" id="siPadOk">Use this signature</button></div>`);
  const cv = $('#siPad'), b = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = b.width * dpr; cv.height = b.height * dpr;
  const g = cv.getContext('2d'); g.scale(dpr, dpr); g.lineWidth = 2.4; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#0b2a6b';
  let on = false, used = false, last = null; const pt = (e) => { const q = cv.getBoundingClientRect(); return [e.clientX - q.left, e.clientY - q.top]; };
  cv.onpointerdown = (e) => { on = used = true; last = pt(e); cv.setPointerCapture(e.pointerId); };
  cv.onpointermove = (e) => { if (!on) return; const p = pt(e); g.beginPath(); g.moveTo(...last); g.lineTo(...p); g.stroke(); last = p; };
  cv.onpointerup = cv.onpointercancel = () => { on = false; };
  $('#siPadX').onclick = () => { g.clearRect(0, 0, cv.width, cv.height); used = false; };
  $('#siPadOk').onclick = () => { if (!used) return toast('Please sign in the box first'); closeModal(); cb(cv.toDataURL('image/png')); };
}
function save() {
  const r = W; if (!r) return false;
  if (!String(r.clientName || '').trim()) { toast('Choose the client'); return false; }
  if (r.clientId && r.clientLogoId) P().clientLogos[r.clientId] = r.clientLogoId;
  const out = clone(r); out.updatedAt = Date.now();
  const i = P().docs.findIndex(x => x.id === out.id); if (i < 0) P().docs.push(out); else P().docs[i] = out;
  X.save(true); toast('Site inspection report ' + out.no + ' saved'); W = clone(out); vEdit(out.id); return true;
}
function newDoc(clientId) { W = blank(typeof clientId === 'string' ? clientId : ''); X.go('siredit'); }
function dup(id) { const o = P().docs.find(d => d.id === id); if (!o) return; const r = clone(o), b = blank(o.clientId); Object.assign(r, { id: b.id, seq: b.seq, no: b.no, date: today(), status: 'Draft', signs: [], signsRemoved: [], sentLog: [], createdAt: Date.now(), updatedAt: Date.now() }); r.prepared = Object.assign({}, r.prepared, { date: today(), sig: '' }); r.approved = Object.assign({}, r.approved, { date: '', sig: '' }); r.chapters.forEach(c => { c.id = uid(); if (c.type === 'photos') c.rows = c.rows.map(x => ({ id: '', location: x.location, description: x.description, action: x.action })); }); r.coverId = ''; W = r; X.go('siredit'); toast('Copied – add the new photos'); }
function del(id) { const r = P().docs.find(x => x.id === id); if (!r || !confirm('Delete site inspection report ' + r.no + '?')) return; P().docs = P().docs.filter(x => x.id !== id); X.save(true); vList(); }

/* ================= pages: flow items, measured and packed into pages ================= */
const CSS = (main, d) => {
  const lightBar = '#70ad47';
  return `
.sp{width:${PW}mm;height:${PH}mm;position:relative;overflow:hidden;background:#fff;box-sizing:border-box;font-family:Calibri,Carlito,'Segoe UI',Arial,sans-serif;color:#1f2a24;font-size:10.6pt;line-height:1.42}.sp *{box-sizing:border-box}.sp img{display:block}
.sp .bd{position:absolute;left:24mm;right:22mm;top:${d === 'modern' ? 30 : 20}mm;bottom:34mm}
.sp .ft{position:absolute;left:22mm;right:22mm;bottom:9mm;height:20mm;display:flex;align-items:flex-end;justify-content:space-between}.sp .ft .lg{height:19mm;width:40mm;display:flex;align-items:flex-end}.sp .ft .lg img{max-height:19mm;max-width:40mm}.sp .ft .lg.r{justify-content:flex-end}
.sp .ft .pn{font-size:9pt;color:#555;align-self:flex-end;padding-bottom:1mm}
.sp .mh{position:absolute;left:0;right:0;top:0;height:20mm;background:${main};color:#fff;display:flex;align-items:center;justify-content:space-between;padding:0 22mm 0 24mm}.sp .mh b{font-size:11pt}.sp .mh span{font-size:8.6pt;opacity:.9;text-align:right}
.sp .cvt{margin:16mm 22mm 0 22mm;border:.35mm solid #7f7f7f;padding:1.2mm}.sp .cvt div{background:${d === 'modern' ? main : lightBar};color:#fff;text-align:center;font-weight:700;font-size:21pt;line-height:1.2;padding:4mm 6mm;white-space:pre-line}
.sp .cvi{margin:6mm 22mm 0 22mm;height:118mm;background:#eef2ef}.sp .cvi img{width:100%;height:118mm}
.sp .cvs{position:absolute;left:24mm;top:${d === 'modern' ? 196 : 200}mm;font-weight:700;font-size:13pt;line-height:1.5}.sp .cvs b{display:block;font-size:13.5pt}
.sp .cvm{position:absolute;left:24mm;right:22mm;top:186mm;display:grid;grid-template-columns:repeat(3,1fr);gap:4mm}.sp .cvm div{border-top:.6mm solid ${main};padding-top:2mm}.sp .cvm small{display:block;font-size:7.6pt;text-transform:uppercase;letter-spacing:.7px;color:#6b7378;font-weight:700}.sp .cvm b{font-size:10pt}
.ch{background:${d === 'modern' ? '#fff' : main};color:${d === 'modern' ? main : '#fff'};font-weight:700;font-size:11pt;padding:1.4mm 3mm;margin:6mm 0 4mm;${d === 'modern' ? `border-left:2mm solid ${main};border-bottom:.3mm solid #d9ddda;font-size:13pt` : ''}}
.bh{font-weight:700;font-size:10.4pt;margin:4mm 0 1.6mm;${d === 'modern' ? `color:${main}` : ''}}.pa{margin:0 0 2.6mm;text-align:justify}
.li{display:flex;gap:3mm;margin:0 0 2.4mm 4mm}.li b{font-weight:400;flex:none;min-width:5mm}
.toc{margin-top:22mm}.toc .tt{background:${main};color:#fff;text-align:center;font-weight:700;font-size:12.5pt;padding:1.6mm}.toc table{width:100%;border-collapse:collapse;margin-top:3mm;font-size:10pt}.toc th{background:${d === 'modern' ? '#e3ece6' : '#bfbfbf'};font-weight:700;padding:1mm 2mm;border:.3mm solid #8c8c8c}.toc td{padding:1mm 2mm;border:.3mm solid #8c8c8c}.toc td:first-child,.toc td:last-child,.toc th:first-child,.toc th:last-child{text-align:center;width:22mm}
.pt{width:100%;border-collapse:collapse;table-layout:fixed;font-size:9.4pt}.pt th{background:${main};color:#fff;font-size:8.6pt;padding:1mm;border:.3mm solid #444;font-weight:700}.pt td{border:.3mm solid #444;padding:2mm;text-align:center;vertical-align:middle;line-height:1.3;white-space:pre-line;word-wrap:break-word}
.pt col.c1{width:42%}.pt col.c2{width:16%}.pt col.c3{width:21%}.pt col.c4{width:21%}.pt td.ph{padding:1.2mm;height:96mm}.pt td.ph img{width:100%;height:93mm}.pt td.ph span{display:flex;align-items:center;justify-content:center;height:93mm;background:#eef2ef;color:#9aa19c}
${d === 'modern' ? `.pt td{border-color:#cfd6d2}.pt th{border-color:${main}}.pt tr:nth-child(even) td{background:#f8faf9}` : ''}
.so{margin-top:6mm;font-size:10.4pt}.so h4{margin:0 0 4mm;font-size:10.4pt}.so table{border-collapse:collapse}.so td{padding:1.4mm 0;vertical-align:top}.so td:first-child{width:28mm;font-weight:${d === 'modern' ? 700 : 400}}.so .sig{height:20mm}.so .sig img{max-height:19mm;max-width:70mm}
${d === 'modern' ? `.so{border:.3mm solid #d9ddda;border-left:1.6mm solid ${main};border-radius:1.6mm;padding:4mm 6mm}.so h4{color:${main}}` : ''}`;
};
async function build(r) {
  const d = designOf(r), c = co(r.companyId), main = c.color || '#006938', logo = X.logoOf(c);
  const cl = r.clientLogoId ? await mget(r.clientLogoId) : '';
  const cover = await crop(r.coverId, 167.9, 118);
  const items = []; // {h:html, ch:chapterIndex, keep:bool, cls}
  const ch = r.chapters.filter(x => x.type === 'photos' ? (x.rows || []).length : (x.blocks || []).some(b => b.h || b.t) || x.title);
  if (r.showToc !== false && ch.length) items.push({ toc: true });
  for (let ci = 0; ci < ch.length; ci++) {
    const x = ch[ci], title = `${ci + 1}. ${fill(r, x.title)}${d === 'classic' && x.type === 'text' && ci === 0 ? ':' : ''}`;
    items.push({ h: `<div class="it ch">${esc(x.type === 'photos' ? fill(r, x.title).toUpperCase() : title)}</div>`, ch: ci, keep: true });
    if (x.type === 'photos') {
      for (const w of x.rows || []) { const im = await crop(w.id, 75.6, 93); items.push({ row: true, ch: ci, h: `<tr><td class="ph">${im ? `<img src="${im}">` : '<span>Photo</span>'}</td><td>${esc(w.location || '')}</td><td>${esc(w.description || '')}</td><td>${esc(w.action || '')}</td></tr>` }); }
    } else for (const b of x.blocks || []) {
      if (b.h) items.push({ h: `<div class="it bh">${esc(fill(r, b.h))}</div>`, ch: ci, keep: true });
      const L = fill(r, b.t).split('\n').map(s => s.trim()).filter(Boolean);
      L.forEach((t, i) => items.push({ h: b.list ? `<div class="it li"><b>${i + 1}.</b><span>${esc(t)}</span></div>` : `<div class="it pa">${esc(t)}</div>`, ch: ci }));
    }
  }
  // sign-off
  const pSig = r.prepared.sig || (r.prepared.useCo ? await coSign(c) : '');
  const QS = window.QPRS ? QPRS.list(r) : [];
  const aSig = r.approved.sig || ((QS.find(s => /client|customer/i.test(s.role || '')) || {}).img || '');
  const stp = window.QPSTAMP ? QPSTAMP.src(r, c) : '';
  const so = (t, o, sig, st) => `<div class="it so"><h4>${t}</h4><table><tr><td>Name:</td><td>${esc(o.name || '')}</td></tr><tr><td>Position:</td><td>${esc(o.position || '')}</td></tr><tr><td>Date:</td><td>${o.date ? esc(dmy(o.date)) : ''}</td></tr><tr><td>Signature:</td><td class="sig" style="position:relative">${sig ? `<img src="${sig}">` : ''}${st ? QPSTAMP.html(st, 'left:62mm;top:-6mm;width:28mm') : ''}</td></tr></table></div>`;
  items.push({ h: so('Prepared and submitted by:', r.prepared, pSig, stp) });
  items.push({ h: so('Approved by: ' + esc(r.approved.label || 'Client Representative'), r.approved, aSig) });
  return { d, c, main, logo, cl, cover, items, chapters: ch, css: CSS(main, d) };
}
const tocHTML = (B, ranges) => `<div class="it toc"><div class="tt">Table of Contents</div><table><tr><th>Sr. No.</th><th>Contents</th><th>Page No.</th></tr>${B.chapters.map((x, i) => `<tr><td>${i + 1}.</td><td>${esc(x.title)}</td><td>${ranges[i] || ''}</td></tr>`).join('')}</table></div>`;
const THEAD = `<table class="pt"><colgroup><col class="c1"><col class="c2"><col class="c3"><col class="c4"></colgroup><tr><th>PHOTO</th><th>LOCATION</th><th>DESCRIPTION</th><th>ACTION</th></tr>`;
function pageShell(B, r, inner, n) {
  return `<div class="sp">${B.d === 'modern' ? `<div class="mh"><b>${esc(B.c.name)}</b><span>${esc(String(r.title || '').replace(/\n/g, ' – '))}<br>${esc(r.no)} · ${esc(long(r.date))}</span></div>` : ''}<div class="bd">${inner}</div>
    <div class="ft"><div class="lg">${B.logo ? `<img src="${B.logo}">` : ''}</div><div class="pn">${n}</div><div class="lg r">${B.cl ? `<img src="${B.cl}">` : ''}</div></div></div>`;
}
/* measure every item in an isolated frame, then pack them into pages */
async function layout(r, frameDoc) {
  const B = await build(r), doc = frameDoc;
  const BODY_H = (PH - (B.d === 'modern' ? 30 : 20) - 34) * 3.7795, BODY_W = (PW - 24 - 22) * 3.7795;
  doc.body.innerHTML = `<style>${B.css}</style><div id="m" style="width:${BODY_W}px;position:absolute;left:-30000px;top:0;font-family:Calibri,Carlito,'Segoe UI',Arial,sans-serif;font-size:10.6pt;line-height:1.42"></div>`;
  const M = doc.getElementById('m');
  const tocProbe = tocHTML(B, B.chapters.map(() => '00-00'));
  M.innerHTML = `<div class="sp" style="position:static;width:auto;height:auto;overflow:visible"><div id="q"></div></div>`; const Q = doc.getElementById('q');
  const hOf = (html) => { Q.innerHTML = html; const e = Q.firstElementChild; if (!e) return 0; const cs = doc.defaultView.getComputedStyle(e); return e.getBoundingClientRect().height + parseFloat(cs.marginTop) + parseFloat(cs.marginBottom); };
  const headH = hOf(THEAD + '</table>');
  const rowH = hOf(THEAD + `<tr><td class="ph"><span>x</span></td><td></td><td></td><td></td></tr></table>`) - headH;
  B.items.forEach(it => { it.hh = it.toc ? hOf(tocProbe) : it.row ? rowH : hOf(it.h); });
  // pack
  const pages = []; let cur = [], y = 0, inTable = false;
  const close = () => { if (inTable) { cur.push('</table>'); inTable = false; } };
  const newPage = () => { close(); pages.push({ parts: cur, chs: cur._chs || new Set() }); cur = []; cur._chs = new Set(); y = 0; };
  cur._chs = new Set();
  for (let i = 0; i < B.items.length; i++) {
    const it = B.items[i];
    if (it.row) {
      const need = rowH + (inTable ? 0 : headH);
      if (y + need > BODY_H && y > 0) newPage();
      if (!inTable) { cur.push(THEAD); inTable = true; y += headH; }
      cur.push(it.h); y += rowH; cur._chs.add(it.ch); continue;
    }
    close();
    let need = it.hh; if (it.keep) { let j = i + 1; while (j < B.items.length && B.items[j].keep) need += B.items[j++].hh; if (j < B.items.length) need += B.items[j].row ? rowH + headH : B.items[j].hh; }
    if (y + need > BODY_H && y > 0) newPage();
    cur.push(it.toc ? '__TOC__' : it.h); y += it.hh; if (it.ch !== undefined) cur._chs.add(it.ch);
  }
  if (cur.length) newPage();
  // page numbers of each chapter → table of contents
  const first = 2, ranges = B.chapters.map((x, ci) => { const ps = pages.map((p, i) => p.chs.has(ci) ? i + first : 0).filter(Boolean); if (!ps.length) return ''; const a = String(ps[0]).padStart(2, '0'), b = String(ps[ps.length - 1]).padStart(2, '0'); return a === b ? a : a + '-' + b; });
  const toc = tocHTML(B, ranges);
  const cvr = `<div class="sp">${B.d === 'modern' ? `<div class="mh"><b>${esc(B.c.name)}</b><span>${esc(r.no)}</span></div>` : ''}<div class="cvt"><div>${esc(r.title || 'INSPECTION REPORT')}</div></div><div class="cvi">${B.cover ? `<img src="${B.cover}">` : ''}</div>
    ${B.d === 'modern' ? `<div class="cvm"><div><small>Client</small><b>${esc(r.clientName || '')}</b></div><div><small>Site</small><b>${esc(r.site || '')}</b></div><div><small>Inspection date</small><b>${esc(long(r.date))}</b></div></div>` : ''}
    <div class="cvs" ${B.d === 'modern' ? 'style="top:216mm"' : ''}>Submitted By,<b>${esc(r.submittedBy || String(B.c.name || '').toUpperCase().replace(/ & TANKS CLEANING SERVICES$/i, ' & Tanks Cleaning Services'))}</b></div>
    <div class="ft" style="position:absolute;left:22mm;right:22mm;bottom:9mm;height:20mm;display:flex;align-items:flex-end;justify-content:space-between"><div class="lg">${B.logo ? `<img src="${B.logo}">` : ''}</div><div class="pn">1</div><div class="lg r">${B.cl ? `<img src="${B.cl}">` : ''}</div></div></div>`;
  const out = [cvr].concat(pages.map((p, i) => pageShell(B, r, p.parts.join('').replace('__TOC__', toc), i + 2)));
  const sg = window.QPRS ? QPRS.html(r, 'sir', PW, PH) : ''; if (sg) out.push(sg.replace('class="acp"', 'class="acp sp"'));
  return { pages: out, css: B.css };
}
function frame(box, k) {
  return new Promise((res) => {
    const f = document.createElement('iframe'); f.setAttribute('aria-hidden', 'true');
    f.style.cssText = box ? 'width:100%;border:0;display:block;height:300px' : `position:fixed;left:-16000px;top:0;width:${PW * 3.7795 + 40}px;height:${PH * 3.7795 + 40}px;border:0`;
    (box || document.body).appendChild(f);
    const d = f.contentDocument; d.open(); d.write('<!DOCTYPE html><html><head><meta charset="utf-8"><style>html,body{margin:0;padding:0;background:transparent}</style></head><body></body></html>'); d.close();
    setTimeout(() => res(f), 0);
  });
}
async function render(r, box, k) {
  const f = await frame(box, k), d = f.contentDocument;
  const { pages, css: cs } = await layout(r, d);
  d.body.innerHTML = `<style>${cs}${box ? `body{zoom:${k}}.sp,.acp{margin:0 auto 8px;box-shadow:0 1px 4px rgba(0,0,0,.2)}` : ''}</style>${pages.join('')}`;
  await Promise.all([...d.images].map(im => im.complete ? 0 : new Promise(r => { im.onload = im.onerror = r; })));
  if (box) f.style.height = Math.ceil(d.documentElement.scrollHeight) + 6 + 'px';
  return { f, n: pages.length };
}
async function buildPDF(r) {
  const { f } = await render(r, null, 1);
  try {
    const { jsPDF } = window.jspdf, doc = new jsPDF({ unit: 'mm', format: 'letter', compress: true });
    const L = [...f.contentDocument.querySelectorAll('.sp')];
    for (let i = 0; i < L.length; i++) { const cv = await html2canvas(L[i], { scale: 2.2, backgroundColor: '#ffffff', logging: false }); if (i) doc.addPage(); doc.addImage(cv.toDataURL('image/jpeg', .9), 'JPEG', 0, 0, PW, PH); }
    return doc;
  } finally { f.remove(); }
}
let tmr = null, seq = 0;
async function draw() {
  const r = W, box = $('#siPv'); if (!r || !box) return; const my = ++seq;
  const k = (box.clientWidth - 18) / (PW * 3.7795), old = [...box.childNodes];
  try { const { f, n } = await render(r, box, k); if (my !== seq) { f.remove(); return; } old.forEach(x => x !== f && x.remove()); const c = $('#siPvN'); if (c) c.textContent = n + ' pages'; }
  catch (e) { console.error(e); }
}
const queue = () => { clearTimeout(tmr); tmr = setTimeout(draw, 600); };
async function full() {
  const r = W; if (!r) return;
  openModal(`<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:10px"><h2 style="margin:0">Preview – ${esc((DES.find(x => x[0] === designOf(r)) || [, ''])[1])} layout</h2><div style="display:flex;gap:8px"><button class="btn" onclick="SIR.pdfCur()">📄 PDF</button><button class="btn" onclick="QP.closeModal()">Close</button></div></div><div id="siFull" style="background:#e9ece9;border-radius:10px;padding:14px;max-height:76vh;overflow:auto"></div>`);
  const m = $('.modal'); if (m) m.style.maxWidth = '960px';
  const box = $('#siFull'), k = Math.min(1, (box.clientWidth - 28) / (PW * 3.7795)); await render(r, box, k);
}
async function pdfOf(r) { try { toast('Building PDF…'); const d = await buildPDF(r); download(d.output('blob'), fileName(r)); return true; } catch (e) { console.error(e); toast('Could not build the PDF: ' + (e && e.message || e)); return false; } }
const pdfCur = () => W && pdfOf(W);
const pdf = (id) => { const r = P().docs.find(x => x.id === id); return r && pdfOf(r); };
async function savePdf() { if (save()) pdf(W.id); }

/* ================= send ================= */
async function send(id) {
  const r = P().docs.find(x => x.id === id); if (!r) return; const c = co(r.companyId), cr = clientRec(r) || {};
  const msg = `Dear ${r.contact || 'Sir/Madam'},\n\nPlease find attached the Site Inspection Report ${r.no} for ${r.site || r.clientName}, inspection carried out on ${long(r.date)}.\nIt includes our findings with photos, the recommended actions and general recommendations.\n\nRegards,\n${c.name}\n${c.phone || ''}`;
  const ph = X.waNumber ? X.waNumber(r.phone || cr.phone || cr.mainPhone || '') : String(r.phone || '').replace(/\D/g, '');
  openModal(`<h2>Send site inspection report</h2><p class="s">The PDF is being made — attach it in WhatsApp or email. The send is recorded on the report.</p><textarea class="i" id="siMsg" rows="10">${esc(msg)}</textarea>
  <div style="display:flex;gap:10px;margin-top:12px;flex-wrap:wrap"><a class="btn pri" target="_blank" id="siWa">🟢 WhatsApp${ph ? ' (' + esc(r.phone || cr.phone) + ')' : ''}</a><a class="btn" id="siMail">✉️ Email${cr.email ? ' (' + esc(cr.email) + ')' : ''}</a><button class="btn ghost" onclick="QP.closeModal()" style="margin-left:auto">Close</button></div>`);
  const upd = () => { const m = $('#siMsg').value; $('#siWa').href = 'https://wa.me/' + ph + '?text=' + encodeURIComponent(m); $('#siMail').href = `mailto:${cr.email || ''}?subject=${encodeURIComponent('Site Inspection Report ' + r.no + ' – ' + c.name)}&body=${encodeURIComponent(m)}`; };
  $('#siMsg').oninput = upd; upd();
  const mark = (via) => { r.sentLog = r.sentLog || []; r.sentLog.unshift({ at: Date.now(), via }); if (r.status === 'Draft') r.status = 'Sent'; r.updatedAt = Date.now(); X.save(true); };
  $('#siWa').addEventListener('click', () => mark('WhatsApp')); $('#siMail').addEventListener('click', () => mark('Email'));
  await pdf(id);
}

/* ================= client page, client menu, nav ================= */
new MutationObserver(() => {
  if (X.view !== 'cledit') return;
  const nm = ($('[data-c="name"]') || {}).value, c = (S().clients || []).find(x => key(x.name) === key(nm)); if (!c) return;
  const bar = $('#main .top .clsend'); if (bar && !bar.querySelector('.siHook')) { const b = document.createElement('button'); b.className = 'btn siHook'; b.innerHTML = '🏢 Site inspection report'; b.onclick = () => newDoc(c.id); bar.appendChild(b); }
  const pane = $('[data-pane="docs"]'); if (pane && !pane.querySelector('.siDocs')) {
    const L = ofClient(c).sort((a, b) => String(b.date).localeCompare(String(a.date)));
    const div = document.createElement('div'); div.className = 'siDocs';
    div.innerHTML = `<h4>🏢 Site inspection reports (${L.length})</h4>${L.length ? `<table class="list" style="margin-bottom:6px"><thead><tr><th>Report</th><th>Inspection date</th><th>Site</th><th>Findings</th><th>Status</th><th></th></tr></thead><tbody>${L.map(d => `<tr><td><a href="#" onclick="SIR.edit('${d.id}');return false" style="font-weight:700;color:var(--ink)">${esc(d.no)}</a></td><td>${fdate(d.date)}</td><td>${esc(d.site || '')}</td><td>${photoCount(d)}</td><td><span class="pill ${esc(d.status)}">${esc(d.status)}</span></td><td style="white-space:nowrap"><button class="btn sm" onclick="SIR.pdf('${d.id}')">📄</button> <button class="btn sm" onclick="SIR.send('${d.id}')">📤</button></td></tr>`).join('')}</tbody></table>` : '<p class="muted" style="font-size:13px;margin:4px 0 8px">No site inspection reports for this client yet.</p>'}
      <button class="btn sm" onclick="SIR.new('${c.id}')">🏢 New site inspection report</button>`;
    const anchor = pane.querySelector('.dsDocs') || pane.querySelector('.acDocs') || pane.querySelector('.wtDocs') || pane.querySelector('.clsend'); if (anchor) pane.insertBefore(div, anchor); else pane.appendChild(div);
  }
}).observe($('#main'), { childList: true, subtree: true });
new MutationObserver(() => {
  const m = $('#clMenu'); if (!m || m.querySelector('.siM')) return;
  const id = (m.innerHTML.match(/CL\.edit\('([^']+)'\)/) || [])[1]; if (!id) return;
  const ins = m.querySelector('.dsM') || m.querySelector('.acM') || m.querySelector('.wtM');
  const a = document.createElement('a'); a.className = 'siM'; a.textContent = '🏢 Site inspection report'; a.onclick = () => { m.remove(); newDoc(id); };
  if (ins) ins.after(a); else m.appendChild(a);
}).observe(document.body, { childList: true });
const after = $('#nav a[data-v="insp"]') || $('#nav a[data-v="clients"]');
if (after) after.insertAdjacentHTML('afterend', '<a data-v="sir">🏢 <span>Site Inspection Reports</span></a>');
Object.assign(X.VIEWS, { sir: vList, siredit: (id) => vEdit(id) });
window.SIR = { actions: () => manageList('action'), lists: manageList, _cur: () => W, _P: P, new: newDoc, edit: (id) => { W = null; X.go('siredit', id); }, save, savePdf, pdf, pdfCur, send, dup, del, _build: buildPDF, queue, _layout: layout };
})();
