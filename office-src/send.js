/* ================= Send on WhatsApp with the PDF attached ================= */
// Every "Send" dialog makes the PDF, then shows a WhatsApp button. Here we keep that PDF and, when the WhatsApp
// button is pressed, hand the file over with the message:
//  • desktop app – the PDF is saved in Documents\Biz Pro\Sent and copied; WhatsApp opens on the chat → Ctrl+V attaches it
//  • phones / browsers that can share files – the share sheet sends the PDF and the message to WhatsApp together
//  • otherwise – the PDF is downloaded and WhatsApp opens with the message; attach the file from Downloads
(function () {
'use strict';
const X = window.QPX; if (!X) return;
const { esc, toast, openModal, closeModal } = X;
const $ = (s, el = document) => el.querySelector(s);
let last = null; // { name, blob, at, path }

// keep a copy of every PDF / Word / Excel file the app hands out (the download still happens as before)
function grab(a) {
  try {
    const href = a.href || '', name = a.getAttribute('download');
    if (name === null || !/^blob:/i.test(href) || !/\.(pdf|docx?|xlsx?)$/i.test(name)) return;
    const rec = { name, at: Date.now() }; last = rec;
    fetch(href).then(r => r.blob()).then(b => { rec.blob = b; }).catch(() => { });
  } catch (e) { }
}
const P = HTMLAnchorElement.prototype, click0 = P.click, disp0 = EventTarget.prototype.dispatchEvent;
P.click = function () { grab(this); return click0.apply(this, arguments); };
EventTarget.prototype.dispatchEvent = function (ev) { if (this instanceof HTMLAnchorElement && ev && ev.type === 'click') grab(this); return disp0.apply(this, arguments); };
// files saved by the desktop app while a send dialog is open
window.addEventListener('qp-staged', (e) => { if (last && e.detail && e.detail.name === last.name) last.path = e.detail.path; });

const ready = () => new Promise(r => { let n = 0; const t = setInterval(() => { if ((last && last.blob) || ++n > 40) { clearInterval(t); r(); } }, 50); });
const strip = (n) => String(n || '').replace(/\.(pdf|docx?|xlsx?)$/i, '');
function withAttachLine(text, name) {
  const line = '📎 Attached: ' + strip(name);
  text = String(text || '').replace(/\n*📎 Attached:[^\n]*$/, '');
  return text.includes(strip(name)) ? text : (text.trim() + '\n\n' + line);
}
function phoneFrom(href) { const m = /wa\.me\/(\d*)/.exec(href || ''); return m ? m[1] : ''; }
function textFrom(href) { try { return decodeURIComponent((/[?&]text=([^&]*)/.exec(href || '') || [])[1] || ''); } catch (e) { return ''; } }

async function whatsapp({ phone, text, blob, name, path }) {
  text = withAttachLine(text, name);
  const D = window.bizDesktop;
  if (D && D.waShare && (path || blob)) {
    const data = path ? null : await blob.arrayBuffer();
    const r = await D.waShare({ name, data, path, phone, text });
    if (!r || !r.ok) { toast((r && r.error) || 'Could not open WhatsApp'); return; }
    return notice(`<p style="margin:0 0 10px">WhatsApp is opening${phone ? ' on the chat with <b>+' + esc(phone) + '</b>' : ''} with your message.</p>
      <div class="es-ban" style="margin:0 0 10px"><b>📎 ${esc(strip(name))}</b><span class="muted" style="margin-left:6px">is copied</span></div>
      <ol style="margin:0 0 4px 18px;padding:0;line-height:1.7"><li>Click in the WhatsApp chat</li><li>Press <b>Ctrl + V</b> – the PDF is attached</li><li>Press <b>Send</b></li></ol>`, r.path);
  }
  const file = blob ? new File([blob], name, { type: blob.type || 'application/pdf' }) : null;
  if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], text }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  window.open('https://wa.me/' + (phone || '') + '?text=' + encodeURIComponent(text), '_blank');
  notice(`<p style="margin:0 0 10px">WhatsApp is opening with your message.</p><div class="es-ban" style="margin:0 0 10px"><b>📎 ${esc(strip(name))}</b></div>
    <p style="margin:0">This browser cannot attach files to WhatsApp by itself. The PDF is in your <b>Downloads</b> folder – drag it into the chat (or use the 📎 button in WhatsApp) and press Send.</p>`);
}
function notice(html, path) {
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;right:22px;bottom:22px;z-index:100000;width:380px;max-width:calc(100vw - 44px);background:#fff;border:1px solid #c6c9cc;border-top:4px solid #006938;border-radius:12px;box-shadow:0 12px 36px rgba(0,0,0,.22);padding:16px 18px;font-size:14px;color:#1f2a24';
  box.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><b style="color:#006938;font-size:15px">🟢 Send on WhatsApp</b><button class="btn sm ghost" data-x>✕</button></div>${html}
    ${path ? `<div style="display:flex;gap:8px;margin-top:12px"><button class="btn sm" data-show>📂 Show file</button><button class="btn sm" data-copy>📋 Copy file again</button></div>` : ''}`;
  document.body.appendChild(box);
  box.querySelector('[data-x]').onclick = () => box.remove();
  if (path) { box.querySelector('[data-show]').onclick = () => window.bizDesktop.showFile(path); box.querySelector('[data-copy]').onclick = async () => { await window.bizDesktop.copyFile(path); toast('PDF copied – press Ctrl+V in WhatsApp'); }; }
  setTimeout(() => box.remove(), 45000);
}

// the WhatsApp buttons in the Send dialogs
document.addEventListener('click', async (e) => {
  const a = e.target && e.target.closest && e.target.closest('a[href*="wa.me/"]'); if (!a) return;
  const modal = a.closest('.modal, .mbg, #modal, [class*="modal"]'); if (!modal) return;
  const t0 = +(modal.dataset.qpt || Date.now());
  if (!last || last.at < t0 - 8000) return; // no document made for this dialog – plain WhatsApp link
  e.preventDefault(); e.stopPropagation();
  await ready();
  const ta = modal.querySelector('textarea');
  whatsapp({ phone: phoneFrom(a.href), text: ta ? ta.value : textFrom(a.href), blob: last.blob, name: last.name, path: last.path });
}, true);
// the message boxes in the Send dialogs mention the attached file by name
const mark = () => {
  const a = document.querySelector('.modal a[href*="wa.me/"], #modal a[href*="wa.me/"]'); if (!a) return;
  const m = a.closest('.modal, #modal'); if (!m) return; if (!m.dataset.qpt) m.dataset.qpt = Date.now();
  if (!last || last.at < +m.dataset.qpt - 8000) return;
  const ta = m.querySelector('textarea'); if (!ta || ta.dataset.att === last.name) return;
  ta.dataset.att = last.name; ta.value = withAttachLine(ta.value, last.name); ta.dispatchEvent(new Event('input'));
  let d = m.querySelector('.qpatt'); const p = m.querySelector('p.s');
  if (!d && p) { d = document.createElement('div'); d.className = 'es-ban qpatt'; d.style.margin = '0 0 10px'; p.after(d); }
  if (d) d.innerHTML = '📎 <b>' + esc(last.name) + '</b>' + (window.bizDesktop ? '<span class="muted" style="margin-left:6px">– attached for you when you press Open WhatsApp</span>' : '');
};
new MutationObserver(mark).observe(document.body, { childList: true, subtree: true });
setInterval(mark, 400); // the PDF is often finished just after the dialog opens

window.QPSEND = { whatsapp, last: () => last, _attachLine: withAttachLine };
})();
