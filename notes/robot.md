# Robot cTrader (cBot dans le cloud)

> v11 écrite le 01/01, pas encore installée (« V11 », en bas). v10 écrite le 29/12 au soir, installée par lui et vue en marche le 30/12 : la fin d'un biseau à la minute (`ordres.md`, « QUAND LA LIGNE FINIT »). Elle contient toute la v9 et la remplace.
> v9 écrite le 29/12, installation jamais confirmée. Elle remplace la v7 et la v8, jamais installées. Elle ajoute « le stop reste sur sa ligne » (`ordres.md`) : `Distances` sans plafond, `LotFit` à la pose (`OnLine`), et 1 R = vraie distance à l'entrée (`RealR`, marque « TP-suit <cid> R=<points> », écrite si elle diffère de plus de 10 % du plan ; l'appli la lit, `ordPlanPo`). L'installer EN MÊME TEMPS que la publication de la bêta : la vraie appli v22 compterait encore le BE sur la distance d'armement.
> Ce qu'elle change : `ordres.md`, « COHÉRENCE DES ORDRES ». Dans le plan d'une cassure, `f` après les points = prix fixe, `l` = sur une ligne.
> Une position ouverte au marché par le robot porte `TP-app <cid>[ x=…] D=<distance du stop>`, plus le plan entier. Un stop limite déplacé garde son écart (`Mod`).
> En marche : la v6 (compilée par lui le 25/12, lancée dans le cloud). « v5 pas installée » ou « v6 jamais compilée » ne sont plus vrais.
> Rien ne compile le C# ici : seul `robot/miroir-test.js`, sa copie en JS, est essayé. Toute modification du C# se reporte dans le miroir, et inversement.
> Installation : `robot/LISEZMOI.md`. Pannes et robot : voir aussi `donnees.md`, « Pannes et solidité ».

## Principe et écriture des plans

- ROBOT CLOUD (`robot/TradingPilotage.cs`, cBot C#, AccessRights.None, installé une fois sur PC — `robot/LISEZMOI.md`) :
  fait appli fermée ce que l'appli fait ouverte. Aucun réglage : le PLAN est dans le commentaire des ordres. LIMITE RÉELLE
  cTrader = 100 caractères (la doc Open API dit 512 : faux, refus « Field comment is too long » vu le 21/12 sur FTMO).
  Ticket : `TP-app <cid> x=<b|t>,<BE R>,<activation R>,<distance R>,<R pts>` (`ordExitTok`, aussi ordres de l'appli sur ligne).
  Ligne (`lnPlanComment` / `lnPlanFit`, précision réduite si > 100, sinon l'appli garde la main) : `TP-app <cid 6> L<t|b|r,
  MAJ = achat><N><UT 5|f|h|3 = DERNIER car.>/<armement min b36>/<heures b36, ou ~minutes b36 depuis la v10>/<tol>/<lot>/<stop pts>/<obj pts>/<- | bBE,act,dist
  | tBE,act,dist>/<h,prix,min ancre→armement b36 | s,prix à l'armement,pente par heure cotée,début,fin (min cotées b36, vide =
  prolongée)>/<horaires : - | c | d | début.durée.jours b36 | déb-fin.… b36, minutes UTC depuis dim 00:00>` (≈ 50-99 car.). Battement : ordre `TP-robot` (achat limite à ½ prix, volume min) renouvelé toutes les 10 min, vie 30 min
  → `ordRobotAlive()` : vivant si le dernier battement a moins de 23 min (`OR_HB_LATE`). Il en envoie un toutes les 10 min et, s'il en rate un, ne réessaie que 10 min plus tard : à 13 min (essayé le 29/12 au matin), un seul raté reprenait ses entrées à un robot qui tournait. De 13 à 23 min : « Robot en retard », ses entrées lui restent. Au-delà : « Robot muet », et l'appli reprend la main. Robot vu → l'armement pose un ordre GARÉ (limite à ½ ou 1,5 × prix, volume min, `ordParkSend`) que
  le robot pose sur la ligne / remplace par un ordre au marché ; l'appli ne fait qu'observer (`lnRobotObserve`), reprend la
  main si le battement disparaît (`lnRobotTakeBack`), confie au robot une entrée en attente quand il revient ; si cTrader refuse
  l'ordre garé, l'appli surveille elle-même et ne retente le robot qu'après 10 min (`robotErr`). « arrêter » le
  pilote d'une position = marque garée `TP-stop <posId>` (« reprendre » l'annule ; le robot fait le ménage). Mécanique cachée
  des listes (`ordVisOrds`). Le robot est sans état (tout recalculé depuis le commentaire et les bougies closes depuis
  l'armement), ne recule jamais un stop, ne ferme jamais d'office, cassure trop ancienne = pas d'entrée (appli aussi).
  FTMO : 2 000 requêtes/jour → recalage d'oblique seulement si ≥ ¼ de tolérance ou expiration à mi-vie (appli aussi).
  Cloud démo/FTMO : 1 instance, arrêt auto à 7 jours (relance depuis cTrader Mobile → Algo). Test : `robot/miroir-test.js`
  = miroir JS ligne à ligne du C# (à tenir à jour avec lui), chargé après le faux serveur : protocole de bout en bout.

## V3 : suivre les lignes

- ROBOT V3 (22/12) : fait aussi suivre leur ligne au stop et à l'objectif, appli fermée. Marque garée par niveau (`folMarks`, 27-suivi-lignes.js) :
  `TP-suit <cid> <S|T><distance du stop à l'envoi>/<origine min b36>/<tol>/<ligne>/<horaires>` (même écriture de ligne que le plan : `lnGeoTok` / `Geo`).
  Version lue dans le battement (`TP-robot coeur v3`, `ordRobotFol`) ; v1/v2 ou robot arrêté = l'appli suit elle-même, ouverte. Marque présente + v3 = `folLed` : l'appli regarde
  seulement. Marque posée puis disparue = niveau repris à la main (`orFolM`) → ne suit plus. Remplacement : la nouvelle AVANT de retirer l'ancienne.
  Entrée sur ligne : le robot calcule lui-même les distances (plan = maximum accepté `slD0`), plus de `lnReplan` pour ça (`folReady`).
  Horaires non uniformes : groupes « début.durée.jours » joints par + (v3 seulement). Horaires testés : fuseau Athènes, vendredi écourté, pause de midi (écart appli / robot < 0,001 pt).
  Le C# n'est PAS compilé ici (pas de compilateur) : seul le miroir JS est testé.

## V4 : la ligne d'arrêt

- ROBOT V4 : LA LIGNE D'ARRÊT APPLI FERMÉE (24/12, 17 h 17). `robot/TradingPilotage.cs`, miroir, `48-ligne-arret.js`. Essais : `tests/robot4.py`. Le C# n'est pas compilé ici ; il l'a compilé et lancé sur son PC le 24/12. Coupure pas encore essayée en vrai (essai C).
  · Consigne garée (`arMark`, tant que des entrées attendent, posée AVANT d'en confier une) : `TP-ligne <montant aujourd'hui>,<montant les jours suivants>/<minuit d'aujourd'hui, min b36>/<déjà traité jusqu'à, min b36>`.
    Aujourd'hui = `dayStopLine()` moins les pertes notées ailleurs que dans cTrader (le robot ne les voit pas) ; jours suivants = `arBaseLine()` (réglages et droit, sans plan du jour ni risque réduit).
  · Le robot (`Hit`, `Cut`, chaque seconde et à chaque clôture) refait le compte de l'appli depuis `History` : positions fermées du jour, frais compris, partiels d'une position encore ouverte exclus. Touchée = il retire les ordres `TP-app`
    armés avant ; retrait refusé = rien n'entre quand même (`Doomed` dans `Lines`). « Déjà traité » évite qu'il retire ce qui est réarmé ensuite exprès.
  · Trace `TP-coupe <heure min b36> <cid>…` posée AVANT les retraits, lue par `arTrace` (dans `ordReconcile`), qui vérifie que chaque ordre a disparu avant de le dire, puis la retire. Consigne et trace cachées des listes (`ordVisOrds`).
  · Limites : changement d'heure appli fermée = minuit décalé d'une heure jusqu'à la réouverture ; un ordre déjà posé au prix peut se remplir dans la même seconde que la clôture.

## V6 : la réserve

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

## V11 : ce que l'appli était seule à faire (01/01/2027)

Sa question : « le robot gère toutes les situations que l'app propose ou il en reste ? », puis « Oui, fait tout cela ». Essai : `tests/robot11.py` ; ancien robot au miroir : `__RB_V10=1`.
- LA LIGNE D'ARRÊT MONTE : 4ᵉ champ de `TP-ligne` = `<respiration>,<part gardée>,<ligne déjà montée>,<clôtures connues jusqu'à, min b36>,<pris ailleurs>,<ligne du jour>` (`arUpTxt`, 48). Le robot rejoue la journée (`Replay`, `Climb`) : même calcul que `arHitAt` et `pgUp`. Changer l'un = changer l'autre ; 120 journées au hasard les comparent. Semaine, mois, année restent calculés par l'appli (`pgNextEur`).
- RÉSERVE UN JOUR PROTÉGÉ : 5ᵉ nombre de `TP-place` à 1 = la règle doit être là, sinon rien ne s'arme (`arMark` passe donc avant). La place part de la ligne montée.
- `TP-suiv <position> <points>` : suiveur à la main « une fois en gain ». Part de l'entrée, ou du stop s'il protège déjà mieux.
- `TP-sortie <position> <b|t>,<BE>,<activation>,<distance>,<1 R>` : sortie ajoutée après l'entrée. Un suiveur 1 R y est accepté (dans un ordre, il veut dire « cTrader le fait déjà » : `ExitPlan(…, after)`). « Arrêter » retire la marque.
- DOUBLON : l'appli met l'empreinte de l'entrée dans le nom (`ordTwinCid`) ; même empreinte et même plan = le plus récent est gardé, raison `F=d`. Deux entrées identiques armées exprès ont deux empreintes.
- Défaut trouvé en route, corrigé dans la bêta : « Suiveur 1 R » ajouté après l'entrée était noté fait d'office et ne démarrait JAMAIS, alors que la carte disait le contraire (`step: 0` maintenant).
- RESTE À L'APPLI SEULE : bilan, film et fiches, photos ; suivre un trait modifié (elle réécrit le plan à l'ouverture) ; un plan de plus de 100 caractères ; semaine, mois, année.
