/* ================= QuotePro – Pest Control Service Reports (Al Arfa paper form) ================= */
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
function P() { const s = S(); s.psr = s.psr || {}; const p = s.psr; p.reports = p.reports || []; p.ar = p.ar || {}; return p; }

/* ---------- form vocabulary (exactly as the printed form) ---------- */
const VISIT = [['Initial', 'Follow-up', 'Call-out', 'Others'], ['Monthly', 'Every 2 months', 'Quarterly', 'Semi-annually']];
const BUILD = [['Flat', 'Villa', 'Office', 'Hotel', 'Factory', 'School'], ['Hospital', 'Warehouse', 'Others']];
const PESTS = [['G.Cockroach', 'A.Cockroach', 'Flies', 'Bedbugs', 'Ants', 'Mites'], ['Mice', 'Roof rats', 'Norway rats', 'Fly breeding site', 'Flea'], ['Mosquitoes', 'Mosquitoes breeding site', 'Termite', 'SPI', 'Pigeon'], ['Others']];
const TREAT = ['GPC', 'Fumigation', 'Fogging', 'Rodent Control', 'Termite Control', 'Other'];
const RECS = [['House Keeping', 'Pest Exclusion'], ['Storage Practices', 'Receiving Goods'], ['Waste Management', 'Wash in hot Water'], ['Others (Pls.Specify)']];
const NOTES_EN = ['Inhaling of Pesticides is injurious to health.', 'Stay away from treated area at least for 4 hours.', 'Do not wash/clean the treated area for desired results Food preparation area to be wiped and cleaned by using soap and warm water with disposable towels.', 'Leave at least one window open if possible and the exhaust fan on for proper ventilation of fresh air.', 'Bedbugs treated households to be thoroughly dried and Preferably in the sunlight before use and all clothing/bedfurnishings laundered out before use.'];
const NOTES_AR = ['استنشاق المبيدات الضار بالصحة.', 'ابتعد عن المنطقة المعالجة لمدة 4 ساعات على الأقل.', 'لا تغسل / تنظف المنطقة المعالجة للحصول على النتائج المرجوة. يتم تحضير منطقة التحضير وتنظيفها باستخدام الصابون والماء الدافئ مع المناشف المتاحة.', 'اترك نافذة واحدة على الأقل مفتوحة إذا كان ذلك ممكنا ومروحة العادم في وضع التشغيل للتهوية المناسبة للهواء النقي.', 'البق: تعامل الأسرة لتكون جافة تماما ويفضل في ضوء الشمس قبل الاستخدام، وجميع الملابس ومفروشات السرير تغسل قبل استخدامها.'];
const AR_DEF = { alarfa: { name: 'الارفع', sub: 'مكافحه الحشرات وتنظيف الخزانات' } };
const arOf = (cid) => Object.assign({ name: '', sub: '' }, AR_DEF[cid] || {}, P().ar[cid] || {});

const defaultCo = () => (S().companies.find(c => c.id === 'alarfa') || S().companies[0]).id;
function nextSerial() { const n = P().reports.map(r => parseInt(r.serial, 10)).filter(x => isFinite(x)); return n.length ? String(Math.max(...n) + 1) : '1001'; }
function blank(clientId) {
  const c = clientId ? (S().clients || []).find(x => x.id === clientId) : null;
  return { id: uid(), serial: nextSerial(), pcd: '', title: '', jobType: '', companyId: defaultCo(), date: today(), timeIn: '', timeOut: '', visit: [], visitOther: '',
    client: c ? { clientId: c.id, name: c.name } : { clientId: '', name: '' }, contact: c ? (c.contact || c.primaryContact || '') : '', address: c ? cityOf(c) : '', tel: c ? (c.phone || c.mainPhone || '') : '',
    building: [], buildingOther: '', areas: '', pests: [], pestOther: '', treat: [], treatOther: '', report: '', chems: [{ name: '', qty: '', unit: '' }, { name: '', qty: '', unit: '' }, { name: '', qty: '', unit: '' }],
    recs: [], recOther: '', pay: '', invNo: '', amount: '', custName: '', custSignId: '', techName: '', techSignId: '', scanId: '', jobId: '', status: 'Draft', sentLog: [], createdAt: Date.now(), updatedAt: Date.now() };
}
function cityOf(c) { const L = String(c.address || '').split('\n').map(s => s.trim()).filter(Boolean).filter(l => key(l) !== key(c.name) && !/TRN|P\.?O\.? ?Box/i.test(l)); return L.slice(-2).join(', '); }
const clientRec = (r) => (S().clients || []).find(c => (r.client.clientId && c.id === r.client.clientId) || key(c.name) === key(r.client.name));
const ofClient = (c) => P().reports.filter(r => r.client.clientId === c.id || key(r.client.name) === key(c.name));

/* ---------- styles ---------- */
const css = document.createElement('style');
css.textContent = `
.ps-card{background:#fff;border:1px solid var(--line);border-radius:12px;padding:16px 18px;margin-bottom:14px}
.ps-card h3{margin:0 0 12px;font-size:14px;color:var(--g);text-transform:uppercase;letter-spacing:.4px}
.ps-chips{display:flex;flex-wrap:wrap;gap:7px}
.ps-chip{display:inline-flex;align-items:center;gap:7px;padding:7px 12px;border:1.5px solid var(--line);border-radius:22px;cursor:pointer;font-size:13px;user-select:none;background:#fff}
.ps-chip:before{content:'';width:14px;height:14px;border:1.5px solid #9aa9a0;border-radius:3px;flex:none}
.ps-chip.on{border-color:var(--g);background:var(--g2);color:var(--g);font-weight:600}.ps-chip.on:before{background:var(--g);border-color:var(--g);box-shadow:inset 0 0 0 2px #fff}
.ps-g{display:grid;gap:12px}.ps-g2{grid-template-columns:1fr 1fr}.ps-g3{grid-template-columns:repeat(3,1fr)}.ps-g4{grid-template-columns:repeat(4,1fr)}
.ps-lay{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:16px;align-items:start}
.ps-side{position:sticky;top:12px}
.ps-sig{border:1.5px dashed #b9c8bf;border-radius:10px;background:#fbfdfc;height:120px;width:100%;touch-action:none;display:block;cursor:crosshair}
.ps-scan img{max-width:100%;border-radius:8px;border:1px solid var(--line)}
.ps-ser{font-size:26px;font-weight:800;color:#c0392b;font-family:Georgia,serif}
.ps-st{display:inline-block;padding:3px 10px;border-radius:12px;font-size:12px;font-weight:700;background:#eef2ef}
.ps-st.Completed{background:#e6f4ea;color:#1d6b3a}.ps-st.Sent{background:#eff0f0;color:#5f666d}.ps-st.Draft{background:#fff4dc;color:#8a5a00}
.ps-tags{font-size:12px;color:var(--mut)}
@media(max-width:1000px){.ps-lay{grid-template-columns:1fr}.ps-g3,.ps-g4{grid-template-columns:1fr 1fr}}
`;
document.head.appendChild(css);

/* ================= LIST ================= */
let fq = { q: '', client: '', month: '', status: '' };
function vList(arg) {
  if (arg && arg.client !== undefined) fq.client = arg.client;
  const L0 = P().reports, m = today().slice(0, 7);
  $('#main').innerHTML = `<div class="top"><h1>🐜 Pest Control Service Reports</h1><button class="btn" onclick="PSR.settings()">⚙️ Form header</button><button class="btn pri" onclick="PSR.new()">➕ New service report</button></div>
  <div class="wrap"><div class="stats"><div class="stat"><span>Reports</span><b>${L0.length}</b></div><div class="stat"><span>This month</span><b>${L0.filter(r => (r.date || '').slice(0, 7) === m).length}</b></div><div class="stat"><span>Drafts</span><b>${L0.filter(r => r.status === 'Draft').length}</b></div><div class="stat"><span>Clients served</span><b>${new Set(L0.map(r => key(r.client.name))).size}</b></div></div>
  <div style="display:flex;gap:10px;margin:14px 0;flex-wrap:wrap"><input class="i" id="psQ" placeholder="🔍 Search no., client, area, technician, chemical…" style="flex:1;min-width:220px" value="${esc(fq.q)}">
    <select class="i" id="psC" style="width:auto"><option value="">All clients</option>${[...new Map(L0.map(r => [key(r.client.name), r.client.name])).entries()].sort((a, b) => a[1].localeCompare(b[1])).map(([k, n]) => `<option value="${esc(k)}">${esc(n || '—')}</option>`).join('')}</select>
    <input class="i" type="month" id="psM" value="${fq.month}" style="width:auto"><select class="i" id="psS" style="width:auto"><option value="">All statuses</option>${['Draft', 'Completed', 'Sent'].map(s => `<option>${s}</option>`).join('')}</select></div><div id="psL"></div></div>`;
  $('#psC').value = fq.client; $('#psS').value = fq.status;
  const draw = () => {
    const q = key(fq.q);
    const L = L0.filter(r => (!fq.client || key(r.client.name) === fq.client || r.client.clientId === fq.client) && (!fq.month || (r.date || '').slice(0, 7) === fq.month) && (!fq.status || r.status === fq.status)
      && (!q || key([r.serial, r.pcd, r.title, r.client.name, r.areas, r.address, r.techName, r.report, r.chems.map(c => c.name).join(' ')].join(' ')).includes(q)))
      .sort((a, b) => String(b.date).localeCompare(String(a.date)) || (parseInt(b.serial) || 0) - (parseInt(a.serial) || 0));
    $('#psL').innerHTML = L.length ? `<table class="list"><thead><tr><th>No.</th><th>Date</th><th>Client</th><th>Service / areas</th><th>Treated against</th><th>Technician</th><th>Status</th><th></th></tr></thead><tbody>
      ${L.map(r => `<tr><td><a href="#" onclick="PSR.edit('${r.id}');return false" style="color:#c0392b;font-weight:800">${esc(r.serial)}</a>${r.pcd ? `<br><small class="muted">P.C.D. ${esc(r.pcd)}</small>` : ''}</td><td>${fdate(r.date)}${r.timeIn ? `<br><small class="muted">${esc(r.timeIn)}${r.timeOut ? '–' + esc(r.timeOut) : ''}</small>` : ''}</td>
        <td>${clientRec(r) ? `<a href="#" onclick="CL.edit('${clientRec(r).id}');return false" style="color:var(--ink);font-weight:600">${esc(r.client.name)}</a>` : `<b>${esc(r.client.name || '—')}</b>`}<br><small class="muted">${esc(r.address || '')}</small></td>
        <td>${esc(r.title || r.treat.join(', ') || '')}<br><small class="muted">${esc(r.areas || '')}</small></td><td class="ps-tags">${esc(r.pests.concat(r.pestOther ? [r.pestOther] : []).join(', ') || '—')}</td><td>${esc(r.techName || '—')}</td><td><span class="ps-st ${r.status}">${r.status}</span>${r.sentLog.length ? `<br><small class="muted">sent ${fdate(new Date(r.sentLog[0].at).toISOString().slice(0, 10))}</small>` : ''}</td>
        <td style="white-space:nowrap"><button class="btn sm" onclick="PSR.pdf('${r.id}')" title="PDF">📄</button> <button class="btn sm" onclick="PSR.print('${r.id}')" title="Print">🖨</button> <button class="btn sm" onclick="PSR.send('${r.id}')" title="Send">📤</button> <button class="btn sm" onclick="PSR.dup('${r.id}')" title="Next visit (copy)">⧉</button></td></tr>`).join('')}</tbody></table>`
      : `<div class="card empty"><div style="font-size:42px">🐜</div><p>${L0.length ? 'No reports match these filters.' : 'No service reports yet. Fill one in after every pest control visit — it is saved in the client\'s records and can be printed, sent as PDF or signed on the phone.'}</p><button class="btn pri" onclick="PSR.new()">➕ New service report</button></div>`;
  };
  $('#psQ').oninput = () => { fq.q = $('#psQ').value; draw(); }; $('#psC').onchange = () => { fq.client = $('#psC').value; draw(); }; $('#psM').onchange = () => { fq.month = $('#psM').value; draw(); }; $('#psS').onchange = () => { fq.status = $('#psS').value; draw(); };
  draw();
}

/* ================= EDITOR ================= */
let W = null;
function vEdit(id) {
  const old = P().reports.find(r => r.id === id); if (!old && !W) return X.go('psr');
  if (old) W = clone(old);
  const r = W, chip = (grp, v) => `<span class="ps-chip ${r[grp].includes(v) ? 'on' : ''}" data-g="${grp}" data-v="${esc(v)}">${esc(v)}</span>`;
  const team = (S().team || []).filter(t => !t.inactive).map(t => t.name);
  const jobs = (S().jobs || []).filter(j => key(j.client?.name) === key(r.client.name)).slice(-30).reverse();
  const isNew = !P().reports.some(x => x.id === r.id);
  $('#main').innerHTML = `<div class="top"><h1>🐜 Service report <span style="color:#c0392b">${esc(r.serial)}</span></h1>
    <button class="btn" onclick="QP.go('psr')">← All reports</button>${!isNew ? `<button class="btn" onclick="PSR.pdf('${r.id}')">📄 PDF</button><button class="btn" onclick="PSR.print('${r.id}')">🖨 Print</button><button class="btn" onclick="PSR.send('${r.id}')">📤 Send</button><button class="btn danger" onclick="PSR.del('${r.id}')">🗑</button>` : ''}<button class="btn pri" onclick="PSR.save()">💾 Save</button></div>
  <div class="wrap"><div class="ps-lay"><div>
  <div class="ps-card"><h3>Pest control service report</h3><div class="ps-g ps-g4">
    <label class="f">Report no. (serial)<input class="i" data-f="serial" value="${esc(r.serial)}" style="color:#c0392b;font-weight:800"></label><label class="f">No. P.C.D.<input class="i" data-f="pcd" value="${esc(r.pcd)}"></label>
    <label class="f">Company<select class="i" data-f="companyId">${S().companies.map(c => `<option value="${c.id}" ${c.id === r.companyId ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
    <label class="f">Job type<select class="i" data-f="jobType"><option value="">—</option><option ${r.jobType === 'Contract' ? 'selected' : ''}>Contract</option><option ${r.jobType === 'One Off' ? 'selected' : ''}>One Off</option></select></label></div>
    <div class="ps-g ps-g4" style="margin-top:10px"><label class="f" style="grid-column:span 1">Date<input class="i" type="date" data-f="date" value="${r.date}"></label><label class="f">Time in<input class="i" type="time" data-f="timeIn" value="${esc(r.timeIn)}"></label><label class="f">Time out<input class="i" type="time" data-f="timeOut" value="${esc(r.timeOut)}"></label>
    <label class="f">Service title (written on top)<input class="i" data-f="title" value="${esc(r.title)}" placeholder="e.g. Disinfection service"></label></div></div>

  <div class="ps-card"><h3>Visit type / treatment provided</h3><div class="ps-chips">${VISIT.flat().map(v => chip('visit', v)).join('')}</div>
    <input class="i" data-f="visitOther" value="${esc(r.visitOther)}" placeholder="Others – specify" style="margin-top:10px;${r.visit.includes('Others') ? '' : 'display:none'}"></div>

  <div class="ps-card"><h3>Client</h3><div class="ps-g ps-g2">
    <label class="f">Client name *<input class="i" id="psCl" list="psClL" value="${esc(r.client.name)}" placeholder="Type to search your clients"><datalist id="psClL">${(S().clients || []).slice(0, 4000).map(c => `<option value="${esc(c.name)}">`).join('')}</datalist></label>
    <label class="f">Contact person<input class="i" data-f="contact" value="${esc(r.contact)}"></label>
    <label class="f">Address / location<input class="i" data-f="address" value="${esc(r.address)}"></label><label class="f">Tel. no.<input class="i" data-f="tel" value="${esc(r.tel)}"></label></div>
    <div id="psClInfo" class="hint" style="margin:8px 0 0"></div></div>

  <div class="ps-card"><h3>Type of building visited</h3><div class="ps-chips">${BUILD.flat().map(v => chip('building', v)).join('')}</div>
    <input class="i" data-f="buildingOther" value="${esc(r.buildingOther)}" placeholder="Others – specify" style="margin-top:10px;${r.building.includes('Others') ? '' : 'display:none'}">
    <label class="f" style="margin-top:10px">Areas covered<input class="i" data-f="areas" value="${esc(r.areas)}" placeholder="e.g. Office and factory areas"></label></div>

  <div class="ps-card"><h3>Treatment against</h3><div class="ps-chips">${PESTS.flat().map(v => chip('pests', v)).join('')}</div>
    <input class="i" data-f="pestOther" value="${esc(r.pestOther)}" placeholder="Others – specify" style="margin-top:10px;${r.pests.includes('Others') ? '' : 'display:none'}"></div>

  <div class="ps-card"><h3>Treatment provided</h3><div class="ps-chips">${TREAT.map(v => chip('treat', v)).join('')}</div>
    <input class="i" data-f="treatOther" value="${esc(r.treatOther)}" placeholder="Other – specify (e.g. Disinfection & sanitization)" style="margin-top:10px;${r.treat.includes('Other') ? '' : 'display:none'}"></div>

  <div class="ps-card"><h3>Report</h3><textarea class="i" data-f="report" rows="5" placeholder="Work done, areas treated, findings…">${esc(r.report)}</textarea></div>

  <div class="ps-g ps-g2"><div class="ps-card"><h3>Pesticide usage</h3><table style="width:100%" id="psChem"><thead><tr><th style="text-align:left;font-size:12px">Chemical name</th><th style="font-size:12px">Quantity</th><th style="font-size:12px">Unit</th><th></th></tr></thead><tbody>
      ${r.chems.map((c, i) => `<tr><td><input class="i" data-ch="${i}" data-k="name" value="${esc(c.name)}" list="psChL"></td><td style="width:80px"><input class="i" data-ch="${i}" data-k="qty" value="${esc(c.qty)}"></td><td style="width:90px"><input class="i" data-ch="${i}" data-k="unit" value="${esc(c.unit)}" list="psUnL"></td><td><button class="btn sm ghost" data-chx="${i}">✕</button></td></tr>`).join('')}</tbody></table>
      <datalist id="psChL">${[...new Set(P().reports.flatMap(x => x.chems.map(c => c.name)).filter(Boolean))].map(n => `<option value="${esc(n)}">`).join('')}</datalist><datalist id="psUnL">${['litre', 'ml', 'kg', 'g', 'pcs', 'bait stations', 'tubes'].map(n => `<option value="${n}">`).join('')}</datalist>
      <button class="btn sm" id="psChAdd" style="margin-top:6px">➕ Add chemical</button></div>
    <div class="ps-card"><h3>Recommendation to clients</h3><div class="ps-chips">${RECS.flat().map(v => chip('recs', v)).join('')}</div>
      <input class="i" data-f="recOther" value="${esc(r.recOther)}" placeholder="Others – please specify" style="margin-top:10px;${r.recs.includes('Others (Pls.Specify)') ? '' : 'display:none'}"></div></div>

  <div class="ps-card"><h3>Payment</h3><div class="ps-g ps-g3"><label class="f">Mode of payment<select class="i" data-f="pay"><option value="">—</option><option ${r.pay === 'Cash' ? 'selected' : ''}>Cash</option><option ${r.pay === 'Cheque' ? 'selected' : ''}>Cheque</option></select></label>
    <label class="f">Received amount against invoice no.<input class="i" data-f="invNo" value="${esc(r.invNo)}" list="psInvL"><datalist id="psInvL">${(S().invoices || []).filter(v => key(v.client?.name) === key(r.client.name)).map(v => `<option value="${esc(v.no)}">`).join('')}</datalist></label>
    <label class="f">Amount (${esc(co(r.companyId).currency || 'AED')})<input class="i" type="number" step="0.01" data-f="amount" value="${esc(r.amount)}"></label></div></div>

  <div class="ps-g ps-g2"><div class="ps-card"><h3>Customer</h3><p class="hint" style="margin:0 0 8px">Work mentioned above completed with my entire satisfaction.</p><canvas class="ps-sig" id="sigC"></canvas>
      <div style="display:flex;gap:8px;margin-top:8px"><input class="i" data-f="custName" value="${esc(r.custName)}" placeholder="Customer name"><button class="btn sm" data-clr="custSignId">Clear</button></div></div>
    <div class="ps-card"><h3>Service technician</h3><p class="hint" style="margin:0 0 8px">Technician name and signature.</p><canvas class="ps-sig" id="sigT"></canvas>
      <div style="display:flex;gap:8px;margin-top:8px"><input class="i" data-f="techName" value="${esc(r.techName)}" list="psTeamL" placeholder="Technician name"><datalist id="psTeamL">${team.map(n => `<option value="${esc(n)}">`).join('')}</datalist><button class="btn sm" data-clr="techSignId">Clear</button></div></div></div>
  </div>

  <div class="ps-side"><div class="ps-card"><h3>Status</h3><select class="i" data-f="status">${['Draft', 'Completed', 'Sent'].map(s => `<option ${r.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
    <label class="f" style="margin-top:10px">Linked job (optional)<select class="i" data-f="jobId"><option value="">— none —</option>${jobs.map(j => `<option value="${j.id}" ${j.id === r.jobId ? 'selected' : ''}>${esc(j.no || '')} ${esc(j.title || '')}</option>`).join('')}</select></label>
    <button class="btn pri" style="width:100%;margin-top:12px" onclick="PSR.save()">💾 Save report</button>${!isNew ? `<button class="btn" style="width:100%;margin-top:8px" onclick="PSR.save().then(()=>PSR.pdf('${r.id}'))">📄 Save & PDF</button>` : ''}</div>
    <div class="ps-card"><h3>Scanned paper copy</h3><div class="ps-scan" id="psScan"><p class="hint" style="margin:0">Optional: attach a photo of the signed paper form.</p></div>
      <div style="display:flex;gap:8px;margin-top:8px"><button class="btn sm" id="psScanUp">📷 Attach photo</button><button class="btn sm ghost" id="psScanX" style="display:none">Remove</button></div><input type="file" id="psScanF" accept="image/*" hidden></div>
    ${r.sentLog.length ? `<div class="ps-card"><h3>Sent history</h3>${r.sentLog.map(s => `<div style="font-size:12.5px;padding:3px 0">📤 ${esc(s.via)} • ${new Date(s.at).toLocaleString()}</div>`).join('')}</div>` : ''}
  </div></div></div>`;

  /* wiring */
  $$('[data-f]').forEach(el => { const f = el.dataset.f; el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', () => { r[f] = el.value; }); });
  $$('.ps-chip').forEach(ch => ch.onclick = () => {
    const g = ch.dataset.g, v = ch.dataset.v, a = r[g], i = a.indexOf(v); i < 0 ? a.push(v) : a.splice(i, 1); ch.classList.toggle('on', i < 0);
    const oth = { visit: ['Others', 'visitOther'], building: ['Others', 'buildingOther'], pests: ['Others', 'pestOther'], treat: ['Other', 'treatOther'], recs: ['Others (Pls.Specify)', 'recOther'] }[g];
    if (oth && v === oth[0]) $(`[data-f="${oth[1]}"]`).style.display = i < 0 ? '' : 'none';
  });
  const clInfo = () => { const c = (S().clients || []).find(x => key(x.name) === key($('#psCl').value)); $('#psClInfo').innerHTML = c ? `👤 Linked to client <b>${esc(c.name)}</b> — this report is saved in the client's records.` : ($('#psCl').value ? '⚠ Not in your client list — the report is saved with this name only.' : ''); return c; };
  $('#psCl').onchange = () => {
    const c = clInfo(); r.client = { clientId: c ? c.id : '', name: c ? c.name : $('#psCl').value.trim() };
    if (c) { const fill = (f, v) => { if (!r[f] && v) { r[f] = v; $(`[data-f="${f}"]`).value = v; } }; fill('contact', c.contact || c.primaryContact); fill('address', cityOf(c)); fill('tel', c.phone || c.mainPhone); }
  };
  clInfo();
  $$('[data-ch]').forEach(el => el.oninput = () => { r.chems[+el.dataset.ch][el.dataset.k] = el.value; });
  $$('[data-chx]').forEach(b => b.onclick = () => { r.chems.splice(+b.dataset.chx, 1); if (!r.chems.length) r.chems.push({ name: '', qty: '', unit: '' }); vEdit(); });
  $('#psChAdd').onclick = () => { r.chems.push({ name: '', qty: '', unit: '' }); vEdit(); };
  pad($('#sigC'), r, 'custSignId'); pad($('#sigT'), r, 'techSignId');
  $$('[data-clr]').forEach(b => b.onclick = () => { r[b.dataset.clr] = ''; r['_' + b.dataset.clr] = ''; const cv = b.closest('.ps-card').querySelector('canvas'); cv.getContext('2d').clearRect(0, 0, cv.width, cv.height); });
  const showScan = async () => { const v = r._scan || await mget(r.scanId); $('#psScan').innerHTML = v ? `<a href="#" onclick="PSR.viewScan();return false"><img src="${v}"></a>` : '<p class="hint" style="margin:0">Optional: attach a photo of the signed paper form.</p>'; $('#psScanX').style.display = v ? '' : 'none'; };
  $('#psScanUp').onclick = () => $('#psScanF').click();
  $('#psScanF').onchange = async () => { const f = $('#psScanF').files[0]; if (!f) return; r._scan = await shrink(f, 1600, 0.82); showScan(); };
  $('#psScanX').onclick = () => { r._scan = ''; r.scanId = ''; showScan(); };
  showScan();
}
function shrink(file, max, q) {
  return new Promise((res) => { const fr = new FileReader(); fr.onload = () => { const im = new Image(); im.onload = () => { const s = Math.min(1, max / Math.max(im.width, im.height)); const cv = document.createElement('canvas'); cv.width = Math.round(im.width * s); cv.height = Math.round(im.height * s); const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(im, 0, 0, cv.width, cv.height); res(cv.toDataURL('image/jpeg', q)); }; im.src = fr.result; }; fr.readAsDataURL(file); });
}
async function pad(cv, r, field) {
  const dpr = window.devicePixelRatio || 1, rect = cv.getBoundingClientRect(); cv.width = rect.width * dpr; cv.height = rect.height * dpr;
  const g = cv.getContext('2d'); g.scale(dpr, dpr); g.lineWidth = 2.2; g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = '#0b3d22';
  const v = r['_' + field] || await mget(r[field]); if (v) { const im = new Image(); im.onload = () => g.drawImage(im, 0, 0, rect.width, rect.height); im.src = v; }
  let drawing = false, last = null;
  const pt = (e) => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  cv.onpointerdown = (e) => { drawing = true; last = pt(e); cv.setPointerCapture(e.pointerId); };
  cv.onpointermove = (e) => { if (!drawing) return; const p = pt(e); g.beginPath(); g.moveTo(...last); g.lineTo(...p); g.stroke(); last = p; };
  cv.onpointerup = cv.onpointerleave = () => { if (!drawing) return; drawing = false; const o = document.createElement('canvas'); o.width = 600; o.height = Math.round(600 * rect.height / rect.width); o.getContext('2d').drawImage(cv, 0, 0, o.width, o.height); r['_' + field] = o.toDataURL('image/png'); };
}
async function save() {
  const r = W; if (!r) return;
  if (!r.client.name) { toast('Enter the client name'); $('#psCl') && $('#psCl').focus(); return; }
  if (!r.serial) { toast('Enter the report number'); return; }
  if (P().reports.some(x => x.id !== r.id && String(x.serial) === String(r.serial) && x.companyId === r.companyId)) { if (!confirm('Report no. ' + r.serial + ' already exists. Save anyway?')) return; }
  for (const [tmp, f] of [['_custSignId', 'custSignId'], ['_techSignId', 'techSignId'], ['_scan', 'scanId']]) {
    if (r[tmp]) { const id = r[f] || 'psr_' + uid(); await mput(id, r[tmp]); r[f] = id; }
  }
  const out = clone(r); ['_custSignId', '_techSignId', '_scan'].forEach(k => delete out[k]); out.updatedAt = Date.now();
  if (out.status === 'Draft' && (out.report || out.techName)) out.status = 'Completed';
  const i = P().reports.findIndex(x => x.id === out.id); if (i < 0) P().reports.push(out); else P().reports[i] = out;
  X.save(true); toast('Service report ' + out.serial + ' saved'); W = clone(out); vEdit(out.id);
}
function newReport(clientId) { W = blank(clientId); X.go('psredit'); }
function dup(id) { const o = P().reports.find(r => r.id === id); if (!o) return; const n = Object.assign(clone(o), { id: uid(), serial: nextSerial(), pcd: '', date: today(), timeIn: '', timeOut: '', report: '', custName: '', custSignId: '', techSignId: '', scanId: '', invNo: '', amount: '', pay: '', status: 'Draft', sentLog: [], createdAt: Date.now() }); n.visit = n.visit.filter(v => v !== 'Initial'); W = n; X.go('psredit'); toast('Copied from ' + o.serial + ' — fill in this visit'); }
function del(id) { const r = P().reports.find(x => x.id === id); if (!r || !confirm('Delete service report ' + r.serial + '?')) return; P().reports = P().reports.filter(x => x.id !== id); [r.custSignId, r.techSignId, r.scanId].forEach(k => k && DB() && DB().del(k)); X.save(true); W = null; X.go('psr'); }
async function viewScan() { const v = (W && W._scan) || await mget(W && W.scanId); if (v) openModal(`<img src="${v}" style="width:100%;border-radius:8px"><div style="text-align:right;margin-top:10px"><button class="btn" onclick="QP.closeModal()">Close</button></div>`); }

/* ================= PDF (drawn like the printed form) ================= */
function arImg(text, px, color, maxW) {
  const cv = document.createElement('canvas'), g = cv.getContext('2d'), font = `${px}px "Segoe UI", Tahoma, "Noto Naskh Arabic", "Noto Sans Arabic", Arial, sans-serif`;
  g.font = font; const words = text.split(' '), lines = []; let cur = '';
  words.forEach(w => { const t = cur ? cur + ' ' + w : w; if (maxW && g.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }); if (cur) lines.push(cur);
  const lh = px * 1.45, wd = Math.ceil(Math.max(...lines.map(l => g.measureText(l).width)) + 4);
  cv.width = maxW ? Math.ceil(maxW) + 4 : wd; cv.height = Math.ceil(lh * lines.length + px * .3);
  g.font = font; g.fillStyle = color || '#222'; g.direction = 'rtl'; g.textAlign = 'right'; g.textBaseline = 'top';
  lines.forEach((l, i) => g.fillText(l, cv.width - 2, i * lh + 2));
  return { data: cv.toDataURL('image/png'), w: cv.width, h: cv.height };
}
async function buildPDF(r) {
  const c = co(r.companyId), ar = arOf(r.companyId), { jsPDF } = window.jspdf, doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const blue = X.hex2rgb(c.color && c.color.length === 7 ? c.color : '#135837'), ink = [11, 61, 34], blk = [25, 25, 25], L = 8, R = 202, Wd = R - L;
  const clean = (s) => String(s ?? '').replace(/[–—]/g, '-').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, '');
  const T = (t, x, y, o = {}) => { doc.setFont('helvetica', o.b ? 'bold' : o.i ? 'italic' : 'normal'); { const sz = o.s || 9.5; doc.setFontSize(sz <= 11 ? sz * 0.88 : sz); } doc.setTextColor(...(o.c || blk)); doc.text(clean(t), x, y, o.a ? { align: o.a } : undefined); };
  const V = (t, x, y, o = {}) => T(t, x, y, Object.assign({ c: ink, s: 10.5 }, o));
  const box = (x, y, on) => { doc.setDrawColor(40); doc.setLineWidth(.3); doc.rect(x, y - 3.1, 3.6, 3.6); if (on) { doc.setDrawColor(...ink); doc.setLineWidth(.7); doc.line(x + .6, y - 1.3, x + 1.6, y + .1); doc.line(x + 1.6, y + .1, x + 3.4, y - 3.6); } };
  const cb = (label, x, y, on, s) => { box(x, y, on); T(label, x + 5, y, { s: s || 9.5 }); };
  doc.setDrawColor(40); doc.setLineWidth(.35);
  /* header */
  const nm = c.name || '', cut = nm.search(/\s(Pest|Tank|Land|Agri|Drip|Services?|Pvt|Trading|LLC)/i), big = cut > 0 ? nm.slice(0, cut) : (c.short || nm), sub = cut > 0 ? nm.slice(cut + 1) : (c.tagline || '');
  doc.setFont('helvetica', 'bold'); doc.setFontSize(big.length > 14 ? 24 : 34); doc.setTextColor(...blue); doc.text(clean(big), L + 2, 22);
  T(sub, L + 2, 30, { s: 11.5 });
  try { const lg = X.logoOf(c); if (lg) doc.addImage(lg, lg.includes('image/png') ? 'PNG' : 'JPEG', 92, 5, 26, 26); } catch (e) { }
  if (ar.name) { const a = arImg(ar.name, 64, `rgb(${blue.join(',')})`); const h = 13, w = a.w / a.h * h; doc.addImage(a.data, 'PNG', R - 2 - w, 7, w, h); }
  if (ar.sub) { const a = arImg(ar.sub, 34, '#222'); const h = 7, w = Math.min(80, a.w / a.h * h); doc.addImage(a.data, 'PNG', R - 2 - w, 22.5, w, w * a.h / a.w); }
  T(c.address + (c.phone ? '. Tel: ' + c.phone.split('/')[0].trim() : ''), 105, 37, { s: 9.6, a: 'center' });
  T([c.phone && c.phone.includes('/') ? 'Mob: ' + c.phone.split('/').slice(1).join('/').trim() : '', c.email ? 'Email: ' + c.email : '', c.web ? 'Website: ' + c.web : ''].filter(Boolean).join(', '), 105, 42, { s: 9.6, a: 'center' });
  doc.setLineWidth(.6); doc.line(L, 45, R, 45); doc.setLineWidth(.35);
  /* title block */
  doc.setFont('times', 'normal'); doc.setFontSize(20); doc.setTextColor(192, 57, 43); doc.text(clean(r.serial), L + 8, 55);
  if (r.title) { doc.setFont('times', 'italic'); doc.setFontSize(12); doc.setTextColor(...ink); doc.text(clean(r.title), L + 8, 61.5); }
  T('PEST CONTROL', 105, 52, { b: 1, s: 13, a: 'center', c: blue }); T('SERVICE REPORT', 105, 58, { b: 1, s: 13, a: 'center', c: blue });
  T('( Job type . Contract /One Off )', 105, 64, { b: 1, s: 10.5, a: 'center' });
  if (r.jobType) { doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5 * 0.88); const full = '( Job type . Contract /One Off )', x0 = 105 - doc.getTextWidth(full) / 2, pre = r.jobType === 'Contract' ? '( Job type . ' : '( Job type . Contract /', x = x0 + doc.getTextWidth(pre), w = doc.getTextWidth(r.jobType);
    doc.setDrawColor(...ink); doc.setLineWidth(.5); doc.ellipse(x + w / 2, 62.9, w / 2 + 1.2, 2.9); doc.setDrawColor(40); doc.setLineWidth(.35); }
  doc.rect(150, 48, 52, 14); T('No. P.C.D.', 153, 56.5, { b: 1, s: 11 }); if (r.pcd) V(r.pcd, 175, 56.5, { s: 12 });
  /* grid */
  let y = 67;
  const row = (h) => { doc.rect(L, y, Wd, h); const y0 = y; y += h; return y0; };
  const vline = (x, y0, h) => doc.line(x, y0, x, y0 + h);
  let y0 = row(8); T('Date:', L + 2, y0 + 5.5, { s: 10 }); vline(42, y0, 8); V(r.date ? fdate(r.date) : '', 60, y0 + 5.6); vline(122, y0, 8); T('Time In', 124, y0 + 5.5, { s: 10 }); vline(141, y0, 8); V(r.timeIn, 143, y0 + 5.6); vline(160, y0, 8); T('Time Out', 162, y0 + 5.5, { s: 10 }); vline(180, y0, 8); V(r.timeOut, 182, y0 + 5.6);
  y0 = row(13); T('Visit Type / Treatment Provided', L + 2, y0 + 8, { s: 9.8 }); vline(72, y0, 13);
  const vx = [74, 98, 131, 160];
  VISIT[0].forEach((v, i) => cb(v, vx[i], y0 + 5, r.visit.includes(v))); if (r.visitOther) V(r.visitOther, 178, y0 + 5, { s: 9 });
  VISIT[1].forEach((v, i) => cb(v, vx[i], y0 + 10.8, r.visit.includes(v)));
  y0 = row(8); T('Client Name', L + 2, y0 + 5.5, { s: 10 }); vline(32, y0, 8); V(r.client.name, 35, y0 + 5.6, { s: r.client.name.length > 38 ? 9 : 10.5 }); vline(110, y0, 8); T('Contact Person:', 112, y0 + 5.5, { s: 10 }); vline(140, y0, 8); V(r.contact, 142, y0 + 5.6);
  y0 = row(8); T('Address / Location', L + 2, y0 + 5.5, { s: 10 }); vline(48, y0, 8); V(r.address, 51, y0 + 5.6, { s: r.address.length > 45 ? 9 : 10.5 }); vline(150, y0, 8); T('Tel. No.', 152, y0 + 5.5, { s: 10 }); vline(168, y0, 8); V(r.tel, 170, y0 + 5.6, { s: 10 });
  y0 = row(14); T('Type of Building Visited /', L + 2, y0 + 6, { s: 9.8 }); T('Treatment Provided', L + 2, y0 + 11, { s: 9.8 }); vline(56, y0, 14);
  const bx = [58, 82, 107, 133, 155, 180];
  BUILD[0].forEach((v, i) => cb(v, bx[i], y0 + 5.5, r.building.includes(v))); BUILD[1].forEach((v, i) => cb(v, bx[i], y0 + 11.5, r.building.includes(v)));
  if (r.buildingOther) V(r.buildingOther, 128, y0 + 11.5, { s: 9 });
  y0 = row(7); T('Areas Covered :', L + 2, y0 + 5, { s: 9.5, b: 1 }); V(r.areas, 45, y0 + 5.1);
  y0 = row(28); T('Treatment', L + 10, y0 + 12, { s: 10.5 }); T('against :', L + 10, y0 + 17, { s: 10.5 }); vline(40, y0, 28);
  const px = [[42, 75, 107, 136, 162, 184], [42, 75, 107, 131, 184], [42, 75, 131, 162, 184], [42]];
  PESTS.forEach((rw, ri) => { rw.forEach((v, i) => cb(v, px[ri][i], y0 + 5.6 + ri * 6.7, r.pests.includes(v), v.length > 18 ? 8.6 : 9.3)); doc.line(40, y0 + 7 * (ri + 1), R, y0 + 7 * (ri + 1)); });
  if (r.pestOther) V(r.pestOther, 65, y0 + 25.7, { s: 9.5 });
  y0 = row(8); T('Treatment Provided', L + 2, y0 + 5.5, { s: 10 });
  const tx = [45, 64, 92, 117, 150, 183]; TREAT.forEach((v, i) => cb(v, tx[i], y0 + 5.5, r.treat.includes(v), 9.3));
  y0 = row(25); T('REPORT:', L + 2, y0 + 5, { b: 1, s: 10 });
  for (let k = 1; k < 4; k++) doc.line(L, y0 + 6 * k + .5, R, y0 + 6 * k + .5);
  const rep = [r.treat.includes('Other') && r.treatOther ? r.treatOther + '. ' : '', r.report].join('').trim();
  doc.setFont('helvetica', 'normal'); doc.setFontSize(8.8); const rl = doc.splitTextToSize(clean(rep), Wd - 28).slice(0, 1).concat(doc.splitTextToSize(clean(doc.splitTextToSize(clean(rep), Wd - 28).slice(1).join(' ')), Wd - 6)).slice(0, 4);
  rl.forEach((l, i) => V(l, i ? L + 3 : L + 25, y0 + 5 + i * 6, { s: 10 }));
  /* pesticides + recommendations */
  y0 = row(37); const mid = 113; vline(mid, y0, 37);
  T('PESTICIDE USAGE', 60, y0 + 5, { s: 10.5, a: 'center' }); doc.line(L, y0 + 6.5, mid, y0 + 6.5); T('QUANTITY', 88, y0 + 11, { s: 10, a: 'center' }); vline(64, y0 + 6.5, 30.5); doc.line(64, y0 + 13, mid, y0 + 13);
  T('CHEMICAL NAME', 36, y0 + 14, { s: 10, a: 'center' }); vline(88, y0 + 13, 24);
  for (let k = 0; k < 4; k++) doc.line(L, y0 + 17 + k * 5, mid, y0 + 17 + k * 5);
  r.chems.filter(c => c.name || c.qty).slice(0, 4).forEach((c, i) => { V(c.name, L + 3, y0 + 21 + i * 5, { s: 9.6 }); V(c.qty, 76, y0 + 21 + i * 5, { s: 9.6, a: 'center' }); V(c.unit, 100.5, y0 + 21 + i * 5, { s: 9.6, a: 'center' }); });
  T('RECOMMENDATION TO CLIENTS', 157.5, y0 + 9, { s: 10.5, a: 'center' }); doc.line(mid, y0 + 12, R, y0 + 12);
  RECS.forEach((rw, ri) => { rw.forEach((v, i) => cb(v, mid + 3 + i * 45, y0 + 16.5 + ri * 5.5, r.recs.includes(v), 9.3)); if (ri < 3) doc.line(mid, y0 + 17.8 + ri * 5.5, R, y0 + 17.8 + ri * 5.5); });
  if (r.recOther) V(r.recOther, mid + 45, y0 + 33, { s: 8.8 });
  /* payments */
  y0 = row(13); vline(90, y0, 13); doc.line(L, y0 + 6, R, y0 + 6);
  T('MODE OF PAYMENTS', 49, y0 + 4.6, { s: 10, a: 'center' }); cb('Cash', 20, y0 + 11, r.pay === 'Cash'); cb('Cheque', 55, y0 + 11, r.pay === 'Cheque');
  T('RECEIVED AMOUNT AGAINST', 146, y0 + 4.6, { s: 10, a: 'center' }); T('invoice No.', 93, y0 + 11, { s: 9.5 }); doc.line(112, y0 + 11.3, 140, y0 + 11.3); V(r.invNo, 113, y0 + 10.6, { s: 9.5 });
  T('Amount (' + (c.currency || 'AED') + ')', 143, y0 + 11, { s: 9.5 }); doc.line(170, y0 + 11.3, 200, y0 + 11.3); if (r.amount) V(Number(r.amount).toLocaleString('en-US', { minimumFractionDigits: 2 }), 171, y0 + 10.6, { s: 9.5 });
  /* signatures */
  y0 = row(22); vline(105, y0, 22);
  T('Work mentioned above completed with my entire', L + 2, y0 + 5, { b: 1, s: 10 }); T('satisfaction', L + 2, y0 + 9.5, { b: 1, s: 10 });
  const cs = await mget(r.custSignId); if (cs) doc.addImage(cs, 'PNG', 45, y0 + 3, 46, 15);
  doc.line(L + 4, y0 + 17.5, 100, y0 + 17.5); T("Customer's Signature" + (r.custName ? ' - ' + r.custName : ''), 54, y0 + 21, { s: 9.5, a: 'center' });
  const ts = await mget(r.techSignId); if (ts) doc.addImage(ts, 'PNG', 160, y0 + 2, 40, 13);
  if (r.techName) { doc.setFont('times', 'italic'); doc.setFontSize(15); doc.setTextColor(...ink); doc.text(clean(r.techName), 112, y0 + 14); }
  doc.line(110, y0 + 17.5, 200, y0 + 17.5); T('Service Technician Name', 135, y0 + 21, { s: 9.5, a: 'center' }); T('Signature', 182, y0 + 21, { s: 9.5, a: 'center' });
  /* notes */
  const nh = Math.max(34, 291 - y); y0 = row(nh); vline(105, y0, nh);
  let ny = y0 + 4.2; doc.setFont('helvetica', 'normal'); doc.setFontSize(7.8); doc.setTextColor(...blk);
  NOTES_EN.forEach((n, i) => { const ls = doc.splitTextToSize(n, 89); doc.text(String(i + 1) + '.', L + 2, ny); doc.text(ls, L + 6.5, ny); ny += ls.length * 3.0 + .3; });
  let ay = y0 + 2; NOTES_AR.forEach((n, i) => { const a = arImg((i + 1) + '. ' + n, 15, '#222', 600); const w = 94, h = w * a.h / a.w; doc.addImage(a.data, 'PNG', 107, ay, w, h); ay += h + .3; });
  if (r.scanId) { const sc = await mget(r.scanId); if (sc) { doc.addPage(); T('Scanned paper copy – report ' + r.serial, 105, 12, { b: 1, s: 11, a: 'center' }); const im = await new Promise(res => { const i = new Image(); i.onload = () => res(i); i.src = sc; }); const mw = 190, mh = 270, s = Math.min(mw / im.width, mh / im.height); doc.addImage(sc, 'JPEG', 105 - im.width * s / 2, 18, im.width * s, im.height * s); } }
  return doc;
}
const fileName = (r) => ('Service Report ' + r.serial + ' ' + (r.client.name || '')).replace(/[\/\\:*?"<>|&]/g, ' ').replace(/\s+/g, ' ').trim() + '.pdf';
async function pdf(id) { const r = P().reports.find(x => x.id === id); if (!r) return; toast('Building PDF…'); const d = await buildPDF(r); download(d.output('blob'), fileName(r)); }
async function print(id) {
  const r = P().reports.find(x => x.id === id); if (!r) return; const d = await buildPDF(r); const url = URL.createObjectURL(d.output('blob'));
  const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'; f.src = url; document.body.appendChild(f);
  f.onload = () => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { window.open(url, '_blank'); } setTimeout(() => f.remove(), 60000); };
}
async function send(id) {
  const r = P().reports.find(x => x.id === id); if (!r) return; const c = co(r.companyId), cr = clientRec(r) || {};
  await pdf(id);
  const msg = `Dear ${r.contact || cr.contact || 'Sir/Madam'},\n\nPlease find attached the pest control service report no. ${r.serial} for ${r.client.name}${r.address ? ' (' + r.address + ')' : ''}, visit date ${fdate(r.date)}.\n\n${r.title ? r.title + '. ' : ''}${r.areas ? 'Areas covered: ' + r.areas + '.' : ''}\n\nPlease keep away from the treated areas for at least 4 hours.\n\nRegards,\n${c.name}${c.phone ? '\n' + c.phone : ''}`;
  let ph = String(r.tel || cr.phone || '').replace(/\D/g, ''); if (ph.startsWith('00')) ph = ph.slice(2); if (ph.startsWith('0')) ph = ((c.currency || '') === 'AED' ? '971' : '92') + ph.slice(1);
  openModal(`<h2>Send service report</h2><p class="s">The PDF has been downloaded — attach it in WhatsApp or email. The send is recorded on the report.</p><textarea class="i" id="psMsg" rows="10">${esc(msg)}</textarea>
  <div style="display:flex;gap:10px;margin-top:12px;flex-wrap:wrap"><a class="btn pri" target="_blank" id="psWa">🟢 WhatsApp${ph ? ' (' + esc(r.tel || cr.phone) + ')' : ''}</a><a class="btn" id="psMail">✉️ Email${cr.email ? ' (' + esc(cr.email) + ')' : ''}</a><span style="flex:1"></span><button class="btn ghost" onclick="QP.closeModal()">Close</button></div>`);
  const upd = () => { const m = $('#psMsg').value; $('#psWa').href = 'https://wa.me/' + ph + '?text=' + encodeURIComponent(m); $('#psMail').href = `mailto:${cr.email || ''}?${cr.cc ? 'cc=' + encodeURIComponent(cr.cc) + '&' : ''}subject=${encodeURIComponent('Pest control service report ' + r.serial + ' – ' + c.name)}&body=${encodeURIComponent(m)}`; };
  $('#psMsg').oninput = upd; upd();
  const mark = (via) => { r.sentLog.unshift({ at: Date.now(), via }); r.status = 'Sent'; r.updatedAt = Date.now(); X.save(true); };
  $('#psWa').addEventListener('click', () => mark('WhatsApp')); $('#psMail').addEventListener('click', () => mark('Email'));
}
function settings() {
  const cid = defaultCo(), a = arOf(cid);
  openModal(`<h2>Form header</h2><p class="s">Arabic name and line shown at the top-right of the service report for ${esc(co(cid).name)}. The English name, logo, address, phone and email come from Companies / Letterheads.</p>
  <label class="f">Arabic company name<input class="i" id="arN" dir="rtl" value="${esc(a.name)}"></label><label class="f">Arabic subtitle<input class="i" id="arS" dir="rtl" value="${esc(a.sub)}"></label>
  <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:16px"><button class="btn ghost" onclick="QP.closeModal()">Cancel</button><button class="btn pri" id="arOk">Save</button></div>`);
  $('#arOk').onclick = () => { P().ar[cid] = { name: $('#arN').value.trim(), sub: $('#arS').value.trim() }; X.save(true); closeModal(); toast('Saved'); };
}

/* ================= client integration ================= */
new MutationObserver(() => {
  if (X.view === 'cledit') {
    const nm = ($('[data-c="name"]') || {}).value, c = (S().clients || []).find(x => key(x.name) === key(nm)); if (!c) return;
    const sendBar = $('#main .top .clsend'); if (sendBar && !sendBar.querySelector('.psHook')) { const b = document.createElement('button'); b.className = 'btn psHook'; b.innerHTML = '🐜 Service report'; b.onclick = () => newReport(c.id); sendBar.appendChild(b); }
    const pane = $('[data-pane="docs"]'); if (pane && !pane.querySelector('.psDocs')) {
      const L = ofClient(c).sort((a, b) => String(b.date).localeCompare(String(a.date)));
      const div = document.createElement('div'); div.className = 'psDocs';
      div.innerHTML = `<h4>🐜 Pest control service reports (${L.length})</h4>${L.length ? `<table class="list" style="margin-bottom:6px"><thead><tr><th>No.</th><th>Date</th><th>Service / areas</th><th>Technician</th><th>Status</th><th></th></tr></thead><tbody>${L.map(r => `<tr><td><b style="color:#c0392b">${esc(r.serial)}</b></td><td>${fdate(r.date)}</td><td>${esc(r.title || r.treat.join(', '))}<br><small class="muted">${esc(r.areas || '')}</small></td><td>${esc(r.techName || '')}</td><td><span class="ps-st ${r.status}">${r.status}</span></td><td style="white-space:nowrap"><button class="btn sm" onclick="PSR.edit('${r.id}')">Open</button> <button class="btn sm" onclick="PSR.pdf('${r.id}')">📄</button> <button class="btn sm" onclick="PSR.send('${r.id}')">📤</button></td></tr>`).join('')}</tbody></table>` : '<p class="muted" style="font-size:13px">No service reports yet.</p>'}
        <button class="btn sm" onclick="PSR.new('${c.id}')">🐜 New service report</button>`;
      const anchor = pane.querySelector('.ipDocs') || pane.querySelector('.clsend'); if (anchor) pane.insertBefore(div, anchor); else pane.appendChild(div);
    }
  }
}).observe($('#main'), { childList: true, subtree: true });
new MutationObserver(() => {
  const m = $('#clMenu'); if (!m || m.querySelector('.psM')) return;
  const ins = [...m.querySelectorAll('a')].find(a => /Inspection report|Completion certificate/.test(a.textContent)); const id = (m.innerHTML.match(/CL\.edit\('([^']+)'\)/) || [])[1]; if (!id) return;
  const a = document.createElement('a'); a.className = 'psM'; a.textContent = '🐜 Service report'; a.onclick = () => newReport(id);
  if (ins) ins.after(a); else m.appendChild(a);
}).observe(document.body, { childList: true });

/* ================= nav & views ================= */
const after = $('#nav a[data-v="insp"]') || $('#nav a[data-v="clients"]');
if (after) after.insertAdjacentHTML('afterend', '<a data-v="psr">🐜 <span>Service Reports</span></a>');
Object.assign(X.VIEWS, { psr: vList, psredit: (id) => vEdit(id) });
window.PSR = { new: newReport, edit: (id) => { W = null; X.go('psredit', id); }, save, del, dup, pdf, print, send, settings, viewScan, _build: buildPDF, _ofClient: ofClient, _P: P };

/* ================= the first report (paper no. 7592) ================= */
try {
  if (!localStorage.getItem('qp_psr_seeded')) {
    localStorage.setItem('qp_psr_seeded', '1');
    if (!P().reports.some(r => String(r.serial) === '7592')) {
      const c = (S().clients || []).find(x => /^enerplastics/i.test(x.name));
      const r = Object.assign(blank(), { serial: '7592', title: 'Disinfection service', companyId: defaultCo(), date: '2026-11-15', visit: ['Monthly'],
        client: c ? { clientId: c.id, name: c.name } : { clientId: '', name: 'Enerplastics L.L.C.' }, contact: 'Mr Tariq', address: 'Jebel Ali', tel: '',
        building: ['Office', 'Warehouse'], areas: 'Office and factory areas',
        report: 'Disinfection and sanitization service. Production 1, 2, 3, advance lab, pantries, toilets, office, lab areas, meeting room, reception, control room and Nazal camp rooms, toilets, laundry, dining hall areas - treatment done.',
        chems: [{ name: 'Nades 2.0', qty: '5', unit: 'litre' }, { name: '', qty: '', unit: '' }, { name: '', qty: '', unit: '' }], custName: '', techName: 'Ghulam Murtaza', status: 'Completed' });
      P().reports.push(r); X.save(true);
    }
  }
} catch (e) { }
})();
