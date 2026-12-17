// Grouper Logic Biz Pro – Windows desktop app (Electron)
// Developed by Grouper Logic – https://www.grouperlogic.com
const { app, BrowserWindow, Menu, shell, dialog, protocol, net, ipcMain, session } = require('electron');
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');

const APP_NAME = 'Grouper Logic Biz Pro';
app.setName(APP_NAME);
app.setAppUserModelId('com.grouperlogic.bizpro');

// the office app is served from app://bizpro/ so its saved data (browser storage) stays in one stable place
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);

const CFG = () => path.join(app.getPath('userData'), 'settings.json');
function readCfg() { try { return JSON.parse(fs.readFileSync(CFG(), 'utf8')); } catch (e) { return { mode: 'local', server: '' }; } }
function writeCfg(c) { try { fs.mkdirSync(path.dirname(CFG()), { recursive: true }); fs.writeFileSync(CFG(), JSON.stringify(c, null, 2)); } catch (e) { } }
let cfg, win;

const startUrl = () => cfg.mode === 'server' && cfg.server ? cfg.server : 'app://bizpro/index.html';
const isAppUrl = (u) => { try { const x = new URL(u); if (x.protocol === 'app:') return true; if (cfg.mode === 'server' && cfg.server) return x.origin === new URL(cfg.server).origin; } catch (e) { } return false; };

function createWindow() {
  win = new BrowserWindow({
    width: 1400, height: 900, minWidth: 980, minHeight: 620, title: APP_NAME, backgroundColor: '#ffffff', show: false,
    icon: path.join(__dirname, 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: true }
  });
  win.once('ready-to-show', () => { win.maximize(); win.show(); });
  win.on('page-title-updated', (e) => { e.preventDefault(); win.setTitle(APP_NAME + (cfg.mode === 'server' ? '  –  ' + hostOf(cfg.server) : '')); });

  // links to WhatsApp, email, websites open in the normal browser / mail app
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url === 'about:blank' || url.startsWith('blob:')) return { action: 'allow' };
    if (isAppUrl(url)) return { action: 'allow' };
    shell.openExternal(url); return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => { if (!isAppUrl(url)) { e.preventDefault(); shell.openExternal(url); } });

  win.webContents.on('did-fail-load', (e, code, desc, url, isMain) => {
    if (!isMain || cfg.mode !== 'server') return;
    dialog.showMessageBox(win, { type: 'warning', title: APP_NAME, message: 'Cannot reach the company server', detail: (cfg.server || '') + '\n\n' + desc + '\n\nCheck the internet connection or the server address.', buttons: ['Try again', 'Change server address', 'Use offline on this computer'] })
      .then(r => { if (r.response === 0) win.loadURL(startUrl()); else if (r.response === 1) askServer(); else useLocal(); });
  });
  win.loadURL(startUrl());
}

// PDF / Excel / Word downloads: always ask where to save.
// Pages hand the file's bytes straight to us (see preload.js), so a slow Save window can never lose the file.
function safeName(n) { return String(n || 'file').replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 180) || 'file'; }
ipcMain.handle('bp:saveFile', async (e, name, data) => {
  const parent = BrowserWindow.fromWebContents(e.sender) || win;
  const fn = safeName(name), ext = (/\.([a-z0-9]{2,5})$/i.exec(fn) || [])[1];
  const r = await dialog.showSaveDialog(parent, { title: 'Save file', defaultPath: path.join(cfg.lastDir || app.getPath('documents'), fn),
    filters: ext ? [{ name: ext.toUpperCase() + ' file', extensions: [ext] }, { name: 'All files', extensions: ['*'] }] : undefined });
  if (r.canceled || !r.filePath) return { ok: false, canceled: true };
  try { fs.writeFileSync(r.filePath, Buffer.from(data)); } catch (er) { dialog.showErrorBox('Could not save the file', er.message); return { ok: false, error: er.message }; }
  cfg.lastDir = path.dirname(r.filePath); writeCfg(cfg);
  if (parent) parent.webContents.send('bp:saved', r.filePath);
  return { ok: true, path: r.filePath };
});
ipcMain.handle('bp:openFile', (e, p) => shell.openPath(String(p || '')));
// ---- WhatsApp with the PDF attached ----
const sentDir = () => path.join(app.getPath('documents'), 'Biz Pro', 'Sent');
function stageFile(name, data) { const d = sentDir(); fs.mkdirSync(d, { recursive: true }); const p = path.join(d, safeName(name)); fs.writeFileSync(p, Buffer.from(data)); return p; }
// put the file itself on the clipboard (like Copy in Explorer), so Ctrl+V in WhatsApp attaches it
function copyFileToClipboard(p) {
  return new Promise((res) => {
    if (process.platform !== 'win32') { require('electron').clipboard.writeText(p); return res(false); }
    const ps = "Set-Clipboard -LiteralPath '" + String(p).replace(/'/g, "''") + "'";
    require('child_process').execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-WindowStyle', 'Hidden', '-Command', ps], { windowsHide: true, timeout: 15000 }, (err) => res(!err));
  });
}
ipcMain.handle('bp:stage', (e, name, data) => { try { return { ok: true, path: stageFile(name, data) }; } catch (er) { return { ok: false, error: er.message }; } });
ipcMain.handle('bp:showFile', (e, p) => { shell.showItemInFolder(String(p || '')); return true; });
ipcMain.handle('bp:copyFile', (e, p) => copyFileToClipboard(String(p || '')));
ipcMain.handle('bp:waShare', async (e, o) => {
  try {
    const p = o.path && fs.existsSync(o.path) ? o.path : stageFile(o.name || 'Document.pdf', o.data);
    await copyFileToClipboard(p);
    const phone = String(o.phone || '').replace(/\D/g, ''), text = String(o.text || '');
    let viaApp = false;
    try { viaApp = !!app.getApplicationNameForProtocol('whatsapp://send'); } catch (er) { }
    const url = viaApp ? 'whatsapp://send?' + (phone ? 'phone=' + phone + '&' : '') + 'text=' + encodeURIComponent(text)
                       : 'https://wa.me/' + phone + '?text=' + encodeURIComponent(text);
    await shell.openExternal(url);
    return { ok: true, path: p, app: viaApp };
  } catch (er) { return { ok: false, error: er.message }; }
});
// anything else the page downloads (links to files): Windows asks where to save
function wireDownloads(ses) {
  ses.on('will-download', (e, item) => {
    item.setSaveDialogOptions({ title: 'Save file', defaultPath: path.join(cfg.lastDir || app.getPath('documents'), safeName(item.getFilename())) });
    item.once('done', (ev, state) => { if (state === 'completed' && win) { cfg.lastDir = path.dirname(item.getSavePath()); writeCfg(cfg); win.webContents.send('bp:saved', item.getSavePath()); } });
  });
}

function hostOf(u) { try { return new URL(u).host; } catch (e) { return u; } }
function useLocal() { cfg.mode = 'local'; writeCfg(cfg); buildMenu(); win.loadURL(startUrl()); }
async function askServer() {
  const w = new BrowserWindow({ parent: win, modal: true, width: 520, height: 330, resizable: false, minimizable: false, maximizable: false, title: 'Company server', icon: path.join(__dirname, 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true } });
  w.setMenu(null);
  w.loadFile(path.join(__dirname, 'server.html'), { query: { v: cfg.server || '' } });
}
ipcMain.handle('bp:setServer', async (e, url) => {
  let u = String(url || '').trim(); if (!u) return { ok: false, error: 'Enter the server address' };
  if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
  try { const x = new URL(u); u = x.origin + '/'; } catch (er) { return { ok: false, error: 'This is not a valid address' }; }
  try { const r = await net.fetch(u + 'api/health', { cache: 'no-store' }); if (!r.ok) throw new Error('HTTP ' + r.status); }
  catch (er) { return { ok: false, error: 'No Biz Pro server answered at ' + u + ' (' + er.message + ')' }; }
  cfg.mode = 'server'; cfg.server = u; writeCfg(cfg); buildMenu();
  const m = BrowserWindow.fromWebContents(e.sender); if (m && m !== win) m.close();
  win.loadURL(startUrl()); return { ok: true };
});
ipcMain.handle('bp:askServer', () => { askServer(); return true; });
ipcMain.handle('bp:info', () => ({ version: app.getVersion(), mode: cfg.mode, server: cfg.server }));

function buildMenu() {
  const local = cfg.mode !== 'server';
  const tpl = [
    { label: 'File', submenu: [
      { label: local ? '✓ Working offline on this computer' : 'Use offline on this computer', enabled: !local, click: useLocal },
      { label: local ? 'Connect to company server (MongoDB)…' : '✓ Connected to ' + hostOf(cfg.server) + ' – change…', click: askServer },
      { type: 'separator' },
      { label: 'Print…', accelerator: 'CmdOrCtrl+P', click: () => win && win.webContents.print() },
      { label: 'Open data folder', visible: local, click: () => shell.openPath(app.getPath('userData')) },
      { type: 'separator' },
      { role: 'quit', label: 'Exit' }
    ] },
    { label: 'Edit', submenu: [{ role: 'undo' }, { role: 'redo' }, { type: 'separator' }, { role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' }] },
    { label: 'View', submenu: [
      { role: 'reload', label: 'Reload' }, { type: 'separator' },
      { role: 'resetZoom', label: 'Actual size' }, { role: 'zoomIn', label: 'Zoom in' }, { role: 'zoomOut', label: 'Zoom out' }, { type: 'separator' },
      { role: 'togglefullscreen', label: 'Full screen' },
      { label: 'Developer tools', accelerator: 'F12', visible: false, click: () => win && win.webContents.toggleDevTools() }
    ] },
    { label: 'Help', submenu: [
      { label: 'Grouper Logic website', click: () => shell.openExternal('https://www.grouperlogic.com') },
      { label: 'WhatsApp support  +92 333 6004072', click: () => shell.openExternal('https://wa.me/923336004072') },
      { label: 'Email  info@grouperlogic.com', click: () => shell.openExternal('mailto:info@grouperlogic.com') },
      { type: 'separator' },
      { label: 'About ' + APP_NAME, click: () => dialog.showMessageBox(win, { type: 'info', title: 'About', icon: path.join(__dirname, 'icon.png'), message: APP_NAME, detail: 'Version ' + app.getVersion() + '\n' + (local ? 'Working offline – data is saved on this computer.' : 'Connected to ' + cfg.server) + '\n\nDeveloped by Grouper Logic\nwww.grouperlogic.com  •  info@grouperlogic.com\nWhatsApp +92 333 6004072' }) }
    ] }
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(tpl));
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(() => {
    cfg = readCfg();
    const web = path.join(__dirname, 'web');
    protocol.handle('app', (req) => {
      const u = new URL(req.url); let p = decodeURIComponent(u.pathname); if (p === '/' || !p) p = '/index.html';
      const f = path.normalize(path.join(web, p)); if (!f.startsWith(web)) return new Response('Not found', { status: 404 });
      return net.fetch(pathToFileURL(f).toString());
    });
    wireDownloads(session.defaultSession);
    buildMenu(); createWindow();
  });
  app.on('window-all-closed', () => app.quit());
}
