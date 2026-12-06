// Offline-first app shell. Bump VERSION when shipping changes.
const VERSION = 'levers-v4';
const SHELL = ['./', 'index.html', 'styles.css', 'voice-lib.js', 'voice.js', 'app.js', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Network first (so updates land), falling back to cache when offline.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(VERSION).then(x => x.put(e.request, c)); return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('index.html'))));
});

// Inner Voice: a tap or an action button opens (or focuses) the app and hands it the response.
self.addEventListener('notificationclick', e => {
  const d = e.notification.data || {}, act = e.action || ''; e.notification.close();
  if (d.test) return;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    const c = cs[0];
    if (c) { c.postMessage({ type: 'iv', id: d.id, act }); return c.focus(); }
    return self.clients.openWindow(`./?iv=${encodeURIComponent(d.id || '')}${act ? '&act=' + act : ''}`);
  }));
});
self.addEventListener('notificationclose', e => {
  const d = e.notification.data || {}; if (!d.id) return;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => cs.forEach(c => c.postMessage({ type: 'iv', id: d.id, act: 'close' }))));
});
