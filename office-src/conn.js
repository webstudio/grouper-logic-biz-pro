/* ================= Offline copy notice =================
   The claude.ai web copy and the desktop app in "offline" mode keep their data on this computer only.
   Jobs assigned in the owner / team phone apps live on the company server, so they cannot show here.
   This notice says so on the job and team screens and, in the desktop app, connects to the server in one click. */
(function () {
  'use strict';
  const X = window.QPX; if (!X) return;
  const VIEWS = ['jobs', 'job', 'jobedit', 'team', 'calendar', 'schedule', 'board', 'dashboard', 'home'];
  const KEY = 'bp_conn_hide';
  const hidden = () => { try { return sessionStorage.getItem(KEY) === '1'; } catch (e) { return false; } };
  const css = document.createElement('style');
  css.textContent = `.qpc-bar{display:flex;gap:12px;align-items:center;background:#fff8e6;border:1px solid #f0d48a;border-radius:10px;padding:10px 14px;margin:0 0 14px;font-size:13.5px;line-height:1.45;color:#5c4400}
.qpc-bar b{color:#3d2e00}.qpc-bar .qpc-i{font-size:22px;flex:none}.qpc-bar .qpc-t{flex:1;min-width:0}.qpc-bar button{flex:none}.qpc-bar .qpc-x{background:none;border:0;font-size:18px;color:#8a6d1f;cursor:pointer;padding:2px 6px}`;
  document.head.appendChild(css);
  function html() {
    const desk = !!(window.bizDesktop && window.bizDesktop.isDesktop);
    return `<div class="qpc-bar" id="qpcBar"><span class="qpc-i">📡</span><div class="qpc-t">${desk
      ? '<b>Working offline on this computer.</b> Jobs assigned from the owner or team phone apps, and reports or signatures made on phones, are kept on your company server, so they do not show here. Connect this app to the server to see and manage them together.'
      : '<b>This web copy keeps its data in this browser only.</b> Jobs assigned from the owner or team phone apps are kept on your company server, so they do not show here. To work with them, open your company server address (for example <i>https://biz.yourcompany.com</i>) in the browser, or use the desktop app connected to the server.'}</div>
      ${desk ? '<button class="btn pri" id="qpcGo">🔗 Connect to server</button>' : ''}<button class="qpc-x" id="qpcX" title="Hide until the app is opened again">✕</button></div>`;
  }
  function place() {
    if (window.BPSYNC || hidden()) return;               // connected to the server, or hidden for now
    if (!VIEWS.includes(X.view)) return;
    const m = document.getElementById('main'); if (!m || m.querySelector('#qpcBar')) return;
    const host = m.querySelector('.wrap') || m;
    host.insertAdjacentHTML('afterbegin', html());
    const go = document.getElementById('qpcGo');
    if (go) go.onclick = () => { try { window.bizDesktop.askServer ? window.bizDesktop.askServer() : X.toast('Use File → Connect to company server in the menu'); } catch (e) { } };
    document.getElementById('qpcX').onclick = () => { try { sessionStorage.setItem(KEY, '1'); } catch (e) { } const b = document.getElementById('qpcBar'); if (b) b.remove(); };
  }
  setInterval(place, 800);
})();
