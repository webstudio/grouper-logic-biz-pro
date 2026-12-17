function invBody(r) {
  const c = company(r.companyId), cl = r.client || {}, cur = c.currency || ((r._sum || r.sum || {}).cur) || 'AED';
  const f2 = (v) => nf(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const items = (r.items || []).filter(i => i && (i.type === 'head' || i.desc || nf(i.qty) || nf(i.rate)));
  let sub = 0; items.forEach(i => { if (i.type !== 'head') sub += nf(i.qty) * nf(i.rate); });
  const disc = r.discType === 'amt' ? nf(r.discVal) : sub * nf(r.discVal) / 100, after = sub - disc, tax = after * nf(r.taxPct) / 100, grand = after + tax;
  const dmy = (d) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d || ''); return m ? `${m[3]}-${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sept', 'Oct', 'Nov', 'Dec'][+m[2] - 1]}-${m[1]}` : (d || ''); };
  const terms = r.terms || (nf(r.dueDays) > 0 ? 'Net ' + nf(r.dueDays) : '');
  const bill = [cl.name && String(cl.name).toUpperCase()].concat(String(cl.address || '').split('\n').map(s => s.toUpperCase())).filter(Boolean);
  if (cl.trn) bill.splice(Math.min(2, bill.length), 0, (cl.trnLabel || 'TRN') + ' # ' + cl.trn);
  let n = 0;
  return `<div class="tiv"><div class="tiv-h"><div class="tiv-l">${c.logo ? `<img src="${esc(c.logo)}" alt="">` : ''}</div><div class="tiv-r"><div class="tiv-co">${esc(String(c.name || '').toUpperCase())}</div>
      <div class="tiv-t"><b>TAX INVOICE</b><table><tr><th>Date</th><th>Invoice #</th></tr><tr><td>${esc(dmy(r.date))}</td><td>${esc(r.no || '')}</td></tr></table></div></div></div>
    <div class="tiv-g"><div><div class="tiv-box tiv-ad">${esc(String(c.address || '').replace(/\n/g, ', ').toUpperCase())}</div><div class="tiv-box tiv-bl"><span>Bill To</span><div>${bill.map(esc).join('<br>')}</div></div></div>
      <div>${c.ntn ? `<div class="tiv-trn">${esc(c.taxIdLabel || 'TRN')}#${esc(c.ntn)}</div>` : ''}<table class="tiv-pt"><tr><th>P.O. No.</th><th>Terms</th><th>Project</th></tr><tr><td>${esc(r.po || '')}</td><td>${esc(terms)}</td><td>${esc(r.project || r.subject || '')}</td></tr></table></div></div>
    <div class="tiv-sc"><table class="tiv-it"><tr><th>Item</th><th>Description</th><th>Quantity</th><th>Rate</th><th>Amount</th></tr>
      ${items.map(i => i.type === 'head' ? `<tr class="hd"><td></td><td colspan="4">${esc(String(i.desc || '').toUpperCase())}</td></tr>` : `<tr><td>${esc(i.code || String(++n))}</td><td>${esc(String(i.desc || '').toUpperCase())}${i.spec ? `<small>${esc(i.spec)}</small>` : ''}</td><td class="n">${esc(String(+nf(i.qty).toFixed(3)))}</td><td class="n">${f2(i.rate)}</td><td class="n">${f2(nf(i.qty) * nf(i.rate))}${nf(r.taxPct) > 0 ? 'T' : ''}</td></tr>`).join('')}
      <tr class="sp"><td></td><td></td><td></td><td></td><td></td></tr></table></div>
    <table class="tiv-tt">${disc > 0 ? `<tr><td></td><th>Subtotal</th><td>${esc(cur)} ${f2(sub)}</td></tr><tr><td></td><th>Discount</th><td>- ${esc(cur)} ${f2(disc)}</td></tr>` : ''}${nf(r.taxPct) > 0 ? `<tr><td></td><th>${esc(r.taxLabel || c.taxLabel || 'VAT')} (${+nf(r.taxPct).toFixed(2)}%)</th><td>${esc(cur)} ${f2(tax)}</td></tr>` : ''}
      <tr class="tot"><td class="note">${esc(r.taxNote !== undefined ? r.taxNote : 'This is system generated invoice, no need for stamp or signature')}</td><th>Total</th><td>${esc(cur)} ${f2(grand)}</td></tr></table>
    <div class="tiv-sg"><span>CUSTOMER SIGNATURE</span><span>MANAGER</span></div></div>`;
}