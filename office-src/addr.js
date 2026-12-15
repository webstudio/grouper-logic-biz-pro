/* Client Address & Location: map link helper, city detection, and filling the new fields for clients saved before they existed */
(function () {
  const CITIES = ['Dubai', 'Abu Dhabi', 'Sharjah', 'Ajman', 'Ras Al Khaimah', 'Fujairah', 'Umm Al Quwain', 'Al Ain', 'Khor Fakkan', 'Dibba', 'Kalba', 'Ruwais',
    'Islamabad', 'Rawalpindi', 'Lahore', 'Karachi', 'Peshawar', 'Quetta', 'Multan', 'Faisalabad', 'Gujranwala', 'Sialkot', 'Hyderabad', 'Bahawalpur', 'Sargodha',
    'Abbottabad', 'Murree', 'Kot Addu', 'Muzaffargarh', 'Dera Ghazi Khan', 'Sahiwal', 'Okara', 'Jhelum', 'Gujrat', 'Taxila', 'Wah Cantt', 'Attock', 'Mardan', 'Swat', 'Mirpur', 'Chakwal', 'Talagang', 'Jhang', 'Kasur', 'Sheikhupura', 'Rahim Yar Khan', 'Sadiqabad', 'Khanewal', 'Vehari', 'Layyah', 'Bhakkar', 'Mianwali', 'Khushab', 'Mandi Bahauddin', 'Hafizabad', 'Narowal', 'Chiniot', 'Toba Tek Singh', 'Pakpattan', 'Lodhran', 'Rajanpur', 'Fateh Jang', 'Hasan Abdal', 'Gujar Khan', 'Kharian', 'Nowshera', 'Kohat', 'Bannu', 'Dera Ismail Khan', 'Haripur', 'Mansehra', 'Muzaffarabad', 'Gilgit', 'Skardu', 'Sukkur', 'Larkana', 'Nawabshah', 'Mirpur Khas', 'Gwadar', 'Muscat', 'Doha', 'Riyadh', 'Jeddah', 'Manama', 'Kuwait'];
  const ALIAS = { rak: 'Ras Al Khaimah', uaq: 'Umm Al Quwain', auh: 'Abu Dhabi', dxb: 'Dubai', shj: 'Sharjah', isb: 'Islamabad', rwp: 'Rawalpindi', lhr: 'Lahore', khi: 'Karachi', pindi: 'Rawalpindi' };
  const isUrl = (s) => /^(https?:\/\/|www\.|maps\.app\.goo\.gl|goo\.gl\/maps)/i.test(String(s || '').trim());
  function city(txt) {
    const t = ' ' + String(txt || '').replace(/[\n,;\/\-–]+/g, ' ') + ' ';
    let best = '', at = -1;
    CITIES.forEach(c => { const i = t.toLowerCase().lastIndexOf(' ' + c.toLowerCase() + ' '); if (i > at) { at = i; best = c; } });
    if (best) return best;
    const m = t.toLowerCase().match(/\b(rak|uaq|auh|dxb|shj|isb|rwp|lhr|khi|pindi)\b/); return m ? ALIAS[m[1]] : '';
  }
  function country(c) { return ['Dubai', 'Abu Dhabi', 'Sharjah', 'Ajman', 'Ras Al Khaimah', 'Fujairah', 'Umm Al Quwain', 'Al Ain', 'Khor Fakkan', 'Dibba', 'Kalba', 'Ruwais'].includes(c) ? 'UAE' : ['Muscat', 'Doha', 'Riyadh', 'Jeddah', 'Manama', 'Kuwait'].includes(c) ? '' : c ? 'Pakistan' : ''; }
  /* the client's address taken from its Bill to lines, without the name, contact and TRN lines */
  function fromBill(c) {
    const k = (x) => String(x || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const skip = [c.name, c.company, c.contact, c.primaryContact, [c.salutation, c.firstName, c.lastName].filter(Boolean).join(' '), (c.name || '').split(':')[0]].map(k).filter(Boolean);
    const L = [1, 2, 3, 4, 5].map(i => String(c['bill' + i] || '').trim()).filter(Boolean);
    const lines = L.length ? L : String(c.address || '').split('\n').map(x => x.trim()).filter(Boolean);
    return lines.filter(l => !skip.includes(k(l)) && !/\bTRN\b|tax\s*reg/i.test(l) && !/^(attn|attention|c\/o)\b/i.test(l) && !/^[+\d\s()-]{8,}$/.test(l)).join(', ');
  }
  function mapUrl(loc, addr) {
    const l = String(loc || '').trim();
    if (isUrl(l)) return /^https?:/i.test(l) ? l : 'https://' + l;
    const m = l.match(/(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)/); if (m) return 'https://www.google.com/maps?q=' + m[1] + ',' + m[2];
    const q = [addr, l].map(x => String(x || '').trim()).filter(Boolean).join(', ');
    return q ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q) : '';
  }
  function openMap(loc, addr) { const u = mapUrl(loc, addr); if (!u) return QPX.toast ? QPX.toast('Enter an address or location first') : 0; window.open(u, '_blank'); }
  function fill(c) {
    let ch = false;
    if (!c.addr) { const a = fromBill(c); if (a) { c.addr = a; ch = true; } }
    if (!c.location) { const ct = city([c.addr, c.address, c.shipTo].join('\n')); if (ct) { const co = country(ct); c.location = co && co !== ct ? ct + ', ' + co : ct; ch = true; } }
    return ch;
  }
  window.CLADDR = { city, country, fromBill, mapUrl, openMap, fill, isUrl };
  function migrate() {
    const X = window.QPX; if (!X || !X.S || !Array.isArray(X.S.clients)) return;
    let n = 0; X.S.clients.forEach(c => { if (c && !c._addrV && fill(c)) n++; if (c && !c._addrV) { c._addrV = 1; n++; } });
    if (n) { try { X.save(true); } catch (e) { } if (X.view === 'clients' && window.CL && CL.list) { } }
  }
  let k = 0; const t = setInterval(() => { migrate(); if (++k > 12) clearInterval(t); }, 5000); setTimeout(migrate, 1500);
})();
