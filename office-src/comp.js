/* ================= QuotePro – choose the companies you manage ================= */
(function () {
'use strict';
const X = window.QPX; if (!X) return;
const { esc, $, $$, toast, openModal, closeModal } = X;
const S = () => X.S;
/* every collection that belongs to a company */
function buckets() {
  const s = S(), A = s.acct || {}, F = s.fin || {}, I = s.inv || {};
  return [
    ['Quotations', s.quotes], ['Proposals', s.proposals], ['Invoices', s.invoices], ['Jobs', s.jobs], ['Certificates', s.certs], ['Newsletters', s.newsletters],
    ['Inspection reports', s.insp && s.insp.reports], ['Service reports', s.psr && s.psr.reports], ['Cash & bank accounts', F.accounts], ['Finance entries', F.txns],
    ['Stock items', I.items], ['Stock locations', I.locs], ['Journal entries', A.journals], ['Supplier bills', A.bills], ['Credit notes', A.creditNotes],
    ['VAT returns', A.vatReturns], ['Reconciliations', A.recons], ['Year-end closings', A.closings]
  ].filter(([, L]) => Array.isArray(L));
}
const countFor = (cid) => buckets().map(([n, L]) => [n, L.filter(x => x.companyId === cid).length]).filter(([, n]) => n);

function manage() {
  const L = S().companies;
  openModal(`<h2>Companies you manage</h2><p class="s">Only ticked companies appear on the Dashboard, in reports and in every company selector. Unticked companies are removed together with their records.</p>
  <div style="display:flex;flex-direction:column;gap:8px;max-height:52vh;overflow:auto">${L.map(c => { const n = countFor(c.id), tot = n.reduce((s, x) => s + x[1], 0); return `<label style="display:flex;gap:12px;align-items:flex-start;padding:10px 12px;border:1px solid var(--line);border-left:4px solid ${esc(c.color || '#1d6b3a')};border-radius:10px;cursor:pointer">
    <input type="checkbox" class="cmK" value="${c.id}" checked style="margin-top:3px;width:18px;height:18px"><div style="flex:1"><b>${esc(c.name)}</b> <span class="muted" style="font-size:12px">${esc(c.currency || '')}</span><br><small class="muted">${tot ? n.map(([k, v]) => v + ' ' + k.toLowerCase()).join(' · ') : 'no records'}</small></div></label>`; }).join('')}</div>
  <p class="muted" style="font-size:12.5px;margin:10px 0 0">Clients are not affected — they are shared by all companies. Tip: download a backup first (Settings → Backup).</p>
  <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:14px"><button class="btn ghost" onclick="QP.closeModal()">Cancel</button><button class="btn pri" id="cmOk">Save</button></div>`);
  $('#cmOk').onclick = () => {
    const keep = $$('.cmK').filter(x => x.checked).map(x => x.value);
    if (!keep.length) return toast('Keep at least one company');
    const drop = S().companies.filter(c => !keep.includes(c.id)); if (!drop.length) return closeModal();
    const recs = drop.reduce((s, c) => s + countFor(c.id).reduce((a, x) => a + x[1], 0), 0);
    if (!confirm(`Remove ${drop.length} compan${drop.length > 1 ? 'ies' : 'y'} (${drop.map(c => c.name).join(', ')})${recs ? ' and their ' + recs + ' records' : ''}?\n\nThis cannot be undone unless you restore a backup.`)) return;
    removeCompanies(drop.map(c => c.id));
    closeModal(); toast('Now managing: ' + S().companies.map(c => c.name).join(', '));
    X.go(X.view === 'companies' ? 'companies' : 'home');
  };
}
function removeCompanies(ids) {
  const s = S(), gone = (x) => ids.includes(x.companyId);
  const I = s.inv || {}, goneItems = new Set((I.items || []).filter(gone).map(i => i.id));
  const set = (obj, k) => { if (obj && Array.isArray(obj[k])) obj[k] = obj[k].filter(x => !gone(x)); };
  ['quotes', 'proposals', 'invoices', 'jobs', 'certs', 'newsletters'].forEach(k => set(s, k));
  set(s.insp, 'reports'); set(s.psr, 'reports'); set(s.fin, 'accounts'); set(s.fin, 'txns'); set(I, 'items'); set(I, 'locs');
  if (I.moves) I.moves = I.moves.filter(m => !goneItems.has(m.itemId));
  if (s.acct) { ['journals', 'bills', 'creditNotes', 'vatReturns', 'recons', 'closings'].forEach(k => set(s.acct, k)); ['locks', 'vat'].forEach(k => { if (s.acct[k]) ids.forEach(id => delete s.acct[k][id]); });
    if (s.acct.obCompany) Object.keys(s.acct.obCompany).forEach(k => { if (ids.includes(s.acct.obCompany[k])) delete s.acct.obCompany[k]; }); }
  (s.team || []).forEach(m => { if (Array.isArray(m.companies)) m.companies = m.companies.filter(c => !ids.includes(c)); });
  (s.templates || []).forEach(t => { if (ids.includes(t.companyId)) t.companyId = s.companies.find(c => !ids.includes(c.id)).id; });
  s.companies = s.companies.filter(c => !ids.includes(c.id));
  if (s.settings && ids.includes(s.settings.defaultCompany)) s.settings.defaultCompany = s.companies[0].id;
  s.settings = s.settings || {}; s.settings.companiesChosen = 1;
  X.save(true);
}

/* buttons on the Dashboard and on Companies / Letterheads; hide the selector when there is only one company */
new MutationObserver(() => {
  if (X.view === 'home') {
    const sel = $('#hmScope'); if (sel && !$('#cmBtn')) {
      const b = document.createElement('button'); b.className = 'btn'; b.id = 'cmBtn'; b.innerHTML = '🏢 Companies'; b.title = 'Choose the companies you manage'; b.onclick = manage; sel.after(b);
      if (sel.options.length <= 1) sel.style.display = 'none';
    }
  }
  if (X.view === 'companies') {
    const top = $('#main .top'); if (top && !$('#cmBtn2')) { const b = document.createElement('button'); b.className = 'btn'; b.id = 'cmBtn2'; b.innerHTML = '✅ Choose your companies'; b.onclick = manage; top.insertBefore(b, top.querySelector('.btn')); }
  }
}).observe($('#main'), { childList: true, subtree: true });
window.QPCO = { manage, _remove: removeCompanies };
})();
