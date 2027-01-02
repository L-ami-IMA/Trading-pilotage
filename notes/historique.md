# Historique (jusqu'au 26/12/2026, 9 h 34)

> Archive. Rien ici ne dit l'état d'aujourd'hui (voir `etat.md`) ni comment faire (voir `CLAUDE.md`).
> À lire seulement pour savoir quand et pourquoi une chose a été décidée. Une publication = une ligne ajoutée en tête de la liste ci-dessous.

## Publications

- 02/01/2027, vers 12 h 52, `trading-v40` (son « Oui » de 12 h 16) : sécurité (`donnees.md`, « SÉCURITÉ ») : fichiers reçus contrôlés, page limitée à ses propres fichiers et à cTrader, « Oublier » qui coupe les connexions, clé de la bêta effaçable, numéros de compte retirés ; aussi « ouvre à 12 h » dans la ligne des horaires. Faite depuis `55d008b`, vert. Robot inchangé. Mise à jour simulée avant : 66/66.
- 02/01/2027, vers 11 h 15, `trading-v39` (son « Oui » de 11 h 13) : couleurs des horaires (vert ouvert, rouge fermé, orange maintenance) ; curseurs du scalp jusqu'au double, l'ancien maximum devenant un trait (`ordres.md`, « Le mode scalp »). Faite depuis `b3f1e61`, vert. Mise à jour simulée avant : 66/66.
- 02/01/2027, vers 9 h 39, `trading-v38` (son « Oui » de 9 h 37) : horaires du DAX, du DJ et du BTC sur l'Accueil, fermetures annoncées par cTrader (`ecrans.md`, « HORAIRES DES MARCHÉS »). Faite depuis `3490bf2`, vert. Mise à jour simulée avant : 66/66.
- 01/01/2027, vers 22 h 40, `trading-v37` (son « Oui » de 22 h 27) : partie appli du robot v11 (ligne d'arrêt qui monte, réserve les jours protégés, suiveur « une fois en gain », sortie ajoutée après l'entrée, doublons) ; « Suiveur 1 R » ajouté après l'entrée, qui ne démarrait jamais, corrigé. Avec un robot v10, rien de nouveau ne lui est confié. Faite depuis `7a71a66`, vert. Robot v11 à installer par lui. Mise à jour simulée avant : 66/66.
- 01/01/2027, vers 21 h 25, `trading-v36` (son « Oui » de 21 h 14) : « Tes rebonds », « Coupé trop tôt » seulement si le suiveur a fait mieux ; lignes « Mieux que ton suiveur » et « Pareil que ton suiveur ». Faite depuis `4592c4b`, vert. Robot inchangé (v10). Mise à jour simulée avant : 66/66.
- 01/01/2027, vers 20 h 35, `trading-v35` (son « Oui » de 20 h 23) : audit des ordres (une entrée sur ligne confiée deux fois au robot = deux positions possibles, retrait refusé dit « fait », relecture manquée, ticket qui prévient pendant une pause), filet contre les doublons (`90-doublon.js`), textes du film quand le suiveur court encore. Faite depuis `9369d57`, vert ; « Tes rebonds » (`ffccbad`) est resté dans la bêta. Robot inchangé (v10). Mise à jour simulée avant : 66/66.
- 01/01/2027, vers 15 h 30, `trading-v34` (son « Oui » de 15 h 09) : gains protégés (la ligne d'arrêt suit ses gains : jour, semaine, mois, année), compte protégé près de la limite FTMO, premier scalp préparé du jour compté pour le droit, ticket qui propose le lot qui tient, relevé d'incohérences du matin. Robot inchangé ; la consigne « TP-ligne » peut porter un montant négatif, joué au miroir. Mise à jour simulée avant : 66/66.
- 31/12, vers minuit, `trading-v33` (son « Oui » de 23 h 52) : après une sortie à la main, le film fait continuer le suiveur pendant 24 h ; un seul calcul pour le film et la carte « Écart au plan » ; objectif plus inventé, « Entre X et X » enlevé. Ni robot, ni envoi d'ordre changés. Mise à jour simulée avant : 66/66.
- 31/12, vers 22 h, `trading-v32` (son « Oui » de 21 h 43) : la carte et l'Accueil disent qui fait la suite d'une sortie « BE puis suiveur », scalp aux curseurs qui gardent leur place, film en direct sous la barre d'une position ouverte, pourcentages expliqués, silhouettes des UT dans Préparer. Robot inchangé ; envoi des ordres inchangé, un scalp part avec les distances de ses nouveaux curseurs. Mise à jour simulée avant : 66/66.
- 31/12, vers 14 h 45, `trading-v31` (son « Oui » de 14 h 32) : « Comportement maintenant » se referme seul une fois fini, choix sous une phrase de l'Accueil qui ne se referment plus, scalp fermé par l'heure écrit « À l'heure prévue » (anciennes fiches reclassées à la synchro). Ni robot, ni envoi d'ordre changés. Mise à jour simulée avant : 66/66.
- 31/12, vers 11 h 25, `trading-v30` (son « Oui » de 11 h 19) : Accueil 10 fois plus rapide une position ouverte, « Comportement maintenant » allumé sous le doigt et touchers rapprochés tous gardés, tablette couchée réorganisée. Ni robot, ni envoi d'ordre changés. Mise à jour simulée avant : 66/66.
- 30/12, 19 h 25, `trading-v29` (son « Vas y, envoie tout sur l'App principale » de 19 h 14) : graphique sans à-coups (40 à 50 ms → 10 à 13), ouverture plus rapide, page qui ne reste plus agrandie, plus de trou caché après une longue absence, film d'une position.
- 30/12, 16 h 40, `trading-v28` (son « Maintenant, passe tout sur l'App principale » de 16 h 30) : mode scalp, guide complet et « ? », traits qui suivent le prix et visibles sur une UT plus grande, « Pendant ton absence » (endroit montré, balayer pour effacer), droit d'exposition (ordre sans fiche à moitié dans les moments à risque), « Préparer » en Stop, touche de synchro, petits écrans.
- 29/12, 23 h 50, `trading-v27` (son « Oui » de 23 h 28, pour les trois ensemble) : quand la ligne finit (oblique et canal continuent pour un ordre ; triangle ou biseau fini = l'entrée en attente se désactive ; en position, stop et objectif restent) ; l'appli reconnaît le robot v10 (fin à la minute) ; le titre reste collé en haut dans les règles du droit d'exposition. Essayé ici seulement.
- 29/12, 19 h 42, `trading-v26` (son « Oui, publie les deux », puis « Oui, publie tout ») : raccourcir un biseau ou un triangle, longueur au doigt (dessin seulement, ni prix ni ordre) ; tablette : elle tourne, « Recevoir » toujours en vue, « Passages » dans la rangée du trait, heure du fichier sous le dernier prix. Essayé ici seulement.
- 29/12, 17 h 05, `trading-v25` (son « Oui » de 16 h, puis « Oui, les deux ») : le graphique se range quand le ticket ou « J'attends » attend un toucher. Ni robot, ni envoi d'ordre changés. Essayé ici seulement.
- 29/12, 16 h 20, `trading-v24` (son « Si non, fait le et oui passe sur l'App principale » de 15 h 06) : sa tablette (720 de large) s'affiche comme le téléphone. Affichage tablette seulement : ni ordres, ni données, ni téléphone. Essayé ici seulement.
- 29/12, 13 h 34, `trading-v23` (son « Publi tout sur l'App principale » de 13 h 29) : tout ce que la bêta avait depuis le 26/12. Ordres : deux relectures, stop qui reste sur sa ligne (lot réduit), réponse perdue vérifiée. Écrans : Préparer, Confrontation, Accueil et Journal refaits, lire une UT, zone, mesure, petite vue, tablettes. Publiée AVANT les six essais en démo, son choix.
- 26/12, 19 h 09, `trading-v22` (son « Oui » de 19 h 07) : le graphique ne dépasse plus de l'écran (bas et droite mangés) ; « Échelle auto » et l'appareil photo côte à côte.
- 26/12, 17 h 45, `trading-v21` (son « Oui, change » de 17 h 29) : « Cacher » et « Montrer » au lieu de « Ranger » et « Remettre » pour les brouillons.
- 26/12, 17 h 11, `trading-v20` (son « Lance ça sur l'App originale » de 17 h 07) : brouillon, au propre, ancien ; ranger et remettre ; canal quitté proposé en ancien ; ligne du milieu ; halo des W1 et D1 au choix.
- 26/12, 13 h 55, `trading-v19` (son « Oui c'est bon. Tu peux exporter » de 13 h 25) : « Ton compte FTMO » dans Évolution → Résultats ; « Repartir à zéro », une seule fois, dans Réglages.
- 26/12, 11 h 45, `trading-v18` (son « Ok » de 11 h 39) : le graphique, le ticket et le stop ne bougent plus sous le doigt quand on tire l'étiquette hors de sa ligne ; titre de semaine du Journal sur une ligne.
- 26/12, 9 h 34, `trading-v17` : annoter sans quitter la photo, zoom de la photo seule, « Ne cote plus ». Les précédentes : plus bas.

## Ce qui était en tête de CLAUDE.md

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

## Informations perdues dans les refontes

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

## Où on en était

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

**Compte de test** : FTMO Demo (numéro retiré, dépôt public) (GER40.cash = DAX, 1 € / point / lot). Jeton « Trading » OK sur le téléphone (bêta).
Il va aussi connecter son PC (navigateur, bêta) avec un 2ᵉ jeton ; les données ne sont pas partagées entre appareils.
