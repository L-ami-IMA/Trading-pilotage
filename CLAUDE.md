# Cran (dépôt Trading-pilotage)

Journal de trading personnel, installé comme appli web depuis GitHub Pages, avec ordres cTrader et un robot cloud.
Écrans : Préparer · Graphique · Accueil · Journal · Évolution. Tout est en français.
Ses données (fiches, analyses, captures, clés cTrader) restent sur son téléphone, dans IndexedDB. Le dépôt est PUBLIC.

## Au début d'une séance

1. Lire `notes/etat.md` : ce qui est en service, ce qui l'attend, ce qu'il a décidé.
2. Avant de toucher un sujet, lire son fichier (tableau « Où lire quoi »). Seulement celui-là.
3. Un nom en majuscules cité quelque part (« JOURS FERMÉS ») : `grep -rn "JOURS FERMÉS" notes/`.

## Avec lui

- Tutoiement, phrases courtes, pas de jargon : il lit sur son téléphone et ne code pas.
- Du concret : ce qui change, ce qui n'a pas été testé, UNE question à la fois.
- Nouvel écran : le montrer en image, avant / après, surtout pour les ordres.
- Vérifier soi-même la fiabilité du code, sans attendre qu'il le demande ni seulement relayer l'avis d'un autre.
- Dire clairement « essayé ici seulement » tant qu'il ne l'a pas vu sur son téléphone.

## À ne jamais casser

**Ordres** (l'appli envoie de vrais ordres)
- JAMAIS deux ordres pour une entrée. JAMAIS « fait » sans l'avoir relu chez cTrader.
- Réponse perdue = la demande est peut-être passée : relire cTrader, et ne rien renvoyer avant 45 s (`LOST_MS`), elle peut encore arriver.
- Pas de prix neuf, réseau coupé ou doute = rien ne part.
- Sécurités à ne pas toucher sans son accord : stop obligatoire, appui maintenu 0,8 s (2 s hors règles), `ordTapGuard`,
  bouton jamais redessiné sous le doigt, compte réel refusé sauf case cochée.
- Modifier une position chez cTrader : toujours envoyer le stop ET l'objectif (un champ absent = supprimé). Une seule porte : `ordAmendPos`.
  Une entrée est annoncée SANS son stop, qui arrive juste après : `ordKnown` avant d'y toucher.
- Un stop ne recule jamais tout seul. Le robot ne ferme une position que pour l'heure de sortie ou le filet.

**Données**
- Rien ne se perd sans le demander : brouillons, tracés, fiches. Restaurer une sauvegarde JSON REMPLACE tout.
- Son point de départ (`settings.zr`, une seule fois) ne se déplace pas et ne s'efface JAMAIS, même s'il le demande à chaud : c'est sa règle du 26/12.
- Pendant une synchro, relire la fiche avant d'écrire. Nouvelle clé de `CT` liée à un compte = l'ajouter à `CT_PER`.
- Dépôt public : jamais de clé, de mot de passe, de vraie fiche, de vraie capture, de vraies bougies, ni de numéro de compte ou d'adresse mail.
- Jamais d'attribut `onclick="…"` (bloqué) : `data-do`. Jamais un fichier recopié sans contrôle (`secData`).

**Noms à ne pas changer** (sinon données ou ordres perdus) : bases `tradingPilotage…`, étiquette d'ordre `Trading-pilotage`,
robot `TradingPilotage`, caches `trading-vN`, adresse du dépôt, et `id`, `start_url`, `scope` du manifeste.
Nouveau logo = de NOUVEAUX noms de fichiers. Ne jamais lui dire de désinstaller l'appli : ses données sont dedans.

**Ses règles de trading** : ne rien changer sans son accord explicite (contre-tendance, qualité du setup, seuils, limites).
Il ne travaille que le prix : aucun indicateur type RSI. Pas de blocage sans raison : question ou rappel, pas de refus.

## Ce qui demande son accord

| Quoi | Règle |
|---|---|
| `beta/`, `tests/`, `outils/`, notes | peut partir sans demander (accord du 19/12/2026 pour ce qui ne touche pas la vraie appli) |
| La vraie appli : `index.html`, `css/`, `js/`, `sw.js`, icônes, manifeste | demander à chaque fois ; un accord vaut pour UNE publication |
| Robot (`robot/`) | demander, vérifier qu'il compile (GitHub, « Robot »), et lui dire ce qu'il doit réinstaller (il n'aura bientôt plus de PC) |

## Le dépôt

- Racine (`index.html`, `css/`, `js/`, `sw.js`) : version en service, GÉNÉRÉE par `python3 outils/publier-beta.py`. Ne jamais la modifier à la main.
  `sw.js` de la racine ignore `/beta/` et ne supprime que ses propres caches.
- `beta/` : là où l'on travaille. Même code, base séparée (`tradingPilotageBeta`) ; `IS_BETA` (`01-base.js`) est vrai sous `/beta/`.
  - `beta/index.html` : les écrans. `beta/css/app.css` : le style (le téléphone d'abord). `beta/css/large.css` : tablettes et ordinateur seulement, jamais appliqué sur un téléphone.
  - `beta/js/NN-nom.js` : chargés dans l'ordre des numéros. Scripts classiques, pas de modules : mêmes variables globales partout.
  - Un appel au chargement ne peut utiliser que des fichiers déjà chargés ; sinon il va dans `99-demarrage.js`.
  - Nouveau fichier : un numéro avant 99, une ligne dans `beta/index.html`, puis les contrôles rapides (aucun nom déclaré deux fois).
  - `beta/sw.js` : tout est demandé au réseau d'abord, la copie ne sert que hors ligne.
- `robot/` : le cBot C# et `miroir-test.js`, sa copie en JS. `tests/` : les essais. Ni l'un ni l'autre ne sont chargés par l'appli.

## Où lire quoi

Chaque fichier de code commence par un en-tête qui dit ce qu'il fait. Les notes disent pourquoi, et les pièges déjà rencontrés.

| Tu touches à… | Code (`beta/js/`) | Lire |
|---|---|---|
| Graphique, traits, unités de temps, couleurs, second regard, notes écrites, brouillon / au propre / ancien, « Annuler », zone, mesurer, petite vue, endroit montré, trait qui suit le prix | 23, 27, 42, 46, 47, 63, 69, 78 à 81, 83, 84 | `notes/graphique.md` |
| Ordres, lignes, positions, exposition, garde-fous, réserve | 21, 24 à 27, 41, 48 à 51, 61, 62, 64, 75 | `notes/ordres.md` (« Fiabilité » d'abord) |
| Mode scalp | 85 (et 24, 51, 62, 64) | `notes/ordres.md`, « Le mode scalp » |
| Gains protégés (ligne d'arrêt qui monte, semaine, mois, année) | 89 (et 09, 18, 26, 48, 62, 64) | `notes/ordres.md`, « Tes gains protégés » |
| Filet contre les doublons (une entrée = un seul ordre) | 90 (et 25, 64) | `notes/ordres.md`, « LE FILET » |
| Robot cloud | `robot/` et 25, 27, 48, 51, 64 | `notes/robot.md`, puis `notes/ordres.md` |
| Accueil, Préparer, Journal, Évolution, Réglages, idées, film, icônes, compte FTMO | 02 à 06, 08 à 16, 28 à 35, 39, 40, 45, 52 à 55, 65 à 67, 72 à 74, 76, 77, 86 à 88, 91 | `notes/ecrans.md` |
| Photos, lecture d'une UT, éditeur de captures | 01 (`openLightbox`), 17, 43, 44, 70, 71 | `notes/photos.md` |
| « ? » et guide (un écran ou une règle change = relire sa fiche) | 82, `beta/guide/`, `outils/guide-images.py` | `notes/ecrans.md`, « Le « ? » et le guide » |
| Envies, phrases, bilan, plan du jour, mise | 18, 19, 36 à 38, 57, 58 | `notes/comportement.md` |
| Sauvegarde, repartir à zéro, clé cTrader, coupures, tracés entre appareils | 01, 07, 56, 59, 60, 68 | `notes/donnees.md` |
| Sécurité : fichiers reçus, ce que la page a le droit d'exécuter, clés oubliées | 92 (et 07, 10, 22, 59, 60) | `notes/donnees.md`, « SÉCURITÉ » |
| Essais : lancer, compléter, comprendre un échec | `tests/` | `notes/essais.md`, `tests/README.md` |
| Quand et pourquoi une chose a été décidée | | `notes/historique.md` (archive, seulement au besoin) |

## Esprit visuel (tout écran, nouveau ou refait)

- Évident sans interpréter. Refaire un écran : lister d'abord ce que l'ancien disait, puis lui dire ce qui est enlevé et pourquoi.
- Un dessin par écran, qui dit l'essentiel : anneau (Accueil), piste (Préparer), frise (Journal), pente (Évolution),
  rail objectif / entrée / stop (ordres). Rien ne récompense le nombre de trades.
- Une couleur = un sens : vert = règle tenue ou objectif, rouge = écart ou stop, bleu = entrée, à faire ou en cours,
  orange = en attente ou attention, cyan ▲ achat, violet ▼ vente. Un résultat s'écrit en blanc, jamais en vert ou rouge.
  Seule exception, sa demande : les horaires des marchés (vert ouvert, rouge fermé, orange maintenance).
- Onglet ouvert = gris-bleu clair, bleu plein = ce qu'on touche. Niveaux toujours dans l'ordre Stop, Entrée, Objectif. Nouvel écran = une ligne dans `tests/accord.py`.
- Rien de criard : jouer sur l'épaisseur, les tirets, les nuances. Il règle lui-même les couleurs de ses UT.
- Surfaces sombres sans cadres imbriqués, coins 13 à 22 px, icônes au trait (`cvIc`, `hmIc`, `ppIc`, `ieIc`), pas d'emojis visibles.
- Tout sous le pouce, UN gros bouton par écran, touches ≥ 40 px, une info à un seul endroit.
- Un retour (visuel + vibration) à chaque toucher ; rien ne bouge sous le doigt.
- Après une réponse, la suite est entière à l'écran (`flSee`, 77) ; déjà visible = rien ne bouge. Nouveau parcours = une ligne dans `tests/enchaine.py`.
- États d'un ordre, mots exacts : « Attend un prix », « Attend ta ligne », « En réserve ». Montants sans décimales inutiles (`fmM`).
- UT des fiches : W1, D1, H3, H1, M15, M5. Le graphique a en plus 4H, M10, M2. La clé s'écrit « 4H », JAMAIS « H4 » (converti en H3).

## Faire un changement

1. Regarder l'existant : captures de l'écran, défauts vus. Un défaut se reproduit AVANT d'être corrigé.
2. Modifier `beta/` seulement.
3. Contrôles rapides : `python3 outils/controles.py` (1 min 30).
4. Essais du sujet : `python3 tests/tout.py ordres fiabilite` (noms dans `tests/README.md`). Nouveau geste ou écran = nouvel essai.
   - Ordres, lignes ou exposition touchés : ajouter `multi`, puis `coherence`, `reserve`, `robot6` et `pannes` (5 à 9 min chacun, un par commande).
   - L'heure des essais est FIXE (un mercredi à 15 h 10, `tests/base.py`) : un échec est un vrai échec, à toute heure.
5. Envoyer `beta/`. GitHub lance alors TOUTE la série (`.github/workflows/essais.yml`, environ 15 min) : attendre le résultat.
   Gros changement : l'envoyer d'abord sur une branche `essai/…`, puis sur `main` une fois vert.
6. Mettre les notes à jour (ci-dessous).

**Publier** (avec son accord, et seulement si la bêta est VERTE sur GitHub) : `python3 tests/miseajour.py` (4 min) AVANT `python3 outils/publier-beta.py`.
Deux commits : la bêta, puis « Publication ». Les fiches faites dans la bêta ne suivent pas. L'adresse GitHub Pages
n'est pas joignable d'ici : la mise en ligne se vérifie sur son téléphone.

## Tenir les notes

- Ce fichier : des règles, moins de 200 lignes, aucune date de publication ni récit. S'il grossit, déplacer vers `notes/`.
- `notes/etat.md` : seulement le présent. On REMPLACE, on n'empile pas ; ce qui est fait en sort.
- Fichier du sujet : corriger le paragraphe existant ; ce qui n'est plus vrai s'efface (git garde l'ancien).
- `notes/historique.md` : une ligne par publication, en tête de liste.
