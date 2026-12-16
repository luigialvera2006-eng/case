/* Case Venezia: service worker minimo.
   - index.html: prima la rete (così gli aggiornamenti arrivano), se manca la rete la copia salvata.
   - font, icone, manifest: prima la copia salvata, e intanto si aggiorna da rete.
   Nella copia salvata c'è solo la pagina con i dati cifrati: niente in chiaro. */
const CACHE = 'case-venezia-v1';
const GUSCIO = [
  './',
  'index.html',
  'manifest.webmanifest',
  'apple-touch-icon.png',
  'icon-192.png',
  'icon-512.png',
  'favicon.png',
  'favicon.ico',
  'font/bricolage-latin-1.woff2',
  'font/bricolage-latin-ext-0.woff2',
  'font/instrument-latin-3.woff2',
  'font/instrument-latin-ext-2.woff2'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => Promise.all(GUSCIO.map(u => c.add(new Request(u, {cache: 'reload'})).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k.startsWith('case-venezia-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(new URL('./', self.location).pathname)) return;
  if (url.pathname.includes('/percorso/')) return; // il percorso 3D ha il suo service worker

  const pagina = req.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('/index.html');
  if (pagina) {
    e.respondWith((async () => {
      const c = await caches.open(CACHE);
      try {
        const r = await fetch(req, {cache: 'no-store'});
        if (r.ok) c.put('index.html', r.clone());
        return r;
      } catch (err) {
        return (await c.match('index.html')) || (await c.match('./')) || Response.error();
      }
    })());
    return;
  }

  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const salvata = await c.match(req, {ignoreSearch: true});
    const rete = fetch(req).then(r => { if (r.ok) c.put(req, r.clone()); return r; }).catch(() => null);
    if (salvata) { e.waitUntil(rete); return salvata; }
    return (await rete) || Response.error();
  })());
});
