# Trading-pilotage — notes de développement

Journal de trading personnel (Préparer / Exécutée / Accueil / Journal / Évolution), installé comme appli web
depuis GitHub Pages. Tout est en français. Les données (fiches, analyses, captures, clés cTrader) restent
sur le téléphone, dans IndexedDB : jamais dans le dépôt, qui est public.

## Structure

- `index.html` : **version en service** (fichier unique, ~1,1 Mo). Ne pas la modifier pendant la bêta,
  sauf correctif urgent, à reporter aussi dans `beta/`.
- `beta/` : la même appli découpée, à tester avant de remplacer la version en service.
  - `beta/index.html` : le HTML des écrans ; `beta/css/app.css` : le style.
  - `beta/js/NN-nom.js` : le code, chargé dans l'ordre des numéros (scripts classiques, pas de modules :
    les fichiers partagent les mêmes variables globales).
  - `beta/js/99-demarrage.js` : les appels exécutés au chargement. Règle : un appel au chargement ne peut
    utiliser que des fonctions de fichiers déjà chargés ; sinon il va dans `99-demarrage.js`.
  - `beta/js/23-graphique.js` : graphique en direct (bouton bougies dans l'en-tête). Données cTrader Open API :
    historique `GET_TRENDBARS` (2137), prix en direct `SUBSCRIBE_SPOTS` (2127, événements 2131) sur une connexion
    dédiée, ouverte seulement quand le graphique est affiché. H3 = H1 regroupées par 3 h (UTC). Lecture seule (aucun ordre).
    Bougie en cours : l'historique ne la donne pas ; abonnement « bougie en direct » (2135/2136, période de l'UT, H1 pour H3)
    → chaque événement 2131 porte `trendbar` avec ses vrais O/H/B/C (`cvLiveBar`). Repli : construction tick par tick (`tk`).
    Fond noir (son choix). Futur : défilement jusqu'à 3 écrans, échelle de temps prolongée (`cvT` = `cvTIdx`, même conversion que les traits).
    Le futur ne compte que les heures cotées (`cvFut`/`cvOpen`) : horaires cTrader du symbole (`schedule`, `scheduleTimeZone`, gardés dans
    CT.cvSyms avec `sv:1`) → week-end et pauses sautés (DAX : vendredi soir → lundi 1ʳᵉ cotation). Sans horaires : fermé ven 21:00 → dim 22:00 UTC,
    sauf si l'historique a des bougies le samedi (BTC). Jours fériés non gérés.
    Traits magnétiques (horizontale, oblique) : meta `cvDraws` { byInst }, inclus dans la sauvegarde JSON (`drawings`).
    Points en temps + prix, donc visibles sur toutes les UT ; couleur = UT de tracé, sauf couleur choisie (`col`).
    Style par trait : `col`, `w` (1-5), `dash`, `lock` (verrouillé : ne s'attrape plus, pas de suppression, le doigt fait défiler).
    Flèches (`arr`) : points libres, sans aimant, reprennent le dernier style (CT.cvArrStyle). Sélectionnée, elle se glisse
    en entier (poignée ✥ au centre, cachée pendant le glissement ; pas de loupe quand on la glisse en entier, à sa demande) ; les bouts ne se modifient qu'en mode « Bouts » (`CV.endMode`) ; taille −/+ dans la barre.
  - Nouveau module : un numéro avant `99-demarrage.js`.
  - `beta/sw.js` : tout est demandé au réseau d'abord (une mise à jour arrive en entier), cache hors ligne.
- `IS_BETA` (dans `01-base.js`) : vrai sous `/beta/`. La bêta a sa propre base (`tradingPilotageBeta`),
  son propre canal de réglages et ne renouvelle jamais le jeton cTrader.
- `sw.js` (racine) : ignore `/beta/` et ne supprime que ses propres caches (`trading-v*`).

## Règles de l'utilisateur

- Ergonomie avant tout : écrans visuels, évidents sans interprétation, retour visuel à chaque toucher.
- Il ne travaille que le prix (aucun indicateur type RSI).
- UT utilisées : W1, D1, H3, H1, M15, M5 (H3 et non H4 ; les anciennes données H4 sont migrées en H3).
- Pas de blocage sans raison : sur les règles d'acceptation (contre-tendance, qualité du setup),
  ne rien changer sans son accord explicite.
- Montants affichés sans décimales inutiles (`fmM` : 50 et non 50.00).
- Toujours vérifier soi-même le code (fiabilité) au lieu de seulement relayer.
- GitHub : les mises à jour qui ne touchent que `beta/` peuvent partir sans demander (accord du 19/12/2026).
  Tout ce qui touche la vraie appli (`index.html`, `sw.js` racine, icônes, manifeste) : toujours demander avant.
  Jamais de clé ni de mot de passe dans le dépôt.

## Vérifier un changement

Servir le dossier parent avec `python3 -m http.server`, ouvrir `/trading-pilotage/` et `/trading-pilotage/beta/`
dans un navigateur sans tête : aucune erreur au chargement, mêmes écrans dans les deux versions.

## Où on en est (19/12/2026)

- Bêta en test par l'utilisateur : découpage validé, graphique en direct + traits (horizontale, oblique avec
  allonger / infini / dupliquer / inverser, flèches déplaçables en entier avec taille −/+, style couleur-épaisseur-pointillé, verrou par trait) en ligne.
- À vérifier avec lui : alignement des bougies H3 face à son appli cTrader ; réglage de l'aimant au doigt.
- Prochaines étapes proposées : canal, zone (rectangle), triangle ; puis vérification de la grille
  « Ce que montre le graphique » par les traits tracés (S/R proches de l'entrée, 3ᵉ passage, cassure-retest).
- En attente de sa décision : règles de blocage (contre-tendance, seuil Faible/Moyenne/Forte, heure inhabituelle),
  basculer la bêta en version en service (avec son accord), envoi d'ordres (plus tard, compte démo d'abord).
- Tests : serveur cTrader simulé dans la page (faux WebSocket injecté avant chargement) + Playwright/Chrome.
