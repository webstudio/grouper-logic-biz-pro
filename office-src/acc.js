/* ================= QuotePro – Accounting (double-entry ledger) ================= */
(function () {
'use strict';
const X = window.QPX; if (!X) return;
const { esc, $, $$, toast, download, openModal, closeModal, uid, clone, today, fdate } = X;
const S = () => X.S;
const co = (id) => X.co(id) || S().companies[0];
const num = (v) => { const n = parseFloat(String(v).replace(/,/g, '')); return isFinite(n) ? n : 0; };
const r2 = (n) => Math.round(num(n) * 100) / 100;
const curOfCo = (cid) => co(cid).currency || S().settings.currency || 'Rs.';
const fm = (n) => { const v = r2(n); return (v < 0 ? '(' : '') + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + (v < 0 ? ')' : ''); };
const fz = (n) => Math.abs(r2(n)) < 0.005 ? '' : fm(n);
const invInfo = (v) => window.INV && INV._info ? INV._info(v) : { t: X.calc(v), bal: X.calc(v).grand, st: v.state || '' };
const isoD = (x) => new Date(x.getTime() - x.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);

/* ---------- chart of accounts ---------- */
const TYPES = { asset: 'Asset', liability: 'Liability', equity: 'Equity', income: 'Income', expense: 'Expense' };
const GROUPS = [
  ['Cash & bank', 'asset'], ['Current assets', 'asset'], ['Fixed assets', 'asset'],
  ['Current liabilities', 'liability'], ['Long-term liabilities', 'liability'], ['Equity', 'equity'],
  ['Income', 'income'], ['Other income', 'income'], ['Cost of sales', 'expense'], ['Expenses', 'expense']
];
const DEFCOA = [
  ['1200', 'Accounts Receivable (Debtors)', 'Current assets', 'AR'], ['1300', 'Inventory / Stock', 'Current assets', 'INV'],
  ['1400', 'Input VAT recoverable', 'Current assets', 'VATIN'], ['1500', 'Prepayments & deposits', 'Current assets'],
  ['1550', 'Inter-company balances', 'Current assets', 'IC'],
  ['1600', 'Fixed assets – equipment & vehicles', 'Fixed assets'], ['1650', 'Accumulated depreciation', 'Fixed assets'],
  ['2000', 'Accounts Payable (Creditors)', 'Current liabilities', 'AP'], ['2050', 'Stock received – not billed', 'Current liabilities', 'GRNI'],
  ['2100', 'Output VAT payable', 'Current liabilities', 'VATOUT'], ['2150', 'Customer advances / credits', 'Current liabilities', 'ADV'],
  ['2200', 'Accrued expenses & other payables', 'Current liabilities'], ['2500', 'Loans', 'Long-term liabilities', 'LOAN'],
  ['3000', "Owner's capital", 'Equity', 'CAP'], ['3100', "Owner's drawings", 'Equity', 'DRAW'], ['3200', 'Retained earnings', 'Equity', 'RE'],
  ['3900', 'Opening balance equity', 'Equity', 'OBE'],
  ['4000', 'Sales / Services revenue', 'Income', 'SALES'], ['4100', 'Other income', 'Other income', 'OTHINC'], ['4900', 'Sales returns & discounts', 'Income', 'RETURNS'],
  ['5000', 'Cost of materials used', 'Cost of sales', 'COGS'], ['5050', 'Stock adjustments / write-offs', 'Cost of sales', 'INVADJ'],
  ['5100', 'Labour & wages', 'Cost of sales'], ['5200', 'Chemicals & consumables', 'Cost of sales'],
  ['6000', 'Salaries', 'Expenses'], ['6100', 'Transport & fuel', 'Expenses'], ['6200', 'Rent', 'Expenses'], ['6300', 'Utilities', 'Expenses'],
  ['6310', 'Mobile & internet', 'Expenses'], ['6400', 'Marketing & advertising', 'Expenses'], ['6500', 'Equipment & tools', 'Expenses'],
  ['6600', 'Repairs & maintenance', 'Expenses'], ['6700', 'Office expenses', 'Expenses'], ['6800', 'Visa & government fees', 'Expenses'],
  ['6850', 'Depreciation', 'Expenses'], ['6900', 'Bank charges', 'Expenses'], ['6950', 'Taxes & licences', 'Expenses'], ['6990', 'Other expenses', 'Expenses']
];
const DEFMAP = {
  exp: { 'Material / Stock': '5000', 'Labour & Wages': '5100', 'Chemicals & Consumables': '5200', 'Salaries': '6000', 'Transport & Fuel': '6100', 'Rent': '6200', 'Utilities': '6300', 'Mobile & Internet': '6310', 'Marketing & Ads': '6400', 'Equipment & Tools': '6500', 'Repairs & Maintenance': '6600', 'Office Expenses': '6700', 'Visa & Govt Fees': '6800', 'Bank Charges': '6900', 'Taxes': '6950', 'Other': '6990' },
  inc: { 'Sales / Services': '4000', 'Other Income': '4100', 'Owner Investment': '3000', 'Loan Received': '2500', 'Refund': '4100' }
};
const grpType = (g) => (GROUPS.find(x => x[0] === g) || [g, 'expense'])[1];
function A() {
  const s = S(); s.acct = s.acct || {}; const a = s.acct;
  if (!a.coa) a.coa = DEFCOA.map(([code, name, group, sys]) => ({ id: 'gl' + code, code, name, group, type: grpType(group), sys: sys || '', desc: '' }));
  a.journals = a.journals || []; a.catMap = a.catMap || { exp: {}, inc: {} }; a.catMap.exp = a.catMap.exp || {}; a.catMap.inc = a.catMap.inc || {};
  a.obCompany = a.obCompany || {}; a.fyStart = a.fyStart || 1; a.counters = a.counters || {};
  return a;
}
const accById = (id) => id && id.startsWith('fa:') ? faGL(id.slice(3)) : A().coa.find(a => a.id === id);
const sysAcc = (k) => (A().coa.find(a => a.sys === k) || {}).id;
const faList = () => (S().fin && S().fin.accounts) || [];
function faGL(fid) {
  const L = faList(), f = L.find(a => a.id === fid); if (!f) return null;
  return { id: 'fa:' + f.id, code: String(1000 + L.indexOf(f) + 1), name: f.name + (S().companies.length > 1 ? ' – ' + (co(f.companyId).short || co(f.companyId).name) : ''), group: 'Cash & bank', type: 'asset', fin: f, companyId: f.companyId, inactive: f.closed };
}
const allAccts = () => faList().map(f => faGL(f.id)).concat(A().coa).sort((a, b) => String(a.code).localeCompare(String(b.code), undefined, { numeric: true }));
const natural = (a, dr, cr) => (a.type === 'asset' || a.type === 'expense') ? dr - cr : cr - dr;
const accLabel = (a) => a ? a.code + ' · ' + a.name : '(unknown account)';

/* make sure every finance category is mapped to an account (creates accounts for custom categories) */
function ensureMap() {
  const a = A(), fin = S().fin || {}, cats = fin.cats || { exp: [], inc: [] }; let changed = false;
  const byCode = (c) => (a.coa.find(x => x.code === c) || {}).id;
  ['exp', 'inc'].forEach(k => {
    const used = new Set((cats[k] || []).concat((fin.txns || []).filter(t => t.type === (k === 'exp' ? 'expense' : 'income')).map(t => t.category || 'Other')));
    used.forEach(cat => {
      if (a.catMap[k][cat] && accById(a.catMap[k][cat])) return;
      let id = DEFMAP[k][cat] && byCode(DEFMAP[k][cat]);
      if (!id && k === 'exp' && /drawing/i.test(cat)) id = sysAcc('DRAW');
      if (!id && /loan/i.test(cat)) id = sysAcc('LOAN');
      if (!id) {
        const ex = a.coa.find(x => x.name.toLowerCase() === cat.toLowerCase() && x.type === (k === 'exp' ? 'expense' : 'income'));
        if (ex) id = ex.id; else {
          const base = k === 'exp' ? 6000 : 4100, codes = a.coa.map(x => +x.code).filter(n => n > base && n < base + 900);
          let c = k === 'exp' ? 6010 : 4110; while (codes.includes(c) || a.coa.some(x => +x.code === c)) c += 10;
          const acc = { id: uid(), code: String(c), name: cat, group: k === 'exp' ? 'Expenses' : 'Other income', type: k === 'exp' ? 'expense' : 'income', sys: '', desc: 'Created for finance category "' + cat + '"' };
          a.coa.push(acc); id = acc.id;
        }
      }
      a.catMap[k][cat] = id; changed = true;
    });
  });
  if (changed) X.save(true);
}
const catAcc = (k, cat) => A().catMap[k][cat || 'Other'] || (k === 'exp' ? (A().coa.find(x => x.code === '6990') || A().coa.find(x => x.type === 'expense')).id : sysAcc('OTHINC'));

/* ---------- which company gets a client's opening balance ---------- */
function curKey(s) { s = String(s || '').trim(); return /aed|dirham|uae/i.test(s) ? 'AED' : /^(rs|pkr|rupee)/i.test(s) ? 'Rs.' : s; }
function companyForCurrency(cur) {
  const k = curKey(cur) || curKey(S().settings.currency) || 'Rs.', set = A().obCompany[k];
  if (set && S().companies.some(c => c.id === set)) return set;
  const L = S().companies.filter(c => curKey(curOfCo(c.id)) === k);
  if (k === 'AED' && L.some(c => c.id === 'alarfa')) return 'alarfa';
  return (L[0] || S().companies[0]).id;
}

/* ---------- the ledger: every record turned into balanced journal entries ---------- */
function postings(ids) {
  ensureMap();
  const inS = (cid) => !ids || ids.includes(cid), E = [], s = S();
  const AR = sysAcc('AR'), AP = sysAcc('AP'), VI = sysAcc('VATIN'), VO = sysAcc('VATOUT'), SALES = sysAcc('SALES'), OBE = sysAcc('OBE'),
    INV = sysAcc('INV'), GRNI = sysAcc('GRNI'), COGS = sysAcc('COGS'), ADJ = sysAcc('INVADJ'), IC = sysAcc('IC');
  const finDef = (cid, m) => window.FIN && FIN.defaultAcc ? FIN.defaultAcc(cid, m) : ((faList().find(a => a.companyId === cid) || {}).id || '');
  const cash = (fid, cid, m) => { const f = fid || finDef(cid, m); return f ? 'fa:' + f : sysAcc('IC') ; };
  const add = (e) => {
    e.lines = e.lines.filter(l => Math.abs(r2(l.dr)) > 0.004 || Math.abs(r2(l.cr)) > 0.004).map(l => {
      let dr = r2(l.dr), cr = r2(l.cr); if (dr < 0) { cr -= dr; dr = 0; } if (cr < 0) { dr -= cr; cr = 0; } return Object.assign({}, l, { dr, cr });
    });
    if (!e.lines.length) return;
    e.uid = e.uid || (e.src + ':' + e.srcId + (e.sub ? ':' + e.sub : ''));
    const d = r2(e.lines.reduce((x, l) => x + l.dr, 0) - e.lines.reduce((x, l) => x + l.cr, 0));
    if (Math.abs(d) >= 0.01) e.lines.push({ a: sysAcc('OBE'), dr: d < 0 ? -d : 0, cr: d > 0 ? d : 0, memo: 'Rounding' });
    E.push(e);
  };
  /* sales invoices */
  (s.invoices || []).forEach(v => {
    if (!inS(v.companyId)) return;
    const party = (v.client && v.client.name) || '', clientId = (v.client && v.client.clientId) || '';
    if (v.state !== 'Draft' && v.state !== 'Cancelled') {
      const t = X.calc(v);
      add({ date: v.date, companyId: v.companyId, src: 'invoice', srcId: v.id, ref: v.no, memo: 'Sales invoice', party, clientId,
        lines: [{ a: AR, dr: t.grand, cr: 0 }, { a: SALES, dr: 0, cr: t.after }, { a: VO, dr: 0, cr: t.tax, vat: 'out', net: t.after }] });
    }
    (v.payments || []).forEach(p => {
      if (!num(p.amount)) return;
      add({ date: p.date || v.date, companyId: v.companyId, src: 'payment', srcId: v.id, sub: p.id, ref: v.no + (p.no ? ' / ' + p.no : ''), memo: 'Payment received' + (p.method ? ' – ' + p.method : ''), party, clientId,
        lines: [{ a: cash(p.accountId, v.companyId, p.method), dr: num(p.amount), cr: 0 }, { a: AR, dr: 0, cr: num(p.amount) }] });
    });
  });
  /* customer credit notes & refunds (stage 2) */
  (A().creditNotes || []).forEach(n => {
    if (!inS(n.companyId) || n.void) return;
    const net = num(n.amount) - num(n.vat);
    add({ date: n.date, companyId: n.companyId, src: 'credit', srcId: n.id, ref: n.no, memo: 'Credit note' + (n.reason ? ' – ' + n.reason : ''), party: n.clientName || '', clientId: n.clientId || '',
      lines: [{ a: sysAcc('RETURNS'), dr: net, cr: 0 }, { a: VO, dr: num(n.vat), cr: 0, vat: 'out', net: -net }, { a: AR, dr: 0, cr: num(n.amount) }] });
    (n.refunds || []).forEach(r => add({ date: r.date, companyId: n.companyId, src: 'refund', srcId: n.id, sub: r.id, ref: n.no, memo: 'Refund paid to customer', party: n.clientName || '', clientId: n.clientId || '',
      lines: [{ a: AR, dr: num(r.amount), cr: 0 }, { a: cash(r.accountId, n.companyId), dr: 0, cr: num(r.amount) }] }));
  });
  /* finance: income, expenses, transfers */
  ((s.fin && s.fin.txns) || []).forEach(t => {
    const amt = num(t.amount), vat = num(t.vat); if (!amt) return;
    const base = { companyId: t.companyId, src: 'txn', srcId: t.id, ref: t.ref || '', party: t.payee || '', supplierId: t.supplierId || '' };
    if (t.type === 'transfer') {
      const to = faList().find(a => a.id === t.toAccountId), toCo = to ? to.companyId : t.companyId;
      if (toCo === t.companyId) { if (inS(t.companyId)) add(Object.assign(base, { date: t.date, memo: 'Transfer', lines: [{ a: cash(t.toAccountId, t.companyId), dr: amt, cr: 0 }, { a: cash(t.accountId, t.companyId), dr: 0, cr: amt }] })); }
      else {
        if (inS(t.companyId)) add(Object.assign({}, base, { date: t.date, memo: 'Transfer to ' + co(toCo).name, lines: [{ a: IC, dr: amt, cr: 0 }, { a: cash(t.accountId, t.companyId), dr: 0, cr: amt }] }));
        if (inS(toCo)) add(Object.assign({}, base, { companyId: toCo, date: t.date, memo: 'Transfer from ' + co(t.companyId).name, lines: [{ a: cash(t.toAccountId, toCo), dr: amt, cr: 0 }, { a: IC, dr: 0, cr: amt }] }));
      }
      return;
    }
    if (!inS(t.companyId)) return;
    if (t.type === 'income') {
      const ca = catAcc('inc', t.category), isSale = ca === SALES || accById(ca)?.type === 'income';
      const lines = [{ a: ca, dr: 0, cr: amt - vat }];
      if (vat) lines.push({ a: VO, dr: 0, cr: vat, vat: 'out', net: amt - vat });
      if (t.status === 'unpaid') add(Object.assign(base, { date: t.date, memo: (t.category || 'Income'), lines: [{ a: AR, dr: amt, cr: 0 }].concat(lines) }));
      else add(Object.assign(base, { date: t.date, memo: (t.category || 'Income') + (isSale ? ' (cash sale)' : ''), lines: [{ a: cash(t.accountId, t.companyId), dr: amt, cr: 0 }].concat(lines) }));
      return;
    }
    if (t.type === 'expense') {
      const da = t.invBatch ? INV : catAcc('exp', t.category);
      const dl = [{ a: da, dr: amt - vat, cr: 0 }]; if (vat) dl.push({ a: VI, dr: vat, cr: 0, vat: 'in', net: amt - vat });
      const memo = (t.category || 'Expense') + (t.invBatch ? ' (stock purchase)' : '');
      if (t.status === 'unpaid') add(Object.assign(base, { date: t.date, memo: memo + ' – bill', lines: dl.concat([{ a: AP, dr: 0, cr: amt }]) }));
      else if (t.billDate && t.billDate !== t.date) {
        add(Object.assign({}, base, { date: t.billDate, memo: memo + ' – bill', lines: dl.concat([{ a: AP, dr: 0, cr: amt }]) }));
        add(Object.assign({}, base, { date: t.date, src: 'billpay', memo: 'Bill paid', lines: [{ a: AP, dr: amt, cr: 0 }, { a: cash(t.accountId, t.companyId), dr: 0, cr: amt }] }));
      } else add(Object.assign(base, { date: t.date, memo, lines: dl.concat([{ a: cash(t.accountId, t.companyId), dr: 0, cr: amt }]) }));
    }
  });
  /* vendor bills & payments (stage 2) */
  (A().bills || []).forEach(b => {
    if (!inS(b.companyId) || b.void) return;
    const tot = num(b.amount), vat = num(b.vat), sup = supName(b.supplierId);
    const dl = (b.lines && b.lines.length ? b.lines : [{ acc: b.accountId, amount: tot - vat }]).map(l => ({ a: l.acc || catAcc('exp', 'Other'), dr: num(l.amount), cr: 0, memo: l.desc || '' }));
    if (vat) dl.push({ a: VI, dr: vat, cr: 0, vat: 'in', net: tot - vat });
    add({ date: b.date, companyId: b.companyId, src: 'bill', srcId: b.id, ref: b.no || '', memo: 'Vendor bill', party: sup, supplierId: b.supplierId, lines: dl.concat([{ a: AP, dr: 0, cr: tot }]) });
    (b.payments || []).forEach(p => add({ date: p.date, companyId: b.companyId, src: 'billpay2', srcId: b.id, sub: p.id, ref: (b.no || '') + (p.ref ? ' / ' + p.ref : ''), memo: 'Payment to vendor', party: sup, supplierId: b.supplierId,
      lines: [{ a: AP, dr: num(p.amount), cr: 0 }, { a: cash(p.accountId, b.companyId), dr: 0, cr: num(p.amount) }] }));
  });
  /* inventory */
  const items = new Map(((s.inv && s.inv.items) || []).map(i => [i.id, i]));
  ((s.inv && s.inv.moves) || []).forEach(m => {
    const it = items.get(m.itemId); if (!it || !inS(it.companyId)) return;
    const val = num(m.qty) * num(m.cost); if (!val) return;
    const base = { date: m.date, companyId: it.companyId, src: 'stock', srcId: m.id, itemId: it.id, ref: m.ref || '', party: m.party || '' };
    if (m.type === 'in') {
      if (m.txnId) return; // posted through the Finance purchase
      if (/opening/i.test(m.ref || '')) add(Object.assign(base, { memo: 'Opening stock – ' + it.name, lines: [{ a: INV, dr: val, cr: 0 }, { a: OBE, dr: 0, cr: val }] }));
      else add(Object.assign(base, { memo: 'Stock received – ' + it.name, lines: [{ a: INV, dr: val, cr: 0 }, { a: GRNI, dr: 0, cr: val }] }));
    } else if (m.type === 'out') add(Object.assign(base, { memo: 'Material issued – ' + it.name, lines: [{ a: COGS, dr: val, cr: 0 }, { a: INV, dr: 0, cr: val }] }));
    else if (m.type === 'adj') add(Object.assign(base, { memo: 'Stock adjustment – ' + it.name, lines: val > 0 ? [{ a: INV, dr: val, cr: 0 }, { a: ADJ, dr: 0, cr: val }] : [{ a: ADJ, dr: -val, cr: 0 }, { a: INV, dr: 0, cr: -val }] }));
  });
  /* opening balances: customers (QuickBooks), cash & bank accounts, vendors */
  (s.clients || []).forEach(c => {
    const ob = num(c.openingBal); if (!ob) return; const cid = companyForCurrency(c.currency); if (!inS(cid)) return;
    add({ date: c.openingDate || A().obDate || '2000-01-01', companyId: cid, src: 'clientob', srcId: c.id, ref: 'Opening', memo: 'Customer opening balance', party: c.name, clientId: c.id,
      lines: [{ a: AR, dr: ob, cr: 0 }, { a: OBE, dr: 0, cr: ob }] });
  });
  faList().forEach(f => {
    const ob = num(f.opening); if (!ob || !inS(f.companyId)) return;
    add({ date: f.openingDate || A().obDate || '2000-01-01', companyId: f.companyId, src: 'accob', srcId: f.id, ref: 'Opening', memo: 'Opening balance – ' + f.name, party: '',
      lines: [{ a: 'fa:' + f.id, dr: ob, cr: 0 }, { a: OBE, dr: 0, cr: ob }] });
  });
  (A().suppliers || []).forEach(p => {
    const ob = num(p.openingBal); if (!ob || !inS(p.companyId)) return;
    add({ date: p.openingDate || A().obDate || '2000-01-01', companyId: p.companyId, src: 'supob', srcId: p.id, ref: 'Opening', memo: 'Vendor opening balance', party: p.name, supplierId: p.id,
      lines: [{ a: OBE, dr: ob, cr: 0 }, { a: AP, dr: 0, cr: ob }] });
  });
  /* manual journal entries */
  A().journals.forEach(j => {
    if (!inS(j.companyId)) return;
    add({ date: j.date, companyId: j.companyId, src: 'journal', srcId: j.id, ref: j.no, memo: j.memo || 'Journal entry', party: '', lines: (j.lines || []).map(l => ({ a: l.acc, dr: num(l.dr), cr: num(l.cr), memo: l.memo || '' })) });
  });
  return E.sort((a, b) => String(a.date).localeCompare(String(b.date)));
}
const supName = (id) => ((A().suppliers || []).find(p => p.id === id) || {}).name || '';

/* ---------- balances / statements ---------- */
function fyStartOf(d) { const m = A().fyStart || 1, y = +d.slice(0, 4), mm = +d.slice(5, 7); const fy = mm >= m ? y : y - 1; return fy + '-' + String(m).padStart(2, '0') + '-01'; }
function balances(E, from, to) {
  const m = new Map();
  E.forEach(e => { if ((from && e.date < from) || (to && e.date > to)) return; e.lines.forEach(l => { const b = m.get(l.a) || { dr: 0, cr: 0 }; b.dr += l.dr; b.cr += l.cr; m.set(l.a, b); }); });
  return m;
}
function trialBalance(E, asOf) {
  const fy = fyStartOf(asOf), all = balances(E, '', asOf), cur = balances(E, fy, asOf), rows = [];
  let reOpen = 0;
  allAccts().forEach(a => {
    const isPL = a.type === 'income' || a.type === 'expense';
    const b = isPL ? (cur.get(a.id) || { dr: 0, cr: 0 }) : (all.get(a.id) || { dr: 0, cr: 0 });
    if (isPL) { const tot = all.get(a.id) || { dr: 0, cr: 0 }; reOpen += (tot.cr - tot.dr) - (b.cr - b.dr); }
    const net = r2(b.dr - b.cr); if (Math.abs(net) < 0.005 && a.sys !== 'RE') return;
    rows.push({ a, dr: net > 0 ? net : 0, cr: net < 0 ? -net : 0 });
  });
  const re = rows.find(r => r.a.sys === 'RE'); const reAcc = A().coa.find(a => a.sys === 'RE');
  if (re) { const net = r2(re.cr - re.dr + reOpen); re.dr = net < 0 ? -net : 0; re.cr = net > 0 ? net : 0; }
  else if (Math.abs(reOpen) >= 0.005) rows.push({ a: reAcc, dr: reOpen < 0 ? -reOpen : 0, cr: reOpen > 0 ? reOpen : 0 });
  const out = rows.filter(r => r.dr || r.cr).sort((x, y) => String(x.a.code).localeCompare(String(y.a.code), undefined, { numeric: true }));
  return { rows: out, dr: r2(out.reduce((s, r) => s + r.dr, 0)), cr: r2(out.reduce((s, r) => s + r.cr, 0)), fy };
}
function profitLoss(E, from, to) {
  const b = balances(E, from, to), sec = (filter) => allAccts().filter(filter).map(a => { const x = b.get(a.id) || { dr: 0, cr: 0 }; return { a, v: r2(natural(a, x.dr, x.cr)) }; }).filter(r => Math.abs(r.v) >= 0.005);
  const income = sec(a => a.type === 'income' && a.group !== 'Other income'), other = sec(a => a.group === 'Other income'),
    cos = sec(a => a.group === 'Cost of sales'), exp = sec(a => a.type === 'expense' && a.group !== 'Cost of sales');
  const T = (L) => r2(L.reduce((s, r) => s + r.v, 0)), ti = T(income), tc = T(cos), gp = r2(ti - tc), te = T(exp), to2 = T(other);
  return { income, cos, exp, other, ti, tc, gp, te, to: to2, net: r2(gp + to2 - te) };
}
function balanceSheet(E, asOf) {
  const fy = fyStartOf(asOf), all = balances(E, '', asOf);
  const line = (a) => { const x = all.get(a.id) || { dr: 0, cr: 0 }; return { a, v: r2(natural(a, x.dr, x.cr)) }; };
  const grp = (g) => allAccts().filter(a => a.group === g).map(line).filter(r => Math.abs(r.v) >= 0.005);
  const curPL = profitLoss(E, fy, asOf).net, allPL = profitLoss(E, '', asOf).net, prior = r2(allPL - curPL);
  const S1 = { 'Cash & bank': grp('Cash & bank'), 'Current assets': grp('Current assets'), 'Fixed assets': grp('Fixed assets') };
  const S2 = { 'Current liabilities': grp('Current liabilities'), 'Long-term liabilities': grp('Long-term liabilities') };
  const eq = grp('Equity'); const reRow = eq.find(r => r.a.sys === 'RE');
  if (reRow) reRow.v = r2(reRow.v + prior); else if (Math.abs(prior) >= 0.005) eq.push({ a: A().coa.find(a => a.sys === 'RE'), v: prior });
  eq.push({ a: { code: '', name: 'Profit / (loss) for the current year' }, v: curPL, calc: true });
  const T = (o) => r2(Object.values(o).flat().reduce((s, r) => s + r.v, 0));
  const ta = T(S1), tl = T(S2), te = r2(eq.reduce((s, r) => s + r.v, 0));
  return { assets: S1, liab: S2, eq, ta, tl, te, diff: r2(ta - tl - te), fy };
}

/* ---------- state & scope ---------- */
let st = { tab: 'dash', scope: '', period: 'year', from: '', to: '', asOf: '', acc: '', q: '', src: '' };
function scopes() {
  const byCur = {}; S().companies.forEach(c => { const k = curOfCo(c.id); (byCur[k] = byCur[k] || []).push(c.id); });
  return S().companies.map(c => ({ v: c.id, label: c.name, ids: [c.id], cur: curOfCo(c.id) }))
    .concat(Object.entries(byCur).filter(([, ids]) => ids.length > 1).map(([cur, ids]) => ({ v: 'cur:' + cur, label: `All ${cur} companies combined (${ids.length})`, ids, cur })));
}
const scopeObj = () => { const L = scopes(); if (!st.scope) { const al = L.find(x => x.v === 'alarfa'); st.scope = (al || L[0]).v; } return L.find(x => x.v === st.scope) || L[0]; };
function periodRange() {
  const d = new Date(), y = d.getFullYear(), m = d.getMonth();
  const fy = fyStartOf(today()), fyD = new Date(fy + 'T00:00:00');
  switch (st.period) {
    case 'month': return [isoD(new Date(y, m, 1)), isoD(new Date(y, m + 1, 0))];
    case 'lastmonth': return [isoD(new Date(y, m - 1, 1)), isoD(new Date(y, m, 0))];
    case 'quarter': { const q = Math.floor(m / 3) * 3; return [isoD(new Date(y, q, 1)), isoD(new Date(y, q + 3, 0))]; }
    case 'year': return [fy, isoD(new Date(fyD.getFullYear() + 1, fyD.getMonth(), 0))];
    case 'lastyear': return [isoD(new Date(fyD.getFullYear() - 1, fyD.getMonth(), 1)), isoD(new Date(fyD.getFullYear(), fyD.getMonth(), 0))];
    case 'custom': return [st.from || '2000-01-01', st.to || today()];
    default: return ['2000-01-01', '2999-12-31'];
  }
}
const PERIODS = [['month', 'This month'], ['lastmonth', 'Last month'], ['quarter', 'This quarter'], ['year', 'This financial year'], ['lastyear', 'Last financial year'], ['all', 'All dates'], ['custom', 'Custom…']];
const plabel = () => { const [a, b] = periodRange(); return st.period === 'all' ? 'All dates' : fdate(a) + ' – ' + fdate(b); };
const asOf = () => st.asOf || today();

/* ---------- styles ---------- */
const css = document.createElement('style');
css.textContent = `
.ac-tabs{display:flex;gap:4px;border-bottom:1px solid var(--line);margin:-4px 0 16px;overflow-x:auto}
.ac-tabs a{padding:10px 14px;cursor:pointer;border-bottom:3px solid transparent;white-space:nowrap;font-weight:600;color:var(--mut)}
.ac-tabs a.on{color:var(--g);border-bottom-color:var(--g)}
.ac-bar{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:14px}.ac-bar .i{width:auto}
.ac-kpi{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:14px}
.ac-kpi .stat b{font-size:19px}.ac-kpi .stat small{display:block;color:var(--mut);font-size:11.5px;margin-top:3px}
.ac-n{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}
.ac-st{width:100%;border-collapse:collapse;background:#fff;border:1px solid var(--line);border-radius:10px;overflow:hidden}
.ac-st td,.ac-st th{padding:7px 12px;border-bottom:1px solid #eef2ef;font-size:13px}
.ac-st th{background:#f4f7f5;text-align:left;font-size:11.5px;text-transform:uppercase;letter-spacing:.4px;color:#5a6b60}
.ac-st tr.h td{background:#f8faf9;font-weight:700;color:var(--g);padding-top:11px}
.ac-st tr.t td{font-weight:700;border-top:1px solid #cfd8d2}
.ac-st tr.gt td{font-weight:800;font-size:14px;background:#eef6f0;border-top:2px solid var(--g)}
.ac-st td.ind{padding-left:28px}.ac-st tr.lk{cursor:pointer}.ac-st tr.lk:hover td{background:#f6fbf7}
.ac-ok{display:inline-flex;align-items:center;gap:6px;padding:5px 11px;border-radius:20px;font-size:12.5px;font-weight:700}
.ac-ok.y{background:#e6f4ea;color:#1d6b3a}.ac-ok.n{background:#fdecea;color:#c0392b}
.ac-src{display:inline-block;font-size:10.5px;padding:1px 7px;border-radius:9px;background:#eef2ef;color:#555;white-space:nowrap}
.ac-src.invoice,.ac-src.payment{background:#eff0f0;color:#5f666d}.ac-src.journal{background:#fff4dc;color:#8a5a00}.ac-src.stock{background:#eff0f0;color:#7a8086}
.ac-jl td{padding:4px}.ac-jl .i{padding:7px 8px}
.ac-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px;align-items:start}
.ac-help{background:#f6faf7;border:1px dashed #c9dccf;border-radius:10px;padding:12px 14px;font-size:12.8px;color:#4c5d52;line-height:1.55}
@media(max-width:900px){.ac-kpi{grid-template-columns:1fr 1fr}.ac-grid{grid-template-columns:1fr}}
`;
document.head.appendChild(css);

/* ---------- view ---------- */
const TABS = [['dash', '📊 Overview'], ['coa', '📚 Chart of accounts'], ['je', '✍️ Journal entries'], ['gl', '📒 General ledger'], ['tb', '⚖️ Trial balance'], ['bs', '🏦 Balance sheet'], ['pl', '📈 Profit & loss']];
const EXTRA = []; // later stages register more tabs here
const BODY = {};
function vAcc(tab) {
  if (tab) st.tab = tab;
  A(); ensureMap();
  const tabs = TABS.concat(EXTRA);
  $('#main').innerHTML = `<div class="top"><h1>🧮 Accounting</h1><button class="btn" onclick="ACC.exportX()">⬇ Excel</button><button class="btn" onclick="ACC.exportP()">⬇ PDF</button><button class="btn pri" onclick="ACC.je()">✍️ New journal entry</button></div>
  <div class="wrap"><div class="ac-tabs">${tabs.map(([k, l]) => `<a data-t="${k}" class="${st.tab === k ? 'on' : ''}">${l}</a>`).join('')}</div><div id="acBody"></div></div>`;
  $$('.ac-tabs a').forEach(a => a.onclick = () => { st.tab = a.dataset.t; $$('.ac-tabs a').forEach(x => x.classList.toggle('on', x === a)); const n = NAVS.find(x => x[3] === st.tab); if (n) $$('#nav a').forEach(x => x.classList.toggle('on', x.dataset.v === n[0])); body(); });
  body();
}
function body() { (BODY[st.tab] || BODY.dash)(); }
function bar(opts) {
  const sc = scopeObj();
  let h = `<div class="ac-bar"><select class="i" id="acScope">${scopes().map(s => `<option value="${s.v}" ${s.v === sc.v ? 'selected' : ''}>${esc(s.label)}</option>`).join('')}</select>`;
  if (opts.period) h += `<select class="i" id="acPer">${PERIODS.map(([k, l]) => `<option value="${k}" ${st.period === k ? 'selected' : ''}>${l}</option>`).join('')}</select>${st.period === 'custom' ? `<input class="i" type="date" id="acFrom" value="${st.from}"> <span class="muted">to</span> <input class="i" type="date" id="acTo" value="${st.to}">` : `<span class="muted">${plabel()}</span>`}`;
  if (opts.asOf) h += `<label class="muted" style="display:flex;gap:6px;align-items:center">As of <input class="i" type="date" id="acAsOf" value="${asOf()}"></label>`;
  h += (opts.extra || '') + `<span style="flex:1"></span><span class="muted">Amounts in <b>${esc(sc.cur)}</b></span></div>`;
  return h;
}
function wire() {
  const on = (id, f) => { const el = $(id); if (el) el.onchange = () => { f(el.value); body(); }; };
  on('#acScope', v => st.scope = v); on('#acPer', v => st.period = v); on('#acFrom', v => st.from = v); on('#acTo', v => st.to = v); on('#acAsOf', v => st.asOf = v);
  on('#acAcc', v => st.acc = v); on('#acSrc', v => st.src = v);
  const q = $('#acQ'); if (q) q.oninput = () => { st.q = q.value; clearTimeout(q._t); q._t = setTimeout(() => { body(); const n = $('#acQ'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 250); };
}
const SRC = { invoice: 'Invoice', payment: 'Receipt', txn: 'Finance', billpay: 'Bill paid', stock: 'Stock', clientob: 'Opening', accob: 'Opening', supob: 'Opening', journal: 'Journal', credit: 'Credit note', refund: 'Refund', bill: 'Vendor bill', billpay2: 'Vendor payment', close: 'Year-end' };
function openSrc(src, id) {
  if (src === 'invoice' || src === 'payment') return X.go('invedit', id);
  if (src === 'txn' || src === 'billpay') { const t = (S().fin.txns || []).find(x => x.id === id); if (t && window.FIN) FIN.tx(t.type, t.id); return; }
  if (src === 'journal') return je(id);
  if (src === 'stock') return X.go('inventory');
  if (src === 'clientob' && window.CL) return CL.edit(id);
  if (src === 'accob' && window.FIN) return FIN.acc(id);
  if (window.ACC && ACC._open && ACC._open[src]) return ACC._open[src](id);
}

/* ----- overview ----- */
BODY.dash = function () {
  const sc = scopeObj(), E = postings(sc.ids), d = asOf(), tb = trialBalance(E, d), bs = balanceSheet(E, d);
  const bal = balances(E, '', d), nat = (id) => { const a = accById(id), b = bal.get(id) || { dr: 0, cr: 0 }; return a ? natural(a, b.dr, b.cr) : 0; };
  const cashT = faList().filter(f => sc.ids.includes(f.companyId)).reduce((s, f) => s + nat('fa:' + f.id), 0);
  const ar = nat(sysAcc('AR')), ap = nat(sysAcc('AP')), vat = nat(sysAcc('VATOUT')) - nat(sysAcc('VATIN'));
  const pl = profitLoss(E, fyStartOf(d), d), ok = Math.abs(tb.dr - tb.cr) < 0.01 && Math.abs(bs.diff) < 0.01;
  const cnt = {}; E.forEach(e => cnt[e.src] = (cnt[e.src] || 0) + 1);
  const recent = E.slice(-12).reverse();
  $('#acBody').innerHTML = bar({ asOf: 1 }) + `
  <div class="ac-kpi">
    <div class="stat"><span>Cash & bank</span><b>${esc(sc.cur)} ${fm(cashT)}</b><small>${faList().filter(f => sc.ids.includes(f.companyId)).length} accounts</small></div>
    <div class="stat"><span>Receivables (customers owe)</span><b>${esc(sc.cur)} ${fm(ar)}</b><small>incl. opening balances</small></div>
    <div class="stat"><span>Payables (you owe)</span><b>${esc(sc.cur)} ${fm(ap)}</b><small>unpaid bills</small></div>
    <div class="stat"><span>VAT payable (net)</span><b>${esc(sc.cur)} ${fm(vat)}</b><small>output − input VAT</small></div>
    <div class="stat"><span>Income this financial year</span><b>${esc(sc.cur)} ${fm(pl.ti + pl.to)}</b><small>accrual basis, from ${fdate(fyStartOf(d))}</small></div>
    <div class="stat"><span>Costs & expenses</span><b>${esc(sc.cur)} ${fm(pl.tc + pl.te)}</b><small>incl. material used</small></div>
    <div class="stat"><span>Net profit / (loss)</span><b class="${pl.net < 0 ? 'fn-neg' : 'fn-pos'}">${esc(sc.cur)} ${fm(pl.net)}</b><small>this financial year</small></div>
    <div class="stat"><span>Books check</span><b style="font-size:15px"><span class="ac-ok ${ok ? 'y' : 'n'}">${ok ? '✓ Balanced' : '⚠ Out of balance'}</span></b><small>Debits ${fm(tb.dr)} = Credits ${fm(tb.cr)}</small></div>
  </div>
  <div class="ac-grid">
    <div class="card" style="padding:0"><div style="padding:12px 14px;font-weight:700">Latest ledger postings</div>
      <table class="ac-st" style="border:0;border-radius:0"><thead><tr><th>Date</th><th>Source</th><th>Details</th><th class="ac-n">Amount</th></tr></thead><tbody>
      ${recent.map(e => `<tr class="lk" onclick="ACC.src('${e.src}','${e.srcId}')"><td>${fdate(e.date)}</td><td><span class="ac-src ${e.src}">${SRC[e.src] || e.src}</span></td><td>${esc(e.memo)}${e.ref ? ' · ' + esc(e.ref) : ''}${e.party ? '<br><small class="muted">' + esc(e.party) + '</small>' : ''}</td><td class="ac-n">${fm(e.lines.reduce((s, l) => s + l.dr, 0))}</td></tr>`).join('') || '<tr><td colspan="4" class="muted">Nothing posted yet.</td></tr>'}
      </tbody></table></div>
    <div><div class="ac-help"><b>How the books are kept</b><br>Everything you already record is posted to the ledger automatically, double-entry:<br>
      • Issued invoices → Debtors / Sales / Output VAT (${cnt.invoice || 0})<br>• Payments received → Bank or cash / Debtors (${cnt.payment || 0})<br>
      • Finance income, expenses & transfers (${(cnt.txn || 0) + (cnt.billpay || 0)}) — unpaid bills go to Creditors<br>• Stock purchases, issues to jobs & adjustments (${cnt.stock || 0})<br>
      • Opening balances from QuickBooks customers & bank accounts (${(cnt.clientob || 0) + (cnt.accob || 0) + (cnt.supob || 0)})<br>• Your own journal entries (${cnt.journal || 0})<br><br>
      Draft and cancelled invoices are not posted. Change which account a finance category goes to under <a href="#" onclick="ACC.go('coa');return false" style="color:var(--g)">Chart of accounts</a>.</div>
      <div class="card" style="margin-top:12px"><b>Quick reports</b><div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:10px">
        <button class="btn" onclick="ACC.go('tb')">⚖️ Trial balance</button><button class="btn" onclick="ACC.go('bs')">🏦 Balance sheet</button><button class="btn" onclick="ACC.go('pl')">📈 Profit & loss</button><button class="btn" onclick="ACC.go('gl')">📒 General ledger</button></div></div></div>
  </div>`;
  wire();
};

/* ----- chart of accounts ----- */
BODY.coa = function () {
  const sc = scopeObj(), E = postings(sc.ids), bal = balances(E, '', asOf()), q = (st.q || '').toLowerCase();
  const rows = allAccts().filter(a => !q || (a.code + ' ' + a.name + ' ' + a.group).toLowerCase().includes(q)).filter(a => !a.fin || sc.ids.includes(a.companyId));
  const mapRows = (k) => Object.entries(A().catMap[k]).sort().map(([cat, id]) => `<tr><td>${esc(cat)}</td><td><select class="i" data-k="${k}" data-cat="${esc(cat)}" style="padding:6px 8px">${allAccts().filter(a => !a.fin && (k === 'exp' ? ['expense', 'asset', 'equity', 'liability'] : ['income', 'equity', 'liability']).includes(a.type)).map(a => `<option value="${a.id}" ${a.id === id ? 'selected' : ''}>${esc(accLabel(a))}</option>`).join('')}</select></td></tr>`).join('');
  $('#acBody').innerHTML = bar({ asOf: 1, extra: `<input class="i" id="acQ" placeholder="🔍 Search accounts" value="${esc(st.q || '')}" style="min-width:200px"><button class="btn pri" onclick="ACC.account()">➕ New account</button>` }) + `
  <div class="ac-grid" style="grid-template-columns:1.5fr 1fr">
  <table class="ac-st"><thead><tr><th style="width:70px">Code</th><th>Account</th><th>Type</th><th class="ac-n">Balance</th><th></th></tr></thead><tbody>
  ${GROUPS.map(([g]) => { const L = rows.filter(a => a.group === g); if (!L.length) return ''; return `<tr class="h"><td colspan="5">${esc(g)}</td></tr>` + L.map(a => { const b = bal.get(a.id) || { dr: 0, cr: 0 }; return `<tr class="lk" style="${a.inactive ? 'opacity:.5' : ''}"><td onclick="ACC.gl('${a.id}')">${esc(a.code)}</td><td onclick="ACC.gl('${a.id}')">${esc(a.name)}${a.sys ? ' <span class="ac-src">system</span>' : ''}${a.fin ? ' <span class="ac-src">Finance account</span>' : ''}${a.inactive ? ' <span class="ac-src">inactive</span>' : ''}</td><td>${TYPES[a.type]}</td><td class="ac-n" onclick="ACC.gl('${a.id}')">${fz(natural(a, b.dr, b.cr))}</td><td>${a.fin ? '' : `<button class="btn sm" onclick="ACC.account('${a.id}')">✏️</button>`}</td></tr>`; }).join(''); }).join('')}
  </tbody></table>
  <div><div class="card"><b>Finance categories → accounts</b><p class="muted" style="font-size:12.5px;margin:4px 0 10px">Every income and expense you record in Finance is posted to the account chosen here.</p>
    <div style="font-weight:700;font-size:12px;color:var(--mut);margin:8px 0 4px">EXPENSE CATEGORIES</div><table class="ac-jl" style="width:100%">${mapRows('exp')}</table>
    <div style="font-weight:700;font-size:12px;color:var(--mut);margin:12px 0 4px">INCOME CATEGORIES</div><table class="ac-jl" style="width:100%">${mapRows('inc')}</table></div>
    <div class="card" style="margin-top:12px"><b>Settings</b>
      <label class="f" style="margin-top:8px">Financial year starts in<select class="i" id="acFy">${Array.from({ length: 12 }, (_, i) => `<option value="${i + 1}" ${+A().fyStart === i + 1 ? 'selected' : ''}>${new Date(2000, i, 1).toLocaleString('en', { month: 'long' })}</option>`).join('')}</select></label>
      <label class="f">Default date for opening balances (when none is given)<input class="i" type="date" id="acObD" value="${A().obDate || ''}"></label>
      <div style="font-weight:700;font-size:12px;color:var(--mut);margin:10px 0 4px">CUSTOMER OPENING BALANCES GO TO</div>
      ${[...new Set((S().clients || []).filter(c => num(c.openingBal)).map(c => curKey(c.currency) || curKey(S().settings.currency)))].map(k => `<label class="f">${esc(k)} customers<select class="i" data-obcur="${esc(k)}">${S().companies.map(c => `<option value="${c.id}" ${companyForCurrency(k) === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>`).join('') || '<p class="muted" style="font-size:12.5px">No customers with opening balances yet.</p>'}
    </div></div></div>`;
  wire();
  $$('#acBody select[data-cat]').forEach(s => s.onchange = () => { A().catMap[s.dataset.k][s.dataset.cat] = s.value; X.save(true); toast('Category mapping saved'); });
  $('#acFy').onchange = () => { A().fyStart = +$('#acFy').value; X.save(true); toast('Financial year updated'); };
  $('#acObD').onchange = () => { A().obDate = $('#acObD').value; X.save(true); toast('Saved'); };
  $$('#acBody select[data-obcur]').forEach(s => s.onchange = () => { A().obCompany[s.dataset.obcur] = s.value; X.save(true); toast('Saved'); body(); });
};
function account(id) {
  const old = id ? A().coa.find(a => a.id === id) : null, a = old ? clone(old) : { code: '', name: '', group: 'Expenses', desc: '' };
  openModal(`<h2>${old ? 'Edit account' : 'New account'}</h2><p class="s">${old && old.sys ? 'This is a system account used for automatic postings — you can rename it but not delete it.' : 'Accounts are shared by all companies; balances are always shown per company.'}</p>
  <div class="grid g2"><label class="f">Code<input class="i" id="aCode" value="${esc(a.code)}" placeholder="e.g. 6420"></label><label class="f">Account group<select class="i" id="aGrp">${GROUPS.filter(g => g[0] !== 'Cash & bank').map(([g, t]) => `<option ${a.group === g ? 'selected' : ''}>${g}</option>`).join('')}</select></label></div>
  <label class="f">Account name<input class="i" id="aName" value="${esc(a.name)}"></label><label class="f">Description<input class="i" id="aDesc" value="${esc(a.desc || '')}"></label>
  ${old ? `<label style="display:flex;gap:8px;align-items:center;margin-top:6px"><input type="checkbox" id="aIn" ${a.inactive ? 'checked' : ''} ${a.sys ? 'disabled' : ''}> Inactive (hidden from new entries)</label>` : ''}
  <p class="muted" style="font-size:12px">Bank, cash and wallet accounts are created in Finance → Accounts and appear here automatically.</p>
  <div style="display:flex;gap:10px;justify-content:space-between;margin-top:16px"><div>${old && !old.sys ? '<button class="btn" style="color:#c0392b" id="aDel">🗑 Delete</button>' : ''}</div><div style="display:flex;gap:10px"><button class="btn ghost" onclick="QP.closeModal()">Cancel</button><button class="btn pri" id="aOk">Save</button></div></div>`);
  $('#aOk').onclick = () => {
    const code = $('#aCode').value.trim(), name = $('#aName').value.trim(); if (!code || !name) return toast('Code and name are required');
    if (allAccts().some(x => x.code === code && x.id !== (old && old.id))) return toast('Another account already uses code ' + code);
    const grp = $('#aGrp').value, upd = { code, name, group: grp, type: grpType(grp), desc: $('#aDesc').value.trim(), inactive: $('#aIn') ? $('#aIn').checked : false };
    if (old) { if (old.sys) { delete upd.group; delete upd.type; } Object.assign(old, upd); } else A().coa.push(Object.assign({ id: uid(), sys: '' }, upd));
    X.save(true); closeModal(); toast('Account saved'); body();
  };
  if ($('#aDel')) $('#aDel').onclick = () => {
    const used = postings(null).some(e => e.lines.some(l => l.a === old.id)) || Object.values(A().catMap.exp).concat(Object.values(A().catMap.inc)).includes(old.id);
    if (used) return toast('This account has postings or a category mapped to it — mark it inactive instead');
    if (!confirm('Delete account ' + old.code + ' ' + old.name + '?')) return;
    A().coa = A().coa.filter(x => x.id !== old.id); X.save(true); closeModal(); body();
  };
}

/* ----- manual journal entries ----- */
BODY.je = function () {
  const sc = scopeObj(), [f, t] = periodRange(), q = (st.q || '').toLowerCase();
  const showAll = st.src === 'all';
  let L;
  if (showAll) L = postings(sc.ids).filter(e => e.date >= f && e.date <= t);
  else L = A().journals.filter(j => sc.ids.includes(j.companyId) && j.date >= f && j.date <= t).map(j => ({ date: j.date, src: 'journal', srcId: j.id, ref: j.no, memo: j.memo || '', party: '', companyId: j.companyId, lines: (j.lines || []).map(l => ({ a: l.acc, dr: num(l.dr), cr: num(l.cr), memo: l.memo })) }));
  if (q) L = L.filter(e => (e.ref + ' ' + e.memo + ' ' + e.party + ' ' + e.lines.map(l => accLabel(accById(l.a))).join(' ')).toLowerCase().includes(q));
  L = L.sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 400);
  $('#acBody').innerHTML = bar({ period: 1, extra: `<select class="i" id="acSrc"><option value="">Manual journal entries</option><option value="all" ${showAll ? 'selected' : ''}>All postings (day book)</option></select><input class="i" id="acQ" placeholder="🔍 Search" value="${esc(st.q || '')}">` }) +
  (L.length ? `<table class="ac-st"><thead><tr><th style="width:95px">Date</th><th style="width:110px">Source / No.</th><th>Account</th><th class="ac-n">Debit</th><th class="ac-n">Credit</th></tr></thead><tbody>
    ${L.map(e => `<tr class="h lk" onclick="ACC.src('${e.src}','${e.srcId}')"><td style="color:#333">${fdate(e.date)}</td><td><span class="ac-src ${e.src}">${SRC[e.src] || e.src}</span> ${esc(e.ref || '')}</td><td colspan="3" style="color:#333;font-weight:600">${esc(e.memo)}${e.party ? ' — ' + esc(e.party) : ''}${sc.ids.length > 1 ? ' <span class="muted" style="font-weight:400">· ' + esc(co(e.companyId).name) + '</span>' : ''}</td></tr>` +
      e.lines.map(l => `<tr><td></td><td></td><td class="${l.cr ? 'ind' : ''}">${esc(accLabel(accById(l.a)))}${l.memo ? ' <small class="muted">' + esc(l.memo) + '</small>' : ''}</td><td class="ac-n">${fz(l.dr)}</td><td class="ac-n">${fz(l.cr)}</td></tr>`).join('')).join('')}
  </tbody></table>${L.length >= 400 ? '<p class="muted">Showing the latest 400 entries — narrow the period to see more.</p>' : ''}` :
  `<div class="card empty">${showAll ? 'No postings in this period.' : 'No manual journal entries in this period.<br><br>Use journal entries for things that are not recorded elsewhere — depreciation, accruals, owner drawings, corrections, opening balances of loans or fixed assets.'}<br><br><button class="btn pri" onclick="ACC.je()">✍️ New journal entry</button></div>`);
  wire();
};
function nextJe() { const a = A(); a.counters.je = (a.counters.je || 0) + 1; return 'JE-' + String(a.counters.je).padStart(4, '0'); }
function je(id) {
  const old = id ? A().journals.find(j => j.id === id) : null, sc = scopeObj();
  const j = old ? clone(old) : { date: today(), companyId: sc.ids[0], memo: '', lines: [{ acc: '', dr: '', cr: '', memo: '' }, { acc: '', dr: '', cr: '', memo: '' }] };
  if (old && isLocked(old.companyId, old.date)) toast('This entry is in a locked period — it can be viewed but not changed');
  const opts = (cid, sel) => '<option value="">— choose account —</option>' + GROUPS.map(([g]) => { const L = allAccts().filter(a => a.group === g && (!a.fin || a.companyId === cid) && (!a.inactive || a.id === sel)); return L.length ? `<optgroup label="${esc(g)}">${L.map(a => `<option value="${a.id}" ${a.id === sel ? 'selected' : ''}>${esc(accLabel(a))}</option>`).join('')}</optgroup>` : ''; }).join('');
  const lineRow = (l, cid) => `<tr><td style="width:40%"><select class="i jA">${opts(cid, l.acc)}</select></td><td><input class="i jM" placeholder="Line memo" value="${esc(l.memo || '')}"></td><td style="width:15%"><input class="i jD" type="number" step="0.01" placeholder="Debit" value="${l.dr || ''}" style="text-align:right"></td><td style="width:15%"><input class="i jC" type="number" step="0.01" placeholder="Credit" value="${l.cr || ''}" style="text-align:right"></td><td style="width:34px"><button class="btn sm ghost jX" title="Remove line">✕</button></td></tr>`;
  openModal(`<h2>${old ? 'Journal entry ' + esc(old.no) : 'New journal entry'}</h2><p class="s">Debits must equal credits. Use this for depreciation, accruals, drawings, loans, fixed assets and corrections.</p>
  <div class="grid g3"><label class="f">Company<select class="i" id="jCo">${S().companies.map(c => `<option value="${c.id}" ${c.id === j.companyId ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label><label class="f">Date<input class="i" type="date" id="jDate" value="${j.date}"></label><label class="f">Reference<input class="i" id="jRef" value="${esc(old ? old.no : '(auto)')}" disabled></label></div>
  <label class="f">Description<input class="i" id="jMemo" value="${esc(j.memo || '')}" placeholder="e.g. Depreciation for December"></label>
  <table class="ac-jl" style="width:100%;margin-top:8px"><thead><tr><th style="text-align:left">Account</th><th style="text-align:left">Memo</th><th>Debit</th><th>Credit</th><th></th></tr></thead><tbody id="jLines">${j.lines.map(l => lineRow(l, j.companyId)).join('')}</tbody>
  <tfoot><tr><td><button class="btn sm" id="jAdd">➕ Add line</button></td><td style="text-align:right;font-weight:700">Totals</td><td class="ac-n" id="jTD" style="font-weight:700;padding-right:10px"></td><td class="ac-n" id="jTC" style="font-weight:700;padding-right:10px"></td><td></td></tr></tfoot></table>
  <div id="jDiff" style="text-align:right;font-size:12.5px;margin-top:4px"></div>
  <div style="display:flex;gap:10px;justify-content:space-between;margin-top:16px"><div>${old ? '<button class="btn" style="color:#c0392b" id="jDel">🗑 Delete</button> <button class="btn" id="jRev">↩ Reverse</button>' : ''}</div><div style="display:flex;gap:10px"><button class="btn ghost" onclick="QP.closeModal()">Cancel</button><button class="btn pri" id="jOk">Save entry</button></div></div>`);
  const md = $('.modal') || document;
  const tot = () => { let d = 0, c = 0; $$('#jLines tr').forEach(tr => { d += num(tr.querySelector('.jD').value); c += num(tr.querySelector('.jC').value); }); $('#jTD').textContent = fm(d); $('#jTC').textContent = fm(c); const df = r2(d - c); $('#jDiff').innerHTML = df ? `<span style="color:#c0392b">Out of balance by ${fm(Math.abs(df))}</span>` : (d ? '<span style="color:#1d6b3a">✓ Balanced</span>' : ''); return { d, c, df }; };
  const bind = () => { $$('#jLines tr').forEach(tr => { tr.querySelector('.jX').onclick = () => { if ($$('#jLines tr').length > 2) { tr.remove(); tot(); } }; ['.jD', '.jC'].forEach((k, i) => { const el = tr.querySelector(k); el.oninput = () => { if (num(el.value)) tr.querySelector(i ? '.jD' : '.jC').value = ''; tot(); }; }); }); };
  $('#jAdd').onclick = () => { $('#jLines').insertAdjacentHTML('beforeend', lineRow({}, $('#jCo').value)); bind(); };
  $('#jCo').onchange = () => { const cid = $('#jCo').value; $$('#jLines .jA').forEach(s => { const v = s.value; s.innerHTML = opts(cid, v); }); };
  bind(); tot();
  $('#jOk').onclick = () => {
    const lines = $$('#jLines tr').map(tr => ({ acc: tr.querySelector('.jA').value, memo: tr.querySelector('.jM').value.trim(), dr: r2(tr.querySelector('.jD').value), cr: r2(tr.querySelector('.jC').value) })).filter(l => l.acc || l.dr || l.cr);
    const { d, df } = tot(); const cid = $('#jCo').value, date = $('#jDate').value;
    if (!date) return toast('Choose a date');
    if (lines.some(l => !l.acc)) return toast('Choose an account on every line that has an amount');
    if (lines.length < 2 || !d) return toast('Enter at least two lines with amounts');
    if (df) return toast('Debits and credits must be equal');
    if (isLocked(cid, date) || (old && isLocked(old.companyId, old.date))) return toast('That date is in a locked period (closed books)');
    if (old) Object.assign(old, { companyId: cid, date, memo: $('#jMemo').value.trim(), lines, updatedAt: Date.now() });
    else A().journals.push({ id: uid(), no: nextJe(), companyId: cid, date, memo: $('#jMemo').value.trim(), lines, createdAt: Date.now() });
    X.save(true); closeModal(); toast('Journal entry saved'); if ($('#acBody')) body();
  };
  if (old) {
    $('#jDel').onclick = () => { if (isLocked(old.companyId, old.date)) return toast('Locked period'); if (!confirm('Delete journal entry ' + old.no + '?')) return; A().journals = A().journals.filter(x => x.id !== old.id); X.save(true); closeModal(); toast('Deleted'); if ($('#acBody')) body(); };
    $('#jRev').onclick = () => { const r = { id: uid(), no: nextJe(), companyId: old.companyId, date: today(), memo: 'Reversal of ' + old.no + (old.memo ? ' – ' + old.memo : ''), lines: old.lines.map(l => ({ acc: l.acc, memo: l.memo, dr: l.cr, cr: l.dr })), createdAt: Date.now() }; if (isLocked(r.companyId, r.date)) return toast('Today is in a locked period'); A().journals.push(r); X.save(true); closeModal(); toast('Reversing entry ' + r.no + ' created'); if ($('#acBody')) body(); };
  }
}
function isLocked(cid, date) { const L = A().locks || {}; const d = L[cid] || L['*']; return !!(d && date && date <= d); }

/* ----- general ledger ----- */
BODY.gl = function () {
  const sc = scopeObj(), E = postings(sc.ids), [f, t] = periodRange(), accs = allAccts().filter(a => !a.fin || sc.ids.includes(a.companyId));
  if (!st.acc || !accs.some(a => a.id === st.acc)) st.acc = (accs.find(a => a.fin) || accs[0] || {}).id;
  const a = accById(st.acc);
  const pre = balances(E, '', isoD(new Date(new Date(f + 'T00:00:00').getTime() - 864e5))).get(st.acc) || { dr: 0, cr: 0 };
  const isPL = a && (a.type === 'income' || a.type === 'expense');
  let run = a ? natural(a, pre.dr, pre.cr) : 0;
  if (isPL) { const pb = balances(E, fyStartOf(f), isoD(new Date(new Date(f + 'T00:00:00').getTime() - 864e5))).get(st.acc) || { dr: 0, cr: 0 }; run = natural(a, pb.dr, pb.cr); }
  const open = run, rows = [];
  E.forEach(e => { if (e.date < f || e.date > t) return; e.lines.forEach(l => { if (l.a !== st.acc) return; run += natural(a, l.dr, l.cr); rows.push({ e, l, run: r2(run) }); }); });
  const q = (st.q || '').toLowerCase(), shown = q ? rows.filter(r => (r.e.memo + ' ' + r.e.ref + ' ' + r.e.party + ' ' + (r.l.memo || '')).toLowerCase().includes(q)) : rows;
  const td = r2(rows.reduce((s, r) => s + r.l.dr, 0)), tc = r2(rows.reduce((s, r) => s + r.l.cr, 0));
  last = { title: 'General ledger – ' + accLabel(a), sc, sub: plabel(), cols: ['Date', 'Source', 'Ref', 'Details', 'Debit', 'Credit', 'Balance'],
    rows: [{ k: 'h', c: ['', '', '', 'Opening balance', '', '', r2(open)] }].concat(shown.map(r => ({ c: [fdate(r.e.date), SRC[r.e.src] || r.e.src, r.e.ref || '', r.e.memo + (r.e.party ? ' – ' + r.e.party : '') + (r.l.memo ? ' (' + r.l.memo + ')' : ''), r.l.dr || '', r.l.cr || '', r.run] }))).concat([{ k: 't', c: ['', '', '', 'Totals / closing balance', td, tc, r2(run)] }]) };
  $('#acBody').innerHTML = bar({ period: 1, extra: `<select class="i" id="acAcc" style="max-width:320px">${GROUPS.map(([g]) => { const L = accs.filter(x => x.group === g); return L.length ? `<optgroup label="${esc(g)}">${L.map(x => `<option value="${x.id}" ${x.id === st.acc ? 'selected' : ''}>${esc(accLabel(x))}</option>`).join('')}</optgroup>` : ''; }).join('')}</select><input class="i" id="acQ" placeholder="🔍 Search" value="${esc(st.q || '')}">` }) + `
  <table class="ac-st"><thead><tr><th style="width:95px">Date</th><th style="width:110px">Source</th><th>Details</th><th class="ac-n">Debit</th><th class="ac-n">Credit</th><th class="ac-n">Balance</th></tr></thead><tbody>
  <tr class="h"><td></td><td></td><td>Opening balance${isPL ? ' (from start of financial year)' : ''}</td><td></td><td></td><td class="ac-n">${fm(open)}</td></tr>
  ${shown.map(r => `<tr class="lk" onclick="ACC.src('${r.e.src}','${r.e.srcId}')"><td>${fdate(r.e.date)}</td><td><span class="ac-src ${r.e.src}">${SRC[r.e.src] || r.e.src}</span></td><td>${esc(r.e.memo)}${r.e.ref ? ' · ' + esc(r.e.ref) : ''}${r.e.party ? ' <span class="muted">— ' + esc(r.e.party) + '</span>' : ''}${r.l.memo ? ' <small class="muted">(' + esc(r.l.memo) + ')</small>' : ''}</td><td class="ac-n">${fz(r.l.dr)}</td><td class="ac-n">${fz(r.l.cr)}</td><td class="ac-n">${fm(r.run)}</td></tr>`).join('') || '<tr><td colspan="6" class="muted">No postings to this account in the period.</td></tr>'}
  <tr class="gt"><td></td><td></td><td>Totals / closing balance</td><td class="ac-n">${fm(td)}</td><td class="ac-n">${fm(tc)}</td><td class="ac-n">${fm(run)}</td></tr></tbody></table>`;
  wire();
};

/* ----- trial balance ----- */
BODY.tb = function () {
  const sc = scopeObj(), E = postings(sc.ids), tb = trialBalance(E, asOf()), ok = Math.abs(tb.dr - tb.cr) < 0.01;
  last = { title: 'Trial balance', sc, sub: 'As of ' + fdate(asOf()), cols: ['Code', 'Account', 'Type', 'Debit', 'Credit'],
    rows: tb.rows.map(r => ({ c: [r.a.code, r.a.name, TYPES[r.a.type], r.dr || '', r.cr || ''] })).concat([{ k: 'gt', c: ['', 'Total', '', tb.dr, tb.cr] }]) };
  $('#acBody').innerHTML = bar({ asOf: 1, extra: `<span class="ac-ok ${ok ? 'y' : 'n'}">${ok ? '✓ Debits equal credits' : '⚠ Difference ' + fm(tb.dr - tb.cr)}</span>` }) + `
  <table class="ac-st"><thead><tr><th style="width:80px">Code</th><th>Account</th><th>Type</th><th class="ac-n">Debit</th><th class="ac-n">Credit</th></tr></thead><tbody>
  ${tb.rows.map(r => `<tr class="lk" onclick="ACC.gl('${r.a.id}')"><td>${esc(r.a.code)}</td><td>${esc(r.a.name)}</td><td>${TYPES[r.a.type]}</td><td class="ac-n">${fz(r.dr)}</td><td class="ac-n">${fz(r.cr)}</td></tr>`).join('') || '<tr><td colspan="5" class="muted">No balances yet.</td></tr>'}
  <tr class="gt"><td></td><td>Total</td><td></td><td class="ac-n">${fm(tb.dr)}</td><td class="ac-n">${fm(tb.cr)}</td></tr></tbody></table>
  <p class="muted" style="font-size:12px;margin-top:8px">Income and expense accounts show the current financial year (from ${fdate(tb.fy)}); earlier years' profit is included in Retained earnings.</p>`;
  wire();
};

/* ----- balance sheet ----- */
BODY.bs = function () {
  const sc = scopeObj(), E = postings(sc.ids), b = balanceSheet(E, asOf()), rows = [];
  const sec = (title, obj, tot, label) => { rows.push({ k: 'h', c: ['', title, ''] }); Object.entries(obj).forEach(([g, L]) => { if (!L.length) return; rows.push({ k: 's', c: ['', g, ''] }); L.forEach(r => rows.push({ c: [r.a.code, r.a.name, r.v], id: r.a.id })); rows.push({ k: 't', c: ['', 'Total ' + g.toLowerCase(), r2(L.reduce((s, r) => s + r.v, 0))] }); }); rows.push({ k: 'gt', c: ['', label, tot] }); };
  sec('ASSETS', b.assets, b.ta, 'TOTAL ASSETS');
  sec('LIABILITIES', b.liab, b.tl, 'TOTAL LIABILITIES');
  rows.push({ k: 'h', c: ['', 'EQUITY', ''] }); b.eq.forEach(r => rows.push({ c: [r.a.code || '', r.a.name, r.v], id: r.a.id })); rows.push({ k: 'gt', c: ['', 'TOTAL EQUITY', b.te] });
  rows.push({ k: 'gt', c: ['', 'TOTAL LIABILITIES & EQUITY', r2(b.tl + b.te)] });
  last = { title: 'Balance sheet', sc, sub: 'As of ' + fdate(asOf()), cols: ['Code', 'Account', 'Amount'], rows };
  const ok = Math.abs(b.diff) < 0.01;
  $('#acBody').innerHTML = bar({ asOf: 1, extra: `<span class="ac-ok ${ok ? 'y' : 'n'}">${ok ? '✓ Assets = Liabilities + Equity' : '⚠ Difference ' + fm(b.diff)}</span>` }) + stTable(rows, ['Code', 'Account', 'Amount']);
  wire();
};
/* ----- profit & loss ----- */
BODY.pl = function () {
  const sc = scopeObj(), E = postings(sc.ids), [f, t] = periodRange(), p = profitLoss(E, f, t), rows = [];
  const sec = (title, L, tot) => { rows.push({ k: 'h', c: ['', title, ''] }); L.forEach(r => rows.push({ c: [r.a.code, r.a.name, r.v], id: r.a.id })); rows.push({ k: 't', c: ['', 'Total ' + title.toLowerCase(), tot] }); };
  sec('Income', p.income, p.ti); sec('Cost of sales', p.cos, p.tc); rows.push({ k: 'gt', c: ['', 'GROSS PROFIT', p.gp] });
  if (p.other.length) sec('Other income', p.other, p.to);
  sec('Expenses', p.exp, p.te); rows.push({ k: 'gt', c: ['', p.net < 0 ? 'NET LOSS' : 'NET PROFIT', p.net] });
  last = { title: 'Profit & loss (accrual)', sc, sub: plabel(), cols: ['Code', 'Account', 'Amount'], rows };
  $('#acBody').innerHTML = bar({ period: 1 }) + stTable(rows, ['Code', 'Account', 'Amount']) + `<p class="muted" style="font-size:12px;margin-top:8px">Accrual basis: invoices count when issued (not when paid), bills when received, and stock counts as cost only when it is used on a job.${p.ti ? ' Gross margin ' + Math.round(p.gp / p.ti * 100) + '%, net margin ' + Math.round(p.net / p.ti * 100) + '%.' : ''}</p>`;
  wire();
};
function stTable(rows, cols) {
  return `<table class="ac-st" style="max-width:820px"><thead><tr><th style="width:80px">${cols[0]}</th><th>${cols[1]}</th><th class="ac-n">${cols[2]}</th></tr></thead><tbody>
  ${rows.map(r => r.k === 'h' ? `<tr class="h"><td></td><td colspan="2">${esc(r.c[1])}</td></tr>` : r.k === 's' ? `<tr><td></td><td style="font-weight:600;color:#555">${esc(r.c[1])}</td><td></td></tr>` : r.k === 't' ? `<tr class="t"><td></td><td>${esc(r.c[1])}</td><td class="ac-n">${fm(r.c[2])}</td></tr>` : r.k === 'gt' ? `<tr class="gt"><td></td><td>${esc(r.c[1])}</td><td class="ac-n">${fm(r.c[2])}</td></tr>` : `<tr class="${r.id ? 'lk' : ''}" ${r.id ? `onclick="ACC.gl('${r.id}')"` : ''}><td>${esc(r.c[0])}</td><td class="ind">${esc(r.c[1])}</td><td class="ac-n">${fm(r.c[2])}</td></tr>`).join('')}</tbody></table>`;
}

/* ---------- export (current report) ---------- */
let last = null;
const REPORT_TABS = ['gl', 'tb', 'bs', 'pl'];
function needReport() { if (!REPORT_TABS.includes(st.tab) && !(EXTRA_REPORTS.includes(st.tab))) { st.tab = 'tb'; vAcc('tb'); } return last; }
const EXTRA_REPORTS = [];
const scopeName = (sc) => sc.ids.length === 1 ? co(sc.ids[0]).name : sc.label;
async function exportX() {
  const R = needReport(); if (!R) return;
  const wb = new ExcelJS.Workbook(), ws = wb.addWorksheet(R.title.replace(/[^\w &()-]/g, '').slice(0, 30) || 'Report');
  ws.addRow([scopeName(R.sc)]).font = { bold: true, size: 13 };
  ws.addRow([R.title]).font = { bold: true, size: 14 };
  ws.addRow([R.sub + ' • amounts in ' + R.sc.cur]).font = { color: { argb: 'FF666666' } }; ws.addRow([]);
  const hr = ws.addRow(R.cols); hr.font = { bold: true }; hr.eachCell(c => c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE8F3EC' } });
  R.rows.forEach(r => { const row = ws.addRow(r.c.map(v => v === '' ? null : v)); if (r.k) row.font = { bold: true }; if (r.k === 'gt') row.eachCell(c => c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEEF6F0' } }); row.eachCell((c) => { if (typeof c.value === 'number') c.numFmt = '#,##0.00;(#,##0.00)'; }); });
  R.cols.forEach((h, i) => ws.getColumn(i + 1).width = Math.min(60, Math.max(12, h.length + 2, ...R.rows.slice(0, 300).map(r => String(r.c[i] ?? '').length + 2))));
  download(new Blob([await wb.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), (R.title + ' ' + R.sub).replace(/[\/\\:*?"<>|&–]/g, ' ').replace(/\s+/g, ' ').trim() + '.xlsx');
}
function buildPdf(R) {
  const { jsPDF } = window.jspdf, wide = R.cols.length > 5, doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: wide ? 'landscape' : 'portrait' });
  const W = wide ? 297 : 210, M = 12, one = R.sc.ids.length === 1 ? co(R.sc.ids[0]) : null, col = X.hex2rgb(one ? one.color : '#1d6b3a');
  const clean = (s) => String(s ?? '').replace(/[–—]/g, '-').replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, '').trim();
  doc.setFillColor(...col); doc.rect(0, 0, W, 24, 'F'); doc.setTextColor(255);
  doc.setFont('helvetica', 'bold'); doc.setFontSize(clean(scopeName(R.sc)).length > 45 ? 11 : 13); doc.text(clean(scopeName(R.sc)), M, 9);
  doc.setFontSize(15); doc.text(clean(R.title), M, 17); doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); doc.text(clean(R.sub + '  |  amounts in ' + R.sc.cur), W - M, 17, { align: 'right' });
  const numCols = {}; R.cols.forEach((h, i) => { if (['Debit', 'Credit', 'Balance', 'Amount', 'VAT', 'Net', 'Total', 'Due', 'Paid'].includes(h)) numCols[i] = { halign: 'right' }; });
  doc.autoTable({ startY: 30, margin: { left: M, right: M, bottom: 14 }, head: [R.cols.map(clean)],
    body: R.rows.map(r => r.c.map((v, i) => typeof v === 'number' ? fm(v) : clean(v))), theme: 'grid',
    styles: { fontSize: 8.6, cellPadding: 1.8, lineColor: [225, 230, 226], lineWidth: .1 }, headStyles: { fillColor: [244, 247, 245], textColor: [60, 70, 64], fontStyle: 'bold' }, columnStyles: numCols,
    didParseCell: (d) => { if (d.section !== 'body') return; const r = R.rows[d.row.index]; if (!r || !r.k) return; d.cell.styles.fontStyle = 'bold'; if (r.k === 'gt') d.cell.styles.fillColor = [238, 246, 240]; if (r.k === 'h') d.cell.styles.textColor = col; } });
  const n = doc.getNumberOfPages(); for (let i = 1; i <= n; i++) { doc.setPage(i); doc.setFontSize(8); doc.setTextColor(140); doc.text('Generated ' + fdate(today()) + '  •  Page ' + i + ' of ' + n, W - M, doc.internal.pageSize.getHeight() - 6, { align: 'right' }); }
  return doc;
}
function exportP() { const R = needReport(); if (!R) return; download(buildPdf(R).output('blob'), (R.title + ' ' + R.sub).replace(/[\/\\:*?"<>|&–]/g, ' ').replace(/\s+/g, ' ').trim() + '.pdf'); }

/* ---------- FIN.markPaid: keep the bill date so the ledger stays accrual ---------- */
if (window.FIN && FIN.markPaid) {
  const orig = FIN.markPaid;
  FIN.markPaid = function (id) { const t = (S().fin.txns || []).find(x => x.id === id); if (t && !t.billDate) { t.billDate = t.date; } return orig(id); };
}

/* ---------- nav & views ---------- */
const nav = $('#nav');
const anchor = $('#nav a[data-v="rep_inv"]') || $('#nav a[data-v="inventory"]') || $('#nav a[data-v="finance"]');
const NAVS = [['acct', '🧮', 'Accounting overview', 'dash'], ['acct_je', '✍️', 'Journal entries', 'je'], ['acct_coa', '📚', 'Chart of accounts', 'coa'], ['acct_gl', '📒', 'General ledger', 'gl'], ['acct_tb', '⚖️', 'Trial balance', 'tb'], ['acct_bs', '🏦', 'Balance sheet', 'bs'], ['acct_pl', '📈', 'Profit & loss', 'pl']];
let html = NAVS.map(([v, ic, l]) => `<a data-v="${v}">${ic} <span>${l}</span></a>`).join('');
if (anchor) anchor.insertAdjacentHTML('afterend', html); else if (nav) nav.insertAdjacentHTML('beforeend', html);
NAVS.forEach(([v, , , t]) => { X.VIEWS[v] = (arg) => vAcc(t); });
function go(t) { const n = NAVS.find(x => x[3] === t); if (n && X.view !== n[0]) X.go(n[0]); else vAcc(t); }

window.ACC = {
  go, je, account, exportX, exportP, src: openSrc,
  gl: (id) => { st.acc = id; go('gl'); },
  _post: postings, _tb: trialBalance, _bs: balanceSheet, _pl: profitLoss, _bal: balances, _A: A, _acc: accById, _sys: sysAcc, _all: allAccts, _st: st, _scope: scopeObj, _scopes: scopes,
  _fm: fm, _r2: r2, _locked: isLocked, _period: periodRange, _plabel: plabel, _asOf: asOf, _bar: bar, _wire: wire, _body: body, _view: vAcc, _BODY: BODY, _EXTRA: EXTRA, _NAVS: NAVS, _REPORTS: EXTRA_REPORTS,
  _setLast: (R) => { last = R; }, _pdf: buildPdf, _curKey: curKey, _coForCur: companyForCurrency, _catAcc: catAcc, _open: {}, _SRC: SRC, _fyStart: fyStartOf, _GROUPS: GROUPS
};
})();
