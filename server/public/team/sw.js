/* Biz Pro Team – lets the app open without signal. Data (/api) is never cached here; the app keeps its own copy. */
const C = 'bizteam-v1';
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(['/team/', '/team/manifest.webmanifest', '/team/icon-192.png', '/team/icon-512.png'])).catch(() => { })); });
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('bizteam-') && k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith('/team')) return;
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).then(r => { const cp = r.clone(); caches.open(C).then(c => c.put('/team/', cp)); return r; }).catch(() => caches.match('/team/')));
  } else e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
});
