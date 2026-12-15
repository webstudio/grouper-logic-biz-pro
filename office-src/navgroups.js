/* ================= Sidebar menu grouped under headings ================= */
(function () {
'use strict';
const nav = document.getElementById('nav'); if (!nav) return;
const GROUPS = [
  ['', ['home']],
  ['Sales & Clients', ['list', 'new', 'proposals', 'clients', 'newsletters']],
  ['Jobs & Team', ['jobs', 'calendar', 'team', 'certs']],
  ['Accounts & Stock', ['invoices', 'finance', 'inventory']],
  ['Setup', ['companies', 'templates', 'settings']]
];
const css = document.createElement('style');
css.textContent = `
aside nav .nav-g{margin-bottom:2px}
aside nav .nav-h{display:flex;align-items:center;justify-content:space-between;padding:14px 18px 5px;font-size:10.5px;font-weight:700;letter-spacing:1.1px;text-transform:uppercase;color:#7fa58c;cursor:pointer;user-select:none}
aside nav .nav-h:hover{color:#b5d6c1}
aside nav .nav-h .cv{font-size:9px;transition:transform .15s}
aside nav .nav-g.shut .nav-h .cv{transform:rotate(-90deg)}
aside nav .nav-g.shut a:not(.on){display:none}
aside nav .nav-g:first-child .nav-h{display:none}
aside nav .nav-g + .nav-g{border-top:1px solid #1d3a29}
@media (max-width:760px){aside nav .nav-h{font-size:0;padding:6px 0;justify-content:center}aside nav .nav-h .cv{display:none}aside nav .nav-g.shut a{display:flex!important}}
`;
document.head.appendChild(css);

let shut = {}; try { shut = JSON.parse(localStorage.getItem('qp_nav_shut') || '{}'); } catch (e) { }
const all = [...nav.querySelectorAll(':scope > a')];
const byV = {}; all.forEach(a => byV[a.dataset.v] = a);
const used = new Set();
const frag = document.createDocumentFragment();
GROUPS.forEach(([title, keys]) => {
  const g = document.createElement('div'); g.className = 'nav-g' + (shut[title] ? ' shut' : '');
  const h = document.createElement('div'); h.className = 'nav-h'; h.innerHTML = `<span>${title}</span><span class="cv">▼</span>`; h.title = 'Show / hide';
  h.onclick = () => { g.classList.toggle('shut'); shut[title] = g.classList.contains('shut'); try { localStorage.setItem('qp_nav_shut', JSON.stringify(shut)); } catch (e) { } };
  g.appendChild(h);
  keys.forEach(k => { if (byV[k]) { g.appendChild(byV[k]); used.add(k); } });
  if (g.querySelectorAll('a').length) frag.appendChild(g);
});
// anything not listed (future modules) goes into an "More" group
const rest = all.filter(a => !used.has(a.dataset.v));
if (rest.length) { const g = document.createElement('div'); g.className = 'nav-g'; g.innerHTML = '<div class="nav-h"><span>More</span><span class="cv">▼</span></div>'; rest.forEach(a => g.appendChild(a)); frag.appendChild(g); }
nav.innerHTML = ''; nav.appendChild(frag);
// rename "Quotations" list item for clarity inside the group
const q = byV.list; if (q && q.querySelector('span')) q.querySelector('span').textContent = 'All Quotations';
})();
