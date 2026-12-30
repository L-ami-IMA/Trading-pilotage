# Comportement, mots, mise, bilan

> Paragraphes écrits au fil des jours. La racine et `beta/` sont identiques depuis le 25/12/2026 : « encore dans la version en service », « dans la bêta seulement » ou « pas encore publié » ne sont plus vrais.
> Ce fichier dit comment ça marche et pourquoi. Quand un comportement change, corriger le paragraphe au lieu d'en ajouter un.

## Comportement

- COMPORTEMENT (`beta/js/36-envie.js` et `37-apprendre.js`, 23/12, à sa demande). Règle : ajouter une question, un miroir ou une sortie, JAMAIS une attente ni un refus ; seules les phrases s'effacent, jamais une limite ou une sécurité.
  · Ordre SANS fiche (`sfOn`) : trois touches avant le bouton d'envoi (`sfAskHtml` : où, que fait le prix, ce qui te pousse), rendues à la place du bouton par `ordHoldHtml` ; `ordSend` les exige aussi. Sur une ligne, l'appli sait déjà
    où et quoi : une seule question (`sfKnown`). Réponses dans `orSent[cid].sf` ou `orLines[sid].sf`, reportées dans la fiche créée seule (`sfToRec` : `t.sf`, `tFx`, `tSelf`). « Laisser passer » ferme le ticket et lance une envie.
    Les sécurités d'envoi sont inchangées (stop, appui 0,8 s / 2 s). `sitGate` ne s'applique qu'aux fiches (y compris « Passer l'ordre » de l'Accueil, qui passe par `btnExecuted`).
  · PRÉPARÉE EN AMONT = PLUS DE FENÊTRE (28/12, 14 h 14 : « ça me pousse plus à l'inaction », « la peur d'agir est aussi un ennemi… après une perte. Si le plan est bon, il faut le suivre »). `sitPrep` : fiche au VERT (pas en exception) et pas faite dans la foulée (3 min) → `sitGate` laisse passer, même 2ᵉ position, après une perte, série de gains, gros risque.
    Restent (`SIT_HARD`) ses engagements : gage et droit d'exposition (30 s), plan du jour (une réponse, sans attente). Fiche faite dans la foulée ou en exception : fenêtre et 30 s comme avant. Pause après une perte, Confrontation longue et sécurités d'envoi inchangées.
    La situation reste écrite dans la fiche (`t.sits`, « fiche préparée avant ») : ses chiffres diront si ça lui coûte. Fenêtre allégée : un fait, une question, deux boutons de même poids ; « Que dirais-tu à un ami », la leçon et l'obstacle n'y sont plus (la leçon reste dans la carte d'attention et la Confrontation).
    Au feu vert, `cfBefore` dit un FAIT, pas un encouragement : « Plan écrit à 13 h 37, avant ta dernière perte : elle n'y change rien ». Heure inconnue = rien. Essais : `tests/tete.py`.
  · DEUX GAINS DE SUITE (30/12, 7 h, sa règle : « la version complète après deux gains uniquement si ça a été fait sans fiche. Pour le droit, oui. Mais uniquement après deux gains »). Essais : `niveau.py`, `aide.py`.
    Fiche : garde tout son droit (`expoForCandidate` ne lit plus `gains`). Version complète, relevé d'état et fenêtre seulement si au moins un des deux gains a été pris sans fiche (`gainsRaw`, `sitLive`) ; le cas mélangé garde la protection, choix de Claude, dit. Le rappel de l'Accueil reste, la situation est toujours notée dans la fiche.
    Un ordre sans fiche après deux gains : moitié du droit, comme ci-dessous.
  · L'ORDRE SANS FICHE DANS UN MOMENT À RISQUE (30/12, 8 h 51, son « Oui ») : moitié du droit après une perte (1 h), en gage, hors du plan du jour, à une heure inhabituelle, ou après deux gains (`EXPO_FREE`, `expoFree`, lu par `ordState`). Même montant que la fiche (`expoForCandidate`), raison écrite dans le ticket ; au-delà = appui de 2 s, jamais un refus.
    Avant : la fiche était réduite, l'ordre improvisé gardait tout. La fiche n'a pas changé ici. 2ᵉ position du jour, gros risque, fiche faite dans la foulée : aucune réduction. Essais : `aide.py`.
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

## J'arrête pour aujourd'hui

- « J'ARRÊTE POUR AUJOURD'HUI » (22/12, son accord ; `hmStop*` dans `28-accueil.js`) : `settings.dayLog[jour] = { at, vol: true }`. Même journée close que le protocole : toute entrée ensuite = écart (`execBreaches`),
  alerte lourde dans le ticket (`opWarn`), mais sans questionnaire ni « reprise » le lendemain si rien n'est arrivé (`volOnly`, `dayVol`). Avant d'arrêter : relit cTrader (`hmWaitRead`) et annule les ordres et
  entrées armées ANNONCÉS (un nouveau venu = on redemande) ; jamais le battement ni les marques du robot, jamais une position ouverte. Annulation pas confirmée = `ordKo` : la journée est arrêtée quand même et la carte propose « Vérifier ».

## La peur d'agir compte aussi (28/12, son « Oui » aux cinq points)

- Règle pour toute question : une réponse neutre existe, et la bonne réponse n'est jamais mise en doute. Un fait ou un rappel, pas un soupçon.
- « Sans ta perte, tu prendrais ce trade ? » → « Oui » : `cfPlanTs` plus ancien que tout `riskContext` = « Ton plan est écrit depuis 13 h 35, avant ça. Tu peux le suivre. » Sinon « S'il tient sur le graphique seul, suis-le. » « Non » reste un refus. `cfBefore` suit `recMin` (sa fenêtre), plus une heure écrite en dur.
- Mon état : « Quelque chose à signaler ? », « Rien de spécial » (`data-none`, décoche le reste ; `none`, et `checked` si calme ou froid).
- Plan du jour : `OBST` a deux clés de plus. `dare` (ne pas oser) : sa parade est redite au feu vert (`cfBefore`), compté sur les fiches laissées par peur. `none` : aucune parade à écrire.
- « Pas prise » : `chart` (le graphique me fait douter) et `fear` (peur d'y aller). `doubt` n'est plus proposé (`SKIP_OLD`) mais les anciennes fiches gardent leur mot. Ni l'un ni l'autre n'est de la discipline (`DISC_SKIP`). Évolution : « La peur t'a fait laisser 3 fiches, dont 2 au feu vert ».
- Temps de vie : « Un œil de temps en temps » (`t: some`), neutre. « Je ne sais pas » compte toujours comme pollution : c'est sa règle.
- Essais : `tests/neutre.py`.

## Plan du jour

- PLAN DU JOUR (`beta/js/38-plan-jour.js`, refait le 23/12, à sa demande ; `pl*`, style « PLAN DU JOUR »). Une ligne (`hmPlanRow`), dépliée au toucher sur l'Accueil ET dans Préparer (`[data-dplan]`, même brouillon `planDraft`).
  · Un petit anneau se construit sous le doigt (un segment = une position permise, avec la ligne d'arrêt) ; une fois posé, l'anneau du haut prend sa forme. Le bouton nomme ce qui manque.
  · Instruments et nombre repris du dernier plan ; l'obstacle n'est JAMAIS repris (c'est la vraie question du matin). Chaque obstacle montre ses faits sur 30 jours (`plFacts`) ; la parade reprend sa dernière phrase pour cet obstacle.
  · Élargir (plus de positions, un instrument de plus) après une première position du jour : deux touches, ce qui change est écrit sur le bouton ; ancien plan gardé dans `prev`. Jamais plus que la limite des Réglages.

## La mise

- LA MISE (23/12 au soir, sa remarque : 0,01 lot et 0,1 lot ne se vivent pas pareil, même à R égal). Liste du Journal : lot sous le résultat (`jLot`). Fiche : `jMiseHtml`, risque à l'entrée comparé à SON DROIT CE JOUR-LÀ
  (`jMise`, historique de `expoLadder`) : essai < 25 %, réduite < 75 %, pleine ≤ 110 %, au-dessus. Évolution → Ton exposition : « x sur y dans tes règles » par niveau de mise. Accueil : pertes du jour au centime sous 10 € (avant : rien sous 0,50 €) ;
  la ligne d'arrêt reste fixe, c'est écrit. Essais : `tests/mise.py`.
  · LA MISE COMPTE POUR LE DROIT (son accord, 23/12 à 20 h 17 : « Oui, applique cette règle ») : `expoLadder` ne fait avancer le compteur qu'avec au moins la moitié du droit du moment en jeu (`EXPO_MIN`, 5 points de marge pour l'arrondi du lot) ;
    une mise plus petite est neutre (`X.small`), sauf faute grave = un palier de moins. Appliquée à tout l'historique depuis `expoStart`. Dit sur l'Accueil, dans les règles et dans la fiche. Essais : `tests/couleurs.py`.

## Bilan prérempli

- BILAN PRÉREMPLI (`57-bilan-faits.js`, 25/12). `bfFacts(t)` = entrée, lot, stop, renforts, sortie, lecture ; `v` = la réponse proposée, éclairée « selon les faits », JAMAIS enregistrée sans son toucher. Dans la carte de l'Accueil et en tête du bilan de la fiche. `bfLes` : trois leçons tirées de cette position, toujours une action.
  La lecture (`close.read`) est remplie avec le bilan (`readBy: 'faits'`) si elle était vide : objectif avant stop = juste, stop puis objectif = juste trop tôt, stop = pas confirmée ; modifiable dans « Aller plus loin ».

## Les mots

- LES MOTS (`58-paroles.js`, 25/12 : « Pas du banal et basic, du impactant… pour ne pas que ce soit les mêmes qui reviennent »). Essais : `tests/paroles.py` (nombre, doublons, longueur, banalités interdites, rotation, moments).
  · À CHAUD on désamorce, À FROID on encourage. Jamais un encouragement qui pousse à prendre un trade, jamais d'argent ni de nombre de trades, jamais une phrase fausse. Sous la phrase, UNE preuve tirée de ses positions (`fwProofs`), ou rien. Au plus un mot par écran.
  · Force (`FW`) : `storm` (3 pertes propres d'affilée), `back` (lendemain d'une journée dure), `ret`, `empty`, `week`, `up` → carte sous l'anneau (`#hWord`, `fwMoment`), seulement avant la première position du jour et sans situation à risque ; `pass` (tout renoncement, `fwPassed`), `clean` / `held` / `honest` (bilan fait) → en bas quelques secondes (`fwShow`) ;
    `holdL` / `holdW` sur la carte d'une position ouverte (jamais si une règle est cassée dessus) ; `go` / `goBack` au feu vert ; `stop`, `end`, `broke`, `pause`. « Je n'y crois plus » dans « J'ai envie » (`drop`, `settings.drops`) : phrase, faits vrais, et à la 3ᵉ fois en deux semaines, une vraie coupure et en parler à quelqu'un.
  · Désamorçage : 11 par situation (`MSG_PLUS` s'ajoute à la FIN de `MSG_X` : les numéros gardent leurs chiffres), 7 par envie (`NV_PLUS`), et pendant un appui de 2 s hors règles une phrase en haut (`HOT`), sans rien bouger ni retarder.
  · Rotation : `fwPick(k, ref)` = même moment, même phrase ; sinon jamais vue d'abord. `msgPick` : jamais les quatre dernières, puis plus souvent celles après lesquelles il a renoncé. Mémoire dans `localStorage tp-mots…`.
  · Il décide : toucher une carte = « Elle me parle » / « Plus celle-là » ; les siennes dans Évolution → Mental → « Tes phrases » (`settings.words` = { ban, keep, own }).
  · Nouvelle phrase : courte, concrète, vraie dans TOUS les cas où elle peut sortir (heure, jour, gain ou perte), pas de « ce soir » ni « ce matin ».
