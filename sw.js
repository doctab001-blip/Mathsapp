// Shows reminders sent to this browser. It does not store pages, so the game always loads the newest version.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('push', (e) => {
  let n = {}; try { n = e.data.json(); } catch {}
  e.waitUntil(self.registration.showNotification(n.title || 'Stepping Stone Maths', { body: n.body || '', icon: 'icons/icon-192.png', tag: n.id, data: { id: n.id } }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const id = e.notification.data?.id, url = new URL(`./${id ? `?notice=${encodeURIComponent(id)}` : ''}`, self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then((open) => { const page = open.find((c) => c.url.startsWith(self.registration.scope)); if (!page) return self.clients.openWindow(url); page.postMessage({ notice: id }); return page.focus(); }));
});
