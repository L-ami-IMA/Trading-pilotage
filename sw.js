/* Service worker de la version en service (généré par outils/publier-beta.py — ne pas modifier à la main).
   Tous les fichiers sont d'abord demandés au réseau : une mise à jour arrive en entier, jamais un mélange
   d'ancien et de nouveau code. La copie en cache ne sert que hors connexion.
   La bêta (dossier beta/) a son propre service worker et son propre cache : on n'y touche pas. */
const CACHE = 'trading-v40';
const FILES = ['./', './index.html', './manifest.webmanifest', './manifest-tablette.webmanifest', './css/app.css', './css/large.css', './js/01-base.js', './js/02-activation.js', './js/03-analyses.js', './js/04-preparation.js', './js/05-journal-bilan.js', './js/06-analytique.js', './js/07-sauvegarde.js', './js/08-ergonomie.js', './js/09-etat-session.js', './js/10-photo-cloture-semaine.js', './js/11-saisie-blocs.js', './js/12-calculs-etat.js', './js/13-multi-ut.js', './js/14-suivi-direct.js', './js/15-sortie-lecture-stats.js', './js/16-style-pwa.js', './js/17-editeur-captures.js', './js/18-friction-faits.js', './js/19-exposition-situations.js', './js/20-fluidite.js', './js/21-ctrader.js', './js/22-stop-suiveur.js', './js/23-graphique.js', './js/24-ordres.js', './js/25-lignes.js', './js/26-positions.js', './js/27-suivi-lignes.js', './js/28-accueil.js', './js/29-preparer.js', './js/30-journal.js', './js/31-evolution.js', './js/32-position-ailleurs.js', './js/33-lecture-graphique.js', './js/34-partir-analyse.js', './js/35-confrontation.js', './js/36-envie.js', './js/37-apprendre.js', './js/38-plan-jour.js', './js/39-origine.js', './js/40-film.js', './js/41-suiveur.js', './js/42-second-regard.js', './js/43-photo.js', './js/44-photo-auto.js', './js/45-reglages.js', './js/46-ut-palette.js', './js/47-menu-rond.js', './js/48-ligne-arret.js', './js/49-desarmees.js', './js/50-jours-fermes.js', './js/51-garde-fous.js', './js/52-idees.js', './js/53-attentes.js', './js/54-fiche-unique.js', './js/55-lectures.js', './js/56-entretien.js', './js/57-bilan-faits.js', './js/58-paroles.js', './js/59-reprise.js', './js/60-traces.js', './js/61-plusieurs.js', './js/62-exposition.js', './js/63-notes.js', './js/64-reserve.js', './js/65-icones.js', './js/66-lire-idee.js', './js/67-ftmo.js', './js/68-depart.js', './js/69-etats.js', './js/70-lecture-ut.js', './js/71-zoom-photo.js', './js/72-faits-plan.js', './js/73-portee.js', './js/74-ecrire-face.js', './js/75-ligne-armee.js', './js/76-journal-etapes.js', './js/77-suite.js', './js/78-annuler.js', './js/79-zone.js', './js/80-mesurer.js', './js/81-petite-vue.js', './js/82-aide.js', './js/83-montrer.js', './js/84-suivre.js', './js/85-scalp.js', './js/86-effacer.js', './js/87-silhouettes.js', './js/88-film-direct.js', './js/89-gains.js', './js/89-reponses.js', './js/90-doublon.js', './js/91-horaires.js', './js/92-securite.js', './js/99-demarrage.js', './guide/accueil.html', './guide/confrontation.html', './guide/demarrer.html', './guide/droit.html', './guide/en-cours.html', './guide/gains.html', './guide/graphique.html', './guide/guide.css', './guide/guide.js', './guide/img/a-absence.png', './guide/img/a-etat.png', './guide/img/a-montre.png', './guide/img/b-accueil.png', './guide/img/d-paliers.png', './guide/img/e-attentes.png', './guide/img/e-position.png', './guide/img/e-suiveur.png', './guide/img/ecran.png', './guide/img/g-ecran.png', './guide/img/g-grand.png', './guide/img/g-outils.png', './guide/img/g-roue.png', './guide/img/g-trait.png', './guide/img/gains.png', './guide/img/j-film.png', './guide/img/j-finies.png', './guide/img/j-regles.png', './guide/img/lieux.png', './guide/img/miroir.png', './guide/img/orange.png', './guide/img/p-attends.png', './guide/img/p-marche.png', './guide/img/p-trade.png', './guide/img/perte.png', './guide/img/plan.png', './guide/img/r-etat.png', './guide/img/rouge.png', './guide/img/s-regler.png', './guide/img/t-entree.png', './guide/img/t-hors.png', './guide/img/t-ligne.png', './guide/img/t-lot.png', './guide/img/t-reserve.png', './guide/img/t-sortie.png', './guide/img/t-ticket.png', './guide/img/tete.png', './guide/img/vert.png', './guide/index.html', './guide/journal.html', './guide/ordre.html', './guide/preparer.html', './guide/robot.html', './guide/scalp.html', './cran-192.png', './cran-512.png', './cran-maskable-512.png', './cran-favicon.png'];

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
  const path = new URL(req.url).pathname, home = new URL('./', self.location).pathname;
  if (path.includes('/beta/')) return;
  /* l'appli elle-même, et elle seule : une autre page (guide, essai de l'API) prenait sa place dans la copie hors ligne */
  const app = req.mode === 'navigate' && (path === home || path === home + 'index.html');
  e.respondWith(fetch(req, { cache: 'no-cache' })
    .then(res => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(app ? './index.html' : req, copy)); } return res; })
    .catch(() => caches.match(app ? './index.html' : req).then(hit => hit || (app ? caches.match('./') : Response.error()))));
});

/* toucher une alerte de style ramène dans l'app */
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    const w = list[0];
    return w ? w.focus() : self.clients.openWindow('./');
  }));
});
