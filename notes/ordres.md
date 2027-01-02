# Ordres : ticket, entrées sur ligne, positions, garde-fous, réserve

> Paragraphes écrits au fil des jours. La racine et `beta/` sont identiques depuis le 25/12/2026 : « encore dans la version en service », « dans la bêta seulement » ou « pas encore publié » ne sont plus vrais.
> Ce fichier dit comment ça marche et pourquoi. Quand un comportement change, corriger le paragraphe au lieu d'en ajouter un.

## Fiabilité des ordres (à lire en premier)

- FIABILITÉ DES ORDRES (22/12 au soir, essais dans `tests/fiabilite.py`). Règles à ne jamais casser : JAMAIS deux ordres pour une entrée, JAMAIS « fait » sans l'avoir vu chez cTrader.
  · `e.lost` (`ctLost`) = réponse perdue : la demande est peut-être passée. `ordSend` relit alors cTrader (`ordRecover`, par commentaire) avant de parler ; `ordClosePos` ne dit « clôturée » que confirmée ou relue.
  · Entrée sur ligne : l'envoi est noté avant de partir (`lnSend` : cid, `sendAt`, `sendK`). Ordre absent ou sans réponse → `lnResolve` (position, ordre, puis transactions `lnDealOf`) AVANT de reposer.
    Avant : ligne remplie appli fermée, sans robot = un 2ᵉ ordre partait à la réouverture. Annulation refusée → l'entrée reste affichée armée (`lnCancelOrder` remonte l'erreur). Pas de prix = pas d'ordre.
  · Relecture ratée à la connexion → on referme et on réessaie (avant : « connecté » sans connaître les positions). Connexion refusée → la prise est fermée (`ctSession`).
  · DEBUG COMPLET DU 24/12 (sa demande : « Fait un full debug »), défauts reproduits avant d'être corrigés, puis essais ajoutés dans `fiabilite.py` :
    PRIX OUBLIÉS À LA COUPURE (`OR.px = {}` partout où la connexion tombe) : au retour, un prix d'avant faisait partir une entrée sur ligne AU MARCHÉ loin de la ligne (essai : ligne 24 300, vrai prix 24 400). Sans prix neuf, rien ne se décide.
    ORDRE SANS RÉPONSE (`CT.orLost`, gardé appli fermée, 24 h) : avant tout nouvel envoi, cTrader est relu ; retrouvé = rien n'est renvoyé, injoignable = rien ne part. Refait le 29/12 : « LA DEUXIÈME RELECTURE ».
    RATTRAPAGE DU PILOTE : fiche du pilote et position relues après le chargement des bougies, un seul des deux à la fois (`OR.busy['pil' + id]`). Avant : il pouvait éteindre le suiveur que cTrader venait de démarrer.
    Les deux derniers sont ENCORE dans la version en service, comme le vieux prix dans le ticket.
    Mêmes mots, mêmes nombres partout : `pxTxt` (24 280), « 2 lots », « +0,78 R », « ligne d'arrêt » (plus « perte max » ni « limite du jour » pour la même chose). Outil : `tests/hasard.py`.

- CE QUE LE VRAI CTRADER ENVOIE (29/12, audit complet puis « Oui, fait tout »). Essais : `tests/vrai.py` (11 défauts, 17 cas, tous reproduits avant d’être corrigés). Bêta seulement. Les essais ne les voyaient pas : le faux serveur n'envoyait jamais ces messages.
  · LE STOP NE RECULE JAMAIS TOUT SEUL : une seule porte, `ordAmendPos`. Elle relit cTrader si la connexion vient de revenir (`ordFresh`), part du stop DU MOMENT, garde l'actuel si on lui en donne un moins protecteur, sauf `back` (« Éloigner le stop » voulu, ou prix exact juste après l'entrée).
    Un suiveur ne s'éteint que si `off` le demande. Un niveau absent de `o` = on garde ce qui est en place : ne jamais lui repasser une valeur lue plus tôt.
  · 2107 = LE STOP SUIVEUR A AVANCÉ (`ordTrailed`). Ce n'est PAS une exécution (2126). Avant : l'appli gardait l'ancien stop et le renvoyait par « Arrêter le suiveur », « Break even », un objectif changé, ou toute seule quand l'objectif suivait une oblique. À confirmer en démo.
  · Réglage Stop / TP : la case du stop suit le vrai stop tant qu'il n'y touche pas (`ordEditSync`) ; stop avancé pendant un appui court = il redemande.
  · SESSION COUPÉE (2147, 2148, 2164, ou un refus « not authorized » = `e.dead`) : la prise reste ouverte mais morte. Fermée, puis rouverte seule (`ctIsCut`, `kill`). Avant : prix figé, rien de surveillé, « Clôturer » refusé, et l'appli se disait connectée.
  · ENVOI SANS RÉPONSE PUIS ROBOT RELANCÉ : `lnTick` ne confie plus une entrée qui a un `sendAt` ; `lnResolve` d'abord. Avant : deux ordres au même prix.
  · REMPLI EN PARTIE (11), PUIS LE RESTE RETIRÉ (5 ou 6) : une entrée = une position. `lnOrderGone` n'efface plus le n° d'ordre, `lnResolve` tranche. Avant : l'ordre entier était reposé.
  · REFUSÉ AU MOMENT D'ENTRER (7, marge le plus souvent) : dit, et une entrée sur ligne s'arrête là au lieu de se reposer toutes les 15 s.
  · À LA FIN DE L'APPUI (`ordHeld`) : ce qui est devenu hors règles pendant les 0,8 s redemande 2 s ; plus la place = pareil.
  · COMPTE RÉEL, case décochée : `ordGate` à la porte de chaque nouvelle entrée (ligne, robot, réserve), plus seulement au ticket. Ce qui est déjà chez cTrader est dit, pas retiré.
  · STOP CHANGÉ À LA MAIN alors que le robot tient la sortie automatique : `ordPlanBack` dit où il le remettra, et qu'il faut « arrêter » pour garder la main. Rien n'est bloqué.
  · Limite connue : l'appli juge la clôture d'une cassure à l'heure du TÉLÉPHONE (le robot, à celle du serveur). En avance de quelques secondes, une bougie pas finie pourrait compter.
- L'AUDIT DU 1/1 (sa demande : « un audit complet sur tout ce qui touche aux ordres »). Tout relu, puis `tests/ordhasard.py` : marché, robot, gestes et pannes au hasard. 6 défauts, reproduits d'abord (`vrai2.py`, cas 27 à 31, ils ratent sur la v34). En service depuis la v35, jamais vu avec le vrai cTrader.
  · DEUX PLANS POUR UNE ENTRÉE (le plus grave, trouvé par `ordhasard`) : à l'armement, le ticket (`lnArm`) et la surveillance (`lnTick`) pouvaient confier la même entrée au robot en même temps, tant que l'un attendait des bougies ou la ligne d'arrêt. Le robot faisait les deux : DEUX POSITIONS.
    Maintenant : une seule remise à la fois par entrée (`LN.rp`, `lnRobotPlace`), la surveillance passe son tour, et un dernier regard juste avant d'écrire `pk` (`lnRobotPut`). Tout nouvel envoi après une attente doit relire l'état de l'entrée AVANT de partir, sans rien attendre entre les deux.
  · LE FILET (`90-doublon.js`, 19 h 07, sa question : « comment être sûr sans que tu le redises plus tard ? »). Le même symptôme avait déjà été dit corrigé le 24/12 et le 29/12 : à chaque fois une autre cause. Donc une règle qui ne dépend pas de la cause : toutes les secondes, appli ouverte, une entrée (ligne ou réserve) = UN ordre vivant ou une position chez cTrader ; le reste est retiré.
    Et à la porte de chaque envoi d'une ligne (`lnGuard`) : un ordre ou une position de CETTE entrée existe, sous n'importe quel nom = rien ne part. Déjà deux positions = dit, jamais fermé seul. Essais : `vrai2.py`, cas 32, dont le vieux défaut remis exprès.
    Appli fermée dans la seconde : le robot v11 garde un seul plan (`robot.md`, « V11 »). Avec un v10, il ferait les deux.
  · LE TICKET PRÉVIENT COMME LE JOURNAL COMPTE (`opBreach`, 26 : la même fonction, `execBreaches`) : pause, série de pertes, stop éloigné ou écart plus tôt dans la journée → écrit, appui de 2 s, jamais bloqué. Avant : une fiche prête, prise pendant la pause, partait en 0,8 s sans un mot, puis comptait « entrée hors limites ».
    Ordre qui attend (prix, ligne) : pause = prévenu sans 2 s, il partira peut-être après. Le scalp, lui, refuse toujours (`scNo`).
    PAS TRANCHÉ, à lui demander : un ordre armé AVANT une perte, qui part pendant la pause, compte comme un écart. Le robot, lui, n'arme rien depuis la réserve pendant la pause.
  · RELECTURE MANQUÉE = ERREUR (`ordReconcile`) : sans connexion, elle rendait la main en silence et l'appelant décidait sur une vieille liste ; finie en retard, elle se disait « à jour » pour la connexion suivante. Prise coupée = `OR.rec = -1`. Ne jamais remettre un retour silencieux.
  · RETRAIT REFUSÉ PAR CTRADER (`ordCut`, `ordCutSoft`) : une marque du robot que cTrader ne veut pas retirer y est ENCORE. Avant : « Sortie à l'heure enlevée », « déliées », « il reprend ton plan » étaient dits, et le robot continuait. Maintenant `gfGone` vérifie avant de parler.
  · … ET PAS EN BOUCLE (`OR.cutKo`) : redemandé après 5 s, 10 s, 20 s… une fois par minute au plus. Avant : toutes les 5 s sans fin. Son geste à lui part toujours.
  · CLÔTURE VUE EN DIRECT, OUVERTURE JAMAIS VUE (`ogTodo`, 39) : l'ordre d'origine est lu quand même. Avant : « quelle fiche ? » pour une entrée partie de l'appli.
- QUAND LA LIGNE FINIT (29/12, 20 h 51, sa règle : « si un triangle et un biseau est fini, il ne faut pas que ça reste au dernier prix… il faut qu'il se désactive. Si l'ordre est en cours, stop et tp restent au dernier prix sauf si suiveur »). Essais : `tests/biseau.py`, `tests/fin.py`.
  · OBLIQUE, CANAL (et figure qui ne se referme pas) : pour un ordre, ils continuent tout seuls à droite (`lnLong`, dans `lnFind` : la seule porte des ordres vers un trait). Le trait enregistré n'est JAMAIS modifié ; il est dessiné long tant qu'un ordre ou le ticket s'en sert (`cvLong`), puis redevient court. Avant : entrée retirée sans prévenir au bout du trait.
  · TRIANGLE, BISEAU : finis à leur pointe (`tip`, `lnEnd` en temps de cotation), raccourcis ou non. Un ordre en attente se désactive si son entrée, son stop OU son objectif est dessus (`lkFin` ; l'objectif ne compte pas en sortie au suiveur). « Ton biseau est fini : entrée désactivée ». Dit à l'avance dans le ticket. Biseau déplacé = l'heure est recalculée (`lnFinExp`, `folOrd`).
  · Ordre à un prix : `expirationTimestamp` = la pointe. cTrader le retire lui-même, appli et robot fermés.
  · ROBOT v10 (29/12, son « une autre version du robot aussi pour la minute près ») : à la minute partout. Entrée sur ligne : la durée du plan s'écrit `~<minutes b36>` au lieu des heures, seulement quand un biseau la limite et que le robot est en v10 (`lnPlanComment`). « ~ » exprès : un robot plus ancien ne sait pas le lire et n'y touche pas, au lieu de croire à des centaines d'heures ; l'appli reprend alors l'entrée (`lnPlanNew`). À un prix, en réserve : 7ᵉ champ de `P=` = la fin (minutes b36) ; le robot la remet quand il arme ou ramène l'ordre. Biseau déplacé = plan refait (`r.gz`). Essai : `tests/robot10.py`.
  · ROBOT v6 à v9 : durée en HEURES ENTIÈRES. Entrée sur le biseau : à la minute. Seulement le stop ou l'objectif dessus : jusqu'à 1 h trop tôt, jamais trop tard ; moins d'une heure = l'appli la garde (`lnFinNear`). À un prix en réserve : pas confié au robot.
  · EN POSITION : stop et objectif restent au dernier prix de la ligne, le suiveur continue. Rien n'a changé là.
- LE STOP RESTE SUR SA LIGNE (29/12, 10 h 19, son choix : « Deuxième option, lot un peu réduit »). Bêta seulement, entrées sur ligne au contact et au retour (les cassures le faisaient déjà). Essais : `vrai2.py`, cas 25.
  · Entrée sur une oblique, stop sur une horizontale (ou l'inverse) : si l'écart grandit, le stop ne quitte plus sa ligne, le lot baisse pour garder le même risque (`lnLot`, `lnLotFit` : au pas le plus proche) ; l'écart se referme = le lot remonte, jamais au-dessus du lot choisi. Même le plus petit lot risquerait trop = retirée, et c'est dit.
  · « BE puis suiveur » : la distance R est écrite dans l'ordre et ne se change pas. Écart de plus de 10 % = ordre retiré puis reposé (`ordD`, `lnPull`).
  · LOT MINIMUM : il ne peut pas baisser. Le stop reste sur sa ligne tant que le risque ne dépasse pas de plus d'un quart celui choisi (30 € → 37,50 €) ; au-delà, l'entrée est retirée et c'est dit. Même règle que les cassures.
  · LE ROBOT FAIT PAREIL depuis la v9 (son accord du 29/12, 12 h 17 : « Pourquoi ne pas refaire le bot ? »). Avant la v9 : distance de départ, lot entier (`lnCap`). Jamais de conflit : une entrée n'a qu'un seul gardien à la fois.
  · Précaution (`vrai2.py`, cas 26) : `folTick` attend tant que stop et objectif ne sont pas connus (`OR.vag`). Presque impossible en vrai : `folPos` laisse déjà 20 s à une position neuve ; il fallait une réponse plus lente que ça pour croire l'objectif « retiré ».
  · Pas changé : ordre à UN PRIX dont le stop est sur une oblique qui s'éloigne (`folOrd`, le ticket dit « Fixe »).
- LA DEUXIÈME RELECTURE (29/12 au matin, 14 défauts de plus, son « Oui, corrige. »). Essais : `tests/vrai2.py` (cas 12 à 24, reproduits d'abord ; ils ratent sur la bêta d'avant). Bêta seulement, jamais vu avec le vrai cTrader.
  · L'ENTRÉE EST ANNONCÉE SANS SON STOP : dans son message « rempli » (3 ou 11), cTrader donne la position sans stop, sans objectif, sans suiveur (exemple de l'équipe cTrader, forum Open API n° 36891). Ils arrivent juste après, dans un second message (ordre de type 4). Entre les deux, l'appli ne les CONNAÎT pas : ce n'est pas « pas de stop ».
    Un niveau absent d'une demande 2110 = cTrader le retire. Avant : entrée sur ligne prise au marché par l'appli = stop et objectif retirés aussitôt ; « ½ » puis « Break even » = objectif retiré. Maintenant : `OR.vag[position]`, `ordWhole`, et `ordKnown` avant TOUTE modification. Toujours pas de stop à la 2ᵉ relecture = `ordNaked` le dit fort.
    Conséquence : après un glissement au marché, le stop est enfin remis au prix choisi (voulu le 22/12, jamais marché avec ces messages) : le risque bouge d'autant.
  · RÉPONSE PERDUE (`CT.orLost`) : noté AVANT de partir, effacé par la réponse. L'appli cherche seule (`ordLostAuto`) et le dit ; pendant ce temps le ticket n'a plus de bouton d'envoi (« Je vérifie ton dernier envoi… 36 s »). RIEN N'EST RENVOYÉ AVANT 45 s (`LOST_MS` : cTrader ferme une connexion muette au bout de 30 s, l'envoi peut encore arriver). Pareil pour les lignes (`lnResolve`), les plans du robot (`lnParkFind`), la réserve (`rsSettle`, `rsRob`) et désarmer (`quit`).
    Ticket, ligne et réserve passent par la même porte (`ordLostGate`) ; un ticket « fait » ne repart jamais. Avant, trois façons d'ouvrir deux positions : appli fermée pendant « Envoi… », position déjà refermée par son stop, envoi livré en retard.
  · CHANGER DE MAIN EN DEUX TEMPS (`lnReplan`, `lnRobotTakeBack`, puis `lnRest`) : ordre retiré, 2,5 s, cTrader relu, et seulement alors la suite. Le robot entre PUIS retire son plan : l'appli qui reprenait l'entrée à cet instant en envoyait une 2ᵉ. Pendant ces secondes personne d'autre ne la tient : téléphone verrouillé ou autre appli devant, elle finit avant de couper (`lnHand`, `ordHid`).
  · DIT = RELU : ticket, fiche et messages donnent le stop en place (`ordSlNow`, `ordUpTxt`), plus celui demandé. Suiveur, réponse perdue : la nouvelle distance n'est dite que si le stop est arrivé au prix demandé (`trSend`). « arrêter » une ligne suivie : dit une fois les marques du robot retirées (`folUnmark`).
  · Réglage Stop / TP : seul ce qu'il a touché part (`same`, `sameT`). Avant, changer le stop renvoyait l'objectif lu à l'ouverture.
  · ENTRÉE SUR LIGNE REFUSÉE (`lnRefused`) : dit en rouge sur sa carte, puis nouvel essai après 2, 10 et 30 min, ou dès qu'une position se ferme (`lnNo`) ; marché fermé : chaque minute ; cTrader occupé : 20 s. Avant : toutes les 15 s, en silence.
  · Refus en français (`ORD_CODES`). `ordNoSlim` range tous les codes connus : un refus sans rapport ne fait plus perdre l'écart maximum 30 jours ; un code inconnu, si.
  · Remplie à la seconde où sa durée finit : « déclenchée », plus « expirée » (`lnCancelOrder` répond faux si l'ordre n'y était déjà plus).
  · Laissé, sans danger : « Introuvable chez cTrader » quand on annule un ordre qui vient de se remplir ; « Sans stop » affiché moins d'une seconde si le second message tarde.

## Le ticket et le pilote de sortie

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

## Entrée sur ligne et passages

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
  fermée = jamais d'ordre figé) et est reposé au retour ; cassure → marché (SL/TP relatifs). Ligne déplacée au doigt = question d'abord, puis l'entrée suit (75-ligne-armee.js).
  Fiche : `saveTrade({ ordered: { kind: 'line', status: 'armed' } })`, n° d'ordre écrit à la pose → liée par `ordLinkByOrder`.
  Rattrapage du pilote : seulement les minutes complètes APRÈS l'entrée (la minute d'entrée peut contenir des prix d'avant).

- PRIX FIXES, CASSURE CHOISIE, LIMITE DE DISTANCE, LIGNE BOUGÉE AU DOIGT (28/12, son accord : « Oui, fait tout, même le robot »). Essais : `tests/prixfixe.py`. Départ : fiche « après un signal », entrée et stop écrits à un prix ; l'appli choisissait
  « Cassure » d'office, le robot a vendu au marché à la clôture M15, à plus de trois distances de stop de la ligne. Sa règle : « quand j'indique une entrée et un stop fixe, il ne devrait jamais prendre position » ailleurs.
  · « Après un signal » + prix écrit (`lnPrice`) : horizontale cachée à CE prix (`geo.px`), « Retour » : une clôture du bon côté, puis limite à son prix. Pas de retour = pas de position. Entrée accrochée à une ligne : « Retour » aussi.
  · « Cassure » seulement s'il la touche (`T.ln.me`) ; un vieux brouillon « Cassure » sans `me` redevient « Retour ». Le ticket dit : au marché, pas à ton prix.
  · Stop et objectif écrits à un prix dans la fiche, entrée sur une ligne : ils restent à ce prix (`lnKeep`, `lk.sl.fix`, une horizontale pour l'appli et le robot) ; jamais plus loin de l'entrée que le risque accepté. Rien à suivre une fois en position.
  · CASSURE : prix plus loin de la ligne que la distance du stop à la clôture = rien ne part (`lnFar`, robot v8 `LineStep`). Robot plus ancien : une cassure ne lui est pas confiée (`lnRobOk`), celle qu'il a déjà est reprise ; réserve comprise.
  · LES BOUTONS AUSSI (29/12, trouvé en testant) : « Inverser » sur une ligne armée déplaçait le vrai ordre (130 points) sans rien demander : même question qu'au doigt maintenant. « Infini » pouvait la raccourcir, et l'ordre était retiré de cTrader sans un mot : une ligne d'ordre ne raccourcit plus. Effacée : l'ordre reste, et c'est dit. Tout nouveau bouton qui change la place d'un trait passe par `mvHeld` puis `mvAsk`. Fichier de tracés : les lignes d'une entrée EN RÉSERVE sont protégées aussi (`xtBound`). Essais : `prixfixe.py` (8).
  · LIGNE ARMÉE TIRÉE AU DOIGT (`75-ligne-armee.js`) : la ligne revient, la nouvelle est en tirets, « Laisser en place » / « Déplacer l'ordre ». Sans réponse, rien ne bouge. Une oblique qui avance avec sa pente suit seule, sans question (sa crainte : « ça loupe »).
    Pas couvert : tracés rapportés d'un autre appareil (60-traces.js), qui remplacent la ligne.
- COHÉRENCE DES ORDRES (28/12, sa demande : « il faut absolument que ce soit cohérent », puis « Oui, fait ça et contrôle tout »). Essais : `tests/coherence.py` (marché rejoué minute par minute par `tests/marche.js` : appli seule, appli + robot, robot seul puis appli rouverte ; `grille1` à `grille9` = tous les cas, sur GitHub). Un nouveau type d'ordre s'y ajoute.
  · 1 R D'UNE SORTIE AUTOMATIQUE = la distance écrite dans le commentaire de l'ordre (`ordPlanOf`), la même pour l'appli et le robot, JAMAIS le stop d'aujourd'hui. Avant : le robot entrait et montait le stop, l'appli rouverte prenait ce stop monté comme départ (R minuscule) et collait le stop au prix. Suiveur déjà actif chez cTrader = l'appli n'y touche plus. Un pilote créé avant avec ce défaut est refait (`ordReconcile`).
  · CASSURE, quatre règles, les mêmes dans l'appli (`lnStep`) et le robot (`LineStep`) : trop loin (`lnFar`) ; plus de 5 min après la clôture (`LN_LATE`, avant : une bougie entière) ; prix revenu de l'autre côté = rien ne part, mais s'il repasse dans les 5 min elle compte ; déjà à l'objectif.
  · PLACES DU STOP ET DE L'OBJECTIF AU MARCHÉ (`lnLevels`, robot `Levels`) : contact et retour = là où l'ordre limite les aurait mis ; cassure = un prix fixe ou une ligne reste à SA place, une simple distance se compte depuis l'entrée. Puis `lnExact` / `Exact` : remis au prix exact après remplissage.
    Stop plus loin de l'entrée que prévu = LOT RÉDUIT (`lnLotFit`, `LotFit`), au pas le plus proche, jamais plus d'un quart de risque en trop ; même le plus petit lot risquerait trop = rien ne part. La fiche lit la vraie distance dans l'ordre (` D=52`).
    Un lot réduit ne se reconnaît plus par son volume : `lnDealOf` demande le commentaire, sinon le lot EXACT que la règle donne à ce prix.
  · ORDRE À FRANCHIR = STOP LIMITE (`ordStopReq`, type 6, `slippageInPoints`) : au-delà d'un quart de la distance du stop, cTrader n'entre pas (il retire l'ordre ou attend encore : ses documents ne le disent pas, à voir en démo). Écart gardé à chaque modification (un champ absent est effacé).
    Courtier qui refuse ce type : rien ne part, c'est dit, `CT.noSlim` 30 jours, et le ticket avertit (appui de 2 s) avant un ordre stop simple. JAMAIS ESSAYÉ EN VRAI.
  · RAISON D'UN RETRAIT : mêmes mots partout (`LN_WHY`). Le robot v8 laisse « TP-suit <cid> F=<lettre>,… » AVANT de retirer ; l'appli la lit (`lnTrace`), la dit, la retire. La version en service la cache et l'efface d'elle-même.
  · « DÈS LE Nᵉ PASSAGE » : le robot compte aussi la bougie en cours, comme le graphique (avant : une bougie de retard).
  · MONNAIE DU COMPTE (`cuS`, `ordCur`) : demandée à cTrader, plus de « € » en dur. La valeur du point, elle, reste celle de ses Réglages.
- PRÉVU / RÉEL SUR UNE LIGNE (28/12, `tests/risque.py`, bêta) : risque, stop, échelle et R du bilan partent de `stop0(t)`, jamais du stop de la fiche (risque affiché quatre fois trop grand). Entrée plus loin du prévu que la distance du stop = un écart.

## Positions ouvertes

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

## Présentation du graphique et du ticket

- GRAPHIQUE ET ORDRES (refonte du 22/12, à sa demande : même esprit ; ordres et sécurités INCHANGÉS, seul l'affichage change). Style « GRAPHIQUE » et « ORDRES » d'`app.css`, icônes au trait `CV_I` / `cvIc(k)`.
  · Rien ne couvre les bougies : outils de tracé, « en cours » (`#cvPos`, R en direct) et « Ordre » dans la barre du pouce `#cvDock` ; un trait touché la remplace par ses réglages (`#cvSelZ`). Ticket ouvert : les outils se replient en un crayon.
  · Six UT toutes visibles (plus de bande à défiler), en bas depuis le 24/12. Consigne = une phrase sur le graphique (`cvHintTxt`), à la couleur du niveau attendu ; le ticket ne change pas de taille quand on vise.
  · Étiquettes de l'échelle rassemblées (`cvTag`) puis rangées dans l'ordre des prix (`cvTagsFlush`) ; compte à rebours de clôture sous le dernier prix (`cvLeft`). O H B C seulement au réticule. Trait effacé → « Remettre ».
  · LE RAIL (`#orTrade`) : couché depuis le 24/12 (voir LE GRAPHIQUE SOUS LE POUCE), point blanc = prix actuel (`ordNowDot`). Avertissements en lignes, les plus graves d'abord, aucun caché.
  · Sens = cyan ▲ / violet ▼ partout (comme les fiches) : le vert et le rouge restent à l'objectif et au stop. R en blanc, gain ou perte dit par la barre. Clôturer = bouton neutre.
  · −/+ du stop et de l'objectif (`ordAway`, 23/12, à sa demande) : « + » = PLUS LOIN de l'entrée, « − » = plus près, à l'achat comme à la vente, au ticket comme sur une position ouverte. Avant : + montait le prix, donc rapprochait
    l'objectif d'une vente et le stop d'un achat. « Plus près » s'arrête à l'entrée. Le −/+ de l'entrée reste en prix.
  · Mode ligne : Contact / Cassure / Retour remplace « Au marché / À un prix » (‹ pour revenir). `data-*` et id du ticket inchangés.

## Suiveur à la main

- LE SUIVEUR À LA MAIN (`beta/js/41-suiveur.js`, 23/12, après son essai en démo : « ça a vibré puis plus rien »). Avant : un toucher envoyait `trailingStopLoss` avec le stop du moment ; cTrader en déduisait la distance
  (écart prix / stop à cet instant), donc d'autant plus serrée que la position perdait. Rien à l'écran, rien dans la fiche. **Encore ainsi dans la version en service.**
  · Le bouton ouvre un réglage, rien ne part avant l'appui maintenu : distance en points (½ R, 1 R), « Une fois en gain » (proposé en perte) ou « Dès maintenant » (dit où va le stop, prévient si en perte).
  · Une fois en gain = démarre quand le gain vaut la distance, donc stop à l'entrée au départ (`trTick`, appli ouverte ; appli fermée, le robot v11 le fait avec `TP-suiv`, et l'appli lui laisse 15 s d'avance). Ensuite cTrader suit seul.
  · `CT.orTrl[posId]` = { D, from, at } ou { wait, D } ; fiche : `t.trailMan`. Jamais « en marche » sans l'avoir vu dans la position. Un suiveur ne s'écarte jamais ; « Arrêter » laisse le stop en place. Remplace le pilote et le suivi de ligne du stop.
  · Sortie au suiveur, même en perte = « Stop suiveur » et plus « SL auto » (`ogMemo` / `ogRead` : `tr`) ; le film compare alors avec le stop de départ. Essais : `tests/suiveur.py` (le faux serveur ne fait pas avancer le stop : imité).
  · À confirmer sur le vrai cTrader : que la distance suivie est bien l'écart prix / stop au moment de l'envoi. Si oui, changer l'objectif d'une position en suiveur resserre un peu ce suiveur quand le prix a reculé (le stop part toujours avec l'objectif).

- QUI FAIT LA SUITE (31/12, sur son vrai suiveur BTC, puis son « Oui »). Bêta seulement. Essais : `tests/quisuit.py`. Une seule réponse, `trWho` (41), pour la carte En cours et le cadre vert de l'Accueil (`trHome`) :
  cTrader (suiveur allumé), le robot (sortie écrite dans l'ordre), l'appli ouverte (robot arrêté, ou sortie ajoutée après coup par « Mon plan » avec un robot v10 ; le v11 la lit dans `TP-sortie`), lui (`TP-stop`), personne, ou cTrader pas encore relu.
  · Étapes cochées d'après le stop EN PLACE (`trSteps`), plus d'après le pilote. Suiveur parti d'une sortie prévue : pas de `CT.orTrl`, donc pas de point de départ noté ; le chemin se compte depuis l'entrée. Avant : « pas encore bougé » à jamais.
  · Suiveur en marche : plus de « arrêter » à côté des étapes (il n'arrêtait pas le suiveur) ; « Régler » → « Arrêter le suiveur » le fait, et prévient le robot.
  · Sous la barre, sans objectif et en gain : le prix a son étiquette au bout, celle du milieu se place sous son trait (`ordPosRule`). Avant : le prix du suiveur était écrit sous le rond du prix.

## Plusieurs ordres en même temps

- PLUSIEURS ORDRES EN MÊME TEMPS (24/12, sa question). Essais : `tests/multi.py` (cinq entrées à la même milliseconde, quatre cassures sur la même bougie, jumelles, robot, tickets enchaînés).
  · Tenait déjà : une entrée = une position = SON stop = SA fiche. Quatre défauts reproduits puis corrigés, tous dans la bêta seulement (l'entrée sur ligne n'est pas en service) :
    DÉSARMÉE PENDANT LA SURVEILLANCE : elle se réarmait et reposait un ordre (`lnSave` refuse de ranimer une entrée terminée ; `lnTick` relit chacune). DÉSARMÉE PENDANT SON ENVOI : ordre orphelin chez cTrader (`LN.off`, `LN.go`, `lnGuard` ; `lnDisarm` attend la réponse, retire, relit).
    JUMELLES (même prix, même lot) : la transaction de l'une notait l'autre déclenchée (`lnDealOf` vérifie le commentaire de l'ordre, 2181). CONFIÉE AU ROBOT, RÉPONSE PERDUE : robot ET appli entraient, DEUX positions (`s.pk` noté avant l'envoi, `lnParkFind`).
  · Historique : 5 demandes par seconde au plus et par connexion (`ctClient`, file glissante) ; un ordre n'attend jamais.
  · LIMITES : FTMO 2 000 demandes par jour et 200 ordres à la fois. Mesuré au miroir : une oblique posée = environ 190 par jour (520 si elle est très pentue, 40 pts/h), le battement 144. Cinq obliques posées en même temps : large. Clôtures du robot : M5, M15, H1, H3.
    « Une seule des deux » : voir GARDE-FOUS. Le max du jour prévient à l'ARMEMENT, il ne désarme rien ensuite. La ligne d'arrêt, si (paragraphe suivant).

## Ligne d'arrêt touchée

- LIGNE D'ARRÊT TOUCHÉE = CE QUI ATTENDAIT EST DÉSARMÉ (`beta/js/48-ligne-arret.js`, 24/12, 15 h 07, son accord : « Oui »). Essais : `tests/ligne.py`.
  · Touchée = perte RÉALISÉE du jour (`arHitAt`, même somme que `dayStats`), jamais une perte encore ouverte. Partent : entrées sur ligne et ordres de l'appli armés AVANT ce moment (robot compris).
    Restent : positions ouvertes, ce qu'il réarme ensuite exprès (appui de 2 s), ordres posés hors de l'appli (dits sur la carte), battement et marques du robot. Ne marque pas la journée arrêtée, ne bloque rien.
  · Après une clôture, aucune entrée sur ligne ne part tant que le résultat n'est pas connu (`arClosed`, 20 s au plus) ; au retour dans l'appli, la synchro passe avant tout envoi (`arBefore`, en tête de `lnTick`).
  · Jamais « désarmée » sans relecture : sinon « pas confirmé » et « Réessayer maintenant ». Carte en tête de `#hWatch` (`CT.arLog`), interrupteur dans Réglages → cTrader (`CT.lineCut`, allumé).
  · Appli fermée : robot v4 (paragraphe suivant). Robot plus ancien ou arrêté : désarmé à la réouverture, avant tout envoi.

## Entrées désarmées

- ENTRÉES DÉSARMÉES : HISTORIQUE ET REPRISE (`beta/js/49-desarmees.js`, 24/12, sa question : « aura un historique ? je peux réarmer le lendemain si ça a du sens ? »). Mêmes essais.
  · `settings.disarmed` (80 au plus, donc sauvegardé) : l'entrée entière, qui l'a retirée (`line`, `robot`, `day` = « J'arrête », `me`), sa suite (`r` : `re` réarmée, `no` laissée). Écrit par `lnDisarm`, `ordCancel` et `arTrace` (`daKeep`).
  · Accueil → « Entrées désarmées » : seulement celles retirées sans lui, 7 jours. `daState` dit ce que le prix a fait depuis : encore valable, déjà passé, ligne cassée ou effacée. JAMAIS ce que ça aurait rapporté (regret).
    « Revoir et réarmer » seulement si encore valable, et jamais le jour où la ligne est touchée ou la journée arrêtée. Tout l'historique : Journal → « Pas prises ».
  · Réarmer = ticket rouvert à l'identique (`daGo`, `T.re`), rien ne part seul, mêmes questions et même appui. Venue d'une fiche = retour à la fiche.

## Un brouillon par instrument

- UN BROUILLON PAR INSTRUMENT (24/12, 16 h 14 : « si j'ouvre sur BTC, je ne veux pas être redirigé sur le brouillon du Dax »). Essais : `tests/respiration.py`.
  · Le ticket s'ouvre TOUJOURS sur l'instrument affiché (`ordOpen`, `want`), « En cours » compris ; le graphique ne change plus jamais d'instrument tout seul. Autre brouillon = une ligne « Brouillon DAX gardé, il y a 12 min · Y aller »
    (seulement tant que le ticket est vide). Fermer = « Brouillon DAX gardé 24 h ». Un sens seul n'est plus un brouillon (`ordDraftHas`) ; tout retiré à la main = effacé. Écriture en attente faite avant de changer d'instrument (`ordDraftFlush`).

## Respiration du stop

- LA RESPIRATION DU STOP (24/12, 16 h 14 : « cibler cette ligne mais avec une zone tampon de respiration »). Mêmes essais.
  · Stop posé sur une horizontale, une oblique, un bord de canal ou de triangle : `lk.sl` = { did, geo, m, s }, `m` points DERRIÈRE la ligne (`s` : −1 dessous à l'achat, +1 dessus à la vente). `lkGeo` et `folLine` rendent la ligne DÉJÀ décalée (`lkShift`) :
    prix, dessin, suivi, distance d'une entrée sur ligne et marque du robot en découlent. Le robot v3 n'a rien à apprendre. Ligne brute = `lkRaw` (la seule à écrire dans une fiche, sinon décalée deux fois).
  · Une rangée « Respiration − 10 pts + » dans la case Stop, et tout de suite après avoir touché la ligne (`T.mgNow`). Dernière valeur retenue par instrument (`CT.lkM`), zéro tant qu'il n'a rien choisi.
    Repère à toucher : « mèches H1 : 7 pts » (`lkWick`) = de combien les mèches ont dépassé la ligne sans la casser, 2 passages au moins, bougies affichées ; vente : spread compris.
  · Au doigt : l'étiquette SL tirée DERRIÈRE sa ligne y reste accrochée, l'écart devient la respiration ; tirée devant, elle s'en détache comme avant. Zone hachurée sur le graphique.
  · Fiche et analyse la gardent (tLnS / aLnS). Plus grande que dans la fiche = stop plus large = appui de 2 s. Pas réglable sur une position ouverte : Stop / TP à la main, comme avant.

## Jours fermés

- JOURS FERMÉS (`beta/js/50-jours-fermes.js`, 24/12 au soir). Essais : `tests/feries.py`.
  · Le défaut : le graphique saute un jour férié (pas de bougies), `lnOpenMs` le comptait. Reproduit, puis corrigé : `lnOpenMs` = `lnSchedMs` (horaires habituels) − `fmOff` (heures cotées où rien n'existe).
  · Passé : les bougies disent la vérité (`fmLearn`, branché dans `cvFetch` ; trou de 1 h cotée, 4 h en D1). En ce moment : aucune bougie depuis 2 h = fermé jusqu'à maintenant (`FJ.tail`). Avenir : fériés annoncés par cTrader (`holiday` du symbole, `fmHol`), une bougie les contredit.
  · Avant toute décision sur une oblique : `fmFor` (H1 récentes, D1 depuis son départ). Réseau coupé = erreur, rien ne part. Le stop qui suit une ligne aussi (il ne redescend jamais, donc jamais d'erreur vers le haut).
  · Le robot v5 fait le même calcul avec ses bougies H1 (`Shut`, `Sched`). Limite : un trait posé en D1 compte un jour écourté comme entier à l'écran, pas dans l'ordre (quelques heures × pente).
  · Encore dans la version en service pour le dessin des traits anciens ; elle n'a pas d'entrée sur ligne.

## Garde-fous (robot v5)

- GARDE-FOUS ET ROBOT V5 (`beta/js/51-garde-fous.js`, 24/12 au soir, son accord : « Ok pour la 2, 3, 4 et 5 »). Essais : `tests/garde.py`.
  · UNE SEULE DES DEUX (son mot validé) : case dans le ticket, seulement si une entrée attend en sens contraire sur le même instrument ; décochée au départ (deux rebonds de range = deux trades, il l'a fait remarquer). `CT.orDuo`, clés « s:<sid> » / « c:<cid> ». Marque `TP-duo <cid> <cid>`.
  · GARDE-SPREAD : entrée sur ligne seulement si l'écart ≤ 25 % du stop, reprise sous 70 % de ce seuil. Un ordre déjà posé est regaré. Réglage `CT.spGuard`.
  · SORTIE À L'HEURE : dans la case Objectif (Non, 1 h, 4 h, dix minutes avant la fin de séance, une heure). `CT.orHx`, marque `TP-heure <cid> <=min|+min>`. L'enlever = deux touches, écrit dans la fiche. Marché fermé = à la réouverture. Robot en marche : l'appli ne ferme elle-même qu'après 90 s de retard.
  · FILET : Réglages → cTrader, ÉTEINT au départ (montant à choisir par lui, jamais sous la ligne d'arrêt). Robot SEULEMENT. Ferme TOUT le compte, une fois par jour, après 3 s de suite. Marque `TP-regle <montant>/<minuit>/<spread %>`, trace `TP-filet <heure> <perte> <positions>` gardée jusqu'au lendemain.
    Ce sont les deux seuls cas où le robot ferme une position (avant la v5 : jamais).
  · `gfMarks` ne retire que les marques posées par CET appareil (`CT.gfMk`). `gfSettle` : « armée » n'est dit qu'une fois le lien et l'heure reçus par le robot, sinon il est prévenu.
  · SORTIE PAR L'HEURE = « À l'heure prévue » (`exitm.how` = `time`, 31/12, sa demande : un scalp fermé seul disait « coupée en manuel avant le TP », alors que c'est voulu). Une seule règle : `gfHx` (heure prévue si c'est elle qui a fermé, sinon 0). Vaut pour toutes les sorties à l'heure, pas que les scalps.
    Hors des sorties à la main partout : moyenne du film, « À relire », « manque à gagner », bilan (« en partie »), « coupé trop tôt » (devient « Fermé à l'heure prévue »). Sa main reste « à la main », même dix secondes avant l'heure (`orSeen[id].me`, noté par `ordClosePos` ; un geste fait DANS cTrader dans la dernière demi-minute compte comme l'heure).
    Anciennes fiches reclassées seules à la synchro (`howWasHx`), jamais une réponse à lui. `rrCalc` reçoit `how` : « en manuel » n'est plus écrit pour un suiveur, un BE, un stop ou un objectif touché. Le FILET, lui, reste « à la main » dans les statistiques, avec sa vraie raison écrite (`gfClosed`).
  · Robot v4 encore en place : rien de tout ça appli fermée, et le ticket le dit (« Seulement appli ouverte »).

## Deux versions sur le même compte

- DEUX VERSIONS (OU DEUX APPAREILS) SUR LE MÊME COMPTE (25/12, avant la publication). Essais : `tests/deux.py`.
  · Défaut reproduit : la version qui n'avait rien armé retirait au bout d'une minute ce que l'autre avait laissé au robot (ligne d'arrêt « TP-ligne », suivi « TP-suit », trace « TP-coupe »). Le robot n'avait alors plus de ligne d'arrêt.
  · Règle : `cidMine(cid)` = armé ici ; ce qui vient d'ailleurs et vit encore (`cidLive`) ne se touche pas. Trace inconnue ici = laissée 2 jours à celle qui l'attend. Comme `gfMarks` (`CT.gfMk`).
  · Limites : si les deux ont armé quelque chose, la dernière ouverte donne SA ligne d'arrêt au robot ; « J'arrête pour aujourd'hui » ne voit pas les entrées que l'autre a confiées au robot ; une position prise dans l'une est « sans fiche » dans l'autre.
    Conseil donné : n'en utiliser qu'une pour trader.

## Plusieurs positions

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

## Exposition en %

- EXPOSITION EN % (`62-exposition.js`, `ex*`, 25/12, 15 h 07, sa demande : « un pourcentage de la position vis à vis de mon expo max… si elle devient BE, le pourcentage tombe à 0 »). Essais : `tests/exposition.py`.
  · 100 % = sa ligne d'arrêt du jour (`dayStopLine`), pas son max par trade : lecture de Claude, dite à lui le 25/12, à changer s'il pensait à l'autre. Exposé = lot ENCORE ouvert × distance entrée → stop du moment ; break even ou protégée = 0 %.
    Disponible = ligne d'arrêt − pertes du jour − exposé (`exNow`). Clôturée sans perte = tout revient ; en perte = la perte reste comptée ; un gain n'agrandit jamais la place, il fait monter la ligne (« TES GAINS PROTÉGÉS »).
  · DEUX BORNES (15 h 51, sa question : « si une position se ferme avant qu'une autre commence, ça fausse ma limite ? » ; 16 h 01, son « Oui ») : « resterait 200 € au pire » (tout finit au stop, ensemble ou l'un après l'autre : même somme),
    « ou 240 € si ta position en cours finit à BE ou mieux » (`exIf`). Un seul chiffre dès qu'elle est à BE ou fermée. Fermée sans résultat reçu = toujours le pire. Moitié déjà fermée en perte = perdue tout de suite (`part`). Une position sans stop : plus de « au pire ».
  · Jauge (`exGauge`) sur l'Accueil et en tête d'Ordre → En cours : perdu, exposé, hachuré = ce qui attend, vide = disponible. « Une seule des deux » : la plus lourde seulement. Sans stop ou valeur du point inconnue = dit, jamais compté zéro en silence. Sans ligne d'arrêt : montants seuls.
    Journée finie (Stop ou arrêtée) : « disponibles » ne s'affiche pas, ce serait une invitation. AFFICHAGE SEULEMENT : aucune règle d'envoi ne lit ce fichier ; ce qui prévient reste `opWarn`.
  · Carte d'un ordre en attente et d'une entrée armée : montant de plus, part, ce qu'il resterait, « Graph » (`exGraph`, clés `o<ordre>` / `l<sid>` : ses trois niveaux à l'écran ; ceux d'une entrée armée sont dessinés par `lnChartDraw`), « Ma fiche ». « Gérer l'ordre » d'une fiche ouvre SA carte.

## Tes gains protégés

- GAINS PROTÉGÉS (`89-gains.js`, `pg*`, 01/01/2027, 12 h 11, sa demande : « protection des gains, autant journalier, hebdomadaire, mensuel et annuel… cohérent avec la limite journalière, que j'aie de quoi exposer pour pouvoir entrer en laissant de la respiration »). En service depuis la v34. Essais : `tests/gains.py`.
  · Avant (reproduit) : à +250 € dans la journée, la ligne restait à −300 € : 550 € pouvaient être rendus.
  · UNE IDÉE : la ligne d'arrêt suit ses gains comme un stop suiveur. Plancher = sommet − respiration ; respiration = la plus grande de `r` unités et de la part du sommet qu'il accepte de rendre. Unité : stop plein (jour), ligne d'arrêt entière (semaine, mois, année), au palier qu'il avait ce jour-là (`pgUnit`).
  · JOUR (`pgDayF`) : le plancher EST la ligne d'arrêt. `dayStopLine` reste un montant positif (ce que la journée peut perdre au plus) ; la part fermée est `pgLock`, à retirer partout avec la perte : `exNow().lock`, `rsRoom`, `dayLoss`, `opBook`, `execBreaches`, `arHitAt`. Tout nouveau calcul de place passe par `exNow` ou `rsRoom`, jamais par `dayStopLine` seul.
  · SEMAINE, MOIS, ANNÉE (`pgCap`) : n'arrêtent rien, resserrent la ligne du JOUR à (résultat − plancher) / 2, calculée au début de la journée. Minimum : une demi-position (`PG_MIN`), qui compte encore pour le droit (`EXPO_MIN`). `riskCap` suit ; `riskCapFree` et `dayBaseLine` = sans cette protection.
  · COMPTE (`pgAcct`, 14 h 16, sa demande de relire l'ensemble : « autant productif que protectrice ») : ligne du jour ≤ 1/10 de (solde du matin − limite de perte FTMO). Le trou trouvé : rien ne freinait vers le bas. Solde = le plus récent entre `CT.ftmo` et la dernière clôture ; inconnu ou d'un autre compte = aucune règle. Toujours allumé, même protection éteinte.
    Jamais 0 (un centime au moins) : ailleurs, 0 = « pas de ligne réglée », donc plus aucun frein.
  · Palier monté depuis le sommet : le coussin est compté au nouveau palier (`R.L`), sinon un droit gagné s'affichait « resserrée ».
  · LES CHIFFRES viennent de comptes entiers simulés (100 000 €, droit par paliers, jusqu'à +10 %, −10 % ou 750 jours ; 1 500 par cas), pas d'une impression :
    régulier (+0,2 R) : objectif en 209 jours de trading au lieu de 199 (5 % de temps en plus). Dérape après un gain : 331 au lieu de 353. Semaines bien gagnées qui finissent en perte : de 0,2-0,4 % à presque 0. Creux un peu plus petits. Donc : utile contre le dérapage, petit prix sinon, PAS un gain de résultat.
    Compte perdu : petit avantage 1,1 % → 0 ; sans avantage 4,8 % → 0 ; perdant 64 % → 0 (il perd quand même son argent, plus lentement). Coût sur l'objectif : nul. C'est la protection la plus rentable des deux.
    Un jour « dès 2 stops » ne protégeait rien à 3 positions par jour. Le compteur du droit (un écart = zéro) ralentit peu (213 → 195 jours avec « −5 ») : sa règle est gardée. Ce qui compte vraiment : la part de positions propres (95 % : 213 jours ; 80 % : 337).
    Premier calcul du 01/01 (« 10 % de moins », « deux fois mieux ») : sans paliers ni objectif, trop tranché ; remplacé par celui-ci, et dit à lui.
  · Au plus haut, la place du jour vaut pile un stop plein : d'où 5 % de marge dans `execBreaches` (glissement), et `nextAction` qui ne dit pas « fini » tant que rien n'est rendu. Le ticket propose le plus gros lot qui tient (`pgFit`, touche `fit`).
  · Touchée en gain : ni gage, ni « reprendre la main ». Le gage regarde toujours la vraie perte max (`dayBaseLine`).
  · ROBOT (v4 à v10, rien à réinstaller) : ligne montée = montant NÉGATIF dans « TP-ligne » (« −120 » = arrêter quand il ne reste que 120 €) ; `Hit` compte déjà juste ainsi, joué au miroir. Ils ne savent pas la faire monter : un gain encaissé appli fermée ne compte qu'à la réouverture. Le v11 la fait monter lui-même (`robot.md`, « V11 »).
    La réserve : `Totals` compte la perte depuis zéro, pas depuis le sommet. Un jour protégé, l'appli la reprend donc avec un v10 (`rsBot`, même chemin que « robot arrêté »), et la lui redonne le lendemain. Un v11 la garde (`rsUp`).
  · Réglage `settings.pg` (0 éteinte, 1 large, 2 équilibrée au départ, 3 serrée), dans le contrat d'Ulysse : assouplir = 24 h.
  · Choix de Claude, dits à lui : le départ sur Équilibrée, la moitié par jour, la demi-position au minimum, seuls les gains encaissés.

## La réserve

- LA RÉSERVE (`64-reserve.js`, `rs*`, 25/12, 17 h 38 et 17 h 50, sa demande : « des positions qui s'arment seules si les précédentes sont clôturées au BE ou avec profit… si de l'exposition est dispo, sinon tout est en pause »). Essais : `tests/reserve.py` (6 min).
  · RETOUR EN RÉSERVE (28/12, `daState`, robot `Passed`) : la clôture au-delà de la ligne n'est que la première étape ; trop tard seulement si le prix est déjà revenu sur la ligne, ou si la cassure a raté. Une clôture se lit sur SON unité de temps, jamais en M5 pour une ligne attendue en H1. « À ton prix » (`geo.px`) n'est pas un trait : jamais « effacé ».
  · Plus assez de place (ligne d'arrêt − pertes du jour − exposé − ce qui attend déjà) → le ticket propose « Mettre en réserve » : rien n'est posé chez cTrader. La place revient (BE, stop en gain, clôture, même après une petite perte : son choix) → elle s'arme SEULE, une à la fois, et c'est dit.
    Une autre position prend la place → la dernière armée retourne en réserve, retrait relu chez cTrader. Seulement ce que CETTE appli a armé quand ça tenait (`rsFits`, `rsTrack`) : jamais une entrée forcée (« Poser quand même », 2 s, gardé), ni un ordre posé ailleurs.
  · `CT.orRes` (dans `CT_PER`) : st `res` / `go` / `armed` / `in`. Ligne = armée en une seule écriture avec `orLines` ; ordre = noté avant de partir, retrouvé par son commentaire (`rsSettle`). `bk` = retrait en cours, elle revient même si l'appli se ferme au milieu.
  · Ne s'arme JAMAIS si : place inconnue (sans stop, valeur du point, position pas encore comptée `rsBlind`), journée finie ou arrêtée, pause après perte ou état chaud, gage, nombre de positions du jour atteint, prix déjà passé ou ligne cassée (`rsPast`, « La revoir » rouvre le ticket), mise la veille (« Toujours valable » d'abord, décision de Claude, dite).
    ATTENTION : 3 positions à son risque plein = toute la ligne d'arrêt ET son maximum du jour. La réserve sert donc surtout avec des positions plus petites, ou s'il augmente son nombre de positions (à lui de décider ; ses règles ne sont pas contournées).
  · Sans robot v6 : appli OUVERTE seulement ; au robot v5, rien n'est confié tant qu'elle n'est pas armée. Au marché : pas de réserve.
  · Plusieurs : dans l'ordre choisi (« En premier »), la première qui tient ; une entrée armée garde sa place. Dépassement toléré avant de reculer : 2 % de la ligne d'arrêt. Interrupteur : Réglages → cTrader (`CT.resOn`).
  · MOTS, partout (il a demandé deux fois la différence entre « en attente » et « armé ») : « Attend un prix », « Attend ta ligne », « En réserve ». Ne plus écrire « En attente » ni « Armée » comme état.

## Le bon côté

- LE BON CÔTÉ (25/12, 23 h 56, son retour : « en vente, je clique sur une oblique plus bas… ça la sélectionne sans problème »). Essais : `tests/cote.py` (vrais touchers, 55 cas).
  · DÉFAUT : un prix touché était vérifié, une LIGNE touchée ne l'était que si l'entrée était elle-même sur une ligne. Au marché ou à un prix, rien. L'ordre restait bloqué à l'envoi (« Stop du mauvais côté »), donc jamais parti.
  · Une seule règle maintenant, `lvBad(T, k, prix)` (`25-lignes.js`) : prix, horizontale, oblique, bord de canal ou de triangle, ligne tracée exprès, étiquette tirée (lâchée du mauvais côté = elle revient où elle était). Fiche : le stop dit le sens, l'objectif doit être en face.
    Tout nouveau geste qui pose un stop ou un objectif doit passer par elle. La respiration ne compte pas : c'est la ligne elle-même qui doit être du bon côté.
  · Seules les lignes utilisables s'éclairent pendant l'attente, et la consigne dit « plus haut » ou « plus bas ».
  · L'UT CHANGEAIT TOUTE SEULE, trouvé par cet essai : toucher une ligne en bas du graphique agrandit le ticket, la barre des UT remontait sous le doigt et prenait le clic. `ordTapGuard` protège aussi `.cv-top` et `.cv-dock` (450 ms).
  · Les deux sont corrigés en service depuis la v14.
  · STOP TIRÉ HORS DE SA LIGNE (26/12, trouvé par les contrôles automatiques) : le ticket rapetissait en plein geste, le graphique grandissait et le stop sautait d'une vingtaine de points sous le doigt (valeur affichée juste, rien n'était envoyé). En service depuis la v18. `ordFitH` ne refait la place qu'au lâcher, et le ticket garde sa hauteur pendant le geste.

## Le mode scalp

- LE MODE SCALP (`85-scalp.js`, 30/12, 9 h 52, sa demande : trois boutons « Vend, Achat, Fermer », une languette pour stop, TP et durée, tout obligatoire, 15 min au plus, la même liquidité que le reste). Essais : `tests/scalp.py`. Bêta seulement.
  · Un ordre au marché comme les autres : `scGo` fabrique un ticket (`T.scalp`) et passe par `ordSend`. Son ticket en cours (`OT`) est mis de côté puis rendu. `scLast` revoit prix, cohérence et place à la toute fin de l'appui.
  · Stop et TP partent AVEC l'ordre, en distance, et ne sont pas recalés ensuite : 8 points = 8 points depuis la vraie entrée. `opOrigin` prend cette distance comme risque de départ.
  · Cohérence (`scReach`) : 300 bougies M5 du marché ; `cap` = ce que le prix dépasse 1 fois sur 20 pendant la durée. LE DOUBLE DEPUIS LE 02/01 (10 h 12, sa demande : forte volatilité pas encore vue par les bougies) : `cap` est un trait blanc au milieu du curseur, le bout est `top` = 2 × `cap`, refusé au-delà. Tout le reste part de `cap` : moitié au lancement, place gardée ; au-delà du trait, changer la durée ramène AU TRAIT (« pas le nouveau max »). Un réglage ne va au-delà du trait que par sa main (`SKP.o`, `scTop`). Stop et écart achat-vente : le garde-spread (`spWide`, une mémoire par stop).
  · LE CURSEUR GARDE SA PLACE (31/12, 19 h 13, sa demande ; remplace « jamais corrigé tout seul »). Bêta seulement. Lancement du mode ou changement de marché : stop et objectif à la moitié (durée et lot gardés). Durée changée, dans les deux sens : même place (`SKP.f`, écrite seulement par sa main, donc aucun aller-retour ne dérive). Maximum qui baisse tout seul (marché calmé) : ramené dessus (au trait, ou au bout s'il l'avait dépassé), jamais agrandi, jamais pendant un appui (`scFit`). Maximum pas encore connu : rien ne part.
  · Place = `rsRoom`, donc aussi ce qui attend déjà. Ici c'est un REFUS (sa règle), au ticket ça reste 2 s. Un scalp ouvert réduit la place des autres, et la réserve peut reprendre une entrée armée. Il compte dans les positions du jour.
  · Durée = `T.hx`, notée avant l'envoi, sans « enlever ». Robot v5 et plus : même appli fermée ; sinon appli ouverte (c'est écrit à l'écran). L'appli prend le relais 20 s après l'heure si le robot tarde (90 s pour les autres).
  · Pas les trois questions « sans fiche », pas de « Pourquoi maintenant ? » à la fermeture. Restent : fiche créée seule (mode Scalping, non préparée), moitié du droit dans les moments à risque.
  · Appui de 0,8 s, jamais 2 s (30/12, 11 h 56 : « complètement désactivé si le risque dépasse le maximum par trade, si j'ai déjà pris mon maximum par jour, si j'ai arrêté ma journée. Pour le reste, passe à 0.8 »). Toute alerte lourde du ticket autre que « Sans fiche » = REFUS (`scNo`). Puis 13 h 06 : « ne laisse pas les boutons activables durant une pause… quand tu peux bloquer, tu bloques » : pause, gage, faute du jour, et tout ce que `execBreaches` compterait (`scBr`, MÊME fonction que le journal : avant, un scalp pris en pause passait sans rien dire puis faisait descendre d'un palier).
  · TROP DE PERTES (même message ; `scLockAt`) : 3 scalps perdus de suite, sa limite de pertes de suite, ou la moitié de la ligne d'arrêt perdue (toutes positions). Vaut pour le reste de la journée, un gain ne rouvre pas (choix de Claude, dit). Seulement avec une fiche Scalping de moins de 24 h, dans sa zone (`tScZ`, « 24304 à 24313 »), son sens, son lot au plus. La zone photographiée ne s'agrandit pas ; plus haute que `scReach` en 15 min = refusée.
    La fiche DEVIENT la position (`opAdopt`, `O.sc.z.fid`) : une fiche = un scalp. La série de pertes ne compte alors plus comme un écart ; pause, perte et nombre de positions, si.
    FAUTE (un palier de moins, plus de scalp jusqu'au lendemain par `dayStats().breach`) : entrée hors de la zone de plus d'un quart du stop (le glissement à l'envoi n'est pas lui), position ouverte hors de Cran pendant le blocage. Dans Cran, le stop d'un scalp ne s'éloigne pas et son objectif ne s'enlève pas (`ordAmendPos`, `SC_KEEP`).
    Pas couvert : le ticket normal, sans fiche, reste possible pendant ce blocage (trois questions, 2 s).
  · NEUTRE, sauf un (30/12, 12 h 53, « Neutre oui » ; 01/01, 14 h 16, son « Oui ») : un scalp sans fiche et sans faute n'avance ni ne remet à zéro `expoLadder`. Préparé (pris dans sa zone, ou fiche Scalping au ticket) et assez gros : LE PREMIER DU JOUR compte comme un trade normal, dans les deux sens (bilan sous 48 h, plan, résultat). Il ne peut pas choisir lequel : sinon il ne ferait le bilan que des gagnants. Essais : `gains.py`. Aucun scalp du mode ne compte « sans fiche » (`gainsRaw`, `prepRate`, engagement « Préparer », « Ta méthode »).
  · Vu en vrai le 30/12 (DAX, 0,01 lot) : stop et objectif posés chez cTrader à la bonne distance, fermé seul à l'heure.
  · Un scalp à la fois par marché. Les traits se voient mais ne se choisissent pas (leurs réglages couvriraient « Fermer »).
