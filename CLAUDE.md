# Cran (dépôt Trading-pilotage) — notes de développement

Journal de trading personnel (Préparer / Graphique / Accueil / Journal / Évolution), installé comme appli web
depuis GitHub Pages. Tout est en français. Les données (fiches, analyses, captures, clés cTrader) restent
sur le téléphone, dans IndexedDB : jamais dans le dépôt, qui est public.

## Pour reprendre (à lire d'abord)

- **À FAIRE AVEC LUI LE SAMEDI 26/12 (sa demande du 25/12, 21 h 26 : « pour que l'on fasse ça demain ») : ESSAI G, la réserve appli fermée, en démo, dans l'appli ORIGINALE, sur BTC s'il cote** (DAX fermé jusqu'à lundi). Le guider pas à pas, une étape à la fois :
  1. Réglages → Limites du jour → Perte max par jour : 30 € (immédiat). 2. Une petite position, environ 20 € exposés. 3. Une 2ᵉ entrée à un prix LOIN du marché, environ 20 € exposés → le ticket dit « Il manque… » → « Mettre en réserve ».
  4. Dès que la 1ʳᵉ est en gain : appli FERMÉE, puis son stop à l'entrée depuis cTrader. 5. Une minute, rouvrir : la 2ᵉ doit être passée de « En réserve » à « Attend un prix », UNE seule fois.
  Ensuite : annuler la 2ᵉ, fermer la 1ʳᵉ, remettre sa perte max (750 €) : raison à écrire, appliquée le lendemain, donc avant lundi. Ces positions comptent « sans fiche ».
  Ce qui peut la bloquer sans que ce soit un défaut : nombre de positions du jour (3), pause après une perte, prix déjà passé, Mon état chaud. À regarder en premier si rien ne s'arme : une capture d'Ordre → En cours et le journal du robot (lignes 📦).
  Pas encore vu en vrai : que cTrader accepte un ordre à 30 % / 190 % du prix, et la valeur du point lue par le robot. Si ça marche : essais C à F, un à la fois.

- **PUBLIÉ LE 26/12 VERS 9 H 34 (`trading-v17`, son « Oui » de 9 h 29 ; rien n'attend dans la bêta). Sa demande de 8 h 43 : « intégrer cela mieux, le retour en arrière puis la fermeture et tout le reste quand on fait une annotation ? Plus ergo, visuel et fluide ? »** : l'annotation refaite, le zoom de la photo seule, « Ne cote plus » sur les photos. Voir « ÉDITEUR DE CAPTURES » et « UNE PHOTO EN GRAND ».
- **cTRADER EN MAINTENANCE CHEZ FTMO LE 26/12 DE 7 H À 13 H, HEURE DE PARIS** (ftmo.com/en/trading-updates : 08:00 à 14:00, GMT+2) : c'est pour ça que ses photos M5 du BTC s'arrêtaient à la bougie de 6 h 55 (7 h 27 et 8 h 41, la même). Pas un défaut de l'appli. L'essai G : après 13 h, et vérifier d'abord que le robot est encore vu (la maintenance a pu l'arrêter).
  Ça revient presque chaque samedi matin : regarder cette page avant de chercher un défaut dans les bougies d'un samedi.
- **PUBLIÉ LE 26/12 VERS 8 H 10 (`trading-v16`, sa demande de 7 h 56 : « met sur l'App originale »)** : la photo en grand et l'éditeur de captures, tout sous le pouce. Voir « UNE PHOTO EN GRAND » et « ÉDITEUR DE CAPTURES ». L'essai G lui a été proposé deux fois : il voulait ça d'abord.
  Vu sur sa capture de 7 h 55 : « Dessiner mon scénario » marche avec le vrai cTrader (photo du Dow en H1, flèche posée).
  Vu sur sa capture (7 h 30, encore en v14) : l'appareil photo d'une ligne marche avec le vrai cTrader (BTC, six UT), son trait 4H est dessus, Préparer est bien au milieu.
- **L'APPLI S'APPELLE CRAN (sa réponse du 26/12, 7 h 19, publié en `trading-v15`)** : nom et logo seulement. Icônes dessinées par `outils/icones.py` (`cran-*.png`, racine et `beta/`), titre, en-tête, manifeste. L'anneau de l'Accueil ouvert en C, trois crans, une bougie dans l'ouverture.
  Un prochain logo = de NOUVEAUX noms de fichiers : Android ne relit une icône que si son adresse change. `id`, `start_url` et `scope` ne bougent jamais (sinon une 2ᵉ appli, vide). Prévenu : accepter la mise à jour du nom, ne JAMAIS choisir « Désinstaller » (ses données sont sur le téléphone).
  NE PAS RENOMMER : bases (`tradingPilotage…`), étiquette d'ordre `Trading-pilotage` (`arMine`), robot `TradingPilotage`, caches `trading-vN`, dépôt et adresse. Écartés : Sang-froid, À froid, Aplomb (déjà pris). Marques (INPI) pas vérifiées ; un journal de trading anglais s'appelle Cranes.
- **PUBLIÉ LE 26/12 AU MATIN (`trading-v14`, sa demande de 0 h 55 : « Améliore tout cela et copie sur l'App originale »)** : Préparer au milieu, photo en un toucher, idées relisibles, et « LE BON CÔTÉ ». Voir « PRÉPARER SOUS LE POUCE » et « RELIRE UNE IDÉE ». Accord pour cette publication seulement.
- **PUBLIÉE LE 25/12/2026 (sa demande de 5 h 02 : « Met la bêta sur l'App originale »)** : la version en service (racine) = la bêta, cache `trading-v3`. Avant : commit `e44e9c0` (racine du 20/12, `trading-v2`) ; revenir en arrière = `git revert` du commit « Publication ».
  Toute mention plus bas de « encore dans la version en service » ou « pas encore publié » date d'AVANT. Mise à jour sur place simulée avant l'envoi (`tests/miseajour.py`, 66/66), pas encore vue sur son téléphone. Cet accord valait pour cette publication seulement.
  REPUBLIÉE le 25/12 au matin (`trading-v4`) avec une seule chose de plus : « Reprendre de la bêta » (son « Oui » de 7 h 54 : l'analyse graphique, SANS les trades ; il savait qu'il fallait republier). Voir « REPRENDRE DE LA BÊTA ». Confirmé par lui le 25/12 à 8 h 37 : le nombre de traits et d'idées affiché est juste.
  REPUBLIÉE le 25/12 à 10 h 13 (`trading-v5`, son « Oui ») avec « Tes tracés d'un appareil à l'autre » et sa ligne repliée. Essayé ici seulement : ni son téléphone ni sa tablette.
  Ses trades et phrases faits dans la bêta y restent. Les trades : pas demandés.
- **GROS CHANGEMENT DE LA VEILLE (24/12, 23 h 10, son accord : « fait tout. Tout a du sens »)** : une idée = un seul fil. Voir « UNE IDÉE = UN SEUL FIL ». Essayé ici seulement, pas encore sur son téléphone : ses retours d'abord.
- **ROBOT V5 INSTALLÉ LE 25/12 vers 10 h 36** : compilé du premier coup (photo : « Construction de l'algorithme réussie », 1 312 lignes), relancé dans le cloud (démo, AUDCAD h1) ; l'appli dit « garde-fous compris » sur son téléphone. Toute mention plus bas de « v5 pas installée » ou « jamais compilée » date d'AVANT.
  Export `.algo` de la v5 : pas encore confirmé. Les garde-fous n'ont pas encore agi en vrai. cTrader l'arrête vers le 1er janvier.
- **ROBOT V6 COMPILÉ LE 25/12 vers 21 h 15** (photo : « Construction de l'algorithme réussie », 1 627 lignes, cTrader 5.10.37), export `.algo` fait (dit par lui). RELANCÉ DANS LE CLOUD ET CONFIRMÉ PAR LUI à 21 h 17 : l'appli affiche « ta réserve compris ». Il s'arrête seul vers le 1er janvier.
  Toute mention plus bas de « v6 jamais compilée » date d'AVANT. La réserve n'a pas encore tourné en vrai.
- **PUIS LES ESSAIS EN DÉMO, UN SEUL À LA FOIS, téléphone** : C (ligne d'arrêt basse, deux entrées armées, appli FERMÉE, une petite perte → les deux retirées) ; D (« Une seule des deux » : deux horizontales proches, appli fermée) ; E (sortie à l'heure : petite position, 1 h) ; F (filet : montant bas, petite perte).
  RIEN de tout ça n'a tourné en vrai : il ne doit pas compter dessus d'ici là. Le 25/12, DAX et Dow fermés : BTC s'il cote. cTrader arrête le robot seul au bout de 7 jours, à relancer depuis cTrader Mobile → Algo.
- **DÉFAUT GRAVE CORRIGÉ LE 24/12 AU SOIR** : après un jour férié, l'ordre sur une oblique n'était plus sur la ligne dessinée (120 points pour 5 pts/h). Voir « JOURS FERMÉS ». Il a été prévenu de ne pas utiliser d'oblique sur DAX / Dow avant la correction ; le robot v4 garde le défaut, donc appli fermée : attendre la v5.
- **TESTS COMPLETS DU 24/12 AU SOIR** (sa demande : « du plus important au moins important ») : 18 défauts reproduits puis corrigés dans la bêta, voir « PANNES ET SOLIDITÉ ». Rien n'est sur la version en service, qui en a la plupart.
- **FAIT DANS LA NUIT DU 25/12 (sa demande de 1 h 31 : « Fait le si tu ne l'as pas fait » + « des messages positifs, de courage… rajoute-en »)** : clé cTrader, rappel du robot, sauvegardes automatiques, bilan prérempli, 323 phrases. Voir « ENTRETIEN », « BILAN PRÉREMPLI » et « LES MOTS ». Essayé ici seulement.
  À vérifier sur son téléphone : le choix du dossier (Android peut refuser), la vraie heure de départ du robot (lue sur l'ordre « TP-robot »), un vrai renouvellement de clé.
  Écarté pour l'instant : le stop de secours (positions ouvertes sans stop directement dans cTrader) ; question posée deux fois, pas de réponse : s'en sert-il encore ?
- **Ensuite** : ses retours sur ce qu'il a reçu le 24/12, essayé ici seulement (liste « À essayer par lui »). Le plus utile : un petit ordre en démo avec le nouveau ticket, point 1. Il règle lui-même les couleurs des UT. Publier la bêta : seulement s'il le demande.
- **Fait le 24/12**, dans l'ordre ; chaque sujet a son paragraphe dans « Structure » :
  photo du graphique et photo automatique · barre des UT en bas · Mon état et Réglages refaits · graphique sous le pouce (UT à glisser, ticket sur une ligne, palette en un champ) · menu rond en plein écran, UT 4H / M10 / M2 ·
  plusieurs ordres en même temps (quatre défauts corrigés) · ligne d'arrêt touchée = les entrées qui attendent sont désarmées · un brouillon par instrument · respiration du stop derrière sa ligne · robot v4 · historique des entrées désarmées et reprise le lendemain · jours fermés · garde-fous (une seule des deux, spread, sortie à l'heure, filet) et robot v5.
- **Fait les 22 et 23/12** : tous les écrans principaux refaits dans le même esprit, audit de fiabilité, comportement (7 points), bonne fiche et vraie sortie, film, suiveur à la main, informations perdues remises, second regard, traits par UT, mise et droit d'exposition.
- **Confirmé par lui** : la lecture de la vraie sortie (23/12, 14 h 46), le biseau D1 de « Second regard » (24/12, 0 h 29), l'export `.algo` de la v4 (24/12, 18 h 33).
- **Avec lui** : tout en français, tutoiement, phrases courtes et sans jargon. Il lit sur son téléphone. Il veut du concret : ce qui change,
  ce qui n'a pas été testé, une seule question à la fois. Montrer les nouveaux écrans en image (avant / après), surtout pour les ordres.
- **Manière de faire qui marche** : captures de l'écran actuel → défauts vus → refaire → lancer `tests/` → captures → `beta/` → mettre ce fichier à jour.
- Écran qui envoie de vrais ordres : ne jamais toucher aux sécurités (stop obligatoire, appui maintenu 0,8 s / 2 s, `ordTapGuard`,
  bouton jamais redessiné sous le doigt, compte réel refusé sauf case cochée) sans son accord.

## INFORMATIONS PERDUES DANS LES REFONTES (recherche faite le 23/12, remises dans la bêta)

Leçon : refaire un écran, c'est d'abord lister ce que l'ancien disait, puis dire où chaque information est passée. Outils : `python3 tests/disparus.py` (point de départ), puis les mêmes fiches
inventées dans la racine (version du 20/12) et la bêta, écrans dépliés, textes comparés ligne par ligne. Essais : `tests/memoire.py`, une vérification par information remise.

**Remis (demandé par lui, essayé ici, pas sur son téléphone)**
- Fiche clôturée : les règles cassées en toutes lettres, avec les chiffres (`jBrokeWhy` : stop « de… à… », lot « 4 au lieu de 2 », raison du renfort). Avant : « Stop éloigné et 3 autres ».
- Film : partiels, renforts, objectif ou stop de départ différents de la fiche (`fmMoves`, `fmMovesHtml` ; repères sur le trajet, « prévu » en tirets). Heures de cTrader ; sans elles, le partiel est placé au PREMIER passage du prix.
  Avec un partiel cTrader, le point de sortie du film est la sortie MOYENNE ; la liste donne les deux prix.
- Accueil : « Pourquoi Stop : … » visible sans ouvrir le protocole.
- Graphique : « Prix figé » (`cvOff`) quand le direct est coupé depuis 1,8 s. Avant : un point gris de 7 px à côté d'un prix qui avait l'air vivant.
- Évolution : coût en R du point faible (`evCost`) ; résultat par position et positions derrière chaque situation à risque ; R de chaque case lecture × règles ; « Au total » et la période d'avant en R (l'ancien
  comparatif ne restait qu'en argent, donc invisible montants masqués) ; bilans à faire signalés dans le total ; état à la sortie (`evAfter`).
- « Pas prises » : stop et objectif à côté de l'entrée.
- Défaut plus ancien, corrigé en bêta : « perte encaissée comme prévu (−1 R), discipline respectée » s'affichait aussi sur un stop éloigné. Encore dans la version en service.

**Rien d'essentiel perdu** : Préparer et Confrontation, liste et fiche d'analyse, ticket (comparés à l'écran) ; éditeur de captures, plan du jour, bilan, position prise ailleurs (comparés dans le code seulement) ; « Ma journée » = toucher « auj. » dans la semaine de l'Accueil.

**Laissé de côté volontairement** : note de discipline sur 5 et courbe trade par trade (devenues la pente), meilleur / pire trade, résultat par état d'entrée (un gain « chaud » passerait pour une bonne idée), O H B C permanent.
**Question posée, à lui de décider** : le résultat en € en tête d'une fiche clôturée (avant : toujours ; maintenant : seulement si « montants » est allumé).

## Esprit visuel commun (à garder pour tout nouvel écran)

- Refaire un écran ne doit rien faire perdre : lister d'abord ce que l'ancien disait, et lui dire ce qui est enlevé et pourquoi.
- Un dessin par écran, qui dit l'essentiel : anneau qui s'use (Accueil), piste qui se remplit (Préparer), frise et tracé (Journal),
  pente (Évolution), rail objectif / entrée / stop (ordres). Rien ne récompense le nombre de trades.
- Une couleur = un sens : vert = règle tenue ou objectif, rouge = écart ou stop, bleu = entrée, à faire ou en cours, orange = en attente ou attention,
  cyan ▲ achat / violet ▼ vente. Un résultat s'écrit en blanc, jamais en vert ou rouge.
- Surfaces sombres sans cadres imbriqués, coins 13 à 22 px, icônes au trait (`cvIc`, `hmIc`, `ppIc`, `ieIc`), très peu d'emojis, phrases courtes sans chaînes de « · ».
- Tout sous le pouce, UN gros bouton par écran, touches ≥ 40 px, une info à un seul endroit, un retour (visuel + vibration) à chaque toucher.
- Rien ne se perd sans le demander (brouillons, dessins, « Remettre » après un effacement).

## Structure

- Racine (`index.html`, `css/`, `js/`, `sw.js`) : **version en service**, GÉNÉRÉE depuis la bêta par
  `python3 outils/publier-beta.py` (bascule du 20/12/2026, à sa demande). Ne jamais modifier ces fichiers à la main :
  on modifie `beta/`, on teste, puis on publie (toujours avec son accord). Le script ajoute le manifeste, enlève « β » et le
  bandeau BÊTA, régénère `sw.js` (réseau d'abord, cache `trading-vN` incrémenté, liste des fichiers pour le hors-ligne).
  L'ancienne version en un seul fichier reste dans l'historique git (commit 1ab9d92 et avant) pour revenir en arrière.
- `beta/` : canal de test (même code, base séparée `tradingPilotageBeta`), à tester avant chaque publication.
  - `beta/index.html` : le HTML des écrans ; `beta/css/app.css` : le style.
  - `beta/js/NN-nom.js` : le code, chargé dans l'ordre des numéros (scripts classiques, pas de modules :
    les fichiers partagent les mêmes variables globales).
  - `beta/js/99-demarrage.js` : les appels exécutés au chargement. Règle : un appel au chargement ne peut
    utiliser que des fonctions de fichiers déjà chargés ; sinon il va dans `99-demarrage.js`.
  - `beta/js/23-graphique.js` : graphique en direct (bouton bougies dans l'en-tête). Données cTrader Open API :
    historique `GET_TRENDBARS` (2137), prix en direct `SUBSCRIBE_SPOTS` (2127, événements 2131) sur une connexion
    dédiée, ouverte seulement quand le graphique est affiché. H3 = H1 regroupées par 3 h (UTC). Les ordres passent par `24-ordres.js` (lignes E/SL/TP dessinées par `ordChartDraw`).
    Bougie en cours : l'historique ne la donne pas ; abonnement « bougie en direct » (2135/2136, période de l'UT, H1 pour H3)
    → chaque événement 2131 porte `trendbar` avec ses vrais O/H/B/C (`cvLiveBar`). Repli : construction tick par tick (`tk`).
    TOUT EST EN BAS (24/12, sa demande : « cette ligne soit en bas, plus proche du pouce ») : ligne `.cv-top` = ✕ · instrument repliable (la liste s'ouvre vers le HAUT) · les six UT ; dessous `#cvDock` = outils, « en cours », Ordre. Les bougies vont jusqu'en haut.
      La ligne des UT n'est JAMAIS recouverte et ne bouge pas : trait choisi = `#cvSelZ` remplace les outils ; style, « Entrer sur cette ligne » et « Second regard » s'ouvrent au-dessus d'elle (`#cvSelU`). Ticket ouvert : elle est au bas du graphique. Essais : `tests/auto.py`.
    Glissé vertical dès l'ouverture : un geste nettement vertical (> 12 px) fige l'échelle auto (`CV.ym`) puis la déplace ; « Auto » / double toucher = retour auto.
    GRAPHIQUE SEUL (23/12, 22 h, sa demande : « quand je clique une fois, ça l'affiche en grand sans rien autour », un autre toucher ramène UT et outils) : `cvFull`, `CV.full`. Toucher dans le VIDE seulement (sur un trait = ses réglages).
      En grand : tout se cache sauf bougies, tracés, échelles et « Prix figé » ; un toucher ramène tout et n'attrape jamais un trait. Décidé après 240 ms (un 2ᵉ toucher = retour au présent, sans changer de vue). Fermer le réticule, arrêter l'élan, refermer la liste = seulement ça.
      Ticket ouvert, message à lire, graphique fermé → vue normale. Les boutons qui reviennent sont inertes 350 ms (« Ordre » peut être sous le doigt). Essai : `tests/plein.py`.
    Fond noir (son choix). Futur : défilement jusqu'à 3 écrans, échelle de temps prolongée (`cvT` = `cvTIdx`, même conversion que les traits).
    Le futur ne compte que les heures cotées (`cvFut`/`cvOpen`) : horaires cTrader du symbole (`schedule`, `scheduleTimeZone`, gardés dans
    CT.cvSyms avec `sv:1`) → week-end et pauses sautés (DAX : vendredi soir → lundi 1ʳᵉ cotation). Sans horaires : fermé ven 21:00 → dim 22:00 UTC,
    sauf si l'historique a des bougies le samedi (BTC). Jours fériés : voir JOURS FERMÉS.
    Traits magnétiques (horizontale, oblique) : meta `cvDraws` { byInst }, inclus dans la sauvegarde JSON (`drawings`).
    Points en temps + prix, donc visibles sur toutes les UT ; couleur = UT de tracé, sauf couleur choisie (`col`).
    Style par trait : `col`, `w` (1-5), `dash`, `lock` (verrouillé : ne s'attrape plus, pas de suppression, le doigt fait défiler).
    Flèches (`arr`) : points libres, sans aimant, reprennent le dernier style (CT.cvArrStyle). Sélectionnée, elle se glisse
    en entier (poignée ✥ au centre, cachée pendant le glissement ; pas de loupe quand on la glisse en entier, à sa demande) ; les bouts ne se modifient qu'en mode « Bouts » (`CV.endMode`) ; taille −/+ dans la barre.
  - `beta/js/24-ordres.js` : ordres depuis l'appli (Open API, connexion dédiée ouverte seulement si ticket, graphique, pilote ou position ouverte).
    Ticket en feuille du bas (bouton « Ordre » du graphique, ou « Passer l'ordre » d'une fiche,
    pré-rempli, écarts à la fiche signalés) : ▲/▼, au marché ou à un prix (limite/stop déduit du prix), lot (−/+ au pas cTrader,
    « max » = lot au risque max, `riskCap()`), SL obligatoire, TP, sortie objectif fixe / suiveur / BE puis suiveur, bouton viseur = placer au doigt sur le
    graphique (aimant : lignes horizontales puis bougies). Envoi par APPUI MAINTENU (0,8 s ; 2 s si hors règles : risque > max,
    sans fiche, stop plus large que la fiche). Le bouton n'est jamais redessiné sous le doigt (`OR.hold`), sinon un appui court part.
    Au marché : SL/TP relatifs avec l'ordre puis recalés au prix exact. Commentaire `TP-app <cid>` + `CT.orSent` écrit AVANT l'envoi.
    Fiche : remplissage au marché → `saveTrade({ executed: { ct, ord, stop, target, exit } })` (photographie = préparation,
    `stopInit` = stop réellement envoyé) ; ordre en attente → `saveTrade({ ordered })` (`t.ctOrd`), relié par n° d'ordre à la synchro
    (`ordLinkByOrder` dans `ctSync`). Sans fiche : fiche « non préparée » créée seule (`26-positions.js`).
    AmendPositionSLTP : toujours SL ET TP (un champ absent = supprimé chez cTrader). Onglet « En cours » (Reconcile) : P/L en direct,
    BE, suiveur natif, SL/TP (éloigner = violation, appui 2 s), clôturer ½ / tout, annuler un ordre. Les gestes BE / stop en gain de la
    carte de suivi d'une fiche reliée partent d'abord chez cTrader (`ordAmendFromFiche`).
    Pilote de sortie (`CT.orPil` par position) : BE à +X R puis activation du suiveur natif cTrader à la distance prévue
    (stop = prix − D×R, trailingStopLoss) ; tourne tant que l'appli est ouverte, rattrape à la réouverture (M1, meilleur prix),
    ne recule jamais un stop, ne ferme jamais d'office (alerte si le plan aurait dû sortir). Suiveur 1 R = natif dès l'entrée.
    Graphique + ticket : le graphique se range au-dessus de la feuille (`--or-h`, ResizeObserver) et son échelle inclut entrée/SL/TP
    (`ordChartRange`, figée pendant un glissé). Lignes du ticket = une couleur chacune (`ORC` : entrée bleue, SL rouge, TP vert,
    ordre en attente orange), attrapées UNIQUEMENT par leur étiquette colorée « ⇕ … » (`OR.grips`, marge 6 px ; à sa demande, pour manipuler le graphique sans rien bouger ; `ordChartGestures`, capturé avant les traits), SANS loupe (à sa demande : le prix est à droite), avec aimant
    (lignes horizontales puis bougies, `ordMagnet`) ; tirer l'entrée au marché la passe « à un prix ».
    Brouillon (`CT.orDraft['f:DAX']`… un par instrument, `.prep` pour la fiche, 24 h) : ✕ ne perd rien, repris à la réouverture (« Ton brouillon DAX » :
    Effacer, ou Reprendre la fiche) ; effacé à l'envoi. Clé fiche = id + instrument + sens.
    Présentation : voir « GRAPHIQUE ET ORDRES » plus bas. Avertissements calculés dans `ordState` (`warn` = { t, heavy, info, act }) ; `heavy` = appui de 2 s.
    Instruments proposés seulement sans fiche et hors graphique (sur le graphique le ticket suit l'instrument, `ordOnChartInst`).
    Ticket entier sans défilement sur son Pixel (412 × 915) avec une alerte ; en mode ligne il est au plus juste.
    Réglages → cTrader : « Ordres depuis l'appli » (par défaut oui), compte réel refusé sauf case cochée. Jeton « Account info » =
    lecture seule : erreur traduite et `CT.ordPerm = 'ro'` (bandeau).
  - `beta/js/25-lignes.js` : passages numérotés et ENTRÉE SUR LIGNE (horizontale ou oblique). Prix d'une ligne à l'instant t =
    interpolation en temps de COTATION (`lnOpenMs` avec les horaires de `CT.cvSyms`, comme le graphique qui saute week-ends/pauses ;
    sans horaires : fermé ven 21:00 → dim 22:00 UTC, crypto 24/7) → même prix sur toutes les UT (et plus tard pour le robot).
    Passage (`lnEvents`) : bougie à ± tolérance de la ligne (mèche comprise), le suivant après éloignement ≥ 3 × tolérance ;
    cassure = clôture de l'autre côté au-delà de la tolérance (la bougie qui traverse n'est pas un passage) ; retours numérotés à part
    (orange). Tolérance par ligne (`d.tol`, sinon selon l'UT de tracé, ex. DAX H1 ≈ 5 pts). Trait touché : « 1 2 3 Passages » (`d.pass`), ± tolérance, « Entrer sur cette ligne ».
    Ticket, 3ᵉ choix « Sur une ligne » (ou viseur puis une ligne) : Contact (dès le prochain / 2ᵉ / 3ᵉ / 4ᵉ passage), Cassure (clôture M5/M15/H1/H3),
    Retour (cassure clôturée puis limite sur la ligne ; clôture revenue de l'autre côté = annulé) ; validité 4 h / 24 h / 3 j / 1 sem ; stop ET TP en POINTS, indépendants (`slD`, `tpD`, R affiché ;
    anciens `tpR` convertis par `lnTpD`) : ils suivent la ligne, dessinés en parallèle. Échelle du graphique avec ticket : calée UNE fois
    (`OR.fit`, remis à zéro par `ordRenderNew`), pas à chaque −/+, sinon la ligne réglée reste collée au bord et les autres bougent. Armement → `CT.orLines` (moteur `lnTick` toutes les 15 s, appli visible) :
    limite recalée quand la ligne bouge (2109) ; sur OBLIQUE l'ordre expire de lui-même 15 min après son dernier recalage (appli
    fermée = jamais d'ordre figé) et est reposé au retour ; cassure → marché (SL/TP relatifs). Ligne déplacée = l'entrée suit.
    Fiche : `saveTrade({ ordered: { kind: 'line', status: 'armed' } })`, n° d'ordre écrit à la pose → liée par `ordLinkByOrder`.
    Rattrapage du pilote : seulement les minutes complètes APRÈS l'entrée (la minute d'entrée peut contenir des prix d'avant).
  - ROBOT CLOUD (`robot/TradingPilotage.cs`, cBot C#, AccessRights.None, installé une fois sur PC — `robot/LISEZMOI.md`) :
    fait appli fermée ce que l'appli fait ouverte. Aucun réglage : le PLAN est dans le commentaire des ordres. LIMITE RÉELLE
    cTrader = 100 caractères (la doc Open API dit 512 : faux, refus « Field comment is too long » vu le 21/12 sur FTMO).
    Ticket : `TP-app <cid> x=<b|t>,<BE R>,<activation R>,<distance R>,<R pts>` (`ordExitTok`, aussi ordres de l'appli sur ligne).
    Ligne (`lnPlanComment` / `lnPlanFit`, précision réduite si > 100, sinon l'appli garde la main) : `TP-app <cid 6> L<t|b|r,
    MAJ = achat><N><UT 5|f|h|3 = DERNIER car.>/<armement min b36>/<heures b36>/<tol>/<lot>/<stop pts>/<obj pts>/<- | bBE,act,dist
    | tBE,act,dist>/<h,prix,min ancre→armement b36 | s,prix à l'armement,pente par heure cotée,début,fin (min cotées b36, vide =
    prolongée)>/<horaires : - | c | d | début.durée.jours b36 | déb-fin.… b36, minutes UTC depuis dim 00:00>` (≈ 50-99 car.). Battement : ordre `TP-robot` (achat limite à ½ prix, volume min) renouvelé toutes les 10 min, vie 30 min
    → `ordRobotAlive()`. Robot vu → l'armement pose un ordre GARÉ (limite à ½ ou 1,5 × prix, volume min, `ordParkSend`) que
    le robot pose sur la ligne / remplace par un ordre au marché ; l'appli ne fait qu'observer (`lnRobotObserve`), reprend la
    main si le battement disparaît (`lnRobotTakeBack`), confie au robot une entrée en attente quand il revient ; si cTrader refuse
    l'ordre garé, l'appli surveille elle-même et ne retente le robot qu'après 10 min (`robotErr`). « arrêter » le
    pilote d'une position = marque garée `TP-stop <posId>` (« reprendre » l'annule ; le robot fait le ménage). Mécanique cachée
    des listes (`ordVisOrds`). Le robot est sans état (tout recalculé depuis le commentaire et les bougies closes depuis
    l'armement), ne recule jamais un stop, ne ferme jamais d'office, cassure trop ancienne = pas d'entrée (appli aussi).
    FTMO : 2 000 requêtes/jour → recalage d'oblique seulement si ≥ ¼ de tolérance ou expiration à mi-vie (appli aussi).
    Cloud démo/FTMO : 1 instance, arrêt auto à 7 jours (relance depuis cTrader Mobile → Algo). Test : `robot/miroir-test.js`
    = miroir JS ligne à ligne du C# (à tenir à jour avec lui), chargé après le faux serveur : protocole de bout en bout.
  - `beta/js/26-positions.js` : POSITIONS OUVERTES visibles et comptées dès l'entrée (accord du 21/12). Vérité = Reconcile (2124), lu sur la
    connexion des ordres (`ordReconcile`, `ordExec` → `opSeen` / `opSoon`) ou dans `ctSync` (`opSyncRead`) ; coup d'œil à chaque ouverture ou
    retour (`opPeek`), connexion gardée tant qu'une position est ouverte (`opNeed`). `opRun` : position sans fiche → `opAdopt` crée seule
    une fiche `ct-<compte>-<posId>` (source `retro`, `t.auto` = { from: line | app | ext }, jamais `preExec`) ; si une fiche peut correspondre
    (`ctCandidates`) → question sur l'Accueil (« Oui, c'est ma fiche » / « Non, prise sans fiche »), jamais reliée d'office ; ordre parti d'une fiche
    (`opOwner`) → reliée par la synchro. Une position pas encore reliée compte dans `dayStats` (`opDay`), ouverte ou clôturée.
    « À rapprocher » = seulement les positions déjà clôturées. Journal : bloc « En cours » en tête (`#jOpen`), non répété dans la liste.
    Stop de départ : `stop0(t)` / `tp0Of(t)` (`12-calculs-etat.js`), à utiliser partout au lieu de `snapshot.fields.tStop` : sur ligne le stop
    suit la ligne (`t.stopLn`, `opLineStop`), son prix diffère de la fiche sans être une violation. Vu trop tard (stop déjà à BE) = inconnu.
    Ticket : `opWarn` (positions ouvertes, en attente, max du jour, pire cas) → appui 2 s, jamais de blocage.
    Entrée armée sans fiche : « Préparer avant le déclenchement » (`opPrepStart`, `CT.prepLn`, bandeau `#lnPrepBan`) ; enregistrée avant =
    préparée et reliée ; déclenchée avant l'enregistrement = contexte fondu dans la fiche automatique, reste non préparée.
    Carte « En cours » (accord du 21/12) : si `opLinked(t)` (ouverte chez cTrader, ordres permis), TOUS les gestes agissent chez cTrader, sur la carte
    comme dans la fiche : ½ / tout (appui maintenu, `.op-close`, `ordClosePos`), BE, stop en gain, « ↕ Stop / TP » (`opEditStop` → console).
    Jamais de bouton qui note une sortie sans la faire (Clôture express, Partiel masqués ; saisie à la main repliée et dite telle ; « Noter un
    renfort » = seule exception, nommée). ½ refusé au lot minimum (`ordHalfVol` : avant, « ½ » de 0,01 lot fermait tout).
    Barre : `posRuler(t, { live, now })`, prix en R rafraîchi 2×/s (`opLiveTick`), jamais de montant en €. Pas de redessin sous le doigt (`OR.homeDirty`).
  - ALLÈGEMENT DU 22/12 (à sa demande : aucun doublon, aucune friction, puisque l'appli passe les ordres). Règle : chaque info se saisit UNE fois et
    s'affiche à UN endroit ; ce que cTrader sait ne se demande plus.
    · Préparer = 4 étapes (Marché, Scénario, Trade, Confrontation) ; l'ancienne étape Go est la zone `#goZone` à la fin de la confrontation
      (`setPTab('go')` y mène) : elle ne montre que ce qui bloque encore (`renderWork`). Les RÈGLES de blocage n'ont pas changé, sauf le « timing » :
      entrée sur niveau = automatique quand l'ordre part de l'appli (il attend le prix) ; après un signal = « Il est là » ou « 📏 L'appli l'attend »
      (`goWait` → `ordFromPrep({ wait })` → ligne à casser, alerte lourde si l'entrée choisie n'attend pas le signal).
    · Question « signal » seulement en Confirmation (`sigReal` : « Aucun », « Entrée sur niveau. »… ne sont pas des signaux ; avant, ça bloquait le feu vert).
    · Cartes repliables : UN bouton. Il ouvre la prochaine question indispensable vide (« Suivant › »), sinon il ferme la carte et c'est tout (« ✓ C'est noté », `foldNextOf`).
    · « 📈 Placer sur le graphique » (fiche et analyse) : `ordPlanOpen('t' | 'a')`, ticket en mode `plan` (jamais d'envoi, jamais de brouillon) : 3 touches
      entrée → stop → objectif, sens déduit du stop, écrit dans les champs à la fermeture (`ordPlanWrite`). Montants $ des lignes de prix masqués.
    · Lot automatique depuis stop + risque (`lotFill`) jusqu'à ce qu'il écrive un autre lot ; vider le champ = automatique.
    · Carte « En cours » (ouverte chez cTrader) : 📈 Graph (`opGraph` : instrument, UT où l'entrée est visible, niveaux dans l'échelle `OR.posFit`, flèche
      d'entrée) · Break even · Stop / TP · clôtures. Stop en gain = Stop / TP ; renfort = dans la fiche. Plus de listes « en cours » dans Préparer.
    · Voie « Préparées » : ⚡ Passer l'ordre (`data-ord-go`, direct au ticket si tout est vert) ; ordre en attente (`ordPendOf`) → Graph / Gérer l'ordre,
      jamais « pas prise » tant que l'ordre vit. Ordre annulé appli fermée → `status: 'gone'` (`ordReconcile`).
    · Brouillon du ticket : la clé contient les niveaux de la fiche (fiche modifiée = nouveaux niveaux). « Préparer » du ticket libre emporte ses niveaux (`ordToPrep`).
    · Fiche d'une position cTrader : entrée, lot, heures, sortie, résultat, BE / partiel / suiveur en lignes de faits (`.ct-facts`, « corriger » pour ouvrir, `emFacts`) ;
      « en profit ? pic ? » rempli par les bougies M1 (`ctPeakScan`, 0,1 à 0,5 R = la question reste).
    · SÉCURITÉ : après un toucher sur le graphique, le ticket ignore 450 ms de clics (`ordTapGuard`) : il change de taille sous le doigt, le même toucher tombait sur « Vendre ».
      Sens contraire à la fiche = alerte lourde.
    · Non géré : les niveaux d'« entrée fractionnée » ne partent pas avec l'ordre (dit dans le ticket) et une 2ᵉ position ouverte à part est comptée sans fiche.
  - LIGNES, CANAUX, TRIANGLES ET NIVEAUX ACCROCHÉS (22/12, à sa demande) :
    · Canal (`chan` : a, b, `dp` = écart de la parallèle, `ext` 1 par défaut ; un seul geste, la parallèle se pose sur l'extrême opposé, `cvChanFit`, poignée ⇕ = `w`)
      et triangle (`tri` : côté a→b puis côté c→d, `CV.triS` = 1ᵉʳ côté en attente ; prolongés jusqu'à la pointe). Intérieur gris léger SOUS les bougies, seulement s'il le demande
      (`cvDrZones`, `cvFill` : vide au départ depuis le 24/12). `cvEdges(d)` rend chaque bord comme une oblique (`seg`, id « <trait>#0 / #1 », nom `nm`) : tout code qui
      veut « une ligne » passe par `cvEdges` / `lnFind` / `cvLineOf`, jamais par `type === 'seg'`. Le bord choisi = `CV.selEdge`. On n'attrape jamais l'intérieur.
    · Couleurs : `CV_PAL` (11) + `CV_GREY` (6 nuances de gris).
    · Niveaux accrochés : `T.lk` = { price (mode plan), sl, tp } → { did, geo }. Un seul geste partout (fiche, analyse, ticket) : viseur puis toucher une ligne OU un prix
      (les lignes utilisables s'éclairent, `ordPicking` ; tracer une ligne pendant l'attente la choisit) ; glisser l'étiquette sur une ligne l'accroche, ailleurs la détache ;
      ✕ détache. `lkSync` (dans `ordState`) recalcule le prix ; ligne trop courte prolongée seule (`lnReach`). Dans la fiche : champs cachés tLnE/tLnS/tLnT (aLn… analyse),
      JSON { did, geo, inst, v } valable seulement si le prix écrit = `v` (`lkForm`). Entrée de fiche sur ligne → ticket ouvert en mode ligne (`autoK` : contact ou cassure).
      Entrée sur ligne + stop / TP sur leurs lignes : `s.lk`, `slD` / `tpD` recalculés (`lnLkDist`), jamais plus loin que `slD0` (risque accepté), ni sous ¼ de `slD0`.
      Robot v1/v2 : il ne connaît que des distances, l'appli ouverte lui renvoie un plan quand l'écart change (`lnReplan` : l'ancien ordre doit être retiré pour de vrai d'abord).
    · `beta/js/27-suivi-lignes.js` : après l'envoi (`orSent[cid].fol`), le stop suit sa ligne (jamais en arrière) et l'objectif aussi, appli ouverte, 1 envoi / 2 min max.
      Arrêt : niveau changé à la main, ligne supprimée, « arrêter » (`CT.orFol[posId].slOff / tpOff`). Fiche : `stopLn` / `tpLn` → `stop0` / `tp0Of` ne comptent pas ça comme un écart.
    · Pendant un glissé d'étiquette l'échelle est vraiment figée (`OR.drag.range` appliqué tel quel dans `cvDraw`). Messages non bloquants sur le graphique.
  - ROBOT V3 (22/12) : fait aussi suivre leur ligne au stop et à l'objectif, appli fermée. Marque garée par niveau (`folMarks`, 27-suivi-lignes.js) :
    `TP-suit <cid> <S|T><distance du stop à l'envoi>/<origine min b36>/<tol>/<ligne>/<horaires>` (même écriture de ligne que le plan : `lnGeoTok` / `Geo`).
    Version lue dans le battement (`TP-robot coeur v3`, `ordRobotFol`) ; v1/v2 ou robot arrêté = l'appli suit elle-même, ouverte. Marque présente + v3 = `folLed` : l'appli regarde
    seulement. Marque posée puis disparue = niveau repris à la main (`orFolM`) → ne suit plus. Remplacement : la nouvelle AVANT de retirer l'ancienne.
    Entrée sur ligne : le robot calcule lui-même les distances (plan = maximum accepté `slD0`), plus de `lnReplan` pour ça (`folReady`).
    Horaires non uniformes : groupes « début.durée.jours » joints par + (v3 seulement). Horaires testés : fuseau Athènes, vendredi écourté, pause de midi (écart appli / robot < 0,001 pt).
    Le C# n'est PAS compilé ici (pas de compilateur) : seul le miroir JS est testé.
  - ACCUEIL (`beta/js/28-accueil.js`, refonte du 22/12, à sa demande : visuel, pratique, envie de venir). `renderHome` est là, tout en `hm*`, style en fin d'`app.css`.
    · Ordre de l'écran : date + pastille cTrader · protocole · ANNEAU · positions ouvertes (`#hLive`, `#lane-live`) · une carte d'attention (`#hWatch`) · pause · plan du jour (une ligne,
      `hmPlanRow`) · « Préparer une position » + 3 tuiles · À faire (`#hTodo`, une ligne dépliable par tâche, `#lane-<clé>`, la première ouverte) · Ta progression (20 cases, 7 jours) · Ton cap.
    · L'anneau (`hmRing`) = un segment par position permise (`dayMaxPos`). Il est ENTIER le matin et s'use : plein = disponible, fin = utilisé (✓ / ✕ / horloge = bilan à faire), bleu = en cours.
      Règle de fond : rien ne récompense le nombre de trades (étude OSC : des points pour trader → 39 % de trades en plus) ; un jour sans position est un jour tenu. Pas de prix qui défilent ni de gain en €.
      Position ouverte = anneau réduit (`.mini`). Toucher l'anneau = d'où viennent les chiffres (`hmInfoHtml`).
    · « Clore ma séance » SUPPRIMÉ (plus de `syncLog` lu ; données anciennes gardées) : cTrader sait seul ce qui est ouvert, clôturé ou à relier → pastille `hmSync` (à jour / n à relier / injoignable), toucher = synchro.
    · Verdict : `hmVerdict` (ok / warn / bad). En Stop : ni « Préparer » ni « Graphique » proposés, « Relire mes positions du jour » si le jour a des positions.
    · Parade du plan affichée une seule fois : dans la carte d'attention si l'obstacle arrive (`hmRuleNow`), sinon dans la ligne du plan. Bilans attendus sous 48 h = 1ʳᵉ ligne d'À faire (`bil`).
    · `hmSet(id, html)` n'écrit que si ça change (panneau ouvert et animations gardés) ; jamais de redessin pendant une saisie (`hmTyping`) ni un appui maintenu. L'ouverture des lignes est posée APRÈS le rendu (`hmLaneShow`).
      Aller à une ligne depuis ailleurs : `hmGo('live' | 'ct' | …)` ; `goHomeTo(id)` ouvre la ligne qui contient la fiche.
  - PRÉPARER (depuis le 24/12 au soir : UNE seule fiche, voir « UNE IDÉE = UN SEUL FIL » ; tout ce qui est dit plus bas du formulaire Analyse, `ap*`, `#aFormTabs`, n'existe plus) (`beta/js/29-preparer.js`, refonte du 22/12, à sa demande : même esprit que l'Accueil). Mise en page seulement : les RÈGLES restent dans
    `updatePrepareStatus` / `renderWork` / `renderConfront`. Tout en `pp*` (position) et `ap*` (analyse), style `#prepare …` en fin d'`app.css`, sans cadres imbriqués.
    · LA PISTE (`#pTabs`, `#aFormTabs`, classe `.pt`, `ppTrack`) : un segment par étape, qui se REMPLIT (`ppRatios`, `apRatios`) ; l'anneau de l'Accueil s'use, la piste se remplit : on récompense la préparation, jamais le trade.
    · Le titre = le trade en cours (`ppHead` : instrument, sens, mode, UT dans le sens, ratio, risque). LA STRUCTURE = les tendances dessinées de W1 à M5, grands mouvements puis petits (`ppUtPath`, dans `#pUtAlign` / `#aUtAlign`).
    · PARTIR D'UNE ANALYSE (`beta/js/34-partir-analyse.js`, 23/12, à sa demande) : plus de choix « Importer / Lier ». Fiche vide = une porte d'entrée (3 analyses vivantes, dessinées, une carte = une touche),
      puis « ou sans analyse ». `paState` dit ce que le prix a fait depuis (`rdSince` : distance, entrée touchée, stop touché = morte, objectif atteint = partie sans toi). Analyse reprise → étape Marché, UNE question :
      « Toujours vraie ? » (attente : « C'est arrivé ? »). Réponse : champ `tAnaOk` = `<id>|ok|chg|no|<date>`. Aucun blocage ajouté ; une analyse « j'attends » ne bloque plus le feu vert une fois répondu « c'est arrivé »
      (avant, il fallait la délier). Fiche commencée sans analyse : une seule proposition, même instrument, encore vivante.
    · CE QUE L'APPLI VOIT (`beta/js/33-lecture-graphique.js`) : `rdRead` (traits à moins de 3 tolérances ou ¼ du stop de l'entrée, passages et cassures par `lnEvents`), `rdTrend` (plus grande UT utile au mode), `rdChart`
      (petit graphique : bougies grises, lignes proches en jaune, trois prix en couleur ; le toucher ouvre le vrai). Lecture seule, connexion à part si besoin (`rdConn`). Elle ne propose que ce qu'il a TRACÉ, ne coche jamais seule.
    · CONFRONTATION (`beta/js/35-confrontation.js`, 23/12, à sa demande) : cartes, une ouverte à la fois : Le graphique → Ton temps de vie (facultatif) → Ta tête → Si ça tourne mal → Le miroir → verdict.
      « Qu'est-ce qui est présent ? » = OÙ tu es (`FX_PLC` : S/R, niveau, oblique, canal, triangle, zone de départ, plus haut / plus bas, prix rond, gap ; plus d'« Autre indicateur » : il ne travaille que le prix), puis ce que le prix FAIT :
      numéro du passage (`F.ps` 1 à 4) et réaction (`F.re` : arrive, rejette, casse, casse et revient, fausse cassure, se resserre). Pas encore de réaction = « Tu attends quoi ? » rejet ou cassure (`F.ex`), décidé avant.
      `fxMove` range tout dans `F.el` : pour les points, seuls comptent COMME AVANT le 3ᵉ passage et UNE réaction faite ; le 2ᵉ passage est noté, sans point (à lui de décider). Plus haut / bas et prix rond vérifiés sur les bougies (`rdCheck`).
      Le poids, le courant ; pré-lu sur le graphique (« C'est bien ça » / « Corriger »).
      Coché mais pas tracé = dit, jamais bloqué. La tendance vient de l'étape Marché (`F.trA`), la contradiction est dite. Refus = verdict tout de suite, plus de questions inutiles, « Je ne la prends pas » (marche aussi fiche incomplète).
      `cfTrack` : réponse passée de non à oui après un refus → `tFx.chg`, redite dans le miroir. `tFx.seen` = éléments vus par l'appli. Règles INCHANGÉES : `renderConfront` (rd = refus, or = incomplet), `fxCalc` (points).
      Chiffres (`cfStats`) : en R, au moins 3 trades, les pires d'abord, 3 lignes au plus. « Suivant » dans la carte quand le clavier est ouvert. `fxHtml('c')` = mêmes tuiles pour la fiche du Journal.
    · Situation (`ppSitHtml` dans `#pStateCard`) : UNE fois, en tête de Marché, avec « Ton état ? » quand il est exigé (avant : affiché « facultatif » alors qu'il bloquait). `setPTab('state')` = étape Marché, en haut.
    · Barre du pouce (`ppSync`, `ppSyncA`) : « Reste ici » = ce qui manque à l'étape affichée (`prepTodo` + mode, type d'entrée, scénario, demandés mais non bloquants) ; UN gros bouton : « Suivant », puis « Passer l'ordre »
      à la dernière étape ou quand tout est vert. « Garder » seulement si la fiche est complète. Remarques (`#tCheckNotes`) seulement aux étapes Trade et Confrontation.
    · `newTrade()` reprend une fiche commencée au lieu de l'effacer (`ppDirty`) ; « Vider » = deux touches. Bandeau `#sessionBar` masqué sur Préparer. Première capture d'une analyse : l'éditeur de captures s'ouvre seul.
  - JOURNAL (`beta/js/30-journal.js`, refonte du 22/12, à sa demande : même esprit). `renderTrades`, `renderSkipped`, `renderAnalyses` sont là ; tout en `j*` / `a*`, style « JOURNAL » en fin d'`app.css`.
    · UNE COULEUR = UN SENS : vert = règles tenues, rouge = écart, bleu = bilan à faire (`jTone`, tiré de `hmTone`). Gain ou perte = hauteur (au-dessus / au-dessous de zéro), jamais la couleur ; le R est écrit en blanc.
    · LA FRISE (`jFrise`, 26 dernières clôturées, au doigt) ; sa légende (tenues / écarts / bilans) EST le filtre (`jStatus` = ok / ko / bil). Autres filtres dans le tiroir (`jFiltHtml`), seulement ceux qui ont des positions.
    · LE TRACÉ (`jTrace`, petit dans la liste, grand en tête de fiche) : schéma fait avec les vrais chiffres (entrée, partiel, plus haut `latAuto.r`, sortie, après), entre stop et objectif ; pas une courbe de prix.
    · Liste par aujourd'hui / hier / semaine. « Plan respecté ? » se répond dans la liste (`jPlanSave`, même champ `close.plan` que le bilan). Le calendrier de discipline reste dans Évolution (pas de doublon).
    · Fiche : ‹ › passe à la voisine (`jIds`, sans empiler l'historique), 5 cases = les 5 règles ; en écriture, étapes qui se remplissent et UNE barre d'action (celle du bas).
  - « J'ARRÊTE POUR AUJOURD'HUI » (22/12, son accord ; `hmStop*` dans `28-accueil.js`) : `settings.dayLog[jour] = { at, vol: true }`. Même journée close que le protocole : toute entrée ensuite = écart (`execBreaches`),
    alerte lourde dans le ticket (`opWarn`), mais sans questionnaire ni « reprise » le lendemain si rien n'est arrivé (`volOnly`, `dayVol`). Avant d'arrêter : relit cTrader (`hmWaitRead`) et annule les ordres et
    entrées armées ANNONCÉS (un nouveau venu = on redemande) ; jamais le battement ni les marques du robot, jamais une position ouverte. Annulation pas confirmée = `ordKo` : la journée est arrêtée quand même et la carte propose « Vérifier ».
  - ÉVOLUTION (`beta/js/31-evolution.js`, refonte du 22/12, à sa demande : même esprit). `renderEvolution` est là, tout en `ev*`, style « ÉVOLUTION » en fin d'`app.css`. Onglets d'abord (clés inchangées
    week / disc / stats / mind = Bilan / Règles / Résultats / Mental), période (`ePer`), puis UNE réponse en titre (`evHead`) et UN dessin.
    · LA PENTE (`evSlope`) : une colonne par jour / semaine / mois, remplie à hauteur de la PART de règles tenues, jamais du nombre de trades. Le titre suit le dessin (2ᵉ moitié de la période face à la 1ʳᵉ), la période d'avant est écrite à côté.
    · Mêmes couleurs et mêmes comptes que le Journal (`evCnt` → `jTone`) ; un résultat s'écrit en blanc. Violet = lecture du marché (à ne pas confondre avec la discipline).
    · Résultats : deux lignes (règles tenues / écarts), au doigt ; face à face seulement avec `CMP_MIN` positions de chaque côté, les autres nommés en une phrase. Détail rare replié (`evLane`, conclusion sur la ligne).
    · Chaque chiffre s'ouvre sur ses positions (`evRow`, `evLists`, lignes `jRow` du Journal). Point faible = `topWeakness(jours)`, le même que sur l'Accueil. Graphiques au doigt : `data-noswipe` (sinon le glissé change d'écran).
  - GRAPHIQUE ET ORDRES (refonte du 22/12, à sa demande : même esprit ; ordres et sécurités INCHANGÉS, seul l'affichage change). Style « GRAPHIQUE » et « ORDRES » d'`app.css`, icônes au trait `CV_I` / `cvIc(k)`.
    · Rien ne couvre les bougies : outils de tracé, « en cours » (`#cvPos`, R en direct) et « Ordre » dans la barre du pouce `#cvDock` ; un trait touché la remplace par ses réglages (`#cvSelZ`). Ticket ouvert : les outils se replient en un crayon.
    · Six UT toutes visibles (plus de bande à défiler), en bas depuis le 24/12. Consigne = une phrase sur le graphique (`cvHintTxt`), à la couleur du niveau attendu ; le ticket ne change pas de taille quand on vise.
    · Étiquettes de l'échelle rassemblées (`cvTag`) puis rangées dans l'ordre des prix (`cvTagsFlush`) ; compte à rebours de clôture sous le dernier prix (`cvLeft`). O H B C seulement au réticule. Trait effacé → « Remettre ».
    · LE RAIL (`#orTrade`) : couché depuis le 24/12 (voir LE GRAPHIQUE SOUS LE POUCE), point blanc = prix actuel (`ordNowDot`). Avertissements en lignes, les plus graves d'abord, aucun caché.
    · Sens = cyan ▲ / violet ▼ partout (comme les fiches) : le vert et le rouge restent à l'objectif et au stop. R en blanc, gain ou perte dit par la barre. Clôturer = bouton neutre.
    · −/+ du stop et de l'objectif (`ordAway`, 23/12, à sa demande) : « + » = PLUS LOIN de l'entrée, « − » = plus près, à l'achat comme à la vente, au ticket comme sur une position ouverte. Avant : + montait le prix, donc rapprochait
      l'objectif d'une vente et le stop d'un achat. « Plus près » s'arrête à l'entrée. Le −/+ de l'entrée reste en prix.
    · Mode ligne : Contact / Cassure / Retour remplace « Au marché / À un prix » (‹ pour revenir). `data-*` et id du ticket inchangés.
  - ÉDITEUR DE CAPTURES (`beta/js/17-editeur-captures.js`, refonte du 22/12, à sa demande : même main que le graphique). Tout en `ie-*`, style « éditeur de captures » d'`app.css`. Format des annotations (`marks`) inchangé.
    · REFAIT LE 26/12 À 8 H 43 (la v16 avait descendu les flèches, mais en trois rangées de petits boutons). UNE rangée, UNE barre, exactement là où sont celles de la photo en grand :
      l'image ne bouge pas d'un pixel entre les deux (mêmes marges : 8 px, 10 px, rangée de 48, barre de 62) ; Fermer reste à sa place, Terminé prend celle d'Annoter (inerte 350 ms à l'ouverture), Défaire et Refaire celle de Graphique.
    · La rangée : sept outils et le trait (couleur, épaisseur). Une annotation touchée = la rangée devient SES réglages (couleurs, copier, effacer), comme un trait sur le graphique ; toucher à côté ramène les outils.
    · Ce qui s'ouvre flotte au-dessus et ne pousse rien : réglages (`.ie-pan` : couleurs, épaisseur, pointillés, prolonger, « Tout effacer »), mots tout prêts (`.ie-txt` ; l'image garde sa taille, clavier compris, et monte juste assez pour voir l'endroit, `hold`).
    · Couleur en un geste : appuyer sur le trait, glisser, lever sur la couleur (`slEnd`). Ou deux touchers ; la choisir referme.
    · Fermer avec un dessin pas gardé : la barre elle-même demande (Continuer sous le doigt, Abandonner, Garder). Rien de changé, ou tout défait = ferme sans demander. « Retour » du téléphone ferme d'abord ce qui est ouvert.
    · L'outil reste actif (on enchaîne) ; un simple toucher choisit une annotation (`pick`), seule la choisie s'attrape ; outil éteint = le doigt déplace l'image.
    · « Demi-droite » = droite + « Prolonger jusqu'au bord ». Texte : toucher l'endroit, puis un mot tout prêt (`IE_WORDS`) ou le clavier. Loupe en posant un point. Dernier outil / couleur / trait repris (`localStorage.ieSty`).
    · Rien ne se perd : ✕ ET « retour » du téléphone (`ov._back`) demandent avant d'abandonner (avant : un retour effaçait tout) ; messages au-dessus de l'éditeur (avant : cachés derrière). « Terminé » sans changement ne réécrit rien.
  - ONGLETS (22/12 au soir, à sa demande) : Préparer · Graphique · Accueil · Journal · Évolution, icônes au trait dans `index.html` ; Réglages = bouton de l'en-tête (`go('backup')`, onglet sur écran large).
    « Graphique » (`data-page="chart"`) n'est pas une page : il ouvre `chartOpen()` par-dessus l'écran en cours, « retour » y ramène. Point bleu = position en cours, Préparer et Graphique
    pâlis en Stop sans position ouverte (`navSync`, jamais bloqués). Plus de bouton Graphique dans l'en-tête ni sur l'Accueil (doublons).
    · L'écran « Exécutée » N'EXISTE PLUS (ni `#exec`, ni les champs `x…`, ni le sas « Es-tu déjà dans le marché ? » ; `settings.sasLog` gardé). Ce qui le remplace, `beta/js/32-position-ailleurs.js` :
      position cTrader ouverte = fiche créée seule (26) ; déjà clôturée = une touche, « Créer sa fiche » (`nxFromCt` → `opAdopt` + `ctApplyPatch`) ; prise ailleurs ou sans cTrader = feuille `.nxs`
      (bas du Journal, et Accueil si cTrader n'est pas branché) : le strict nécessaire, le reste se remplit dans la fiche.
    · Fiche prise sans préparation : « Ce que montre le graphique » (faits, raisons, temps de vie ; `cFx`, préfixe `c`) au lieu de « Ai-je un vrai avantage ? », et plus de comparaison à un plan qui n'existe pas (`renderSnap`).
  - FIABILITÉ DES ORDRES (22/12 au soir, essais dans `tests/fiabilite.py`). Règles à ne jamais casser : JAMAIS deux ordres pour une entrée, JAMAIS « fait » sans l'avoir vu chez cTrader.
    · `e.lost` (`ctLost`) = réponse perdue : la demande est peut-être passée. `ordSend` relit alors cTrader (`ordRecover`, par commentaire) avant de parler ; `ordClosePos` ne dit « clôturée » que confirmée ou relue.
    · Entrée sur ligne : l'envoi est noté avant de partir (`lnSend` : cid, `sendAt`, `sendK`). Ordre absent ou sans réponse → `lnResolve` (position, ordre, puis transactions `lnDealOf`) AVANT de reposer.
      Avant : ligne remplie appli fermée, sans robot = un 2ᵉ ordre partait à la réouverture. Annulation refusée → l'entrée reste affichée armée (`lnCancelOrder` remonte l'erreur). Pas de prix = pas d'ordre.
    · Relecture ratée à la connexion → on referme et on réessaie (avant : « connecté » sans connaître les positions). Connexion refusée → la prise est fermée (`ctSession`).
    · DEBUG COMPLET DU 24/12 (sa demande : « Fait un full debug »), défauts reproduits avant d'être corrigés, puis essais ajoutés dans `fiabilite.py` :
      PRIX OUBLIÉS À LA COUPURE (`OR.px = {}` partout où la connexion tombe) : au retour, un prix d'avant faisait partir une entrée sur ligne AU MARCHÉ loin de la ligne (essai : ligne 24 300, vrai prix 24 400). Sans prix neuf, rien ne se décide.
      ORDRE SANS RÉPONSE (`CT.orLost`, gardé appli fermée, 24 h ; `ordLostCheck`) : avant tout nouvel envoi, cTrader est relu ; retrouvé = rien n'est renvoyé, injoignable = rien ne part. Avant : maintenir une 2ᵉ fois ouvrait une 2ᵉ position.
      RATTRAPAGE DU PILOTE : fiche du pilote et position relues après le chargement des bougies, un seul des deux à la fois (`OR.busy['pil' + id]`). Avant : il pouvait éteindre le suiveur que cTrader venait de démarrer.
      Les deux derniers sont ENCORE dans la version en service, comme le vieux prix dans le ticket.
      Mêmes mots, mêmes nombres partout : `pxTxt` (24 280), « 2 lots », « +0,78 R », « ligne d'arrêt » (plus « perte max » ni « limite du jour » pour la même chose). Outil : `tests/hasard.py`.
  - COMPORTEMENT (`beta/js/36-envie.js` et `37-apprendre.js`, 23/12, à sa demande). Règle : ajouter une question, un miroir ou une sortie, JAMAIS une attente ni un refus ; seules les phrases s'effacent, jamais une limite ou une sécurité.
    · Ordre SANS fiche (`sfOn`) : trois touches avant le bouton d'envoi (`sfAskHtml` : où, que fait le prix, ce qui te pousse), rendues à la place du bouton par `ordHoldHtml` ; `ordSend` les exige aussi. Sur une ligne, l'appli sait déjà
      où et quoi : une seule question (`sfKnown`). Réponses dans `orSent[cid].sf` ou `orLines[sid].sf`, reportées dans la fiche créée seule (`sfToRec` : `t.sf`, `tFx`, `tSelf`). « Laisser passer » ferme le ticket et lance une envie.
      Les sécurités d'envoi sont inchangées (stop, appui 0,8 s / 2 s). `sitGate` ne s'applique qu'aux fiches (y compris « Passer l'ordre » de l'Accueil, qui passe par `btnExecuted`).
    · « J'ai envie » (`nv*`) : `settings.envies` = [{ at, k, from, until, end, r: pass | went }] (300 max). 10 min, sa propre parade (`nvParade`), on peut quitter ; la question revient sur l'Accueil. Une position sans fiche partie entre-temps
      est vue seule (`nvWent`), même si la réponse était « passée ». Sans réponse après 12 h = non comptée. Feuille au-dessus du graphique (z-index 9600).
    · Clôture à la main : `cwPlanHtml` (ses mots, sinon la sortie prévue) au-dessus des boutons, s'allume pendant l'appui SANS rien déplacer ; après une clôture totale confirmée entre stop et objectif, `cwAsk` (une touche, `t.closeWhy`),
      en haut si la console est ouverte, s'efface au premier geste ailleurs.
    · Bilan : deux questions (plan suivi, une chose à retenir), faites sur la ligne de l'Accueil (`bilCard`, rien d'écrit avant la 2ᵉ) ; proposé 1 h après la clôture. Dans la fiche, le reste est dans « Aller plus loin » (`bilanShort`).
      « Bilan fait » = `close.plan` rempli (`phaseOf`, bouton du bas), plus les cinq fiertés.
    · Règle du moment : `commitStatus` compte les 10 dernières occasions jugées depuis `commit.since` ; acquise à 9 (`glDone`). `ruleAcq(k)` = mêmes chiffres sur tout l'historique ET dernière occasion tenue : ses phrases se taisent (`sitQuiet`),
      elles reviennent au premier écart. Changer de règle en cours = deux touches, avec le compte qu'on lâche.
    · Phrases : `sitSay(k)` partout (jamais `SIT_SHOCK` en direct) ; 3 par situation (`MSG_X`), stables 30 min, tournent ; `settings.msgs['situation:n']` = [vue, suivie d'un renoncement], compté seulement là où il décide (`sitGate`, ticket sans fiche).
      Une phrase sans effet après 4 fois se tait dès qu'une autre a servi.
    · Agitation : `t.ag` = { loss, op, ut, tk, s } relevé à l'entrée (`agSnap`), montré dans Évolution → Mental à partir de 20 positions, comme un lien et jamais comme une alerte.
    · Méthode : `mtHtml` (Évolution → Résultats) = R moyen des positions 5/5, fourchette à 2 erreurs types, « trop tôt » sous 30.
    · `patchSettings` écrit désormais une chose à la fois (file `psQ`) : deux écritures simultanées s'effaçaient l'une l'autre.
  - PLAN DU JOUR (`beta/js/38-plan-jour.js`, refait le 23/12, à sa demande ; `pl*`, style « PLAN DU JOUR »). Une ligne (`hmPlanRow`), dépliée au toucher sur l'Accueil ET dans Préparer (`[data-dplan]`, même brouillon `planDraft`).
    · Un petit anneau se construit sous le doigt (un segment = une position permise, avec la ligne d'arrêt) ; une fois posé, l'anneau du haut prend sa forme. Le bouton nomme ce qui manque.
    · Instruments et nombre repris du dernier plan ; l'obstacle n'est JAMAIS repris (c'est la vraie question du matin). Chaque obstacle montre ses faits sur 30 jours (`plFacts`) ; la parade reprend sa dernière phrase pour cet obstacle.
    · Élargir (plus de positions, un instrument de plus) après une première position du jour : deux touches, ce qui change est écrit sur le bouton ; ancien plan gardé dans `prev`. Jamais plus que la limite des Réglages.
  - LA MISE (23/12 au soir, sa remarque : 0,01 lot et 0,1 lot ne se vivent pas pareil, même à R égal). Liste du Journal : lot sous le résultat (`jLot`). Fiche : `jMiseHtml`, risque à l'entrée comparé à SON DROIT CE JOUR-LÀ
    (`jMise`, historique de `expoLadder`) : essai < 25 %, réduite < 75 %, pleine ≤ 110 %, au-dessus. Évolution → Ton exposition : « x sur y dans tes règles » par niveau de mise. Accueil : pertes du jour au centime sous 10 € (avant : rien sous 0,50 €) ;
    la ligne d'arrêt reste fixe, c'est écrit. Essais : `tests/mise.py`.
    · LA MISE COMPTE POUR LE DROIT (son accord, 23/12 à 20 h 17 : « Oui, applique cette règle ») : `expoLadder` ne fait avancer le compteur qu'avec au moins la moitié du droit du moment en jeu (`EXPO_MIN`, 5 points de marge pour l'arrondi du lot) ;
      une mise plus petite est neutre (`X.small`), sauf faute grave = un palier de moins. Appliquée à tout l'historique depuis `expoStart`. Dit sur l'Accueil, dans les règles et dans la fiche. Essais : `tests/couleurs.py`.
  - TRAITS PAR UT (sa règle, 23/12 au soir) : un trait se voit sur son UT et les plus petites, JAMAIS sur les plus grandes (`cvDrVis`, partout où l'on dessine, touche ou aimante). Exception de sécurité : un trait dont dépend un ordre
    (`cvBound` : armé, stop / objectif qui le suit, choisi dans le ticket). `cvDrList` reste la liste complète (éléments, sauvegarde, ordres). Style → « UT » change l'UT d'un trait (`data-cvdut`, surtout pas `data-cvut` : c'est la barre du haut).
  - HISTORIQUE DU GRAPHIQUE (sa question du 23/12, 21 h 15) : aucune limite dans l'appli, `cvMore` remonte par 400 bougies jusqu'à ce que cTrader n'ait plus rien. FTMO en fournit peu (forum cTrader, 2022 : AUDUSD depuis 2020 seulement) ; ce qu'il a sur le DAX n'est pas vérifié.
    Rien ou refus → plage plus courte, puis `cvEndMark` : « Début des données de ton broker » + date, ou « cTrader refuse plus loin (CODE) ». Essais : `tests/historique.py`.
  - COULEURS DES UT : IL LES CHOISIT LUI-MÊME (24/12 à 0 h 52 : « visuellement le foutoire avec ce remplissage, ces couleurs… il faudra que je le fasse à la main »). Quatre palettes refusées (vives, claires, éteintes toutes pareilles, mates distinctes) :
    NE PLUS EN PROPOSER une cinquième. Un trait touché → Style → « Toute une UT » : la rangée UT choisit celle qu'on règle, puis couleur, nuance (5 par teinte, 6 gris), épaisseur, plein / tirets / points, intérieur. Vaut pour tous ses instruments.
    Gardé dans `settings.utSty` (donc dans la sauvegarde), lu par `cvS` ; ordre : le trait, son UT, puis le départ (`CV_DCOL`, `CV_UTW`, `CV_UTD`). Régler une UT fait suivre les traits réglés à part, pour ce réglage seulement ; c'est dit, avec « Remettre » (`cvStyUt`).
    INTÉRIEUR VIDE au départ (`cvFill`), aussi pour les canaux et biseaux proposés par « Second regard » (teintés seulement une fois touchés) : les remplissages superposés faisaient le fouillis. Essais : `couleurs.py`.
    Nom de l'UT au bout droit VISIBLE de chaque trait, un seul par canal ou triangle (`cvNames`), liseré noir, sans se chevaucher. Avant : au point de départ d'une oblique, souvent hors de l'écran, donc aucun nom.
    Prix des traits sur l'échelle : fond sombre et chiffres teintés (`cvTagC`) ; les pavés pleins restent au dernier prix et aux ordres. 
    Légende sous le nom de chaque UT (barre du haut et Style). `d.col`, `d.w`, `d.dash` absents = style de l'UT ; « Auto » remet les trois ; `dash:false` = plein voulu, `'p'` = points. Autre trait touché = le panneau passe à SON UT ; Style rouvert = « Ce trait » d'abord. Palette à la main adoucie (`CV_SOFT` convertit les anciennes couleurs au dessin).
  - SECOND REGARD (`beta/js/42-second-regard.js`, 23/12, son accord : « tu traces d'abord, elle complète ensuite »). À L'ESSAI. Son avis : zones « pas mal en fait », canaux « je trouve ça bien », biseaux demandés par lui. Règles à garder :
    · QUAND : bouton `#srBtn` muet tant qu'il n'a pas un trait à lui, récent (300 bougies), sur CETTE UT ; masqué ticket ouvert ; tout s'oublie à la fermeture du graphique (`srReset`). Bougies fermées, proposition figée au toucher.
    · ZONES (`srFind` → `srPick`) : 1 200 bougies (`srDeep` charge l'historique), 4 contacts au moins ; clôture nette derrière = « cassée », jamais déplacée ; rien où passe un de ses traits, toutes UT.
    · CANAL (`srChan`) : 2 touches par bord et 5 au total, 3 allers-retours, 30 bougies, prix encore dedans. TRIANGLE ET BISEAU (`srWedge`) : mêmes idées, deux droites qui se resserrent.
      Deux échelles pour les deux (`SW` : 300, puis 700 bougies avec tolérance double) ; chaque bord touché dans la seconde moitié (`SC.AGE` .5, choisi parmi 5 valeurs sur son SEUL DAX : ne pas l'affiner davantage dessus).
    · CANAL OU TRIANGLE : même mouvement (`srSame` : durées du simple au double, plus de la moitié de l'espace en commun) → un seul affiché (`srArb` : le triangle doit être 15 % mieux touché), l'autre derrière « Autre lecture » (`z.alt`).
      Mouvements différents → les deux. 3 tracés au plus en tout.
    · SON TRAIT PASSE AVANT (`srWho`) : elle se tait si les deux bords sont au même endroit, ou s'il a déjà une figure de la MÊME sorte (`srKind`) sur ce mouvement. Un canal ne cache pas un biseau, ni l'inverse
      (son petit canal D1 lui cachait son biseau D1, 23 h 18). Figure nouvelle = on ne parle que d'elle ; sinon `srSay` dit pourquoi (« Ton biseau montant D1, je le vois aussi : 8 touches », et ses touches en ronds sur son tracé).
    · DESSIN : bleu-gris pointillé sous les bougies (`srBands`), par `cvEdges` (`srCd`), donc au même endroit une fois gardé ; hors de l'écran = repère au bord. Jamais dans `cvDraws` avant « Garder » : ni élément, ni droit, ni ordre.
      « Garder » = un tracé à lui, `src:'sr'`, NON sélectionné (sinon « Entrer sur cette ligne » apparaît), qui ne débloque pas le bouton. Zone gardée = horizontale BORNÉE (`t1` : du premier au dernier contact + 5 à 15 bougies),
      bouts carrés à tirer, « Infini » pour l'ancien comportement ; seul le dessin est borné (`cvHx`), ordres, passages et éléments inchangés.
    · CE QUE ÇA VAUT : contre des niveaux au hasard, sur des bougies aléatoires, aucun biais (zones −0,1 point ± 0,8, canaux 36,4 % contre 35,4 %, triangles 33,8 % contre 33,5 %). Mais le hasard montre aussi 2 zones en moyenne,
      un canal ou un biseau 1 fois sur 2 : ne JAMAIS présenter une figure comme une preuve. « Tiennent-ils mieux que le hasard ? » (`srCheck`, `CT.srCk`) mesure sur SES bougies : résultat pas encore connu.
    · COMPARÉ À SES TRACÉS IG (23/12 soir, bougies relevées sur ses captures, gardées HORS du dépôt) : en D1, son biseau à moins de 50 points ; son grand canal en W1 (« Autre lecture »), à moins de 100. Sa ligne médiane n'est pas dessinée : aucune réaction nette mesurée.
      Penser à l'UT avant de chercher un défaut : au départ il traçait en D1 et l'appli regardait W1.
    · Essais : `node tests/zones.js` (calcul ; la figure du DAX W1 de sa première capture doit rester reconnue) et `tests/regard.py` (écran).
      Pour l'effacer s'il n'en veut plus : retirer `42-second-regard.js` de `beta/index.html`, le css « second regard » et ces deux essais (vérifié : rien d'autre ne casse).
  - VIEUX TRAITS (23/12, 22 h 29, « ça replace légèrement mon canal W1 ») : un trait qui commence avant la première bougie chargée était placé en jours calendaires, week-ends comptés, donc penché (jusqu'à 330 points mesurés en D1),
    puis se recalait quand l'historique arrivait. Maintenant en temps de cotation (`cvPast*`), comme `lnAt` que lisent les ordres. Seul le dessin était faux, jamais le prix des ordres. **Encore ainsi dans la version en service.** Essai dans `historique.py`.
  - ORIGINE ET CLÔTURE D'UNE POSITION (`beta/js/39-origine.js`, 23/12, à sa demande). Son cas : entrée sur ligne désarmée, puis position rapide sans fiche → reliée à la fiche désarmée, « fermée à la main », « gain mérité ». Règles :
    · Un ordre parti de l'appli SANS fiche (`ogFree`, su par `orSent`) ne se fait jamais proposer une fiche : la sienne se crée seule, même s'il est fermé avant la synchro (`ogAdopt`). Une fiche désarmée, annulée ou expirée (`ogOff`),
      ou prévue à plus de 1,5 stop du prix (`ogFar`), n'est jamais proposée ; elle reste choisissable dans « Une autre fiche… ».
    · `CT.orSeen[posId]` = commentaire, stop et objectif vus tant que la position est ouverte (`ogMemo`), complétés après la clôture par ses ordres (`ogScan`, 12 par synchro, plus rien demandé une fois la sortie connue).
      Trois chemins (23/12 après-midi, sa sortie au suiveur avait été devinée « SL auto ») : l'ordre de clôture reçu en direct (`ogLive`), les ordres de la position SANS dates (2183), l'ordre de clôture par son numéro (2181).
      Avant, 2183 partait avec plus de 14 jours de dates et abandonnait après 3 échecs sans trace : cause probable, PAS prouvée. Refus gardé dans `err` et affiché sur la fiche (« Deviné d'après les prix : … (CODE) ») ;
      3 essais, puis un toutes les 6 h ; réseau coupé = pas compté ; `OG_V` à augmenter si la façon de demander change (tout ce qui n'est pas lu est redemandé). Essais : `tests/origine.py`.
      Sa capture de 14 h 05 : « cTrader n'a pas encore répondu » (aucun refus noté). Trois défauts possibles, corrigés tous les trois, sans savoir lequel jouait : synchro au plus toutes les 5 min, fiche ouverte pas redessinée après une synchro,
      demande sans réponse (délai dépassé) prise pour une coupure et jamais notée. Désormais la fiche ouverte sur une clôture devinée demande elle-même (`ogAuto` → `ogNow`, une fois par ouverture de l'appli, puis « Redemander »),
      montre l'attente, puis la réponse ou la raison (`ogStateHtml`) ; `howFix` corrige aussitôt, jamais pendant la saisie. `rdConn` peut prêter la connexion d'un autre écran, fermée quand on le quitte : `ogNow` réessaie une fois.
      `ogHow` = la vraie sortie (objectif, stop, suiveur, BE, à la main), prioritaire sur `autoHowOf` ; les anciennes devinées sont corrigées, jamais celles qu'il a choisies lui-même.
    · Fiche mal reliée : `ogWrong` → ligne « Fiche à vérifier » sur l'Accueil et carte en tête de fiche (« C'est bien elle » / « Séparer », `ogSplit`) ; sinon lien « Ce n'est pas cette position ? » (deux touches) dans toute fiche reliée.
  - LE FILM D'UNE POSITION (`beta/js/40-film.js`, 23/12, à sa demande ; `fm*`, style « LE FILM »). En tête d'une fiche clôturée, à la place du schéma (`jTrace` reste le repli : sans cTrader, hors ligne, bougies trop anciennes).
    · Trois temps, chacun à son échelle : un peu avant, pendant (blanc), jusqu'à 24 h après (gris), arrêté au premier niveau touché. Orientation du vrai prix (vente : objectif en bas). Stop déplacé = marche orange. Au doigt : heure, prix, R.
    · « Contre toi » / « Pour toi » (`mae`, `mfe`), puis UNE réponse (`fmSay`) : garder aurait donné quoi. Après un TP : jusqu'où c'est allé avant de revenir à l'entrée. Sous une sortie à la main, la moyenne (`fmAvg`, dès 5) : un cas ne prouve rien.
      Un écart au plan qui a bien tourné reste un écart, et c'est écrit.
    · Prudence : minutes entières seulement, stop testé avant l'objectif dans une même bougie, prix bid (spread non compté : un niveau effleuré peut différer de cTrader). Gardé dans meta `film-<id>` (hors sauvegarde), résumé dans `t.film`.
    · Piège : la classe CSS `lb` est celle de la visionneuse (`popstate` la cherche) ; ne jamais la réutiliser.
  - LE SUIVEUR À LA MAIN (`beta/js/41-suiveur.js`, 23/12, après son essai en démo : « ça a vibré puis plus rien »). Avant : un toucher envoyait `trailingStopLoss` avec le stop du moment ; cTrader en déduisait la distance
    (écart prix / stop à cet instant), donc d'autant plus serrée que la position perdait. Rien à l'écran, rien dans la fiche. **Encore ainsi dans la version en service.**
    · Le bouton ouvre un réglage, rien ne part avant l'appui maintenu : distance en points (½ R, 1 R), « Une fois en gain » (proposé en perte) ou « Dès maintenant » (dit où va le stop, prévient si en perte).
    · Une fois en gain = démarre quand le gain vaut la distance, donc stop à l'entrée au départ (`trTick`, appli OUVERTE seulement ; le robot ne connaît pas ce réglage). Ensuite cTrader suit seul.
    · `CT.orTrl[posId]` = { D, from, at } ou { wait, D } ; fiche : `t.trailMan`. Jamais « en marche » sans l'avoir vu dans la position. Un suiveur ne s'écarte jamais ; « Arrêter » laisse le stop en place. Remplace le pilote et le suivi de ligne du stop.
    · Sortie au suiveur, même en perte = « Stop suiveur » et plus « SL auto » (`ogMemo` / `ogRead` : `tr`) ; le film compare alors avec le stop de départ. Essais : `tests/suiveur.py` (le faux serveur ne fait pas avancer le stop : imité).
    · À confirmer sur le vrai cTrader : que la distance suivie est bien l'écart prix / stop au moment de l'envoi.
  - LA PHOTO DU GRAPHIQUE (`beta/js/43-photo.js`, 24/12, son accord). Une capture = une photo de SON graphique, rangée toute seule.
    · « Photo » remplace « Capture » si cTrader est branché et l'instrument choisi (`phCan`) : UT et scénario de l'analyse et de la position, fiche du Journal. `phOpen` ouvre le graphique en mode photo (`PHO.mode`) : « Garder » à la place d'« Ordre »,
      une ligne dit où elle ira ; changer d'UT change la case. Scénario et position : entrée / stop / objectif (/ sortie) dessinés, et les lignes d'une AUTRE position ouverte cachées (`phSolo`). Galerie toujours à côté ; seule sinon, comme avant.
    · « Photo de mes UT » (`phAll`) : toutes les UT où il a tracé (à défaut, celles dont il a donné la tendance), sans ouvrir le graphique. Bougie en cours refaite avec les H1 / M5. Refaire = remplace les siennes, note gardée ; une photo annotée n'est jamais remplacée.
    · Appareil photo sur le graphique (`phCam`) : demande « Où la ranger ? », Analyse ET Position toujours proposées, commencées ou non (24/12, 10 h, sa question : « d'office dans analyse, si je veux dans position ? »), plus les positions ouvertes ou préparées.
      Il choisit une fois : les suivantes du même instrument vont au même endroit jusqu'à la fermeture du graphique (`PHO.last`). « Changer » dans le message retire la photo et repose la question. Fiche vide = elle prend l'instrument ; fiche sur un autre instrument = pas proposée, et c'est dit.
    · `phShot` = même dessin que l'écran (`cvDraw`) sur un autre canevas, `CV.shot` (1 écran, 2 hors écran) coupe ce qui n'est pas le dessin. L'image garde `cv: { inst, ut, t }` → bouton « Graphique » de la visionneuse, trait « Ta photo ».
      Toute nouvelle galerie doit recopier `cv` dans ses éléments. Essais : `tests/photo.py`.
    · Piège rencontré : `var PH` existait déjà (`12-calculs-etat.js`), le second effaçait le premier sans erreur → `node tests/noms.js` vérifie qu'aucun nom partagé n'est déclaré deux fois. À lancer après tout nouveau fichier.
  - LA PHOTO AUTOMATIQUE (`beta/js/44-photo-auto.js`, 24/12, à sa demande). Chaque position reliée à cTrader reçoit une photo à l'entrée (« pendant ») et une à la sortie (« après »), refaites avec les bougies jusqu'à la minute exacte (`apBars`, bougie du moment en M1).
    · Aucun prix d'après le moment, aucun trait tracé après (`CV.shotT` filtre `cvDrList`). Limite : un trait DÉPLACÉ depuis est à sa place d'aujourd'hui ; faite plus de 10 min après = « refaite » dans le nom.
    · Entrée : UT du mode, sinon celle du graphique. Sortie : la plus petite UT où tout le trade tient. `t.shots` = { in, out } : une photo effacée ne revient jamais. Rien avant `CT.apFrom` (2 jours avant l'arrivée de la fonction), 14 jours au plus.
    · Lancée après `opRun` et `ctSync` (`apSoon`), jamais pendant un appui maintenu, un glissé ou une synchro (`apWait`). Refus = 3 essais par ouverture. Réglages → cTrader : `CT.autoShot`. « Séparer » une fiche : ses photos automatiques partent, refaites pour la position.
    · Fiche en lecture : « À l'entrée » et « À la sortie » côte à côte en tête des captures (`apPairHtml`), hors de la comparaison avant / après, qui reste pour ses propres captures. Essais : `tests/auto.py`.
    · Défaut trouvé au passage : les changements d'UT n'étaient jamais comptés dans l'agitation (`AG.ut`, mauvais nom de bouton depuis le début) → corrigé ; les relevés d'avant le 24/12 disent 0 à tort.
  - LE GRAPHIQUE SOUS LE POUCE (24/12 après-midi, à sa demande ; `beta/js/46-ut-palette.js` + `24-ordres.js`). Essais : `tests/pouce.py`.
    · UT : le pouce GLISSE sur la ligne, le graphique change dessous, le nom au-dessus du doigt (`#cvUtB`) ; levé = on y reste, remonté sur le graphique = retour à l'UT de départ. Compté une fois dans l'agitation. Le simple toucher n'a pas changé.
      Bougies déjà vues gardées en mémoire (`UP.bars`, 20 min au plus, même instrument, effacées à la fermeture), affichées aussitôt puis rafraîchies par `cvLoad`. Endroit regardé dans le passé conservé d'une UT à l'autre (`upPlace`, 5 pages d'historique au plus, sinon c'est dit).
      Légende sous l'UT pâle (`.none`) quand il n'y a tracé aucun trait sur cet instrument.
    · TICKET : stop → entrée → objectif sur UNE ligne, comme la carte « En cours », puis le lot (`.or-cell`, valeurs `orV_*`). Une case touchée ouvre SON réglage, un seul à la fois (`T.foc`, `ordFoc`) ; exit dans la case Objectif, marché / prix / ligne dans la case Entrée.
      Sens choisi → le graphique attend le stop, puis l'objectif, facultatif (`ordNextStep`, `OT.pick`) ; l'échelle garde de la place du bon côté. Niveau touché du mauvais côté = refusé et dit. Pendant qu'on vise, « Continuer » remplace l'envoi (`data-or="next"`).
      Hauteur 625 → 330 à 390 px (avec les trois questions : 450). SÉCURITÉS INCHANGÉES (stop, 0,8 s / 2 s, `ordTapGuard`, trois touches sans fiche). Plus de message « Stop à… » par-dessus les bougies : le niveau est déjà tracé et chiffré.
    · PALETTE : un champ (gauche → droite = couleur, haut → bas = nuance ; mêmes teintes qu'avant), le trait se colore pendant le glissé, écrit une seule fois au lever (`upFieldInit`). Trois rangées au lieu de sept ; le graphique se range au-dessus (`--pal`). Tout ce qui était réglable l'est encore.
      Le bouton « Style » montre le vrai trait. Un outil en main : « Enchaîner » (`CV.many`, l'outil reste) et « Fini » à la place d'« Ordre ». Appareil photo caché pendant qu'un trait est choisi (il couvrait son bout).
    · Téléphone couché : une seule rangée de commandes, ticket à droite. Piège : `.pl` est déjà une classe (plan du jour) → `.or3`.
  - MENU ROND ET NEUF UT (24/12, 13 h 27, à sa demande ; `beta/js/47-menu-rond.js`, `23-graphique.js`). Essais : `tests/rond.py`.
    · En plein écran, toucher un trait ouvre une roue (`#cvRo`, `RO`, `roTap`) : Allonger (Raccourcir / Infini pour une horizontale, Bouts pour une flèche, rien pour un triangle), Dupliquer, Verrouiller / Libérer, Supprimer (« Remettre »), Réglages = vue normale.
      Le graphique garde toute la place. Chaque choix appuie sur le bouton de `#cvSelBar` : aucune règle en double. Toucher ailleurs referme, puis le vide ramène l'écran. Inerte 220 ms à l'ouverture (près d'un bord, un bouton peut naître sous le doigt).
      Remplace la règle du 23/12 « en grand, un toucher n'attrape aucun trait ».
    · 4H, M10, M2 : dans le GRAPHIQUE seulement (`CV_UTS`, neuf). Fiches, analyses, robot et photos automatiques gardent les six (`CV_UT6`) ; `utNear` donne la plus proche (4H → H3, M10 → M15, M2 → M5) pour ranger une photo, compter les passages, le poids d'un niveau.
      La clé est « 4H », JAMAIS « H4 » : `h3Mig` transforme tout « H4 » en H3 à chaque ouverture. Dans un sélecteur : `[data-cvut="4H"]`, avec guillemets. Teintes de départ ajoutées pour ces trois-là seulement, il les règle lui-même.
    · Barre : neuf UT sur toute la largeur (44 px à 412) ; ✕, instrument, crayon, en cours, Ordre dessous. Le crayon remet en main le dernier outil (`cvToolSet`, `localStorage.cvTool`) ; les cinq outils prennent la rangée tant qu'on trace, « Fini » la rend. Ticket ouvert : crayon et instrument en haut à gauche.
  - PLUSIEURS ORDRES EN MÊME TEMPS (24/12, sa question). Essais : `tests/multi.py` (cinq entrées à la même milliseconde, quatre cassures sur la même bougie, jumelles, robot, tickets enchaînés).
    · Tenait déjà : une entrée = une position = SON stop = SA fiche. Quatre défauts reproduits puis corrigés, tous dans la bêta seulement (l'entrée sur ligne n'est pas en service) :
      DÉSARMÉE PENDANT LA SURVEILLANCE : elle se réarmait et reposait un ordre (`lnSave` refuse de ranimer une entrée terminée ; `lnTick` relit chacune). DÉSARMÉE PENDANT SON ENVOI : ordre orphelin chez cTrader (`LN.off`, `LN.go`, `lnGuard` ; `lnDisarm` attend la réponse, retire, relit).
      JUMELLES (même prix, même lot) : la transaction de l'une notait l'autre déclenchée (`lnDealOf` vérifie le commentaire de l'ordre, 2181). CONFIÉE AU ROBOT, RÉPONSE PERDUE : robot ET appli entraient, DEUX positions (`s.pk` noté avant l'envoi, `lnParkFind`).
    · Historique : 5 demandes par seconde au plus et par connexion (`ctClient`, file glissante) ; un ordre n'attend jamais.
    · LIMITES : FTMO 2 000 demandes par jour et 200 ordres à la fois. Mesuré au miroir : une oblique posée = environ 190 par jour (520 si elle est très pentue, 40 pts/h), le battement 144. Cinq obliques posées en même temps : large. Clôtures du robot : M5, M15, H1, H3.
      « Une seule des deux » : voir GARDE-FOUS. Le max du jour prévient à l'ARMEMENT, il ne désarme rien ensuite. La ligne d'arrêt, si (paragraphe suivant).
  - LIGNE D'ARRÊT TOUCHÉE = CE QUI ATTENDAIT EST DÉSARMÉ (`beta/js/48-ligne-arret.js`, 24/12, 15 h 07, son accord : « Oui »). Essais : `tests/ligne.py`.
    · Touchée = perte RÉALISÉE du jour (`arHitAt`, même somme que `dayStats`), jamais une perte encore ouverte. Partent : entrées sur ligne et ordres de l'appli armés AVANT ce moment (robot compris).
      Restent : positions ouvertes, ce qu'il réarme ensuite exprès (appui de 2 s), ordres posés hors de l'appli (dits sur la carte), battement et marques du robot. Ne marque pas la journée arrêtée, ne bloque rien.
    · Après une clôture, aucune entrée sur ligne ne part tant que le résultat n'est pas connu (`arClosed`, 20 s au plus) ; au retour dans l'appli, la synchro passe avant tout envoi (`arBefore`, en tête de `lnTick`).
    · Jamais « désarmée » sans relecture : sinon « pas confirmé » et « Réessayer maintenant ». Carte en tête de `#hWatch` (`CT.arLog`), interrupteur dans Réglages → cTrader (`CT.lineCut`, allumé).
    · Appli fermée : robot v4 (paragraphe suivant). Robot plus ancien ou arrêté : désarmé à la réouverture, avant tout envoi.
  - ROBOT V4 : LA LIGNE D'ARRÊT APPLI FERMÉE (24/12, 17 h 17). `robot/TradingPilotage.cs`, miroir, `48-ligne-arret.js`. Essais : `tests/robot4.py`. Le C# n'est pas compilé ici ; il l'a compilé et lancé sur son PC le 24/12. Coupure pas encore essayée en vrai (essai C).
    · Consigne garée (`arMark`, tant que des entrées attendent, posée AVANT d'en confier une) : `TP-ligne <montant aujourd'hui>,<montant les jours suivants>/<minuit d'aujourd'hui, min b36>/<déjà traité jusqu'à, min b36>`.
      Aujourd'hui = `dayStopLine()` moins les pertes notées ailleurs que dans cTrader (le robot ne les voit pas) ; jours suivants = `arBaseLine()` (réglages et droit, sans plan du jour ni risque réduit).
    · Le robot (`Hit`, `Cut`, chaque seconde et à chaque clôture) refait le compte de l'appli depuis `History` : positions fermées du jour, frais compris, partiels d'une position encore ouverte exclus. Touchée = il retire les ordres `TP-app`
      armés avant ; retrait refusé = rien n'entre quand même (`Doomed` dans `Lines`). « Déjà traité » évite qu'il retire ce qui est réarmé ensuite exprès.
    · Trace `TP-coupe <heure min b36> <cid>…` posée AVANT les retraits, lue par `arTrace` (dans `ordReconcile`), qui vérifie que chaque ordre a disparu avant de le dire, puis la retire. Consigne et trace cachées des listes (`ordVisOrds`).
    · Limites : changement d'heure appli fermée = minuit décalé d'une heure jusqu'à la réouverture ; un ordre déjà posé au prix peut se remplir dans la même seconde que la clôture.
  - ENTRÉES DÉSARMÉES : HISTORIQUE ET REPRISE (`beta/js/49-desarmees.js`, 24/12, sa question : « aura un historique ? je peux réarmer le lendemain si ça a du sens ? »). Mêmes essais.
    · `settings.disarmed` (80 au plus, donc sauvegardé) : l'entrée entière, qui l'a retirée (`line`, `robot`, `day` = « J'arrête », `me`), sa suite (`r` : `re` réarmée, `no` laissée). Écrit par `lnDisarm`, `ordCancel` et `arTrace` (`daKeep`).
    · Accueil → « Entrées désarmées » : seulement celles retirées sans lui, 7 jours. `daState` dit ce que le prix a fait depuis : encore valable, déjà passé, ligne cassée ou effacée. JAMAIS ce que ça aurait rapporté (regret).
      « Revoir et réarmer » seulement si encore valable, et jamais le jour où la ligne est touchée ou la journée arrêtée. Tout l'historique : Journal → « Pas prises ».
    · Réarmer = ticket rouvert à l'identique (`daGo`, `T.re`), rien ne part seul, mêmes questions et même appui. Venue d'une fiche = retour à la fiche.
  - UN BROUILLON PAR INSTRUMENT (24/12, 16 h 14 : « si j'ouvre sur BTC, je ne veux pas être redirigé sur le brouillon du Dax »). Essais : `tests/respiration.py`.
    · Le ticket s'ouvre TOUJOURS sur l'instrument affiché (`ordOpen`, `want`), « En cours » compris ; le graphique ne change plus jamais d'instrument tout seul. Autre brouillon = une ligne « Brouillon DAX gardé, il y a 12 min · Y aller »
      (seulement tant que le ticket est vide). Fermer = « Brouillon DAX gardé 24 h ». Un sens seul n'est plus un brouillon (`ordDraftHas`) ; tout retiré à la main = effacé. Écriture en attente faite avant de changer d'instrument (`ordDraftFlush`).
  - LA RESPIRATION DU STOP (24/12, 16 h 14 : « cibler cette ligne mais avec une zone tampon de respiration »). Mêmes essais.
    · Stop posé sur une horizontale, une oblique, un bord de canal ou de triangle : `lk.sl` = { did, geo, m, s }, `m` points DERRIÈRE la ligne (`s` : −1 dessous à l'achat, +1 dessus à la vente). `lkGeo` et `folLine` rendent la ligne DÉJÀ décalée (`lkShift`) :
      prix, dessin, suivi, distance d'une entrée sur ligne et marque du robot en découlent. Le robot v3 n'a rien à apprendre. Ligne brute = `lkRaw` (la seule à écrire dans une fiche, sinon décalée deux fois).
    · Une rangée « Respiration − 10 pts + » dans la case Stop, et tout de suite après avoir touché la ligne (`T.mgNow`). Dernière valeur retenue par instrument (`CT.lkM`), zéro tant qu'il n'a rien choisi.
      Repère à toucher : « mèches H1 : 7 pts » (`lkWick`) = de combien les mèches ont dépassé la ligne sans la casser, 2 passages au moins, bougies affichées ; vente : spread compris.
    · Au doigt : l'étiquette SL tirée DERRIÈRE sa ligne y reste accrochée, l'écart devient la respiration ; tirée devant, elle s'en détache comme avant. Zone hachurée sur le graphique.
    · Fiche et analyse la gardent (tLnS / aLnS). Plus grande que dans la fiche = stop plus large = appui de 2 s. Pas réglable sur une position ouverte : Stop / TP à la main, comme avant.
  - JOURS FERMÉS (`beta/js/50-jours-fermes.js`, 24/12 au soir). Essais : `tests/feries.py`.
    · Le défaut : le graphique saute un jour férié (pas de bougies), `lnOpenMs` le comptait. Reproduit, puis corrigé : `lnOpenMs` = `lnSchedMs` (horaires habituels) − `fmOff` (heures cotées où rien n'existe).
    · Passé : les bougies disent la vérité (`fmLearn`, branché dans `cvFetch` ; trou de 1 h cotée, 4 h en D1). En ce moment : aucune bougie depuis 2 h = fermé jusqu'à maintenant (`FJ.tail`). Avenir : fériés annoncés par cTrader (`holiday` du symbole, `fmHol`), une bougie les contredit.
    · Avant toute décision sur une oblique : `fmFor` (H1 récentes, D1 depuis son départ). Réseau coupé = erreur, rien ne part. Le stop qui suit une ligne aussi (il ne redescend jamais, donc jamais d'erreur vers le haut).
    · Le robot v5 fait le même calcul avec ses bougies H1 (`Shut`, `Sched`). Limite : un trait posé en D1 compte un jour écourté comme entier à l'écran, pas dans l'ordre (quelques heures × pente).
    · Encore dans la version en service pour le dessin des traits anciens ; elle n'a pas d'entrée sur ligne.
  - GARDE-FOUS ET ROBOT V5 (`beta/js/51-garde-fous.js`, 24/12 au soir, son accord : « Ok pour la 2, 3, 4 et 5 »). Essais : `tests/garde.py`.
    · UNE SEULE DES DEUX (son mot validé) : case dans le ticket, seulement si une entrée attend en sens contraire sur le même instrument ; décochée au départ (deux rebonds de range = deux trades, il l'a fait remarquer). `CT.orDuo`, clés « s:<sid> » / « c:<cid> ». Marque `TP-duo <cid> <cid>`.
    · GARDE-SPREAD : entrée sur ligne seulement si l'écart ≤ 25 % du stop, reprise sous 70 % de ce seuil. Un ordre déjà posé est regaré. Réglage `CT.spGuard`.
    · SORTIE À L'HEURE : dans la case Objectif (Non, 1 h, 4 h, dix minutes avant la fin de séance, une heure). `CT.orHx`, marque `TP-heure <cid> <=min|+min>`. L'enlever = deux touches, écrit dans la fiche. Marché fermé = à la réouverture. Robot en marche : l'appli ne ferme elle-même qu'après 90 s de retard.
    · FILET : Réglages → cTrader, ÉTEINT au départ (montant à choisir par lui, jamais sous la ligne d'arrêt). Robot SEULEMENT. Ferme TOUT le compte, une fois par jour, après 3 s de suite. Marque `TP-regle <montant>/<minuit>/<spread %>`, trace `TP-filet <heure> <perte> <positions>` gardée jusqu'au lendemain.
      Ce sont les deux seuls cas où le robot ferme une position (avant la v5 : jamais).
    · `gfMarks` ne retire que les marques posées par CET appareil (`CT.gfMk`). `gfSettle` : « armée » n'est dit qu'une fois le lien et l'heure reçus par le robot, sinon il est prévenu.
    · Clôture par l'heure ou le filet : reste « à la main » dans les statistiques, avec la vraie raison écrite (`gfClosed`). À revoir s'il s'en sert souvent.
    · Robot v4 encore en place : rien de tout ça appli fermée, et le ticket le dit (« Seulement appli ouverte »).
  - PANNES ET SOLIDITÉ (24/12 au soir). Essais : `tests/pannes.py` (un cas par défaut, numérotés) et `tests/calculs.py`. Chaque défaut a été reproduit sur l'ancien code avant d'être corrigé.
    · PRISE MORTE (tunnel, ascenseur) : `ctClient` note la dernière réponse (`seen`) ; 12 s de silence = une question (`alive`, 2124), pas de réponse = fermée puis rouverte (`watch`, connexions du graphique et des ordres).
      Juste avant tout ordre ou clôture : `c.fresh()`. Avant, un ordre écrit dans une prise morte partait au retour du réseau, à un autre prix (reproduit : 24 501 au lieu de 24 310), et le prix restait affiché comme vivant.
    · Réseau coupé pendant l'ouverture du compte : pris pour un jeton expiré, l'appli ne réessayait plus jamais. `x.tok` seulement si cTrader l'a dit.
    · UNE SEULE FENÊTRE (`WIN`, `01-base.js`, `localStorage`) : la dernière ouverte garde la main ; celle qui revient se recharge, celle restée visible s'arrête et le dit. `WIN.off` = plus d'écriture ni d'ordre. Avant, une fenêtre restée derrière réécrivait ses vieilles données.
    · BASE FERMÉE PAR LE TÉLÉPHONE : `dbSafe` rouvre et refait. Mémoire pleine : dit en français. Brouillons écrits quand l'appli passe derrière (`draftFlush`).
    · CHANGER DE COMPTE (`ctSwitch`, `CT_PER`, `CT.byAcc`) : tout ce qui appartient à un compte est rangé avec lui (entrées armées, filet, numéros d'instruments, brouillons, ordres autorisés en réel) et retrouvé au retour.
      Toute nouvelle clé de `CT` liée à un compte est à ajouter à `CT_PER`. Fiches d'un autre compte : `ctOther`.
    · FICHE OUVERTE PENDANT QUE CTRADER LA CHANGE : champ pas touché = la valeur la plus récente gagne (`lateFill`, `emLate` au Journal ; `EDT` dans Préparer). Avant, enregistrer remettait « en cours » une position fermée, ou effaçait l'exécution.
      Pendant une synchro, toujours relire la fiche avant d'écrire (`ctNow`).
    · Robot : nouveau plan seulement si l'ancien est vraiment retiré (`lnReplan`) ; prix attendu 4 s avant de confier une entrée (`ordParkSend`) ; « Arrêter le suiveur » arrête aussi le plan du robot (`ordPlanStop`), sinon il le relançait ;
      suiveur dès l'entrée renvoyé à chaque recalage de l'ordre (d'après la règle « champ absent = effacé », vraie pour les positions ; pas vérifié sur un ordre du vrai cTrader) ; stop retiré dans cTrader = le pilote le repose (`ordSlOf`) ; une entrée déjà refermée ne repart jamais (`In` dans le C#).
    · Saisie : `num` lit « 24 310,5 » (avant : 24) ; prix à moins de 40 % ou plus de 250 % du marché = « faute de frappe ? » (`ordFar`) ; lot jamais arrondi vers le haut.
    · VITESSE : `tIx` range les positions une fois par changement (`dataRev`, augmenté aussi par `upsert`). Un redessin complet passait de 0,6 s à 100 fiches à 8 s à 400 (ordinateur) ; maintenant 0,06 et 0,15 s. Mêmes réponses, vérifié contre l'ancien calcul.
      Ne jamais relire `trades` en entier dans une fonction appelée pour chaque position.
    · Fiche abîmée (`recFix`) : remise d'aplomb en mémoire ; avant, une seule vidait l'Accueil.
    · Limite connue : une fiche DÉJÀ enregistrée qu'on modifie dans Préparer n'a pas de brouillon ; si le téléphone ferme l'appli avant « Enregistrer », la modification est perdue.
  - RÉGLAGES (`beta/js/45-reglages.js`, 24/12, à sa demande ; `st-*`, style « RÉGLAGES »). En haut « Sauvegarder » et cTrader, puis sa journée dessinée (`setDrawHtml` : une case par position, trait rouge = ligne d'arrêt), qui suit la saisie.
    · Dix lignes dépliables (`set-<clé>` : lim, risk, etat, sty, gage, inst, ct, acct, aff, sav), valeur du moment écrite dessus, une seule ouverte ; y aller d'ailleurs : `setGo(clé)`. Mêmes champs et mêmes id qu'avant, liste vérifiée dans l'essai.
    · Barre du pouce `#setDock` seulement si quelque chose a changé (`setDiff`) : « Tout de suite » / « Demain ». Contrat d'Ulysse INCHANGÉ ; la raison (`#sWhy`) n'est demandée que pour assouplir, dans une feuille avec « Garder ma règle ». Quitter sans enregistrer = saisie gardée et dite (`setLeave`, `SET.keep`).
    · DÉFAUT CORRIGÉ : « Enregistrer les réglages » ne gardait qu'une liste de champs et effaçait couleurs des UT (`utSty`), sortie par défaut (`exitDef`), options de suiveur (`trailOpts`). Maintenant tout est gardé (`setRead` part de `settings`). **Encore dans la version en service** pour les deux derniers.
    · Favoris et valeurs du point = une table (`pvTable`), qui écrit dans `sFavs` et `sPv` (formats inchangés). La fausse phrase « ne passe jamais d'ordre » a disparu du branchement cTrader.
  - MON ÉTAT (`02-activation.js`, 24/12, à sa demande ; `en-*`, style « MON ÉTAT »). Deux colonnes réglées au doigt (ressenti, envie de cliquer ; pointillé = seuil rouge) à la place de la jauge et des deux curseurs ; trois vues (`actShow`, `goAct`) : Maintenant, Ma journée (courbe, entrées à toucher, relevés), Mes chiffres.
    Relevé, seuils, pauses, respiration : inchangés. Les phrases sont SOUS les colonnes : au-dessus, elles les faisaient bouger sous le doigt. Déclencheurs en icônes au trait (`TRIG_IC`), partout. Essais des deux écrans : `tests/reglages.py`.
  - UNE IDÉE = UN SEUL FIL (24/12, 23 h 10, son accord : « ça passe toujours par une analyse qui finira par une position mise en place et une prise d'action ou une invalidation.
    Même si je ne le fais pas toujours, c'est vers quoi je tend »). Essais : `tests/idees.py`.
    · LA FICHE UNIQUE (`54-fiche-unique.js`) : le formulaire « Analyse » N'EXISTE PLUS (ni `#prepAna`, ni `#prepTabs`, ni les champs `a…`, ni `newUT` / `newA`). Un seul parcours, Marché · Scénario · Trade · Confrontation, et « Garder » à tout moment (`fuKeep`).
      Pas finie = une idée dans `analyses` (champs AF comme avant + `a.f` = tous les champs du formulaire, sauf ce qui se répond « maintenant », `FU_NOW`). Finie = une fiche dans `trades`, reliée à son idée. Deux stockages gardés, rien à convertir.
      `positionFromAnalysis` = rouvrir une idée, quel que soit l'endroit : question « toujours vraie ? » seulement si elle a plus d'une heure, sinon la première chose qui manque (`fuFirst`). Une idée déjà suivie d'une position n'est jamais réécrite : on en crée une autre.
      Ouvrir autre chose garde l'idée en cours toute seule (`fuPark`, avant : perdue) ; une fiche DÉJÀ enregistrée et modifiée à la main demande un 2ᵉ toucher (`fuFree`). Ancien brouillon d'analyse : converti une fois (`fuOldDraft`).
    · LISTE (`52-idees.js`, `idList`, `idLive`) : étapes came / prep / opp / armed / wait / draft. L'Accueil a UNE ligne, `#lane-idee` (avant : `prep`, `armed`, `opp`, `wait` ; `ID_KEY` redirige les anciens noms). Même liste en tête de Préparer (`renderBridge`).
      « Ranger » = `a.end` { k: inv | left, at }, avec « Remettre » ; elle reste dans Journal → Idées (ancien onglet « Analyses »). Plus de 14 jours sans rien = hors de l'Accueil, sauf ce que l'appli surveille encore.
    · SUR LE GRAPHIQUE (`idDraw`, `idTap`, `idChrome`) : étiquette à gauche + pointillé fin, couleur du sens ; stop et objectif seulement une fois touchée ; une seule étiquette par bord pour ce qui est hors de l'écran. Rien pendant un ticket, un tracé, une photo, en grand ; jamais une idée morte. Réglage `CT.cvPlan`.
      Piège rencontré : la carte naît sous le doigt, le même toucher tombait sur « Préparer » → ses boutons sont inertes 400 ms (`ID.at`). Même garde pour le choix de l'attente.
    · « J'ATTENDS » SURVEILLÉ (`53-attentes.js`) : étape Trade → « J'attends » (`tKind`), posé sur une ligne ou un prix : touche, clôture au-dessus, clôture au-dessous (D1 à M5). `a.watch` { k, ut, inst, did, geo, p, at, on0 }, arrivé = `a.hit` { at, p }. Le trait déplacé est suivi ; oblique = jours fermés d'abord (`fmEnsure`).
      Appli ouverte : chaque minute si une connexion est déjà là, sinon toutes les 3 minutes. Fermée : rattrapé à l'ouverture, à la bonne heure, même après plusieurs jours (`wtBars` remonte les bougies). Prévient seulement : ne prépare rien, n'envoie rien. Tant qu'il attend, la fiche ne part pas (« ce que tu attends »).
      PAS POSSIBLE aujourd'hui : prévenir appli fermée (le robot n'a aucun moyen de notifier le téléphone).
    · POINT DU MATIN (`mn*`, même fichier, `#hMorn`) : après 4 h d'absence (`localStorage tp-matin…`), ce que ses lignes M15 et plus et ses idées ont vécu. Traversée, touchée et tenue, prix dessus, proche. Pas affiché journée finie. « Vu » le referme.
    · TES LECTURES (`55-lectures.js`, Évolution → Résultats) : entrée, stop et objectif écrits avant = une lecture, prise ou pas, jugée avec les bougies (M15, puis M1 dès qu'une bougie contient deux niveaux). `x.rd` { r: ok | ko | miss | inv | none | nd, at, k, R, t0 } ; niveaux changés = nouvelle lecture, l'ancienne reste dans `x.rdOld`.
      Comparées au hasard avec ses ratios (1 / (1 + R)) ; « trop tôt » sous 20 ; « mieux que le hasard » seulement à 1,6 écart type. JAMAIS d'argent ni de R manqué. Position sans fiche, fiche faite après coup, suiveur sans objectif : pas comptés.
    · TA LEÇON (`cfLesson`, 35) : sous « Le graphique » dans la Confrontation, une seule, même endroit et même réaction (à défaut même endroit), un trade avec écart d'abord. Rien de pareil = rien.
    · « FAITE DANS LA FOULÉE » (moins de 3 min avant l'entrée) : le compte part du moment où l'IDÉE a été gardée, pas de la fiche finie (son « Oui », 25/12, 3 h 01 ; `thinkTs`, `ideaTs` dans 19). Même instrument seulement, la plus ancienne des idées reliées ;
      sans idée, la fiche elle-même, comme avant. Les situations déjà figées dans une fiche (`t.sits`) ne changent pas.
    · Enlevé : la jauge d'état et « Analyse faite en état tendu » du formulaire Analyse (l'état est toujours gardé dans l'idée, `aState`), la question « opportunité ou attente ? » (déduite), « Remplacer le brouillon ? » (plus rien n'est perdu).
  - ENTRETIEN (`56-entretien.js`, 25/12, à sa demande). Règle : l'appli s'en occupe, elle ne parle que si elle a besoin de lui. Essais : `tests/entretien.py`.
    · CLÉ (`ke*`) : 30 jours. Renouvelée seule après 20 jours (`keTick`, connexion à part, jamais pendant un ordre), bêta comprise. Renouveler ANNULE l'ancienne clé et coupe les sessions ouvertes (confirmé par le forum cTrader) : les autres connexions sont refermées, elles se rouvrent.
      Même clé dans l'autre version de l'appli (même téléphone, sa base est LUE, jamais créée : `keOther`) : rien ne part seul, ligne « Ta clé cTrader », un toucher la renouvelle et la donne aux deux (`keGive`, trois champs seulement). Renouvelée là-bas : reprise ici (`keHeal`).
      Refusée une fois (`CT.keBad`) = jamais redemandée ; réponse perdue = on peut redemander. Sans refresh token : prévenu 7 jours avant. Même clé collée sur le PC : le renouvellement du téléphone la casse là-bas (une clé par appareil).
    · ROBOT (`rb*`, `CT.rb` = { id, v, from, seen, gone, mute }) : heure de départ = `openTimestamp` de l'ordre « TP-robot », que le robot garde et prolonge ; même numéro d'ordre = l'heure la plus ancienne vue. Ligne « Relance ton robot » 26 h avant, lien Google Agenda (`rbCal`), « C'est fait, vérifie ». Compte réel : pas de limite. Rien à changer dans le C#.
    · COPIES (`bk*`, base à part `tradingCopies[Beta]`) : une par jour (7 jours, puis 4 semaines), images écrites une seule fois ; appli vide = jamais copiée ; copie « avant » à chaque restauration. Réglages → Sauvegarde → « Revenir en arrière » (`restoreAsk`, la même que pour un fichier).
      Dossier (`showDirectoryPicker`, Chrome Android 132 et plus) : un fichier NEUF par jour, relu, 7 gardés. Rappel de sauvegarde : 7 jours, ou 30 si un fichier s'écrit seul (`bkDue`). Une sauvegarde de l'autre version est signalée avant de remplacer.
  - BILAN PRÉREMPLI (`57-bilan-faits.js`, 25/12). `bfFacts(t)` = entrée, lot, stop, renforts, sortie, lecture ; `v` = la réponse proposée, éclairée « selon les faits », JAMAIS enregistrée sans son toucher. Dans la carte de l'Accueil et en tête du bilan de la fiche. `bfLes` : trois leçons tirées de cette position, toujours une action.
    La lecture (`close.read`) est remplie avec le bilan (`readBy: 'faits'`) si elle était vide : objectif avant stop = juste, stop puis objectif = juste trop tôt, stop = pas confirmée ; modifiable dans « Aller plus loin ».
  - LES MOTS (`58-paroles.js`, 25/12 : « Pas du banal et basic, du impactant… pour ne pas que ce soit les mêmes qui reviennent »). Essais : `tests/paroles.py` (nombre, doublons, longueur, banalités interdites, rotation, moments).
    · À CHAUD on désamorce, À FROID on encourage. Jamais un encouragement qui pousse à prendre un trade, jamais d'argent ni de nombre de trades, jamais une phrase fausse. Sous la phrase, UNE preuve tirée de ses positions (`fwProofs`), ou rien. Au plus un mot par écran.
    · Force (`FW`) : `storm` (3 pertes propres d'affilée), `back` (lendemain d'une journée dure), `ret`, `empty`, `week`, `up` → carte sous l'anneau (`#hWord`, `fwMoment`), seulement avant la première position du jour et sans situation à risque ; `pass` (tout renoncement, `fwPassed`), `clean` / `held` / `honest` (bilan fait) → en bas quelques secondes (`fwShow`) ;
      `holdL` / `holdW` sur la carte d'une position ouverte (jamais si une règle est cassée dessus) ; `go` / `goBack` au feu vert ; `stop`, `end`, `broke`, `pause`. « Je n'y crois plus » dans « J'ai envie » (`drop`, `settings.drops`) : phrase, faits vrais, et à la 3ᵉ fois en deux semaines, une vraie coupure et en parler à quelqu'un.
    · Désamorçage : 11 par situation (`MSG_PLUS` s'ajoute à la FIN de `MSG_X` : les numéros gardent leurs chiffres), 7 par envie (`NV_PLUS`), et pendant un appui de 2 s hors règles une phrase en haut (`HOT`), sans rien bouger ni retarder.
    · Rotation : `fwPick(k, ref)` = même moment, même phrase ; sinon jamais vue d'abord. `msgPick` : jamais les quatre dernières, puis plus souvent celles après lesquelles il a renoncé. Mémoire dans `localStorage tp-mots…`.
    · Il décide : toucher une carte = « Elle me parle » / « Plus celle-là » ; les siennes dans Évolution → Mental → « Tes phrases » (`settings.words` = { ban, keep, own }).
    · Nouvelle phrase : courte, concrète, vraie dans TOUS les cas où elle peut sortir (heure, jour, gain ou perte), pas de « ce soir » ni « ce matin ».
  - DEUX VERSIONS (OU DEUX APPAREILS) SUR LE MÊME COMPTE (25/12, avant la publication). Essais : `tests/deux.py`.
    · Défaut reproduit : la version qui n'avait rien armé retirait au bout d'une minute ce que l'autre avait laissé au robot (ligne d'arrêt « TP-ligne », suivi « TP-suit », trace « TP-coupe »). Le robot n'avait alors plus de ligne d'arrêt.
    · Règle : `cidMine(cid)` = armé ici ; ce qui vient d'ailleurs et vit encore (`cidLive`) ne se touche pas. Trace inconnue ici = laissée 2 jours à celle qui l'attend. Comme `gfMarks` (`CT.gfMk`).
    · Limites : si les deux ont armé quelque chose, la dernière ouverte donne SA ligne d'arrêt au robot ; « J'arrête pour aujourd'hui » ne voit pas les entrées que l'autre a confiées au robot ; une position prise dans l'une est « sans fiche » dans l'autre.
      Conseil donné : n'en utiliser qu'une pour trader.
  - REPRENDRE DE LA BÊTA (`59-reprise.js`, `bt*`, 25/12, à sa demande : « enregistrer séparément l'analyse graphique des trades »). Essais : `tests/reprise.py` (deux vraies bases côte à côte, version en service générée dans /tmp).
    · Réglages → Sauvegarde et appli, version en service seulement (`#btRow` vide dans la bêta). Trois lignes à cocher : traits, idées et leurs photos, couleurs d'UT. Jamais une position ni une fiche préparée.
    · AJOUTE ce qui manque : même numéro ou même trait au même endroit = celui d'ici reste. Couleurs = seule chose qui remplace, décochée si des couleurs sont réglées ici. Traits et idées en UNE écriture (tout ou rien), copie « Avant ta reprise de la bêta », « Annuler la reprise ».
    · Idée suivie d'un trade là-bas = `end.k: 'beta'`, « déjà tradée » : ni à préparer, ni comptée dans « Tes lectures » (`rcGone`). Repris puis effacé ici = plus reproposé (meta `repris`). Instrument absent du graphique : ajouté aux favoris avec sa valeur du point s'il reste de la place (6), sinon dit.
  - TES TRACÉS D'UN APPAREIL À L'AUTRE (`60-traces.js`, `xt*`, 25/12, 8 h 37, sa demande : « exporter ces traits, canaux, triangles… sur une tablette, connecté ou pas à l'api… continuer le tracé, puis l'importer sur le téléphone. Ça ne concerne pas que la bêta »). Essais : `tests/traces.py` (téléphone branché ↔ tablette sans cTrader).
    · « Envoyer » / « Recevoir » : une ligne « Tes tracés » REPLIÉE, en HAUT de la liste des instruments (`xtPop`, `CV.xtO`), et Réglages → Sauvegarde. Son retour du 25/12, 9 h 48 : « ça gêne le switch des indices, liste trop longue » :
      cette liste sert d'abord à changer d'indice, ne rien y ajouter sous les instruments ; dépliée, ils ne bougent pas d'un pixel ; repliée à chaque ouverture ; couché : deux colonnes ; ticket ouvert : rien que les instruments. Sans cTrader, « Envoyer » remplace « Ordre » (`.cv.xf`). Fichier .txt (Android refuse de partager un .json) : `dr`, `up`, `del`, `sty`, `bars` ; ni trade, ni clé, ni compte.
    · QUI GAGNE : trait par trait, le changement le plus récent (`xtPlan`, `xtMerge`). Heures dans meta `cvDraws` : `up` { id: ms }, `del` { id: [ms, instrument] } (180 jours), posées par `cvDrMark` à chaque `cvDrSave` en comparant à la dernière photo. JAMAIS dans le trait lui-même : les ordres et le robot comparent les traits.
      Toute écriture directe de `cvDraws` doit garder `up` et `del` ({ ...rec, byInst }), puis `CV.drAll = null` et `cvDrLoad()`. La sauvegarde complète les porte (`drawMeta`). Sans heure (traits d'avant le 25/12) = leur date de création ; à égalité, celui d'ici reste.
    · SÉCURITÉ : un trait dont dépend une entrée armée, un stop ou un objectif ne bouge jamais par un fichier (`xtBound`, tous instruments ; cTrader injoignable = dans le doute, ceux des ordres de moins de 30 jours). Contenu du fichier filtré (`xtRead`, `xtTrait`).
    · SANS cTRADER : bougies du fichier (neuf UT, `XT_N`, page après page dans `xtBars` ; environ 5 Mo par instrument, une cinquantaine de demandes, gardées 10 min dans `XT.mem`) gardées dans meta `xtf` (liste) et `xtf-<instrument>`, hors sauvegarde. `xtShow` remplit `CV.bars`, `CV.xf` = leur heure. Horaires et jours fermés viennent avec (`xtSym`, `xtOff`), JAMAIS rangés dans `CT.cvSyms` (numéros d'un autre compte) :
      mêmes prix de ligne sur les deux appareils. Branché à cTrader, ces bougies sont ignorées.
    · DÉFAUT CORRIGÉ : lecture des traits ratée une fois = `CV.drAll` vide, et le trait suivant effaçait tous les autres. Maintenant `null`, rien n'est réécrit, nouvel essai après 3 s ; le suivi d'une ligne attend au lieu de la croire effacée.
    · Pas fait : ouvrir le fichier directement dans l'appli depuis le partage Android (demande un ajout au manifeste) ; synchro automatique.
  - PLUSIEURS POSITIONS ET ORDRES (`61-plusieurs.js`, `ml*`, 25/12, 12 h 12, sa demande : « si j'en ai 5 en cours ? »). Essais : `tests/plusieurs.py`.
    · Une seule chose en cours = la grande carte, inchangée (il l'aime). À partir de deux : une ligne chacune (sens, barre stop / entrée / objectif, R en direct, montant exposé ou « Protégé », « Break even », « Sans stop ») ; un toucher ouvre SA carte à la place, une seule à la fois.
      Même chose sur l'Accueil (`mlHome`, avant : 6 cartes au plus, les autres cachées sans le dire) et dans Ordre → En cours (`mlSheet` : positions, ordres en attente, entrées sur ligne, chacun son nombre et son montant).
    · L'ordre ne dépend JAMAIS du prix (rien ne bouge sous le doigt) : sans stop d'abord, puis par instrument. La ligne touchée reste à la même hauteur (`mlTog`). Un réglage Stop / TP ouvert garde sa carte ouverte.
    · Une alerte ou un lien reste lisible carte repliée (`mlNote`, `mlDuo`) : toute nouvelle alerte mise dans une carte doit y être ajoutée. Pas de « tout clôturer » (pas demandé).
    · SUR LE GRAPHIQUE (25/12, 13 h 08, sa question : « au niveau du graphique, dans ordre, comment est géré le en cours ? »). Avant : entrée, SL et TP de tout le monde, sans dire à qui, empilés sur les bougies.
      Une seule position sur l'instrument = dessin inchangé. Deux et plus (`mlLines`, ordres en attente compris) : une étiquette chacune (sens, lot, R en direct ou « sans stop ») ; la toucher montre SON stop et SON objectif (`ML.s`, `mlTap`, `mlFit`),
      les autres gardent un petit trait au bord droit ; hors de l'écran = une étiquette par bord avec le nombre (`mlEdges`), la toucher les ramène. Le bouton « en cours » devient son R et « sa carte ». Carte ouverte dans la feuille = position montrée, et l'inverse.
      Feuille ouverte sur le graphique : son marché d'abord, « sur d'autres marchés » dessous. Ouvrir une carte d'un autre marché ne change JAMAIS le graphique (sa règle du 24/12) ; « Graph » y va et ferme la feuille. Dessin seulement : aucun ordre touché.
      Pas fait : tirer au doigt le stop d'une position ouverte sur le graphique (pas demandé ; toujours par Stop / TP).
    · AU JOURNAL (25/12, 13 h 56, sa question : « tout cela bien géré entre les programmées / armées et les en cours ? »). Avant : en cours en haut, armées plus bas sous la frise, et un ordre à un prix passé SANS fiche n'apparaissait ni au Journal ni à l'Accueil (seulement dans Ordre → En cours).
      `mlJournal`, tout en haut : trois onglets avec leur nombre, une liste à la fois. MÊMES MOTS PARTOUT : « En cours » = ouverte ; « En attente » = attend un prix ; « Armée » = attend une ligne. Une seule sorte = pas d'onglet. Mode choisi dans les filtres = positions seulement.
      Position touchée = sa fiche ; ordre ou entrée = SA carte dans Ordre → En cours (`mlShow`, aussi depuis l'Accueil : avant, la liste entière). Ordre venu d'une fiche : « Voir ma fiche », et plus de doublon dans « Préparées » (`jHeld`). `#jArmed`, `jArmedRender` et `opHeadHtml` n'existent plus.
      Moins qu'avant sur la ligne : les prix d'entrée et de stop (remplacés par la barre et le R), dans la fiche au toucher.
      Accueil → Tes idées : ces ordres y sont (`idList`, `o.o`). La connexion reste ouverte tant qu'un ordre attend (`opNeed`), et les écrans se mettent à jour quand il change (`lnViewsRefresh`).
    · LE MOT « JEU » EST BANNI (« On ne joue pas ici ») : « 11 € exposés » (`expTxt`), partout, phrases comprises.
    · STOP SUR UNE OBLIQUE QUI L'ÉLOIGNERAIT (`lkFixe`) : achat et ligne qui descend, vente et ligne qui monte → « Stop fixe : ta ligne descend, il ne la suivra pas », au lieu de « suit ». Seul le texte était faux.
    · Corrigé au passage : le prix d'un instrument découvert à une relecture n'était pas demandé (`ordSubNeeded` après `ordReconcile`, et son argument `also` était perdu).
  - EXPOSITION EN % (`62-exposition.js`, `ex*`, 25/12, 15 h 07, sa demande : « un pourcentage de la position vis à vis de mon expo max… si elle devient BE, le pourcentage tombe à 0 »). Essais : `tests/exposition.py`.
    · 100 % = sa ligne d'arrêt du jour (`dayStopLine`), pas son max par trade : lecture de Claude, dite à lui le 25/12, à changer s'il pensait à l'autre. Exposé = lot ENCORE ouvert × distance entrée → stop du moment ; break even ou protégée = 0 %.
      Disponible = ligne d'arrêt − pertes du jour − exposé (`exNow`). Clôturée sans perte = tout revient ; en perte = la perte reste comptée ; un gain n'agrandit jamais la ligne.
    · DEUX BORNES (15 h 51, sa question : « si une position se ferme avant qu'une autre commence, ça fausse ma limite ? » ; 16 h 01, son « Oui ») : « resterait 200 € au pire » (tout finit au stop, ensemble ou l'un après l'autre : même somme),
      « ou 240 € si ta position en cours finit à BE ou mieux » (`exIf`). Un seul chiffre dès qu'elle est à BE ou fermée. Fermée sans résultat reçu = toujours le pire. Moitié déjà fermée en perte = perdue tout de suite (`part`). Une position sans stop : plus de « au pire ».
    · Jauge (`exGauge`) sur l'Accueil et en tête d'Ordre → En cours : perdu, exposé, hachuré = ce qui attend, vide = disponible. « Une seule des deux » : la plus lourde seulement. Sans stop ou valeur du point inconnue = dit, jamais compté zéro en silence. Sans ligne d'arrêt : montants seuls.
      Journée finie (Stop ou arrêtée) : « disponibles » ne s'affiche pas, ce serait une invitation. AFFICHAGE SEULEMENT : aucune règle d'envoi ne lit ce fichier ; ce qui prévient reste `opWarn`.
    · Carte d'un ordre en attente et d'une entrée armée : montant de plus, part, ce qu'il resterait, « Graph » (`exGraph`, clés `o<ordre>` / `l<sid>` : ses trois niveaux à l'écran ; ceux d'une entrée armée sont dessinés par `lnChartDraw`), « Ma fiche ». « Gérer l'ordre » d'une fiche ouvre SA carte.
  - GRAPHIQUE PLUS FIN (25/12, 16 h 43, sa demande : « le code couleur, la grosseur… lisible au maximum. Pour l'instant c'est trop gros »). SES couleurs d'UT n'ont pas été touchées (interdit d'en proposer).
    · Traits affinés d'un tiers environ (`CV_UTW`, `CV_W` : un choix d'épaisseur déjà fait garde son rang, en plus fin), noms d'UT 10 px et jamais sous l'appareil photo, échelle 54 px au lieu de 66 (`CV_AX`), textes 10 px, axes plus discrets,
      bougies un ton plus calmes (`cUp` / `cDown`) que le dernier prix (`up` / `down`), étiquettes et flèche d'entrée plus petites. Les étiquettes `⇕` à tirer gardent 26 px.
    · Décimales selon le zoom (`cvDec`) ; niveau d'ordre exact sans zéros inutiles (`cvFit`). Le prix exact reste dans le ticket et la carte. Prix de la grille masqué sous une étiquette (`gl`).
    · Boutons du bas 44 px au lieu de 50, « Second regard » et appareil photo réduits mais touchables plus large (`::after`).
  - NOTES ÉCRITES (`63-notes.js`, `nt*`, même message : « marquer une annotation en texte pour que j'explique et que je le vois sur le graphe »). Essais : `tests/notes.py`.
    · Sixième outil du crayon. `type: 'txt'` dans `cvDraws` : `a` = l'endroit (aimanté), `s` = le texte (240 signes), `ox` / `oy` = place du texte en pixels par rapport à l'endroit, choisie une fois (`ntPlace` : le moins de bougies et de traits cachés), puis à lui.
    · Sur SON UT : texte entier (4 lignes, tout une fois touchée) ; UT plus petites : une bulle, un toucher la lit ; plus grandes : rien (sa règle des traits). Toutes les UT, pas seulement W1 à H1.
    · Toucher encore = réécrire ; glisser le texte ou le rond ; quitter le graphique garde ce qui est écrit ; texte vidé = note effacée avec « Remettre ».
    · PAS une ligne (`cvEdges` = []) : ni passage, ni ordre, ni robot, ni élément. `ntFree(d)` = flèche ou note, à exclure partout où l'on veut des lignes. Texte jamais mis en HTML ; un fichier reçu est filtré (`ntClean`).
    · Clavier : `mousedown` empêché sur le graphique, sinon la fin du même toucher le refermait ; case posée au-dessus du clavier par `visualViewport`. Pas essayé avec un vrai clavier Android.
  - LA RÉSERVE (`64-reserve.js`, `rs*`, 25/12, 17 h 38 et 17 h 50, sa demande : « des positions qui s'arment seules si les précédentes sont clôturées au BE ou avec profit… si de l'exposition est dispo, sinon tout est en pause »). Essais : `tests/reserve.py` (6 min).
    · Plus assez de place (ligne d'arrêt − pertes du jour − exposé − ce qui attend déjà) → le ticket propose « Mettre en réserve » : rien n'est posé chez cTrader. La place revient (BE, stop en gain, clôture, même après une petite perte : son choix) → elle s'arme SEULE, une à la fois, et c'est dit.
      Une autre position prend la place → la dernière armée retourne en réserve, retrait relu chez cTrader. Seulement ce que CETTE appli a armé quand ça tenait (`rsFits`, `rsTrack`) : jamais une entrée forcée (« Poser quand même », 2 s, gardé), ni un ordre posé ailleurs.
    · `CT.orRes` (dans `CT_PER`) : st `res` / `go` / `armed` / `in`. Ligne = armée en une seule écriture avec `orLines` ; ordre = noté avant de partir, retrouvé par son commentaire (`rsSettle`). `bk` = retrait en cours, elle revient même si l'appli se ferme au milieu.
    · Ne s'arme JAMAIS si : place inconnue (sans stop, valeur du point, position pas encore comptée `rsBlind`), journée finie ou arrêtée, pause après perte ou état chaud, gage, nombre de positions du jour atteint, prix déjà passé ou ligne cassée (`rsPast`, « La revoir » rouvre le ticket), mise la veille (« Toujours valable » d'abord, décision de Claude, dite).
      ATTENTION : 3 positions à son risque plein = toute la ligne d'arrêt ET son maximum du jour. La réserve sert donc surtout avec des positions plus petites, ou s'il augmente son nombre de positions (à lui de décider ; ses règles ne sont pas contournées).
    · Sans robot v6 : appli OUVERTE seulement ; au robot v5, rien n'est confié tant qu'elle n'est pas armée. Au marché : pas de réserve.
    · Plusieurs : dans l'ordre choisi (« En premier »), la première qui tient ; une entrée armée garde sa place. Dépassement toléré avant de reculer : 2 % de la ligne d'arrêt. Interrupteur : Réglages → cTrader (`CT.resOn`).
    · MOTS, partout (il a demandé deux fois la différence entre « en attente » et « armé ») : « Attend un prix », « Attend ta ligne », « En réserve ». Ne plus écrire « En attente » ni « Armée » comme état.
  - ROBOT V6 : LA RÉSERVE APPLI FERMÉE (25/12, 19 h 37, son accord : « Construit cela mais sans le point 2 "même idée". Je n'en veux pas »). Essais : `tests/robot6.py` (5 min). Le C# n'est PAS compilé ici.
    · Sa position (19 h 31) : « si elles sont en place, c'est qu'elles ont été réfléchies » → le robot arme aussi après une perte, s'il reste de la place. Ses limites restent : ligne d'arrêt, positions du jour, série, pause.
      « Même idée » (deux entrées même sens, la 2ᵉ s'efface si la 1ʳᵉ perd) : REFUSÉ par lui, ne pas reproposer.
    · Une entrée en réserve = UN ordre `TP-app <cid> … R<risque €>` garé à 30 % (achat limite, vente stop, ligne d'achat) ou 190 % du prix, volume minimum. Le robot DÉPLACE ce même ordre : armée = à son prix (`P=<l|s>,entrée,stop,objectif,lot,mise en réserve min b36`)
      ou à 50 / 150 % pour une ligne (`Lines` prend alors la suite) ; ramenée = 30 / 190 %. Jamais un deuxième ordre. L'état se lit donc dans le prix (`Held`, `rsHeld` : < 0,4 ou > 1,7).
    · Autorisation du jour : `TP-place <ligne d'arrêt>,<positions max>,<pause min>,<série max>/<minuit b36>/<pause jusqu'à b36>/<cid>.<cid>…` (dans SON ordre ; `rsMarkTxt`, `CT.rsMk`). Absente ou d'un autre jour = rien ne bouge. Retirée si journée arrêtée, réserve éteinte,
      ou position ouverte hors de cTrader ; une entrée de la veille ou au prix déjà passé n'y est plus.
    · Le robot compte la place lui-même (`Reserve`, `Totals`, `WaitCosts`, valeur du point = `PipValue / PipSize`) et la compare au risque écrit par l'appli : plus du double d'écart = il n'arme pas. 3 s de calme après une ouverture ou une clôture.
    · Appli : `rsGive` (envoi noté avant, `pk`), `rsRob` (regarde, ne touche à rien tant que le robot v6 tourne), `rsPull` (retrait relu). Robot arrêté ou plus ancien : l'appli la reprend. Refus de cTrader : l'appli s'en occupe 10 min. Entrée sur ligne : `orLines[sid].state = 'held'` (ni active ni terminée).
    · UNE SEULE DES DEUX AVEC UNE ENTRÉE EN RÉSERVE : `duoOpp` propose aussi « r:<id> » ; liens tenus par `rsLinks`, « délier » sur sa carte (`rsUnlink`). Marche aussi sans robot.
    · Pas vérifié en vrai : que cTrader accepte un ordre à 190 % du prix, et `PipValue` sur GER40.
    · Ne pas ouvrir l'appli originale (v10 et avant) à côté de la bêta avec une réserve : elle ne connaît pas ces ordres et les montrerait comme des ordres qui attendent.
  - DES BLOCS QU'ON DISTINGUE (25/12, 21 h 26, sa capture du Journal : « les séparations ne sont pas assez claires, tout s'enchaîne »). Visuel seulement. Essais : `tests/visuel.py`.
    · Journal, Positions et Idées : un titre de groupe avec son filet et 32 px au-dessus, UNE position = UNE carte plus claire, 9 px entre deux, « Plan respecté ? » dans un bandeau plus sombre de SA carte. Ce qui est en cours est sur fond bleu (maintenant), le reste gris-bleu (passé).
      À garder pour toute liste : jamais deux lignes seulement séparées par un trait d'un pixel à peine visible.
  - COMPORTEMENT MAINTENANT (même message : « on remet le visuel et l'agencement au goût du jour ? » ; `14-suivi-direct.js`, `livePsyHtml`, `mo-*`, icônes `MO_I`). Le même bloc sur l'Accueil et dans la fiche (Gestion).
    · Trois questions, 18 cases alignées, icônes au trait au lieu des dessins de clavier ; éteinte = calme, allumée = pleine (vert, orange, rouge). La réponse s'écrit SOUS la rangée touchée (`data-mo`), une seule à la fois ; rien ne bouge sous le doigt (vérifié).
      « ✓ Ajouté au relevé » n'existe plus : la case pleine et « Relevé en cours » le disent. Données et historique inchangés (les libellés d'origine restent dans `SELFG`, `URGES`, `LV_STATES`, `moTxt` enlève le dessin à l'affichage).
  - LE MÊME HABILLAGE PARTOUT (25/12, 21 h 57, sa demande : « s'il y a d'autres endroits où l'on peut faire cette refonte visuelle, le faire »). Visuel seulement. Essais : `tests/visuel.py` (19 écrans, deux tailles).
    · ICÔNES (`65-icones.js`, `TX_M` = emoji → dessin et couleur, `TX_P` = dessins) : le code et les données gardent leurs emojis, un observateur les remplace À L'AFFICHAGE, avant que l'écran se peigne. L'emoji reste dans `<desc>` : `textContent` rend le même texte, `inner_text` non.
      Nouvel emoji dans un écran = l'ajouter à `TX_M`, sinon l'essai le signale. Exclus : champs qu'il tape, feuille d'ordre, graphique, éditeur de captures (`TX_OUT`). Un emoji écrit par lui dans une note est aussi dessiné au trait quand elle s'affiche ; sa note n'est pas modifiée.
      Une boîte en colonne (flex column, grid) sépare l'icône de son mot : mettre les deux dans un `<span>`. Ne jamais comparer `innerHTML` à ce qu'on vient d'écrire (il a changé) : garder `el._h`.
    · Cartes nettement plus claires que le fond (`--hs`), un filet et 32 px à chaque titre de groupe (Accueil, Évolution, Préparer, Réglages), une idée = une carte. Fiche du Journal : plus de cadre dans un cadre ni de barre à gauche.
    · Carte « En cours » : Stop, Entrée, Objectif, Lot en quatre cases, dans l'ordre de la barre ; mêmes boutons, mêmes gestes, mêmes sécurités.
    · Corrigé au passage : à 320 px, la fiche en gestion dépassait de 14 px.
    · Pas touchés : graphique et ticket (déjà au trait).
  - NIVEAUX DE LA FICHE (25/12, 23 h 32, sa capture : « ça ne s'inscrit pas »). Affichage seulement, aucune donnée perdue ni changée. Essais : `tests/visuel.py`.
    · DÉFAUT : dans « Prévu → réel », les chiffres étaient dans des cases de classe `cv`, le nom du graphique plein écran (`.cv{display:none}`) : cachés sur TOUTES les fiches depuis l'arrivée du graphique. Maintenant `cvl`. Corrigé en service depuis la v13.
      Piège à retenir : une classe courte (`cv`, `en`, `pl`, `lb`, `sl`…) est déjà prise ailleurs ; vérifier dans `app.css` avant d'en créer une. Aucun autre texte caché de cette façon (tous les écrans passés en revue).
    · Prise sans fiche (`source: 'retro'`) : plus jamais « conformes au plan » (`levelsHtml`) ; niveaux de l'entrée, puis de la fin s'ils ont bougé ; « pas vu » si le stop de départ n'a pas été lu. Perte au stop et gain visé calculés quand ils ne sont pas écrits.
    · R réalisé en blanc ; jusqu'à −1,1 R au stop = « prix un peu glissé », et plus « perte au-delà du stop initial ».
  - LE BON CÔTÉ (25/12, 23 h 56, son retour : « en vente, je clique sur une oblique plus bas… ça la sélectionne sans problème »). Essais : `tests/cote.py` (vrais touchers, 55 cas).
    · DÉFAUT : un prix touché était vérifié, une LIGNE touchée ne l'était que si l'entrée était elle-même sur une ligne. Au marché ou à un prix, rien. L'ordre restait bloqué à l'envoi (« Stop du mauvais côté »), donc jamais parti.
    · Une seule règle maintenant, `lvBad(T, k, prix)` (`25-lignes.js`) : prix, horizontale, oblique, bord de canal ou de triangle, ligne tracée exprès, étiquette tirée (lâchée du mauvais côté = elle revient où elle était). Fiche : le stop dit le sens, l'objectif doit être en face.
      Tout nouveau geste qui pose un stop ou un objectif doit passer par elle. La respiration ne compte pas : c'est la ligne elle-même qui doit être du bon côté.
    · Seules les lignes utilisables s'éclairent pendant l'attente, et la consigne dit « plus haut » ou « plus bas ».
    · L'UT CHANGEAIT TOUTE SEULE, trouvé par cet essai : toucher une ligne en bas du graphique agrandit le ticket, la barre des UT remontait sous le doigt et prenait le clic. `ordTapGuard` protège aussi `.cv-top` et `.cv-dock` (450 ms).
    · Les deux sont corrigés en service depuis la v14.
  - PRÉPARER SOUS LE POUCE (26/12, 0 h 55, ses remarques). Essais : `tests/photo.py`, `preparer.py`, `onglets.py`.
    · BARRE DU BAS : Accueil · Graphique · PRÉPARER · Journal · Évolution. Préparer au centre, plus large et surélevé (« trop loin du pouce, défaut majeur, c'est l'étape la plus importante »), à plat dès qu'une autre barre est au-dessus. `SCREENS` (glissé) suit le même ordre.
    · LE MODE N'EST PLUS DEMANDÉ AU DÉBUT (« je n'en sais rien encore ») : étape Trade, sous l'objectif. Ce que l'objectif exclut est pâli, rien n'est choisi à sa place ; une fois choisi, les UT de ce mode pas encore lues sont dites, avec « Les lire ».
      Les six UT sont toujours affichées (plus de `utMore` ni de filtre) ; étape Marché pleine = instrument + 4 tendances. Règles de blocage inchangées.
    · PHOTO EN UN TOUCHER : `.ut-cam` sur chaque ligne d'UT, à côté du « + » (`phOne`, `phRow`) : photo prise sans ouvrir le graphique, puis sa miniature (toucher = grand, annoter). Plusieurs touchées = à la file.
      Derrière le « + » : Cadrer moi-même, Importer une image, Écrire une note, Repères, en toutes lettres. Deux dessins distincts : `CV_I.snap` (appareil plein de bougies), `CV_I.imp` (image et flèche). « Photo de mes UT » est passée SOUS les lignes (au-dessus, elle les poussait sous le doigt).
    · « MON SCÉNARIO » n'ouvrait que la bibliothèque : reproduit SANS instrument choisi (le bouton retombait en silence sur la galerie). Maintenant « Dessiner mon scénario » ouvre toujours le graphique, même sans instrument (l'idée prend celui de la photo, `m.free`) ;
      il choisit l'UT, « Dessiner dessus » prend la photo et ouvre l'éditeur aussitôt (`phDraw`, après le « retour » du graphique : `phThen`). Importer = à côté, nommé, éditeur aussi. `#tFiles` n'existe plus.
    · Corrigé au passage : « + » puis « Note » ne faisait que replier ; on ne pouvait pas écrire sans photo.
  - RELIRE UNE IDÉE (`66-lire-idee.js`, `av-*`, `utv-*`, même message : « lecture par unité de temps, catastrophique »). Essais : `tests/relire.py`.
    · `showA` : titre et distance à l'entrée → Ma lecture → Mon scénario (le principal en grand, puis alternative et annulation, prix à droite, photo) → Mes unités de temps → Mes niveaux ou Ce que j'attends → positions nées de l'idée → Gérer. Texte 16 px au moins, aucun cadre dans un cadre, plus d'onglets.
    · UNE UT À LA FOIS (`utReadBlocks`) : rangée à toucher ou image à glisser, texte d'abord, photo en grand. Même bloc dans la fiche d'une position. « Pourquoi elle mérite ton capital » est affiché (avant : nulle part).
    · Barre sous le pouce : Graphique + « Préparer la position » / « Reprendre cette idée ». Ranger et Supprimer en bas, chacun dit ce qu'il fait ; supprimer demande avant.
  - UNE PHOTO EN GRAND (`openLightbox`, `01-base.js`, `lb-*`, 26/12, 7 h 34, sa demande : « les boutons graphique et annoter accessibles avec le pouce, au même niveau »). Essais : `tests/visionneuse.py` (cinq tailles).
    · Une seule visionneuse pour TOUTES les photos (Préparer, idée, fiche, photos automatiques). En bas : ‹ nom › puis Fermer, Graphique, Annoter. Annoter ne change jamais de place ; image importée = pas de Graphique, Fermer prend deux cases. Couché : une seule rangée.
    · DEUX DOIGTS OU DEUX TOUCHERS = ZOOM DE LA PHOTO SEULE (26/12, vu sur sa capture de 8 h 41 : boutons décalés de 4 px) : avant, pincer agrandissait toute la page. Agrandie, un doigt la déplace ; sinon il passe à la voisine.
    · « Ne cote plus : dernière bougie à 6 h 55 » écrit sur la photo (`phOld`, 43) quand la dernière bougie est finie depuis plus de 10 min et une bougie (W1 et D1 : jamais ; photo d'un moment passé : jamais).
    · Avant : Graphique et Annoter en haut, coupés par la barre du téléphone (marge du haut oubliée), flèches posées sur les prix, et un doigt à côté d'un bouton fermait la photo.
  - Nouveau module : un numéro avant `99-demarrage.js`.
  - `beta/sw.js` : tout est demandé au réseau d'abord (une mise à jour arrive en entier), cache hors ligne.
- `tests/` : essais automatiques (voir « Vérifier un changement »). Jamais chargés par l'appli, jamais copiés par la publication.
- `IS_BETA` (dans `01-base.js`) : vrai sous `/beta/`. La bêta a sa propre base (`tradingPilotageBeta`),
  son propre canal de réglages. Elle renouvelle sa clé cTrader elle-même depuis le 25/12 (voir ENTRETIEN).
- `sw.js` (racine, généré) : ignore `/beta/` et ne supprime que ses propres caches (`trading-v*`).

## Règles de l'utilisateur

- Ergonomie avant tout : écrans visuels, évidents sans interprétation, retour visuel à chaque toucher.
- Il ne travaille que le prix (aucun indicateur type RSI).
- UT des fiches et analyses : W1, D1, H3, H1, M15, M5 (les anciennes données H4 sont migrées en H3). Le graphique a en plus 4H, M10 et M2 (24/12, sa demande).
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

## Où on en est (25/12/2026)

**En service** : publié le 26/12 vers 9 h 34 (`trading-v17`) : annoter sans quitter la photo, zoom de la photo seule, « Ne cote plus » sur les photos. Mise à jour simulée avant (66/66) ; pas encore vu sur son téléphone.
**Avant** : publié le 26/12 vers 8 h 10 (`trading-v16`) : boutons sous le pouce pour une photo en grand et pour dessiner dessus. Mise à jour simulée avant (66/66) ; pas encore vu sur son téléphone.
**Avant** : publié le 26/12 vers 7 h 40 (`trading-v15`) : le nom Cran et son logo, rien d'autre. Mise à jour simulée avant ; pas encore vu sur son téléphone.
**Avant** : publié le 26/12 au matin (`trading-v14`) : voir en tête. Mise à jour simulée avant ; pas encore vu sur son téléphone.
**Avant** : publié le 26/12 vers 0 h 10 (`trading-v13`, son « Ok. » de 23 h 56) : les chiffres « Prévu → réel » de la fiche. Mise à jour simulée avant (66/66) ; pas encore vu sur son téléphone.
**Avant** : publié le 25/12 vers 23 h 30 (`trading-v12`, sa demande de 21 h 57 : « Puis ensuite, publi sur l'app originale ») : Journal en blocs, « Comportement maintenant » et le même habillage sur tous les écrans. Mise à jour simulée avant (66/66) ; pas encore vu sur son téléphone.
**Avant** : publié le 25/12 vers 21 h 20 (`trading-v11`, son « Oui » de 21 h 08) : graphique plus fin, notes écrites, la réserve (appli ouverte ; appli fermée avec le robot v6, installé le même soir) et les mots « Attend un prix », « Attend ta ligne », « En réserve ». Mise à jour simulée avant (66/66) ; pas encore vu sur son téléphone.
**Avant** : publié le 25/12 vers 16 h 45 (`trading-v10`, son « Oui ajoute puis met dans l'original » de 16 h 01) : exposition en % de la ligne d'arrêt, disponible, au pire / si BE ou mieux, « Graph » sur un ordre en attente ou une entrée armée. Mise à jour simulée avant (66/66) ; pas encore vu sur son téléphone.
**Avant** : publié le 25/12 vers 14 h 50 (`trading-v9`, son « Oui » de 14 h 41) : Journal en trois onglets (en cours, en attente, armées), ordres sans fiche visibles à l'Accueil et au Journal. Mise à jour simulée avant (66/66) ; pas encore vu sur son téléphone.
**Publication d'avant** : le 25/12 vers 13 h 45 (`trading-v8`, son « Oui » de 13 h 41) : plusieurs positions et ordres (Accueil, En cours, graphique), « exposé », « Stop fixe ». Mise à jour simulée avant (66/66) ; pas encore vu sur son téléphone.
**Sa clé** : la vraie appli a la même clé cTrader que la bêta depuis le 25/12 ; il ne passe plus d'ordre depuis la bêta. Un ordre BTC démo est parti de la vraie appli.
**Avant** : le 25/12 à 11 h 41 (`trading-v7`, son « Oui ») : H1 à 40 000 bougies, H3 à 13 000, pour remonter à novembre 2020 comme le 4H (25/12, 11 h 30 : « je préfère que ce soit inutile dans ce sens que ça me manque dans l'autre »). 4H confirmé par lui avec les vraies données FTMO.
**Avant** : publié le 25/12 à 11 h 11 (`trading-v6`, son « Oui ») : historique plus long dans le fichier de tracés (25/12, 10 h 55, sa question : « pourquoi aussi peu d'historique ? » ; 4H s'arrêtait au 14/07/2026 sur le PC, contre 11/2020 sur le téléphone). Fichier ouvert par lui sur un PC Windows : ça marche.
  Cibles : W1 et D1 tout ou presque, 4H 10 500 (6 ans), H1 40 000 et H3 13 000 (6 ans), M15 6 000, M10 4 500, M5 6 000, M2 3 000. Limité par ce que donne le broker.
**En service (racine, `trading-v17`, depuis le 26/12)** = tout ce qui est dans la bêta : entrée sur ligne, robot, nouveaux écrans, une seule fiche, entretien, mots, tracés à envoyer et recevoir… À la v17, racine et `beta/` sont identiques (au manifeste et au « β » près).
Le robot (`robot/`) ne dépend pas de la publication : v5 installée le 25/12. La v6 : installée et en marche dans le cloud depuis le 25/12 au soir, confirmé par lui à 21 h 17 (voir en tête).

**À essayer par lui** (en démo pour les ordres)
1. Un petit ordre en démo avec le nouveau ticket (au marché, puis à un prix), clôture ½ et tout.
2. L'éditeur de captures au doigt (refait le 26/12) : couleur en glissant depuis le trait, flèche touchée puis recolorée, mots avec le vrai clavier, zoom à deux doigts, geste « retour ».
3. Essai B du robot : petit ordre au marché, sortie « BE puis suiveur », appli FERMÉE → BE à +1 R puis suiveur à +2 R dans cTrader.
4. Stop / TP sur une oblique avec un petit ordre (suivi appli ouverte) ; oblique avec le robot (horaires DAX FTMO).
5. Alignement des bougies H3 avec cTrader ; aimant des traits au doigt.
6. Séparer la fiche mal reliée du 23/12 (Accueil → « Fiche à vérifier », ou lien en bas de la fiche), puis lire le film d'une position fermée. Lecture de la vraie sortie : confirmée par lui sur son téléphone le 23/12 à 14 h 46 (« Ça a marché »), avec la fiche qui demande elle-même.
7. Sans fiche : les trois touches puis « Laisser passer » ; « J'ai envie » pour de vrai ; une clôture à la main ; un bilan depuis l'Accueil.
8. Une position fermée en deux fois ou renforcée : le film montre-t-il les bons gestes, aux bonnes heures ? Couper le réseau sur le graphique : « Prix figé ».
9. Suiveur à la main, en démo : « une fois en gain » puis « dès maintenant » ; le stop avance-t-il à la distance affichée ?
10. Second regard : son biseau en D1 est bon (confirmé le 24/12) ; après quelques jours, est-ce que ça l'aide ? Sinon on l'efface. Lire « Tiennent-ils mieux que le hasard ? » sur ses vraies bougies.
11. Graphique seul en grand : le quart de seconde d'attente le gêne-t-il ?
12. Couleurs des UT réglées à la main : manque-t-il un réglage ? Ses choix faits, lui proposer d'en faire le départ. Son canal W1 reste-t-il bien en place en D1 ?
13. Photos : « Photo » dans une UT, « Photo de mes UT », l'appareil photo du graphique, puis « Graphique » depuis une image. Se rangent-elles là où il les attend ?
14. Photo automatique : ouvrir puis fermer une petite position en démo ; les deux photos sont-elles dans la fiche, avec la bonne UT ?
16. Mon état et Réglages : quelque chose lui manque-t-il ? Ses couleurs d'UT sont-elles encore là (effacées s'il avait enregistré ses réglages avant le 24/12 à 13 h) ?
15. UT en bas : touches à côté ? Le glissé d'une UT à l'autre lui sert-il, ou change-t-il d'UT sans le vouloir ?
18. Menu rond : le trouve-t-il gênant près d'un trait qu'il voulait juste regarder ? Neuf UT : M10 / M2 utiles ? Le crayon lui coûte-t-il un toucher de trop ?
19. Deux entrées sur ligne armées ensemble en démo, avec le robot, appli fermée.
21. Entrées désarmées : la phrase sur ce que le prix a fait l'aide-t-elle à décider ? Assez visible le matin ?
20. Respiration : la bonne valeur par défaut sur son DAX ? Le repère des mèches lui parle-t-il ? Tirer l'étiquette du stop derrière la ligne : naturel, ou veut-il qu'elle se détache ?
22. UNE SEULE FICHE : est-ce qu'il la trouve naturelle ? L'ancien écran Analyse lui manque-t-il ? « Garder » au bon endroit ?
23. Idées sur le graphique : utiles, ou de trop ? « J'attends » posé sur une ligne : l'heure annoncée est-elle la bonne ?
24. Le point du matin, demain matin ; et « Tes lectures » dans quelques semaines (20 au moins).
25. Réglages → Sauvegarde → « Choisir » : Android accepte-t-il le dossier ? Le lendemain, un fichier de plus dedans ?
26. Les phrases : lesquelles tombent juste, lesquelles sonnent faux ou l'agacent ? En a-t-il écrit ? Trop, pas assez ?
27. Bilan prérempli : les faits sont-ils les bons sur ses vraies positions ?
28. Reprendre de la bêta : rien en double sur le graphique ?
29. Tracés vers la tablette : comment il passe le fichier (Quick Share, Drive…), la tablette l'ouvre-t-elle, le retour est-il juste ? Tablette Android ou iPad ?
30. Plusieurs positions : la ligne en dit-elle assez sans l'ouvrir ? Retrouve-t-il vite la bonne quand deux sont sur le même instrument ?
33. L'appareil photo de chaque ligne : assez rapide avec le vrai cTrader ? Le cadrage automatique suffit-il ? Préparer au milieu : tombe-t-il sous son pouce ? Le mode à sa place ? Relire une vraie idée.
32. ROBOT V6, essai G : une entrée en réserve, appli FERMÉE, position à break even depuis cTrader → s'arme-t-elle, une seule fois ?
31. Réserve, en démo : une petite position, une entrée trop grosse en réserve, la position à break even → s'arme-t-elle ? Le nombre de positions du jour la bloque-t-il trop souvent ?
17. Ticket sur une ligne : trouve-t-il le lot, la sortie, l'entrée à un prix sans chercher ? Palette : la case est-elle assez grande pour son doigt ?

**À faire sur son PC (accès temporaire)** : rien (v6 en marche, export `.algo` fait). Instance cloud AUDCAD h1 (vue avant la v4). Essai A (horizontale) réussi.
**Essais C à F (téléphone, démo), à faire** : en tête de ce fichier. Puis lui demander le montant de son filet (ligne d'arrêt 750 €, limite FTMO 5 000 €).

**À chaque publication (seulement avec son accord)**
- Simuler la mise à jour sur place (`tests/miseajour.py`), puis `python3 outils/publier-beta.py`, deux commits : la bêta, puis « Publication ».
- Les fiches de la bêta et celles de la vraie appli sont dans deux bases séparées : publier ne transporte PAS les fiches faites dans la bêta,
  et restaurer une sauvegarde JSON REMPLACE tout (jamais celle de la bêta dans la vraie appli : elle effacerait ses vraies fiches). Lui en parler avant.

**Décisions qui lui appartiennent (ne rien changer sans lui)**
- Règles de blocage : contre-tendance, seuil Faible / Moyenne / Forte, heure inhabituelle.
- Entrées fractionnées envoyées par l'appli et rattachées à la même fiche.
- Comptage des éléments : une même ligne peut compter deux fois (niveau + cassure, S/R + 3ᵉ passage) dans l'avantage. Question posée le 23/12.
- Couleurs du sens dans le ticket (cyan / violet au lieu de vert / rouge) : montrées, pas de retour négatif ; à remettre s'il le demande.

**Feuille de route comportement : les 7 points sont faits (23/12), dans la bêta.** À regarder avec lui après deux ou trois semaines d'usage :
quelles phrases le font renoncer, si un signe d'agitation se détache (20 positions relevées au moins), si les trois touches l'agacent ou l'aident.
Principes : pas de culpabilisation après une faute, choc seulement avant d'entrer ; jamais de blocage de la réalité ; l'appli n'est pas un soin.

**Regard sur l'ensemble (24/12, 23 h)** : cinq points proposés, tous acceptés et faits dans la nuit (« UNE IDÉE = UN SEUL FIL »).

**Idées proposées, pas commencées** : zone (rectangle) sur le graphique ; rejouer les trades « pas pris » avec les bougies ; 
revoir l'agencement (pas seulement l'habillage) de la fiche en écriture.

**Compte de test** : FTMO Demo 7634451 (GER40.cash = DAX, 1 € / point / lot). Jeton « Trading » OK sur le téléphone (bêta).
Il va aussi connecter son PC (navigateur, bêta) avec un 2ᵉ jeton ; les données ne sont pas partagées entre appareils.
