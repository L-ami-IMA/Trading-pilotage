/* Service worker de la version en service (généré par outils/publier-beta.py — ne pas modifier à la main).
   Tous les fichiers sont d'abord demandés au réseau : une mise à jour arrive en entier, jamais un mélange
   d'ancien et de nouveau code. La copie en cache ne sert que hors connexion.
   La bêta (dossier beta/) a son propre service worker et son propre cache : on n'y touche pas. */
const CACHE = 'trading-v2';
const FILES = ['./', './index.html', './manifest.webmanifest', './css/app.css', './js/01-base.js', './js/02-activation.js', './js/03-analyses.js', './js/04-preparation.js', './js/05-journal-bilan.js', './js/06-analytique.js', './js/07-sauvegarde.js', './js/08-ergonomie.js', './js/09-etat-session.js', './js/10-photo-cloture-semaine.js', './js/11-saisie-blocs.js', './js/12-calculs-etat.js', './js/13-multi-ut.js', './js/14-suivi-direct.js', './js/15-sortie-lecture-stats.js', './js/16-style-pwa.js', './js/17-editeur-captures.js', './js/18-friction-faits.js', './js/19-exposition-situations.js', './js/20-fluidite.js', './js/21-ctrader.js', './js/22-stop-suiveur.js', './js/23-graphique.js', './js/24-ordres.js', './js/99-demarrage.js', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './favicon.png'];

self.addEventListener('install', e => {
  /* copie hors ligne de tous les fichiers ; un échec réseau ici n'empêche pas l'installation */
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(f => c.add(new Request(f, { cache: 'no-cache' })).catch(() => {})))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('trading-v') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (new URL(req.url).pathname.includes('/beta/')) return;
  e.respondWith(fetch(req, { cache: 'no-cache' })
    .then(res => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req.mode === 'navigate' ? './index.html' : req, copy)); } return res; })
    .catch(() => caches.match(req.mode === 'navigate' ? './index.html' : req).then(hit => hit || (req.mode === 'navigate' ? caches.match('./') : Response.error()))));
});

/* toucher une alerte de style ramène dans l'app */
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    const w = list[0];
    return w ? w.focus() : self.clients.openWindow('./');
  }));
});
