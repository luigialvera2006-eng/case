/* Percorso 3D fino a casa: copia salvata sul telefono, così la pagina si apre anche senza rete.
   - pagina: prima la rete (per ricevere gli aggiornamenti), senza rete la copia salvata.
   - libreria 3D: prima la copia salvata. */
const CACHE = 'percorso-3d-v7';
const FILE = ['./', 'index.html', 'three.min.js', 'citta.js', 'mappa.js', 'laguna.js', 'strada.js', 'font/bricolage-latin-1.woff2', 'font/bricolage-latin-ext-0.woff2', 'font/instrument-latin-3.woff2', 'font/instrument-latin-ext-2.woff2'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k.startsWith('percorso-3d-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  const pagina = req.mode === 'navigate';
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    if (pagina) {
      try {
        const r = await fetch(req, {cache: 'no-store'});
        if (r.ok) c.put('index.html', r.clone());
        return r;
      } catch (err) {
        return (await c.match('index.html')) || Response.error();
      }
    }
    const salvata = await c.match(req, {ignoreSearch: true});
    if (salvata) return salvata;
    const r = await fetch(req);
    if (r.ok) c.put(req, r.clone());
    return r;
  })());
});
