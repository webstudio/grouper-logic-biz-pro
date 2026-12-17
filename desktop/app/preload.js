// Small bridge between the desktop shell and the pages (no Node access for pages)
const { contextBridge, ipcRenderer, webFrame } = require('electron');
contextBridge.exposeInMainWorld('bizDesktop', {
  isDesktop: true,
  info: () => ipcRenderer.invoke('bp:info'),
  setServer: (url) => ipcRenderer.invoke('bp:setServer', url),
  askServer: () => ipcRenderer.invoke('bp:askServer'),
  saveFile: (name, data) => ipcRenderer.invoke('bp:saveFile', String(name || 'file'), data),
  openFile: (p) => ipcRenderer.invoke('bp:openFile', p),
  stage: (name, data) => ipcRenderer.invoke('bp:stage', String(name || 'file'), data),
  waShare: (o) => ipcRenderer.invoke('bp:waShare', o),
  showFile: (p) => ipcRenderer.invoke('bp:showFile', p),
  copyFile: (p) => ipcRenderer.invoke('bp:copyFile', p)
});
// In the page: when a script "clicks" a download link to a temporary blob file (PDF, Word, Excel…),
// read the file at once and hand it to the desktop app, which asks where to save it.
webFrame.executeJavaScript(`(() => {
  if (window.__bpDl) return; window.__bpDl = 1;
  const grab = (a) => {
    try {
      const href = a.href || '', name = a.getAttribute('download');
      if (name === null || !/^(blob|data):/i.test(href) || !window.bizDesktop) return false;
      fetch(href).then(r => r.arrayBuffer()).then(buf => setTimeout(() => {
          const sending = document.querySelector('.modal a[href*="wa.me/"], #modal a[href*="wa.me/"]');
          if (sending) return window.bizDesktop.stage(name || 'file', buf).then(r => { if (r && r.ok) window.dispatchEvent(new CustomEvent('qp-staged', { detail: { name: name, path: r.path } })); });
          return window.bizDesktop.saveFile(name || 'file', buf);
        }, 400))
        .catch(e => { try { alert('Could not save the file: ' + e.message); } catch (x) { } });
      return true;
    } catch (e) { return false; }
  };
  const P = HTMLAnchorElement.prototype, click = P.click, disp = EventTarget.prototype.dispatchEvent;
  P.click = function () { if (grab(this)) return; return click.apply(this, arguments); };
  EventTarget.prototype.dispatchEvent = function (ev) { if (this instanceof HTMLAnchorElement && ev && ev.type === 'click' && grab(this)) return true; return disp.apply(this, arguments); };
  document.addEventListener('click', (ev) => { const a = ev.target && ev.target.closest && ev.target.closest('a[download]'); if (a && ev.isTrusted && grab(a)) ev.preventDefault(); }, true);
})();`);
ipcRenderer.on('bp:saved', (e, p) => {
  try {
    const d = document.createElement('div');
    d.style.cssText = 'position:fixed;bottom:22px;left:50%;transform:translateX(-50%);background:#006938;color:#fff;padding:11px 18px;border-radius:8px;z-index:99999;box-shadow:0 6px 20px rgba(0,0,0,.25);font:14px Segoe UI,Arial,sans-serif;max-width:80vw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap';
    d.textContent = '✓ Saved: ' + p; document.body.appendChild(d); setTimeout(() => d.remove(), 4500);
  } catch (e) { }
});
