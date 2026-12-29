/* Service worker de la BÊTA (dossier /beta/ uniquement).
   Tous les fichiers sont d'abord demandés au réseau : une mise à jour arrive en entier,
   jamais un mélange d'ancien et de nouveau. La copie en cache ne sert que hors connexion. */
const CACHE = 'trading-beta';
self.addEventListener('install', e => { self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(fetch(req, { cache: 'no-cache' })
    .then(res => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); } return res; })
    .catch(() => caches.match(req).then(hit => hit || (req.mode === 'navigate' && !req.url.includes('/guide/') ? caches.match('./index.html') : Response.error()) /* une fiche du guide absente ne doit jamais ouvrir une deuxième appli dans l'appli */)));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    const w = list[0];
    return w ? w.focus() : self.clients.openWindow('./');
  }));
});
