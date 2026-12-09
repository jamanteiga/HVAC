// Service worker de HVAC: guarda la app en caché para abrirla al instante y sin conexión.
// __V__ lo sustituye la compilación (una caché nueva por versión; las antiguas se borran).
const V = 'hvac-__V__';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k.startsWith(V.split('-')[0] + '-')).map(k => caches.delete(k)))).then(() => self.clients.claim())));
const guarda = (r, res) => { if (res && res.ok) { const c = res.clone(); caches.open(V).then(x => x.put(r, c)); } return res; };
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url); if (u.origin !== location.origin) return;
  if (/\/(ocr|red)\//.test(u.pathname)) return; // datos grandes: solo bajo demanda, sin guardar
  if (r.mode === 'navigate') { // la página: primero la red (así una versión nueva se ve enseguida), caché si no hay conexión
    e.respondWith(fetch(r).then(res => guarda(r, res)).catch(() => caches.match(r).then(m => m || caches.match('./index.html')))); return;
  }
  if (/\/assets\//.test(u.pathname)) { // archivos con hash en el nombre: nunca cambian
    e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => guarda(r, res)))); return;
  }
  e.respondWith(caches.match(r).then(m => { const f = fetch(r).then(res => guarda(r, res)).catch(() => m); return m || f; })); // imágenes: caché y se refresca detrás
});
