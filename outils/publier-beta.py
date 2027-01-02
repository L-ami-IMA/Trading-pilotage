#!/usr/bin/env python3
"""Publie la bêta (beta/) comme version en service (racine du dépôt).

Usage : python3 outils/publier-beta.py   (depuis la racine du dépôt)

- Copie beta/css, beta/js et beta/guide à la racine (les anciens fichiers de la racine sont remplacés en entier).
- Racine index.html = beta/index.html, avec : manifeste de l'appli installée, titre sans « β », sans bandeau BÊTA.
- Racine sw.js : tout demandé au réseau d'abord (une mise à jour arrive en entier, jamais un mélange),
  copie de chaque fichier gardée pour l'usage hors ligne, cache « trading-v<N+1> » (les anciens trading-v* sont effacés),
  ne touche jamais à /beta/.
- La base de données ne change pas : à la racine, IS_BETA est faux → base « tradingPilotageClean » (les vraies données).
- manifest-tablette.webmanifest = manifest.webmanifest sans « orientation » (la tablette tourne). La page le choisit elle-même (`TABLETTE`) ;
  un téléphone garde manifest.webmanifest, portrait. Même `id`, mêmes adresses : c'est la même appli.
- Ne touche ni à manifest.webmanifest, ni aux icônes, ni au dossier beta/.
"""
import base64, hashlib, json, os, re, shutil, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
B = os.path.join(ROOT, 'beta')
# Une tablette : au moins 540 de côté court ET pas tout en longueur (un téléphone fait 2 pour 1, une tablette moins de 1,8 ; même bloquée en portrait au milieu de l'écran, elle fait 551 x 720).
# Dans la page, pas dans un fichier js : Chrome lit le manifeste dès le chargement.
TABLETTE = "<script>{const a=Math.min(screen.width,screen.height),b=Math.max(screen.width,screen.height);if(a>=540&&b/a<1.9)document.querySelector('link[rel=manifest]').href='manifest-tablette.webmanifest'}</script>"

def main():
    html = open(os.path.join(B, 'index.html'), encoding='utf-8').read()
    n = 0
    html, k = re.subn(r'<title>β · ', '<title>', html); n += k
    html, k = re.subn(r'(<link rel="icon"[^>]*>)', lambda m: '<link rel="manifest" href="manifest.webmanifest">\n' + TABLETTE + '\n' + m[1], html, count=1); n += k
    html, k = re.subn(r'\s*<div class="beta-flag">[^<]*</div>', '', html); n += k
    sha = 'sha256-' + base64.b64encode(hashlib.sha256(TABLETTE[8:-9].encode()).digest()).decode()  # le seul script écrit dans la page : autorisé par son empreinte
    html, k = re.subn(r"script-src 'self'", lambda m: f"script-src 'self' '{sha}'", html); n += k
    if n != 4: sys.exit(f'index.html : transformations attendues 4, faites {n} — vérifier beta/index.html')
    for d in ('css', 'js', 'guide'):
        dst = os.path.join(ROOT, d)
        if os.path.isdir(dst): shutil.rmtree(dst)
        shutil.copytree(os.path.join(B, d), dst)
    open(os.path.join(ROOT, 'index.html'), 'w', encoding='utf-8').write(html)

    m, k = re.subn(r'\n\s*"orientation": "portrait",', '', open(os.path.join(ROOT, 'manifest.webmanifest'), encoding='utf-8').read())
    if k != 1 or 'orientation' in json.loads(m): sys.exit('manifest.webmanifest : « orientation » attendu une fois')
    open(os.path.join(ROOT, 'manifest-tablette.webmanifest'), 'w', encoding='utf-8').write(m)

    js = sorted(os.listdir(os.path.join(ROOT, 'js')))
    G = os.path.join(ROOT, 'guide'); guide = sorted('./guide/' + os.path.relpath(os.path.join(d, f), G) for d, _, F in os.walk(G) for f in F)
    old = open(os.path.join(ROOT, 'sw.js'), encoding='utf-8').read()
    m = re.search(r"trading-v(\d+)", old); ver = int(m.group(1)) + 1 if m else 2
    files = ['./', './index.html', './manifest.webmanifest', './manifest-tablette.webmanifest', './css/app.css', './css/large.css'] + [f'./js/{f}' for f in js] + guide + ['./cran-192.png', './cran-512.png', './cran-maskable-512.png', './cran-favicon.png']
    sw = f"""/* Service worker de la version en service (généré par outils/publier-beta.py — ne pas modifier à la main).
   Tous les fichiers sont d'abord demandés au réseau : une mise à jour arrive en entier, jamais un mélange
   d'ancien et de nouveau code. La copie en cache ne sert que hors connexion.
   La bêta (dossier beta/) a son propre service worker et son propre cache : on n'y touche pas. */
const CACHE = 'trading-v{ver}';
const FILES = {files!r};

self.addEventListener('install', e => {{
  /* copie hors ligne de tous les fichiers ; un échec réseau ici n'empêche pas l'installation */
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(f => c.add(new Request(f, {{ cache: 'no-cache' }})).catch(() => {{}})))).then(() => self.skipWaiting()));
}});

self.addEventListener('activate', e => {{
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('trading-v') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
}});

self.addEventListener('fetch', e => {{
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const path = new URL(req.url).pathname, home = new URL('./', self.location).pathname;
  if (path.includes('/beta/')) return;
  /* l'appli elle-même, et elle seule : une autre page (guide, essai de l'API) prenait sa place dans la copie hors ligne */
  const app = req.mode === 'navigate' && (path === home || path === home + 'index.html');
  e.respondWith(fetch(req, {{ cache: 'no-cache' }})
    .then(res => {{ if (res.ok) {{ const copy = res.clone(); caches.open(CACHE).then(c => c.put(app ? './index.html' : req, copy)); }} return res; }})
    .catch(() => caches.match(app ? './index.html' : req).then(hit => hit || (app ? caches.match('./') : Response.error()))));
}});

/* toucher une alerte de style ramène dans l'app */
self.addEventListener('notificationclick', e => {{
  e.notification.close();
  e.waitUntil(self.clients.matchAll({{ type: 'window', includeUncontrolled: true }}).then(list => {{
    const w = list[0];
    return w ? w.focus() : self.clients.openWindow('./');
  }}));
}});
"""
    open(os.path.join(ROOT, 'sw.js'), 'w', encoding='utf-8').write(sw)
    print(f'Publié : index.html + css/ + {len(js)} fichiers js/ ; sw.js → trading-v{ver}')

if __name__ == '__main__':
    main()
