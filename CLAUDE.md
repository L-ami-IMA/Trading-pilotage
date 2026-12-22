# Trading-pilotage — notes de développement

Journal de trading personnel (Préparer / Exécutée / Accueil / Journal / Évolution), installé comme appli web
depuis GitHub Pages. Tout est en français. Les données (fiches, analyses, captures, clés cTrader) restent
sur le téléphone, dans IndexedDB : jamais dans le dépôt, qui est public.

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
    En-tête sur UNE ligne (20/12, à sa demande) : ✕ · instrument repliable (choix ou toucher le graphique referme la liste) · les six UT.
    Glissé vertical dès l'ouverture : un geste nettement vertical (> 12 px) fige l'échelle auto (`CV.ym`) puis la déplace ; « Auto » / double toucher = retour auto.
    Fond noir (son choix). Futur : défilement jusqu'à 3 écrans, échelle de temps prolongée (`cvT` = `cvTIdx`, même conversion que les traits).
    Le futur ne compte que les heures cotées (`cvFut`/`cvOpen`) : horaires cTrader du symbole (`schedule`, `scheduleTimeZone`, gardés dans
    CT.cvSyms avec `sv:1`) → week-end et pauses sautés (DAX : vendredi soir → lundi 1ʳᵉ cotation). Sans horaires : fermé ven 21:00 → dim 22:00 UTC,
    sauf si l'historique a des bougies le samedi (BTC). Jours fériés non gérés.
    Traits magnétiques (horizontale, oblique) : meta `cvDraws` { byInst }, inclus dans la sauvegarde JSON (`drawings`).
    Points en temps + prix, donc visibles sur toutes les UT ; couleur = UT de tracé, sauf couleur choisie (`col`).
    Style par trait : `col`, `w` (1-5), `dash`, `lock` (verrouillé : ne s'attrape plus, pas de suppression, le doigt fait défiler).
    Flèches (`arr`) : points libres, sans aimant, reprennent le dernier style (CT.cvArrStyle). Sélectionnée, elle se glisse
    en entier (poignée ✥ au centre, cachée pendant le glissement ; pas de loupe quand on la glisse en entier, à sa demande) ; les bouts ne se modifient qu'en mode « Bouts » (`CV.endMode`) ; taille −/+ dans la barre.
  - `beta/js/24-ordres.js` : ordres depuis l'appli (Open API, connexion dédiée ouverte seulement si ticket, graphique, pilote ou position ouverte).
    Ticket en feuille du bas (bouton « ⚡ Ordre » du graphique, ou « ⚡ Passer l'ordre » de l'onglet Déclenchement d'une fiche,
    pré-rempli, écarts à la fiche signalés) : ▲/▼, au marché ou à un prix (limite/stop déduit du prix), lot (−/+ au pas cTrader,
    « lot au risque max » = `riskCap()`), SL obligatoire, TP, sortie TP / suiveur / BE ➜ suiveur, 📍 = placer au doigt sur le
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
    Brouillon (`CT.orDraft.free` / `.prep`, 24 h) : ✕ ne perd rien, repris à la réouverture (bandeau « Brouillon repris » :
    Effacer, ou Revenir à la fiche) ; effacé à l'envoi. Clé fiche = id + instrument + sens.
    Console (refonte 20/12) : une info à un seul endroit. Ordre : en-tête (onglets, DÉMO, ●, ✕) · bulles de contexte (fiche,
    brouillon, 📍) · instruments (seulement sans fiche et hors graphique : sur le graphique le ticket suit l'instrument, `ordOnChartInst`)
    · ▼/▲ avec prix · Marché | À un prix (« · limite/stop » dans le bouton) · lignes TP/E/SL (pas de ligne TP en sortie suiveur ;
    entrée au marché = ligne fine) · Lot avec bouton MAX (risque max) et pastille « fiche » · sortie + réglages sur une ligne · règle
    · pied collant = bulles d'avertissement (`warn` = { t, heavy, act }) + bouton à maintenir qui RÉSUME l'ordre (plus de « Tu vas… »).
    Annonces = petites bulles `.or-bub`, jamais de gros bandeaux. Ticket entier ≈ 620 px (sans défilement sur son Pixel).
    Réglages → cTrader : « Ordres depuis l'appli » (par défaut oui), compte réel refusé sauf case cochée. Jeton « Account info » =
    lecture seule : erreur traduite et `CT.ordPerm = 'ro'` (bandeau).
  - `beta/js/25-lignes.js` : passages numérotés et ENTRÉE SUR LIGNE (horizontale ou oblique). Prix d'une ligne à l'instant t =
    interpolation en temps de COTATION (`lnOpenMs` avec les horaires de `CT.cvSyms`, comme le graphique qui saute week-ends/pauses ;
    sans horaires : fermé ven 21:00 → dim 22:00 UTC, crypto 24/7) → même prix sur toutes les UT (et plus tard pour le robot).
    Passage (`lnEvents`) : bougie à ± tolérance de la ligne (mèche comprise), le suivant après éloignement ≥ 3 × tolérance ;
    cassure = clôture de l'autre côté au-delà de la tolérance (la bougie qui traverse n'est pas un passage) ; retours numérotés à part
    (orange). Tolérance par ligne (`d.tol`, sinon selon l'UT de tracé, ex. DAX H1 ≈ 5 pts). Barre « trading » au-dessus de la barre du
    trait : ①②③ Passages (`d.pass`), ± tolérance, 🎯 Entrée sur ligne. Ticket : 3ᵉ choix « 📏 Ligne » (ou 📍 sur une ligne) →
    👆 Contact (dès le prochain / 2ᵉ / 3ᵉ / 4ᵉ passage) · 💥 Cassure (clôture M5/M15/H1/H3) · ↩ Retour (cassure clôturée puis
    limite sur la ligne ; clôture revenue de l'autre côté = annulé) ; validité 4 h / 24 h / 3 j / 1 sem ; stop ET TP en POINTS, indépendants (`slD`, `tpD`, R affiché ;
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
    Entrée armée sans fiche : « 📋 Préparer avant le déclenchement » (`opPrepStart`, `CT.prepLn`, bandeau `#lnPrepBan`) ; enregistrée avant =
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
      d'entrée) · Break even · Stop / TP · clôtures. Stop en gain = Stop / TP ; renfort = dans la fiche. Plus de listes « en cours » dans Préparer / Exécutée.
    · Voie « Préparées » : ⚡ Passer l'ordre (`data-ord-go`, direct au ticket si tout est vert) ; ordre en attente (`ordPendOf`) → Graph / Gérer l'ordre,
      jamais « pas prise » tant que l'ordre vit. Ordre annulé appli fermée → `status: 'gone'` (`ordReconcile`).
    · Brouillon du ticket : la clé contient les niveaux de la fiche (fiche modifiée = nouveaux niveaux). « 📋 Préparer » du ticket libre emporte ses niveaux (`ordToPrep`).
    · Fiche d'une position cTrader : entrée, lot, heures, sortie, résultat, BE / partiel / suiveur en lignes de faits (`.ct-facts`, « corriger » pour ouvrir, `emFacts`) ;
      « en profit ? pic ? » rempli par les bougies M1 (`ctPeakScan`, 0,1 à 0,5 R = la question reste).
    · SÉCURITÉ : après un toucher sur le graphique, le ticket ignore 450 ms de clics (`ordTapGuard`) : il change de taille sous le doigt, le même toucher tombait sur « Vendre ».
      Sens contraire à la fiche = alerte lourde.
    · Non géré : les niveaux d'« entrée fractionnée » ne partent pas avec l'ordre (dit dans le ticket) et une 2ᵉ position ouverte à part est comptée sans fiche.
  - LIGNES, CANAUX, TRIANGLES ET NIVEAUX ACCROCHÉS (22/12, à sa demande) :
    · Canal (`chan` : a, b, `dp` = écart de la parallèle, `ext` 1 par défaut ; un seul geste, la parallèle se pose sur l'extrême opposé, `cvChanFit`, poignée ⇕ = `w`)
      et triangle (`tri` : côté a→b puis côté c→d, `CV.triS` = 1ᵉʳ côté en attente ; prolongés jusqu'à la pointe). Intérieur gris léger SOUS les bougies
      (`cvDrZones`, `d.fill === false` = vide). `cvEdges(d)` rend chaque bord comme une oblique (`seg`, id « <trait>#0 / #1 », nom `nm`) : tout code qui
      veut « une ligne » passe par `cvEdges` / `lnFind` / `cvLineOf`, jamais par `type === 'seg'`. Le bord choisi = `CV.selEdge`. On n'attrape jamais l'intérieur.
    · Couleurs : `CV_PAL` (11) + `CV_GREY` (6 nuances de gris).
    · Niveaux accrochés : `T.lk` = { price (mode plan), sl, tp } → { did, geo }. Un seul geste partout (fiche, analyse, ticket) : 📍 puis toucher une ligne OU un prix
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
  - PRÉPARER (`beta/js/29-preparer.js`, refonte du 22/12, à sa demande : même esprit que l'Accueil, Position ET Analyse). Mise en page seulement : les RÈGLES restent dans
    `updatePrepareStatus` / `renderWork` / `renderConfront`. Tout en `pp*` (position) et `ap*` (analyse), style `#prepare …` en fin d'`app.css`, sans cadres imbriqués.
    · LA PISTE (`#pTabs`, `#aFormTabs`, classe `.pt`, `ppTrack`) : un segment par étape, qui se REMPLIT (`ppRatios`, `apRatios`) ; l'anneau de l'Accueil s'use, la piste se remplit : on récompense la préparation, jamais le trade.
    · Le titre = le trade en cours (`ppHead` : instrument, sens, mode, UT dans le sens, ratio, risque). LA STRUCTURE = les tendances dessinées de W1 à M5, grands mouvements puis petits (`ppUtPath`, dans `#pUtAlign` / `#aUtAlign`).
    · Situation (`ppSitHtml` dans `#pStateCard`) : UNE fois, en tête de Marché, avec « Ton état ? » quand il est exigé (avant : affiché « facultatif » alors qu'il bloquait). `setPTab('state')` = étape Marché, en haut.
    · Barre du pouce (`ppSync`, `ppSyncA`) : « Reste ici » = ce qui manque à l'étape affichée (`prepTodo` + mode, type d'entrée, scénario, demandés mais non bloquants) ; UN gros bouton : « Suivant », puis « Passer l'ordre »
      à la dernière étape ou quand tout est vert. « Garder » seulement si la fiche est complète. Remarques (`#tCheckNotes`) seulement aux étapes Trade et Confrontation.
    · `newTrade()` reprend une fiche commencée au lieu de l'effacer (`ppDirty`) ; « Vider » = deux touches. Bandeau `#sessionBar` masqué sur Préparer.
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
    · En-tête : six UT toutes visibles (plus de bande à défiler). Consigne = une phrase sur le graphique (`cvHintTxt`), à la couleur du niveau attendu ; le ticket ne change pas de taille quand on vise.
    · Étiquettes de l'échelle rassemblées (`cvTag`) puis rangées dans l'ordre des prix (`cvTagsFlush`) ; compte à rebours de clôture sous le dernier prix (`cvLeft`). O H B C seulement au réticule. Trait effacé → « Remettre ».
    · LE RAIL (`#orTrade`) : objectif, entrée, stop reliés, dans l'ordre du graphique, point blanc = prix actuel (`ordNowDot`). Remplace la règle horizontale. Avertissements en lignes, les plus graves d'abord, aucun caché.
    · Sens = cyan ▲ / violet ▼ partout (comme les fiches) : le vert et le rouge restent à l'objectif et au stop. R en blanc, gain ou perte dit par la barre. Clôturer = bouton neutre.
    · Mode ligne : Contact / Cassure / Retour remplace « Au marché / À un prix » (‹ pour revenir). `data-*` et id du ticket inchangés.
  - ÉDITEUR DE CAPTURES (`beta/js/17-editeur-captures.js`, refonte du 22/12, à sa demande : même main que le graphique). Tout en `ie-*`, style « éditeur de captures » d'`app.css`. Format des annotations (`marks`) inchangé.
    · Outils + « Terminé » sous le pouce ; couleurs, trait, copier, effacer au-dessus. L'outil reste actif (on enchaîne) ; un simple toucher choisit une annotation (`pick`), seule la choisie s'attrape ; outil éteint = le doigt déplace l'image.
    · « Demi-droite » = droite + « Prolonger jusqu'au bord ». Texte : toucher l'endroit, puis un mot tout prêt (`IE_WORDS`) ou le clavier. Loupe en posant un point. Dernier outil / couleur / trait repris (`localStorage.ieSty`).
    · Rien ne se perd : ✕ ET « retour » du téléphone (`ov._back`) demandent avant d'abandonner (avant : un retour effaçait tout) ; messages au-dessus de l'éditeur (avant : cachés derrière). « Terminé » sans changement ne réécrit rien.
  - Nouveau module : un numéro avant `99-demarrage.js`.
  - `beta/sw.js` : tout est demandé au réseau d'abord (une mise à jour arrive en entier), cache hors ligne.
- `IS_BETA` (dans `01-base.js`) : vrai sous `/beta/`. La bêta a sa propre base (`tradingPilotageBeta`),
  son propre canal de réglages et ne renouvelle jamais le jeton cTrader.
- `sw.js` (racine, généré) : ignore `/beta/` et ne supprime que ses propres caches (`trading-v*`).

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
Avant une publication : simuler la mise à jour sur place (ancienne version servie, données écrites par elle, fichiers remplacés
au même endroit, deux rechargements) → mêmes fiches (aucune modifiée), mêmes écrans Accueil/Exécutée/Préparer/Journal/Évolution,
ouverture hors ligne, aucune erreur.

## Où on en est (22/12/2026)

- Version en service = bêta du 20/12 (graphique, traits, ordres, pilote, console refondue). Depuis, SEULEMENT dans `beta/` +
  `robot/` (pas encore publié, attend son accord) : entrée sur ligne + passages, stop/TP en points indépendants, en-tête du
  graphique sur une ligne, robot cloud (plan compact ≤ 100 car.), entrées armées sur Accueil/Journal, ordre de ligne sans
  doublon, cassure ancienne = pas d'entrée en retard, positions ouvertes sans fiche visibles et comptées (`26-positions.js`), allègement du 22/12,
  canaux / triangles / gris et entrée-stop-TP accrochés aux lignes (22/12), nouvel Accueil, nouveau Préparer, nouveau Journal, « J'arrête pour aujourd'hui », nouvelle Évolution, nouveaux graphique / ordres et nouvel éditeur de captures (22/12).
- Compte de test : FTMO Demo 7634451 (GER40.cash = DAX, 1 € / point / lot). Jeton « Trading » OK sur le téléphone (bêta).
  Il va connecter aussi son PC (navigateur, bêta) avec un 2ᵉ jeton ; données non partagées entre appareils (IndexedDB).
- Robot v2 installé (instance cloud AUDCAD h1, export .algo fait). v3 écrite le 22/12, À INSTALLER sur son PC (accès temporaire) : compilation à confirmer. Essai A (entrée sur ligne horizontale, robot) RÉUSSI.
  À faire : essai B = petit ordre au marché sortie « BE ➜ suiveur », appli FERMÉE, vérifier BE à +1 R puis suiveur à +2 R
  dans cTrader. Puis publier la bêta (avec son accord, simulation de mise à jour d'abord). Toute nouvelle version du
  robot = il recopie le code sur PC (LISEZMOI « Mettre à jour le robot »), relance l'instance, refait l'export.
- À vérifier avec lui : stop / TP sur oblique avec un petit ordre réel en démo (suivi appli ouverte) ; alignement H3 vs cTrader ; aimant au doigt ; oblique en vrai avec le robot (horaires DAX FTMO).
- Refonte graphique + ordres (22/12) : écrans montrés et appréciés, en bêta. À essayer avec un petit ordre en démo.
- Prochaines étapes proposées : zone (rectangle) ; grille « Ce que montre le graphique » vérifiée par les
  traits (S/R proches, 3ᵉ passage, cassure-retest).
- En attente de sa décision : règles de blocage (contre-tendance, seuil Faible/Moyenne/Forte, heure inhabituelle).
- Piège vu le 21/12 (vraies données) : volumes cTrader en centièmes de lot côté DAX (0,01 lot = volume 1). `ctPositions` avec une tolérance de 1
  croyait une position de 0,01 lot déjà clôturée → plantage de la synchro. Corrigé en bêta, PAS dans la version en service
  (`js/21-ctrader.js`) tant que la bêta n'est pas publiée. Toujours tester aussi avec 0,01 et 0,02 lot.
- Prochain point possible : entrées fractionnées envoyées par l'appli et rattachées à la même fiche (à décider avec lui).
- Tests : faux serveur cTrader injecté avant chargement (`fakect.js`, hors dépôt : à recréer si besoin) + Playwright/Chrome
  (`/usr/bin/google-chrome`, 412×915) ; `robot/miroir-test.js` rejoue le robot sur ce faux serveur.
