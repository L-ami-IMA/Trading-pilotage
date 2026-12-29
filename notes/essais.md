# Vérifier un changement

> Liste des essais, un par un : `tests/README.md`. Ici : comment s'en servir, les pièges, et les résultats passés.

## Les essais automatiques (GitHub)

- À chaque envoi sur `main` (sauf notes seules) ou sur une branche `essai/…`, GitHub lance tout : contrôles rapides, plus de 60 essais en 12 groupes, compilation du robot. Rouge = GitHub lui écrit un mail.
  Fichier : `.github/workflows/essais.yml`. Un nouvel essai s'ajoute à la fois dans `tests/tout.py` et dans un des groupes.
- Lire un résultat d'ici : `gh api "repos/L-ami-IMA/Trading-pilotage/actions/runs?per_page=5"`, puis `…/runs/<n°>/jobs` et `…/jobs/<n°>/logs`. En cas d'échec, les images des écrans sont gardées 5 jours.
- Un essai raté est refait une fois. S'il passe alors : « Instable », à regarder quand même.
- ATTENTION : ça prévient, ça ne bloque pas. Un envoi sur la racine est en ligne tout de suite, vert ou rouge. D'où la règle : ne publier qu'une bêta déjà verte.
- `outils/controles.py` : code lisible, fichiers branchés, hors-ligne complet, aucune clé dans le dépôt, noms uniques, `CLAUDE.md` sous 200 lignes.
- ROBOT : `outils/robot/TradingPilotage.csproj` compile `robot/TradingPilotage.cs` avec le kit officiel de cTrader (`cTrader.Automate`), sans PC. Ça dit que le code se compile, pas qu'il se comporte bien.
- L'HEURE FIXE (`FIXE`, `horloge`, dans `base.py`) : les prix inventés et les horaires suivaient l'heure réelle, d'où des échecs la nuit et le week-end. `QUAND=maintenant` = la vraie heure ; `QUAND=2026-12-24T23:50` = ce moment-là.
  Un essai qui ouvre sa propre page doit appeler `horloge(ctx)`. La police est la même partout (Inter), sinon des mots « débordent » à tort sur GitHub.
- UN ESSAI QUI PASSE DOIT SAVOIR ÉCHOUER (29/12) : `pouce` comptait les ordres avec `m.payloadType` alors que `__FK.log` contient `[type, contenu]` : il ne pouvait jamais échouer. Pour un contrôle important, abîmer exprès le code dans une copie et vérifier que l'essai le voit. Ordres partis : `__FK.log.filter(m=>m[0]===2106)`.
- Second regard : avec du bruit au hasard, un canal descendant est pris pour un biseau 2 fois sur 8. Limite connue ; l'essai prend un bruit où il est net.

## Mode d'emploi et résultats passés

> Écrit avant l'heure fixe et GitHub (26/12/2026). Tout ce qui parle d'échecs « à cette heure-là », de `DECAL` ou de marché fermé ne se produit plus.

Servir le dossier parent avec `python3 -m http.server`, ouvrir `/trading-pilotage/` et `/trading-pilotage/beta/`
dans un navigateur sans tête : aucune erreur au chargement, mêmes écrans dans les deux versions.
Avant une publication : `python3 tests/miseajour.py` (4 min), AVANT `outils/publier-beta.py`. L'ancienne version (HEAD) tourne, écrit fiches, traits, réglages et brouillons, puis ses fichiers sont remplacés au même endroit :
mêmes fiches, six écrans, graphique, aucun ordre touché, hors ligne, retour en arrière. Son serveur répond comme GitHub Pages (ETag, 10 min de cache) : `http.server` compare les dates et mélange ancien et nouveau code.

**Essais automatiques : dossier `tests/` (22/12, son accord ; mode d'emploi dans `tests/README.md`)**. Ne pas les refaire : les lancer, les compléter.
- `python3 tests/tout.py` = tout (plus de 20 min : à lancer par groupes, la commande est limitée à 10 min) ; `python3 tests/tout.py ordres editeur` = seulement ceux-là.
  Le 24/12 à 2 h, tout passe : accueil, plan 41, preparer 53, confrontation 98, comportement 79, journal 35, arret 26, onglets 36, fiabilite 26, suiveur 32, origine 30, regard 99, mise 14, couleurs 41, historique 11, plein 90, film 46, memoire 30,
  evolution 35, ordres 103, editeur 53, photo 56, auto 44, pouce 61, rond 83, multi 17, ligne 24, respiration 45, robot4 58, reglages 92, robot, publication ; `node tests/zones.js` 24 ; `node tests/noms.js`. Relancé en entier le 24/12 en début d'après-midi : tout passe.
  Relancé en entier le 24/12 au soir après la v5, puis après les tests de solidité : TOUT passe (garde 88, feries 30, robot4 58, ordres 103, pannes 30, calculs 13…). Le C# n'est toujours pas compilé ici : seul son miroir est essayé.
  Relancé en entier dans la nuit du 24 au 25/12 avec la fiche unique (`idees` 91 depuis le 25/12, preparer 56, confrontation 98, photo 54, publication…) : TOUT passe, plus 1 600 gestes au hasard (téléphone, 360 px, sans cTrader, en Stop), aucune erreur.
  Le 25/12 vers 3 h, après l'entretien, le bilan et les mots (`entretien` 88, `paroles` 67) : toute la série repassée, tout passe. `preparer.py` peut échouer quand deux ou trois séries tournent en même temps : le relancer seul.
  `feries.py` échouait la nuit d'un vendredi (son faux jour férié tombait sur le week-end) : c'était l'essai, corrigé.
  `tout.py` signale les échecs depuis le 25/12 (« <<< ÉCHEC », « À REGARDER ») : avant, « échecs 1 » d'`ordres` passait inaperçu (l'essai comptait les boutons de la liste, pas un défaut de l'appli).
  Le 25/12 vers 9 h 30, après les tracés entre appareils (`traces` 59, puis 68) : toute la série repassée. `idees` (« deux à l'écran, une au bord ») et `regard` (360 px, canal descendant) échouent à cette heure-là, À L'IDENTIQUE sur l'ancien code : prix inventés, à figer un jour avec `__FK.path`.
  Le 25/12 vers 13 h 30 : `pouce` tombait à cette heure-là (son toucher finissait sous le bouton DAX), corrigé dans l'essai ; `idees` toujours comme dit plus haut.
  Le 25/12 au soir, après le robot v6 (`robot6` 93, `reserve` 122) : toute la série des ordres repassée, plus 10 suites de 70 événements au hasard (appli et robot ouverts, fermés, arrêtés) : jamais deux entrées pour une, jamais plus que la ligne d'arrêt.
  `feries` (« sans horaires, D1 ») échoue ce vendredi soir, À L'IDENTIQUE sur l'ancien code : instrument sans horaires connus, dessin D1 seulement, marché fermé. À regarder : défaut de l'essai ou du dessin ?
  Le 25/12 vers 23 h, vendredi, marché fermé : `multi` (« quatre cassures »), `ligne` (« la cassure part ») et `origine` (« aucun prix coupé », film pas dessiné) échouent À L'IDENTIQUE sur l'ancien code ; ils passaient dans la soirée.
  Le 26/12 vers 1 h (marché fermé) : `multi` et `ligne`, mêmes deux échecs qu'à 23 h ; `pouce` visait un prix hors de l'écran à cette heure-là, corrigé dans l'essai.
- MARCHÉ FERMÉ (nuit, week-end) : `DECAL=-10 python3 tests/tout.py multi ligne origine confrontation…` fait croire à l'appli qu'il est 10 h plus tôt (26/12). `multi`, `ligne`, `origine`, `confrontation` (−10) et `feries` (−24) passent ainsi : leurs échecs de nuit étaient ceux des essais. `reprise` : sans `DECAL`.
- `pannes.py` (environ 5 min) et `calculs.py` (1 min) ajoutés le 24/12 ; `hasard.py` accepte une taille d'écran (`320x640`, `844x390`) et rouvre l'appli quand « retour » la quitte. Plus de 7 000 gestes au hasard ce soir-là, sur quatre tailles d'écran : aucune erreur.
- LE FAUX SERVEUR NE DIT QUE CE QU'ON LUI A APPRIS : l'audit du 29/12 a trouvé 11 défauts sur des messages qu'il n'envoyait pas. Nouvelle demande à cTrader = lire dans sa documentation TOUT ce qu'il peut répondre, et l'imiter. `marche.js` annonçait le suiveur par 2126 au lieu de 2107.
- Pannes voulues en plus : `__FK.tunnel()` / `retour()` (prise morte, ce qui y a été écrit part au retour), `cutAcc`, `cancelRej`.
- Durées : `regard.py` plus de 4 min, `origine.py` et `fiabilite.py` environ 3 min ; les lancer avec un délai large. `accueil.py` « prix en direct bouge » échoue de temps en temps par coïncidence du faux prix : relancer.
  Comparer à l'ancien code : `git worktree add /tmp/avant/trading-pilotage HEAD` (le dossier doit garder ce nom), puis `git worktree remove --force`.
- Un essai qui échoue seulement à certaines heures : les prix inventés dépendent de l'heure. Le relancer sur un ancien commit (`git worktree`) avant d'accuser le dernier changement, puis fixer les prix avec `__FK.path` (fait le 23/12 à minuit dans `fiabilite.py`).
  Après minuit, `base.py` se place en fin d'après-midi (`FUSEAU`).
- Tout est inventé (faux cTrader `faux-ctrader.js`, fiches de `donnees.js`), en français, 412 × 915 au doigt ; aussi 360, 320, 768 et le paysage. Images dans `/tmp/essais`, jamais dans le dépôt.
- Nouvel écran ou nouveau geste = nouvel essai dans `tests/`. Dépôt public : jamais de clé, de vraie fiche, de vraie capture ni de bougies relevées dessus.
- Avant / après pour lui montrer : `tests/captures_ordres.py <préfixe>` (graphique et ticket), puis `tests/planche.py`.
- Ticket sans fiche dans un essai : `trois(p)` (dans `base.py`) remplit les trois touches.
- Pannes voulues du faux serveur : `__FK.lose` (ordre passé, réponse perdue), `noClose`, `noCancel`, `reject`, `badAuth`, `badRec`.
- Prix imposé, cohérent dans le temps : `__FK.path = minute => prix` ; ordres d'une position : `__FK.orders[posId]` (2183), `noOrders` = refus.
- Pour étendre le faux serveur : il répond en `payloadType + 1` avec le même `clientMsgId` ; 2114/2116 symboles, 2121 compte, 2124 positions et ordres, 2133 transactions,
  2137 bougies, 2127 → 2131 prix, 2106 ordre (2126 « accepté » puis « rempli »), 2108 annuler, 2109 / 2110 modifier, 2111 clôturer, 2132 refus.
- Pièges : l'Accueil garde ses propres boutons de clôture dans la page (viser `#orSheet …`), et `[data-save]` existe à plusieurs endroits (viser `.ie …`).
- À vérifier à chaque fois sur les ordres : appui trop court et simple clic = rien ne part ; 0,01 et 0,02 lot ; refus de cTrader affiché.
- `robot/miroir-test.js` rejoue le robot sur le faux serveur (`__RB.start()`, `__RB.tick()`) ; `tests/robot.py` ne vérifie que l'entrée confiée au robot, à relire à l'œil.
- `git push` répond « This repository moved » (nouvelle adresse : L-ami-IMA/Trading-pilotage, T majuscule) : normal, l'envoi passe.
- L'adresse GitHub Pages n'est pas joignable d'ici : la mise en ligne réelle se vérifie sur son téléphone.
