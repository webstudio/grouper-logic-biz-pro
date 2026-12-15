/* ================= Developer credit (fixed – not editable in Settings) ================= */
(function () {
  'use strict';
  const HTML = '<div class="glc-t">Developed by</div><a class="glc-n" href="https://www.grouperlogic.com" target="_blank" rel="noopener">Grouper Logic</a>'
    + '<a class="glc-l" href="https://www.grouperlogic.com" target="_blank" rel="noopener">🌐 www.grouperlogic.com</a>'
    + '<a class="glc-l" href="mailto:info@grouperlogic.com">✉️ info@grouperlogic.com</a>'
    + '<a class="glc-l" href="https://wa.me/923336004072" target="_blank" rel="noopener">🟢 WhatsApp: +923336004072</a>';
  const st = document.createElement('style');
  st.textContent = '#glCredit{flex-shrink:0;margin:6px 12px 14px;padding:10px 12px;border-radius:10px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.08);font-size:11.5px;line-height:1.5;color:#a9c4b3;display:block!important;visibility:visible!important;opacity:1!important}'
    + '#glCredit .glc-t{font-size:10px;text-transform:uppercase;letter-spacing:.6px;opacity:.75}#glCredit a{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#cfe3d6;text-decoration:none}#glCredit a:hover{color:#fff;text-decoration:underline}'
    + '#glCredit .glc-n{font-weight:800;font-size:13.5px;color:#fff;margin:1px 0 3px}'
    + '#glCreditS{margin:22px 0 8px;padding:14px 16px;border:1px solid var(--line,#e6e8e9);border-radius:12px;background:#fff;font-size:13px;display:flex!important;flex-wrap:wrap;gap:6px 18px;align-items:center;color:#4d5257}'
    + '#glCreditS b{color:#12291c}#glCreditS a{color:var(--g,#2f8f4e);text-decoration:none;font-weight:600}'
    + '@media print{#glCredit,#glCreditS{display:none!important}}';
  document.head.appendChild(st);
  function put() {
    const aside = document.querySelector('.app > aside');
    if (aside) {
      let c = document.getElementById('glCredit');
      if (!c || c.parentNode !== aside) { if (c) c.remove(); c = document.createElement('div'); c.id = 'glCredit'; aside.appendChild(c); }
      if (c.innerHTML !== HTML) c.innerHTML = HTML;
      if (aside.lastElementChild !== c) aside.appendChild(c);
    }
    const X = window.QPX;
    if (X && X.view === 'settings') {
      const w = document.querySelector('#main .wrap') || document.getElementById('main');
      if (w && !document.getElementById('glCreditS')) {
        const s = document.createElement('div'); s.id = 'glCreditS';
        s.innerHTML = '<span>💡 Developed by <b>Grouper Logic</b></span><a href="https://www.grouperlogic.com" target="_blank" rel="noopener">www.grouperlogic.com</a><a href="mailto:info@grouperlogic.com">info@grouperlogic.com</a><a href="https://wa.me/923336004072" target="_blank" rel="noopener">WhatsApp +92 333 6004072</a>';
        w.appendChild(s);
      }
    }
  }
  let q = 0;
  new MutationObserver(() => { if (q) return; q = 1; requestAnimationFrame(() => { q = 0; put(); }); }).observe(document.documentElement, { childList: true, subtree: true, characterData: true });
  put();
  Object.defineProperty(window, 'GL_CREDIT', { value: Object.freeze({ by: 'Grouper Logic', web: 'https://www.grouperlogic.com', email: 'info@grouperlogic.com', whatsapp: '+923336004072' }), writable: false, configurable: false });
})();
