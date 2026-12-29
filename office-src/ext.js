/* ===== Outside links: WhatsApp, Directions, phone, email =====
   Makes these work everywhere the apps run:
   - Android app (BizApp bridge): hands the link to Android, which opens WhatsApp / Maps / the dialer.
   - Inside a frame (the live demo on claude.ai): opens a new window; if that is blocked,
     shows a small box with the link to tap or copy.
   - A normal browser, the installed web app and the Windows app: left as they are. */
(function () {
  'use strict';
  if (window.__QPEXT) return; window.__QPEXT = 1;
  // host = the highest window of our own site. If it is not this window we are in a nested frame
  // (the live demo shows each app in a frame), where links fail: the box then opens in the host page,
  // whose plain links the claude.ai viewer opens. A page that is itself the top of the site is left alone.
  let host = window;
  for (;;) { let p = null; try { p = host.parent; if (!p || p === host) break; void p.document.body; } catch (e) { break; } host = p; }
  const inFrame = host !== window;
  const APP = () => window.BizApp && typeof window.BizApp.openExternal === 'function';

  /* phone number for wa.me: country code, digits only (UAE 05x… → 9715x…, Pakistan 03x… → 923x…) */
  function waNum(p) {
    let d = String(p || '').split('/')[0].replace(/\D/g, '');
    if (d.startsWith('00')) d = d.slice(2);
    if (d.startsWith('0')) d = ((/^05\d{8}$/.test(d) || /^0[2-9]\d{7}$/.test(d)) && !/^03\d{9}$/.test(d) ? '971' : '92') + d.slice(1);
    else if (/^5\d{8}$/.test(d)) d = '971' + d;
    else if (/^3\d{9}$/.test(d)) d = '92' + d;
    return d;
  }
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const what = (u) => /wa\.me|whatsapp/i.test(u) ? 'WhatsApp' : /google\.[a-z.]+\/maps|maps\.app|geo:/i.test(u) ? 'Google Maps' : /^tel:/i.test(u) ? 'the phone dialer' : /^mailto:/i.test(u) ? 'your email app' : 'the link';

  function box(u) {
    const document = host.document;
    const old = document.getElementById('qpExt'); if (old) old.remove();
    const d = document.createElement('div'); d.id = 'qpExt';
    const tel = /^tel:/i.test(u), shown = tel ? u.slice(4) : u;
    d.innerHTML = `<div style="position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:2147483000;display:flex;align-items:flex-end;justify-content:center;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif" onclick="if(event.target===this)this.parentNode.remove()">
      <div style="background:#fff;width:100%;max-width:460px;border-radius:16px 16px 0 0;padding:18px 18px 22px;box-shadow:0 -6px 24px rgba(0,0,0,.2)">
        <b style="font-size:16px">Open ${esc(what(u))}</b>
        <p style="margin:6px 0 12px;color:#555;font-size:13.5px">${tel ? 'Tap to call, or copy the number.' : 'Tap the green button to open it.'}</p>
        <div style="word-break:break-all;background:#f3f6f4;border:1px solid #dfe7e2;border-radius:10px;padding:9px 11px;font-size:13px;margin-bottom:12px">${esc(shown)}</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <a href="${esc(u)}" target="_blank" rel="noopener" style="flex:1;min-width:130px;text-align:center;background:#006938;color:#fff;border-radius:10px;padding:11px;font-weight:700;text-decoration:none">Open ${esc(what(u))}</a>
          <button type="button" id="qpExtCopy" style="flex:1;min-width:110px;border:1px solid #cfd8d3;background:#fff;border-radius:10px;padding:11px;font-weight:600">Copy</button>
          <button type="button" id="qpExtX" style="border:0;background:none;color:#666;padding:11px">Close</button>
        </div></div></div>`;
    document.body.appendChild(d);
    d.querySelector('#qpExtX').onclick = () => d.remove();
    d.querySelector('a').addEventListener('click', () => setTimeout(() => d.remove(), 400));
    d.querySelector('#qpExtCopy').onclick = function () {
      const done = () => { this.textContent = 'Copied ✓'; };
      try { navigator.clipboard.writeText(shown).then(done, () => { fallbackCopy(shown); done(); }); } catch (e) { fallbackCopy(shown); done(); }
    };
  }
  function fallbackCopy(t) { const document = host.document; const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) { } a.remove(); }

  function open(u) {
    if (APP()) { try { window.BizApp.openExternal(u); return true; } catch (e) { location.href = u; return true; } }
    if (!inFrame) {
      if (/^(tel|mailto|sms):/i.test(u)) { location.href = u; return true; }
      let w = null; try { w = window.open(u, '_blank'); } catch (e) { }
      if (!w) location.href = u;
      return true;
    }
    box(u);
    return true;
  }

  // only step in where plain links fail: the Android app and frames
  document.addEventListener('click', function (e) {
    if (!(APP() || inFrame)) return;
    if (e.defaultPrevented || e.button > 0 || e.metaKey || e.ctrlKey) return;
    const a = e.target && e.target.closest && e.target.closest('a[href]'); if (!a || a.closest('#qpExt')) return;
    if (a.hasAttribute('download')) return;
    const h = a.getAttribute('href') || '';
    if (!/^(https?:|tel:|mailto:|sms:|whatsapp:|geo:|intent:)/i.test(h)) return;
    if (/^https?:/i.test(h)) {
      let u; try { u = new URL(h, location.href); } catch (er) { return; }
      if (u.origin === location.origin) return;
      // inside a frame only WhatsApp/maps/other sites need help; the Android app handles them all
      if (!APP() && a.target !== '_blank' && !/wa\.me|whatsapp|google\.[a-z.]+\/maps|maps\.app/i.test(u.href)) return;
    }
    e.preventDefault(); open(a.href);
  }, true);

  window.QPEXT = { open, waNum, box, nested: inFrame };
})();
