// Offline-first app shell. Bump VERSION when shipping changes.
// The same state maths and Inner Voice engine the page uses, so a push can choose a line from real data.
importScripts('core.js', 'voice-lib.js', 'voice.js');
const VERSION = 'levers-v5';
const SHELL = ['./', 'index.html', 'styles.css', 'core.js', 'voice-lib.js', 'voice.js', 'app.js', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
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

// Only Levers' own windows (other pages on the same github.io origin are not the app).
const appWindows = () => self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => cs.filter(c => c.url.startsWith(self.registration.scope)));

// Inner Voice: a tap or an action button opens (or focuses) the app and hands it the response.
self.addEventListener('notificationclick', e => {
  const d = e.notification.data || {}, act = e.action || ''; e.notification.close();
  if (d.test || d.idle) return;
  e.waitUntil(appWindows().then(cs => {
    const c = cs[0];
    if (c) { c.postMessage({ type: 'iv', id: d.id, act }); return c.focus(); }
    return self.clients.openWindow(`./?iv=${encodeURIComponent(d.id || '')}${act ? '&act=' + act : ''}`);
  }));
});
self.addEventListener('notificationclose', e => {
  const d = e.notification.data || {}; if (!d.id) return;
  e.waitUntil(appWindows().then(async cs => {
    if (cs.length) return cs.forEach(c => c.postMessage({ type: 'iv', id: d.id, act: 'close' }));
    const out = (await idb.get('iv-outbox').catch(() => null)) || []; // app closed: the dismissal waits in the outbox
    out.push({ id: uid(), close: d.id, t: Date.now() }); await idb.set('iv-outbox', out.slice(-200));
  }));
});

// Background push: the server only says "now". The line is chosen here from the state the app mirrored to IndexedDB.
// Chromium lets a visible page stand in for the notification; Safari revokes push after notification-less pushes, so it always gets one.
const VISIBLE_EXEMPT = /Chrome\/|Chromium\//.test(navigator.userAgent) && !/iPhone|iPad|iPod/.test(navigator.userAgent);
self.addEventListener('push', e => e.waitUntil((async () => {
  const cs = await appWindows();
  const visible = cs.find(c => c.visibilityState === 'visible');
  if (visible && VISIBLE_EXEMPT) { visible.postMessage({ type: 'iv-tick' }); return; } // the open app shows it as a card
  let entry = null;
  try { entry = await ivOnPush(new Date()); } catch (err) { /* fall through to the quiet placeholder */ }
  if (visible) visible.postMessage({ type: 'iv-tick' }); // the open page picks up the same line as a card
  if (entry) await self.registration.showNotification('Levers', ivNotifOpts(entry));
  else {
    // Every push must show something. Nothing is due (the schedule changed after the server was told): a neutral line that asks nothing, cleared shortly after.
    await self.registration.showNotification('Levers', { body: 'All quiet. Nothing needed from you right now.', tag: 'inner-voice-idle', silent: true, icon: 'icon-192.png', badge: 'icon-192.png', data: { idle: 1 } });
  }
  try { await ivPushSync(true); } catch (err) { /* the next push or app open retries */ }
  if (!entry) { await new Promise(r => setTimeout(r, 4000)); (await self.registration.getNotifications({ tag: 'inner-voice-idle' })).forEach(n => n.close()); }
})()));
self.addEventListener('pushsubscriptionchange', e => e.waitUntil((async () => {
  const snap = await idb.get('state').catch(() => null); if (!snap) return;
  S = migrate(snap); const s = iv(); if (!s.push || !s.push.url || !s.push.endpoint) return; // push was turned off
  const r = await fetch(s.push.url.replace(/\/+$/, '') + '/vapid'); const { key } = await r.json();
  const sub = await self.registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: unb64u(key) });
  s.push.endpoint = sub.endpoint; await idb.set('state', S); await ivPushSync(true); // the app adopts the new endpoint on its next sync
})()));
