// Keeps a copy of the app's screens and fonts on the phone so it opens instantly.
// Your data and photos always come fresh from the database.
const CACHE = 'sa-v2'
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(['/', '/manifest.webmanifest', '/icon-192.png']))) })
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())))
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url)
  if (e.request.method !== 'GET' || u.hostname.endsWith('supabase.co') || u.pathname.startsWith('/api/')) return
  // Pages: try the network first so updates show up, fall back to the saved copy offline.
  if (e.request.mode === 'navigate') { e.respondWith(fetch(e.request).catch(() => caches.match('/'))); return }
  // Scripts, styles, fonts, map tiles: use the saved copy, refresh it in the background.
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(e.request)
    const net = fetch(e.request).then(r => { if (r.ok || r.type === 'opaque') c.put(e.request, r.clone()); return r }).catch(() => hit)
    return hit || net
  }))
})

// Phone notifications (new note, partner added something, this day, countdowns)
self.addEventListener('push', e => {
  const d = e.data ? e.data.json() : {}
  e.waitUntil(self.registration.showNotification(d.title || 'S · A', { body: d.body, icon: '/icon-192.png', badge: '/icon-192.png', data: { url: d.url || '/' } }))
})
self.addEventListener('notificationclick', e => {
  e.notification.close()
  const url = e.notification.data?.url || '/'
  e.waitUntil(clients.matchAll({ type: 'window' }).then(ws => { const w = ws[0]; if (w) { w.focus(); return w.navigate(url) } return clients.openWindow(url) }))
})
