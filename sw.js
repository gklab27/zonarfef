// Trabajador de la web: guarda lo último visto para cuando no hay conexión y enseña los avisos
const V = 'zonarfef-1', FIJO = /\.(woff2|webp|png|jpg)$/;
addEventListener('install', e => { skipWaiting(); e.waitUntil(caches.open(V).then(c => c.addAll(['/sin-conexion.html', '/img/logo.png']))); });
addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k !== V) await caches.delete(k); await clients.claim(); })()));
const guarda = async (p, r) => { if (r.ok && r.type === 'basic') { const c = await caches.open(V); await c.put(p, r.clone()); const k = await c.keys(); if (k.length > 160) for (const x of k.slice(2, k.length - 140)) await c.delete(x); } return r; };
addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url); if (q.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/') || u.pathname.startsWith('/tarjeta/')) return;
  if (FIJO.test(u.pathname)) return e.respondWith(caches.match(q).then(r => r || fetch(q).then(x => guarda(q, x))));
  // Páginas, código y datos: siempre lo nuevo; lo guardado, solo si no hay red
  e.respondWith(fetch(q).then(x => guarda(q, x)).catch(async () => (await caches.match(q)) || (q.mode === 'navigate' ? caches.match('/sin-conexion.html') : Response.error())));
});
addEventListener('push', e => { let d; try { d = e.data.json(); } catch { return; } e.waitUntil(registration.showNotification(d.t, { body: d.b, icon: '/img/icono-192.png', badge: '/img/insignia.png', tag: d.k, renotify: !!d.k, data: { u: d.u } })); });
addEventListener('notificationclick', e => { e.notification.close(); const u = new URL(e.notification.data?.u || '/', location.origin).href; e.waitUntil(clients.matchAll({ type: 'window' }).then(l => { const c = l[0]; return c ? c.focus().then(() => c.navigate(u)) : clients.openWindow(u); })); });
