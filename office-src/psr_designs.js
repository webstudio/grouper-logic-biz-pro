/* ---------- extra designs (HTML, rendered to PDF exactly as previewed) ---------- */
async function designHTML(r, d) {
  const c = co(r.companyId), ar = arOf(r.companyId), B = BASE(), logo = X.logoOf(c), v = (x) => esc(x || '');
  const cs = r._custSignId || await mget(r.custSignId), ts = r._techSignId || await mget(r.techSignId);
  const all = (g) => [...new Set(B[g].concat(r[g] || []))].filter(x => !Object.values(OTHER).some(o => o[0] === x) || (r[g] || []).includes(x));
  const on = (g, x) => (r[g] || []).includes(x);
  const other = (g) => r[OTHER[g][1]] || '';
  const chems = (r.chems || []).filter(x => x.name || x.qty);
  const vars = window.QPD ? QPD.vars(c) : '';
  const when = [r.timeIn, r.timeOut].filter(Boolean).join(' – ');
  const notes = `<div class="ntw"><ol>${NOTES_EN.map(n => `<li>${esc(n)}</li>`).join('')}</ol><div class="ar"><ol>${NOTES_AR.map(n => `<li>${esc(n)}</li>`).join('')}</ol></div></div>`;
  const pay = r.pay || r.invNo || num(r.amount) ? `${v(r.pay) || '—'}${r.invNo ? ' · Invoice ' + v(r.invNo) : ''}${num(r.amount) ? ' · ' + esc(c.currency || 'AED') + ' ' + Number(r.amount).toLocaleString('en-US', { minimumFractionDigits: 2 }) : ''}` : '';
  if (d === 'modern') {
    const pills = (g) => `<div class="pl">${all(g).map(x => `<span class="${on(g, x) ? 'on' : ''}">${esc(x)}</span>`).join('')}${other(g) ? `<span class="on">${v(other(g))}</span>` : ''}</div>`;
    return `<div class="dz dz-md" style="${vars}">
    <div class="bd"><div class="lg"><img src="${logo}"></div><div class="nm"><b>${esc(c.name)}</b>${c.tagline ? `<small>${esc(c.tagline)}</small>` : ''}</div>
      <div class="dt">${ar.name ? `<div class="ar" style="font-size:13pt;letter-spacing:0;opacity:1;font-weight:700">${esc(ar.name)}</div>` : ''}<b>PEST CONTROL SERVICE REPORT</b><span>No. ${v(r.serial)}</span></div></div>
    <div class="cs"><span>${esc(c.address || '')}</span>${c.phone ? `<span>☎ ${esc(c.phone)}</span>` : ''}${c.email ? `<span>✉ ${esc(c.email)}</span>` : ''}${c.web ? `<span>${esc(c.web)}</span>` : ''}</div>
    <div class="wr">
    <div class="cards"><div class="card"><h4>Client</h4><p><b>${v(r.client.name) || '—'}</b></p><p>${v(r.contact)}</p><p>${v(r.tel)}</p><p><small>${v(r.address)}</small></p></div>
      <div class="card"><h4>Visit</h4><p><small>Date</small>${r.date ? fdate(r.date) : '—'}</p><p><small>Time in – out</small>${esc(when) || '—'}</p><p><small>Job type${r.pcd ? ' · P.C.D. no.' : ''}</small>${v(r.jobType) || '—'}${r.pcd ? ' · ' + v(r.pcd) : ''}</p></div>
      <div class="card"><h4>Service</h4><p><b>${v(r.title) || '—'}</b></p><p><small>Areas covered</small>${v(r.areas) || '—'}</p></div></div>
    <div class="two"><div><h3>Visit type</h3>${pills('visit')}</div><div><h3>Type of building</h3>${pills('building')}</div></div>
    <h3>Treatment against</h3>${pills('pests')}
    <h3>Treatment provided</h3>${pills('treat')}
    <h3>Report</h3><div class="tx">${v(r.report) || '&nbsp;'}</div>
    <div class="two"><div><h3>Pesticide usage</h3><table class="tb"><tr><th>Chemical</th><th style="width:22mm">Quantity</th></tr>${(chems.length ? chems : [{}]).map(x => `<tr><td>${v(x.name) || '&nbsp;'}</td><td>${[x.qty, x.unit].filter(Boolean).map(esc).join(' ')}</td></tr>`).join('')}</table></div>
      <div><h3>Recommendations</h3>${pills('recs')}</div></div>
    ${pay ? `<p style="font-size:8.6pt;margin:3mm 0 0"><b style="color:var(--cc)">Payment:</b> ${pay}</p>` : ''}
    <div class="sg"><div class="s"><h4>Customer</h4><div style="font-size:7.6pt;color:#56606c">Work mentioned above completed with my entire satisfaction.</div>${cs ? `<img src="${cs}">` : ''}<div class="l">${v(r.custName) || 'Name &amp; signature'}</div></div>
      <div class="s"><h4>Service technician</h4>${ts ? `<img src="${ts}">` : ''}<div class="l">${v(r.techName) || 'Name &amp; signature'}</div></div></div>
    <h3 style="margin-top:4mm">Safety notes</h3>${notes}
    </div><div class="ftb"><span>${esc(c.name)}</span><span>Service report ${v(r.serial)}${r.date ? ' · ' + fdate(r.date) : ''}</span></div></div>`;
  }
  if (d === 'corporate') {
    const grid = (g, cols) => `<div class="grid" style="grid-template-columns:repeat(${cols || 4},1fr)">${all(g).map(x => `<span class="${on(g, x) ? 'on' : ''}"><i>${on(g, x) ? '✓' : ''}</i>${esc(x)}${other(g) && x === OTHER[g][0] ? ': ' + v(other(g)) : ''}</span>`).join('')}</div>`;
    let n = 0; const sec = (t, body) => `<div class="sec"><h3><i>${String(++n).padStart(2, '0')}</i>${t}</h3>${body}</div>`;
    return `<div class="dz dz-cp" style="${vars}">
    <div class="bd"><div class="a"><img src="${logo}"><div><b>${esc(c.name)}</b><small>${esc(c.address || '')}</small><small>${[c.phone, c.email, c.web].filter(Boolean).map(esc).join(' · ')}</small></div></div>
      <div class="b">${ar.name ? `<div class="arn ar">${esc(ar.name)}</div>` : ''}${ar.sub ? `<small class="ar">${esc(ar.sub)}</small>` : ''}${c.ntn ? `<small>${esc(c.taxIdLabel || 'TRN')} ${esc(c.ntn)}</small>` : ''}</div></div>
    <div class="ttl"><h1>PEST CONTROL SERVICE REPORT<small>${v(r.title) || 'Service visit'}${r.jobType ? ' · ' + v(r.jobType) : ''}</small></h1><div class="no">Report no.<b>${v(r.serial)}</b>${r.pcd ? 'P.C.D. ' + v(r.pcd) : ''}</div></div>
    <div class="wr">
    ${sec('Client &amp; visit', `<table class="info"><tr><td class="k">Client</td><td>${v(r.client.name)}</td><td class="k">Date</td><td>${r.date ? fdate(r.date) : ''}</td></tr><tr><td class="k">Contact person</td><td>${v(r.contact)}</td><td class="k">Time in / out</td><td>${esc(when)}</td></tr><tr><td class="k">Address</td><td>${v(r.address)}</td><td class="k">Tel. no.</td><td>${v(r.tel)}</td></tr><tr><td class="k">Areas covered</td><td colspan="3">${v(r.areas)}</td></tr></table>`)}
    <div class="two" style="grid-template-columns:1fr 1fr">${sec('Visit type', grid('visit', 2))}${sec('Type of building', grid('building', 3))}</div>
    ${sec('Treatment against', grid('pests', 4))}
    ${sec('Treatment provided', grid('treat', 3))}
    ${sec('Report', `<div class="tx">${v(r.report)}</div>`)}
    <div class="two">${sec('Pesticide usage', `<table class="tb"><tr><th>Chemical name</th><th style="width:20mm">Qty</th><th style="width:20mm">Unit</th></tr>${(chems.length ? chems : [{}, {}]).map(x => `<tr><td>${v(x.name) || '&nbsp;'}</td><td>${v(x.qty)}</td><td>${v(x.unit)}</td></tr>`).join('')}</table>`)}${sec('Recommendations', grid('recs', 1))}</div>
    ${pay ? sec('Payment', `<div style="font-size:9pt">${pay}</div>`) : ''}
    <div class="sg"><div class="s"><h4>Customer</h4><div style="font-size:7.6pt;color:#56606c">Work mentioned above completed with my entire satisfaction.</div>${cs ? `<img src="${cs}">` : ''}<div class="l">${v(r.custName) || 'Customer\'s signature'}</div></div>
      <div class="s"><h4>Service technician</h4>${ts ? `<img src="${ts}">` : ''}<div class="l">${v(r.techName) || 'Name &amp; signature'}</div></div></div>
    <div class="sec">${notes}</div>
    </div><div class="ft"><span>${esc(c.name)}</span><span>Report ${v(r.serial)}</span></div></div>`;
  }
  // minimal
  const sel = (g) => (r[g] || []).filter(x => !Object.values(OTHER).some(o => o[0] === x)).concat(other(g) ? [other(g)] : []);
  const line = (t, g) => sel(g).length ? `<div><small>${t}</small><span>${sel(g).map(esc).join(' · ')}</span></div>` : '';
  return `<div class="dz dz-mn" style="${vars}">
    <div class="hd"><div class="l"><img src="${logo}"><div><b>${esc(c.name)}</b>${ar.name ? `<small class="ar" style="display:block;font-size:10pt;color:var(--cc)">${esc(ar.name)}</small>` : ''}</div></div>
      <div class="r">${esc(c.address || '')}<br>${[c.phone, c.email].filter(Boolean).map(esc).join(' · ')}</div></div>
    <h1>Service report <b>${v(r.serial)}</b></h1>
    <div class="sub"><span>Date <b>${r.date ? fdate(r.date) : '—'}</b></span>${when ? `<span>Time <b>${esc(when)}</b></span>` : ''}${r.jobType ? `<span><b>${v(r.jobType)}</b></span>` : ''}${r.title ? `<span><b>${v(r.title)}</b></span>` : ''}</div>
    <div class="kv"><div><small>Client</small><span>${v(r.client.name) || '—'}</span></div><div><small>Contact</small><span>${[r.contact, r.tel].filter(Boolean).map(esc).join(' · ') || '—'}</span></div><div><small>Location</small><span>${v(r.address) || '—'}</span></div>
      ${line('Visit type', 'visit')}${line('Building', 'building')}${r.areas ? `<div><small>Areas covered</small><span>${v(r.areas)}</span></div>` : ''}</div>
    <hr>
    <div class="kv" style="grid-template-columns:1fr 1fr">${line('Treatment against', 'pests')}${line('Treatment provided', 'treat')}</div>
    ${r.report ? `<h3>Report</h3><div class="tx">${v(r.report)}</div>` : ''}
    ${chems.length ? `<h3>Pesticides used</h3><table><tr><th>Chemical</th><th>Quantity</th></tr>${chems.map(x => `<tr><td>${v(x.name)}</td><td>${[x.qty, x.unit].filter(Boolean).map(esc).join(' ')}</td></tr>`).join('')}</table>` : ''}
    ${sel('recs').length ? `<h3>Recommendations</h3><div class="li">${sel('recs').map(x => `<div>${esc(x)}</div>`).join('')}</div>` : ''}
    ${pay ? `<h3>Payment</h3><div style="font-size:9pt">${pay}</div>` : ''}
    <div class="sg"><div>${cs ? `<img src="${cs}">` : '<div style="height:14mm"></div>'}<div class="l">Customer — work completed to my satisfaction<small>${v(r.custName) || '&nbsp;'}</small></div></div>
      <div>${ts ? `<img src="${ts}">` : '<div style="height:14mm"></div>'}<div class="l">Service technician<small>${v(r.techName) || '&nbsp;'}</small></div></div></div>
    <h3 style="margin-top:8mm">Safety notes</h3>${notes}
    <div class="ft"><span>${esc(c.name)}</span><span>Service report ${v(r.serial)}</span></div></div>`;
}
async function designPdf(r, d) {
  const doc = await QPD.renderPdf([await designHTML(r, d)], QPD.css());
  if (r.scanId) { const sc = await mget(r.scanId); if (sc) { doc.addPage(); doc.setFont('helvetica', 'bold'); doc.setFontSize(11); doc.text('Scanned paper copy - report ' + String(r.serial), 105, 12, { align: 'center' }); const im = await new Promise(res => { const i = new Image(); i.onload = () => res(i); i.src = sc; }); const s = Math.min(190 / im.width, 270 / im.height); doc.addImage(sc, 'JPEG', 105 - im.width * s / 2, 18, im.width * s, im.height * s); } }
  return doc;
}
async function previewDesign() {
  const r = W; if (!r) return; const d = (window.QPD && QPD.designOf('psr', r)) || 'classic';
  if (d === 'classic') { toast('Classic is the paper-form layout — press PDF to see it'); return; }
  const html = await designHTML(r, d);
  openModal(`<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><h2 style="margin:0">Preview – ${esc(d[0].toUpperCase() + d.slice(1))} design</h2><button class="btn" onclick="QP.closeModal()">Close</button></div><div style="background:#e9ece9;border-radius:10px;padding:12px;overflow:auto;max-height:78vh"><div id="psPv" style="transform-origin:top left">${html}</div></div>`);
  const box = $('#psPv').parentElement, sc = Math.min(1, (box.clientWidth - 24) / (210 * 3.7795)); $('#psPv').style.transform = `scale(${sc})`; $('#psPv').style.height = ($('#psPv').firstElementChild.offsetHeight * sc) + 'px';
  const m = $('.modal'); if (m) m.style.maxWidth = '900px';
}
