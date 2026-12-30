# Graphique : bougies, traits, unités de temps, second regard

> Paragraphes écrits au fil des jours. La racine et `beta/` sont identiques depuis le 25/12/2026 : « encore dans la version en service », « dans la bêta seulement » ou « pas encore publié » ne sont plus vrais.
> Ce fichier dit comment ça marche et pourquoi. Quand un comportement change, corriger le paragraphe au lieu d'en ajouter un.

## Le graphique en direct

- `beta/js/23-graphique.js` : graphique en direct (bouton bougies dans l'en-tête). Données cTrader Open API :
  historique `GET_TRENDBARS` (2137), prix en direct `SUBSCRIBE_SPOTS` (2127, événements 2131) sur une connexion
  dédiée, ouverte seulement quand le graphique est affiché. H3 = H1 regroupées par 3 h (UTC). Les ordres passent par `24-ordres.js` (lignes E/SL/TP dessinées par `ordChartDraw`).
  Bougie en cours : l'historique ne la donne pas ; abonnement « bougie en direct » (2135/2136, période de l'UT, H1 pour H3)
  → chaque événement 2131 porte `trendbar` avec ses vrais O/H/B/C (`cvLiveBar`). Repli : construction tick par tick (`tk`).
  TOUT EST EN BAS (24/12, sa demande : « cette ligne soit en bas, plus proche du pouce ») : ligne `.cv-top` = ✕ · instrument repliable (la liste s'ouvre vers le HAUT) · les six UT ; dessous `#cvDock` = outils, « en cours », Ordre. Les bougies vont jusqu'en haut.
    La ligne des UT n'est JAMAIS recouverte et ne bouge pas : trait choisi = `#cvSelZ` remplace les outils ; style, « Entrer sur cette ligne » et « Second regard » s'ouvrent au-dessus d'elle (`#cvSelU`). Ticket ouvert : elle est au bas du graphique. Essais : `tests/auto.py`.
  Glissé vertical dès l'ouverture : un geste nettement vertical (> 12 px) fige l'échelle auto (`CV.ym`) puis la déplace ; « Auto » / double toucher = retour auto.
  GRAPHIQUE SEUL (23/12, 22 h, sa demande : « quand je clique une fois, ça l'affiche en grand sans rien autour », un autre toucher ramène UT et outils) : `cvFull`, `CV.full`. Toucher dans le VIDE seulement (sur un trait = ses réglages).
    En grand : tout se cache sauf bougies, tracés, échelles et « Prix figé » ; un toucher ramène tout et n'attrape jamais un trait. Décidé après 240 ms (un 2ᵉ toucher = retour au présent, sans changer de vue). Fermer le réticule, arrêter l'élan (dans le vide), refermer la liste = seulement ça.
    Ticket ouvert, message à lire, graphique fermé → vue normale. Les boutons qui reviennent sont inertes 350 ms (« Ordre » peut être sous le doigt). Essai : `tests/plein.py`.
  PLACE À DROITE (30/12, 7 h 45, « un peu trop sur la droite contre l'écran ») : `cvRm()` = un cinquième de la largeur (110 px au plus, 5 bougies au moins), la même sur toutes les UT et à tout zoom. Avant : 5 bougies, donc 15 px en W1.
  Fond noir (son choix). Futur : défilement jusqu'à 3 écrans, échelle de temps prolongée (`cvT` = `cvTIdx`, même conversion que les traits).
  Le futur ne compte que les heures cotées (`cvFut`/`cvOpen`) : horaires cTrader du symbole (`schedule`, `scheduleTimeZone`, gardés dans
  CT.cvSyms avec `sv:1`) → week-end et pauses sautés (DAX : vendredi soir → lundi 1ʳᵉ cotation). Sans horaires : fermé ven 21:00 → dim 22:00 UTC,
  sauf si l'historique a des bougies le samedi (BTC). Jours fériés : voir JOURS FERMÉS.
  Traits magnétiques (horizontale, oblique) : meta `cvDraws` { byInst }, inclus dans la sauvegarde JSON (`drawings`).
  Points en temps + prix, donc visibles sur toutes les UT ; couleur = UT de tracé, sauf couleur choisie (`col`).
  Style par trait : `col`, `w` (1-5), `dash`, `lock` (verrouillé : ne s'attrape plus, pas de suppression, le doigt fait défiler).
  Flèches (`arr`) : points libres, sans aimant, reprennent le dernier style (CT.cvArrStyle). Sélectionnée, elle se glisse
  en entier (poignée ✥ au centre, cachée pendant le glissement ; pas de loupe quand on la glisse en entier, à sa demande) ; les bouts ne se modifient qu'en mode « Bouts » (`CV.endMode`) ; taille −/+ dans la barre.

## Lignes, canaux, triangles, niveaux accrochés

- LIGNES, CANAUX, TRIANGLES ET NIVEAUX ACCROCHÉS (22/12, à sa demande) :
  · Canal (`chan` : a, b, `dp` = écart de la parallèle, `ext` 1 par défaut ; un seul geste, la parallèle se pose sur l'extrême opposé, `cvChanFit`, poignée ⇕ = `w`)
    et triangle (`tri` : côté a→b puis côté c→d, `CV.triS` = 1ᵉʳ côté en attente ; prolongés jusqu'à la pointe). Intérieur gris léger SOUS les bougies, seulement s'il le demande
    (`cvDrZones`, `cvFill` : vide au départ depuis le 24/12). `cvEdges(d)` rend chaque bord comme une oblique (`seg`, id « <trait>#0 / #1 », nom `nm`) : tout code qui
    veut « une ligne » passe par `cvEdges` / `lnFind` / `cvLineOf`, jamais par `type === 'seg'`. Le bord choisi = `CV.selEdge`. On n'attrape jamais l'intérieur.
  · RACCOURCIR UN BISEAU OU UN TRIANGLE (29/12, 18 h 15, « Je voudrais pouvoir raccourcir le biseau… Que ce soit paramétrable »). Essais : `tests/longueur.py`. `d.t1` = jusqu'où il est DESSINÉ, le même instant pour ses deux bords.
    Un toucher sur « Raccourcir » coupe juste après les bougies et montre deux carrés à tirer ; au bout = la pointe ; « Entier » remet tout. Roue du plein écran : pareil.
    C'est un DESSIN, comme le `t1` d'une horizontale : `cvEdges` ne raccourcit rien (`tv` sur chaque bord, lu seulement par `cvSegPx`), donc prix, ordres, robot, Confrontation et « quitté » ne changent pas. Tout nouveau code qui DESSINE un bord doit passer par `cvSegPx` ou `cvCut`.
    Un ordre ou le ticket s'en sert, ou il est « Ancien » : montré en entier (`cvCut` rend 0), et il redevient court après. Avant, une figure allait toujours jusqu'à sa pointe.
  · BISEAU OU TRIANGLE (28/12, 9 h 54, « il y a un biseau, pas de triangle ») : même outil, même type `tri` ; `cvEdges(d).fig` lit la forme, `cvFig(d)` rend le nom partout. Deux bords qui penchent franchement du même côté (chacun plus de 20 % de l'ouverture, comme le second regard) = biseau ; bords opposés ou un bord presque plat = triangle. Dans la Confrontation, `d.tri.g` ; coché à la main : « Triangle ou biseau ».
  · Couleurs : `CV_PAL` (11) + `CV_GREY` (6 nuances de gris).
  · Niveaux accrochés : `T.lk` = { price (mode plan), sl, tp } → { did, geo }. Un seul geste partout (fiche, analyse, ticket) : viseur puis toucher une ligne OU un prix
    (les lignes utilisables s'éclairent, `ordPicking` ; tracer une ligne pendant l'attente la choisit) ; glisser l'étiquette sur une ligne l'accroche, ailleurs la détache ;
    ✕ détache. `lkSync` (dans `ordState`) recalcule le prix ; ligne trop courte prolongée seule (`lnReach`). Dans la fiche : champs cachés tLnE/tLnS/tLnT (aLn… analyse),
    JSON { did, geo, inst, v } valable seulement si le prix écrit = `v` (`lkForm`). Entrée de fiche sur ligne → ticket ouvert en mode ligne (`autoK` : contact ou cassure).
    Entrée sur ligne + stop / TP sur leurs lignes : `s.lk`, `slD` / `tpD` recalculés (`lnLkDist`), jamais sous ¼ de `slD0`. Plus loin que `slD0` : le lot baisse (`lnLot`, 29/12) ; chez le robot, encore gardé à `slD0`.
    Robot v1/v2 : il ne connaît que des distances, l'appli ouverte lui renvoie un plan quand l'écart change (`lnReplan` : l'ancien ordre doit être retiré pour de vrai d'abord).
  · `beta/js/27-suivi-lignes.js` : après l'envoi (`orSent[cid].fol`), le stop suit sa ligne (jamais en arrière) et l'objectif aussi, appli ouverte, 1 envoi / 2 min max.
    Arrêt : niveau changé à la main, ligne supprimée, « arrêter » (`CT.orFol[posId].slOff / tpOff`). Fiche : `stopLn` / `tpLn` → `stop0` / `tp0Of` ne comptent pas ça comme un écart.
  · Pendant un glissé d'étiquette l'échelle est vraiment figée (`OR.drag.range` appliqué tel quel dans `cvDraw`). Messages non bloquants sur le graphique.

## Traits par UT

- TRAITS PAR UT (sa règle, 23/12 au soir) : un trait se voit sur son UT et les plus petites, jamais sur les plus grandes, sauf s'il l'a choisi pour ce trait (`vs`, ci-dessous) (`cvDrVis`, partout où l'on dessine, touche ou aimante). Exception de sécurité : un trait dont dépend un ordre
  (`cvBound` : armé, stop / objectif qui le suit, choisi dans le ticket). `cvDrList` reste la liste complète (éléments, sauvegarde, ordres). Style → « UT » change l'UT d'un trait (`data-cvdut`, surtout pas `data-cvut` : c'est la barre du haut).

- VISIBLE JUSQU'EN (`84-suivre.js`, `d.vs`, 30/12, 9 h 01, « tracé en H3 mais possibilité de le rendre visible en D1 »). Trait par trait, rangée `#suRow` au-dessus des trois états. Il garde son UT, sa couleur, son nom. Tout nouveau code qui demande « se voit-il ici ? » passe par `vsI(d)`, jamais par `CV_UTS.indexOf(d.ut)`. Brouillon monté = au propre ; remis en brouillon = `vs` effacé.
- SUIVRE LE PRIX (même fichier, `d.fw`, même message : « lorsque le prix dépasse ces traits… qu'il se dessine tout seul au fur et à mesure »). Essais : `tests/suivre.py`.
  · Fini à 8 bougies du prix ou devant (`SV_NEAR`) = il suit tout seul, 24 px devant la dernière bougie ; fini plus tôt = court, voulu. Bout tiré en arrière = arrêté ; ramené = relancé. Traits d'avant : même règle, mesurée au 30/12 (`SV0`), calculée sans rien écrire.
  · Rien n'est réécrit bougie après bougie (sinon tout paraîtrait modifié à l'échange avec la tablette). `lnAt` lit une oblique ou un canal qui suit au-delà de son bout : Confrontation, point du matin et « quitté » le voient donc. Jamais au-delà d'une pointe.
  · Ordres et robot : aucune différence (`lnLong` prolongeait déjà). Un ordre s'en sert = pas de bouton pour l'arrêter.

## La vie d'un trait

- BROUILLON, AU PROPRE, ANCIEN (`beta/js/69-etats.js`, `vt*`, 26/12, 15 h 42, son accord). Sa demande : pas « comment lire », mais s'ORGANISER ; toutes les UT comptent, le fouillis vient des essais en H3, H1, M15 tant qu'une forme se construit. Essais : `tests/etats.py`.
  · Couleur = l'UT, dessin = l'état. `d.st` : absent = au propre (tous ses traits d'avant), `b` brouillon, `a` ancien, `r` brouillon caché. Flèches et notes n'ont pas d'état.
  · Brouillon : tout trait tracé en H3 et plus petit (`vtNew`), petits points, sans nom, sur SON UT seulement. W1, D1, 4H : au propre dès le tracé. « Cacher » met de côté ceux de cette UT, « Montrer » les ramène (« Ranger / Remettre » le trompait) ; un caché ne compte plus ni dans la fiche ni au point du matin (`rdDraws`).
  · Ancien : « les vieux canaux W1, même quittés depuis longtemps, comptent quand le prix y revient ». En veille = repère au bord droit à son prix du jour, qui se touche. Réveil à 0,35 journée moyenne du prix, veille à 0,6 (`VT_IN`, `VT_OUT`), même mesure sur toutes les UT (`vtDay`).
    Trop court pour avoir un prix aujourd'hui : prolongé à droite (`x0` retient sa longueur, rendue ensuite).
  · « Canal H3 quitté » (`vtLeft`) : trois clôtures de SON UT franchement dehors, ou pointe d'un triangle passée. Proposé, jamais fait seul, un à la fois ; « Garder » se retient (`d.ok`).
  · ORDRES : `vtBound` = `cvBound` + la réserve. Un trait dont dépend un ordre se montre au propre partout, ne se cache pas, ne raccourcit jamais ; `vtReal` l'écrit pour de bon. Ticket ou « J'attends » qui attend une ligne : aucun ancien caché, et un trait tracé là n'est pas un brouillon.
  · Commandes : trois états au-dessus de « Entrer » quand un trait est choisi (`#vtSeg`) ; sans « Entrer » (bougies d'un fichier, cadrage de photo), « 1 2 3 Passages » finit cette même rangée, jamais seul sur la sienne (29/12), bande `#vtBar` au-dessus des UT (absente s'il n'y a rien à dire, ticket ouvert, téléphone couché), un choix de plus dans le menu rond.
  · Halo des W1 et D1 au propre vus d'une UT plus petite, sous les bougies : allumé au départ, Style d'un trait W1 ou D1 → « Halo » (`settings.halo`). Il l'a voulu réglable.
  · Ligne du milieu d'un canal : bouton « Milieu » (`d.mid`), le dernier choix vaut pour le canal suivant. Un dessin seulement : `cvEdges` rend toujours deux bords, donc ni ordre ni passage dessus.
  · Conséquence : M15, M10, M5, M2 ne sont plus en tirets ou en points au départ (`CV_UTD` vide). Ce qu'il a réglé lui-même reste.
  · Refusé juste avant : allumer les traits qui encadrent le prix, barres « bas / milieu / haut », mesure de ses lectures. Ne pas reproposer.

## Historique du graphique

- HISTORIQUE DU GRAPHIQUE (sa question du 23/12, 21 h 15) : aucune limite dans l'appli, `cvMore` remonte par 400 bougies jusqu'à ce que cTrader n'ait plus rien. FTMO en fournit peu (forum cTrader, 2022 : AUDUSD depuis 2020 seulement) ; ce qu'il a sur le DAX n'est pas vérifié.
  Rien ou refus → plage plus courte, puis `cvEndMark` : « Début des données de ton broker » + date, ou « cTrader refuse plus loin (CODE) ». Essais : `tests/historique.py`.

## Couleurs des UT

- COULEURS DES UT : IL LES CHOISIT LUI-MÊME (24/12 à 0 h 52 : « visuellement le foutoire avec ce remplissage, ces couleurs… il faudra que je le fasse à la main »). Quatre palettes refusées (vives, claires, éteintes toutes pareilles, mates distinctes) :
  NE PLUS EN PROPOSER une cinquième. Un trait touché → Style → « Toute une UT » : la rangée UT choisit celle qu'on règle, puis couleur, nuance (5 par teinte, 6 gris), épaisseur, plein / tirets / points, intérieur. Vaut pour tous ses instruments.
  Gardé dans `settings.utSty` (donc dans la sauvegarde), lu par `cvS` ; ordre : le trait, son UT, puis le départ (`CV_DCOL`, `CV_UTW`, `CV_UTD`). Régler une UT fait suivre les traits réglés à part, pour ce réglage seulement ; c'est dit, avec « Remettre » (`cvStyUt`).
  INTÉRIEUR VIDE au départ (`cvFill`), aussi pour les canaux et biseaux proposés par « Second regard » (teintés seulement une fois touchés) : les remplissages superposés faisaient le fouillis. Essais : `couleurs.py`.
  Nom de l'UT au bout droit VISIBLE de chaque trait, un seul par canal ou triangle (`cvNames`), liseré noir, sans se chevaucher. Avant : au point de départ d'une oblique, souvent hors de l'écran, donc aucun nom.
  Prix des traits sur l'échelle : fond sombre et chiffres teintés (`cvTagC`) ; les pavés pleins restent au dernier prix et aux ordres. 
  Légende sous le nom de chaque UT (barre du haut et Style). `d.col`, `d.w`, `d.dash` absents = style de l'UT ; « Auto » remet les trois ; `dash:false` = plein voulu, `'p'` = points. Autre trait touché = le panneau passe à SON UT ; Style rouvert = « Ce trait » d'abord. Palette à la main adoucie (`CV_SOFT` convertit les anciennes couleurs au dessin).

## Second regard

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

## Vieux traits

- VIEUX TRAITS (23/12, 22 h 29, « ça replace légèrement mon canal W1 ») : un trait qui commence avant la première bougie chargée était placé en jours calendaires, week-ends comptés, donc penché (jusqu'à 330 points mesurés en D1),
  puis se recalait quand l'historique arrivait. Maintenant en temps de cotation (`cvPast*`), comme `lnAt` que lisent les ordres. Seul le dessin était faux, jamais le prix des ordres. **Encore ainsi dans la version en service.** Essai dans `historique.py`.

## Le graphique sous le pouce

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

## Le cadre

- L'ÉCRAN NE DÉPASSE PAS (26/12, 18 h 37, ses captures : bas de « Garder » mangé en photo cadrée à la main, sur certaines UT seulement). Mesuré : graphique de 457 × 942 au lieu de 448 × 923. Android agrandit tout ce qui est `position:fixed` dès qu'une page, même cachée derrière, dépasse en largeur ; on voit alors un morceau de l'écran.
  · Verrous : `minimum-scale=1` (balise viewport), `.cv{max-width:100vw;max-height:100dvh}`, `main{overflow-x:clip}`. Ne pas les retirer. Seul dépassement trouvé ici : les onglets de Préparer qui glissent de 10 points, 0,2 s ; pas prouvé que c'était le sien.
  · Piège des essais : `innerWidth` s'élargit AVEC la page. Comparer à la largeur du téléphone, jamais à `innerWidth` (`hasard.py` ne voyait rien pour ça). Son téléphone : 448 × 923. Essais : `tests/cadre.py`.
  · « Échelle auto » et l'appareil photo : côte à côte, sur la même ligne ; l'un au-dessus de l'autre sous 380 px.
  · PAGE AGRANDIE (30/12, 17 h 33, sa capture en sortant du grand écran). Reproduit : deux doigts écartés sur la barre du bas agrandissent toute la page ; page agrandie avant d'ouvrir = coincé, le graphique refuse le geste qui la réduit. Verrous : `.cv,.or-sheet{touch-action:pan-x pan-y}` et `cvZoom` (`maximum-scale=1` tant qu'il est ouvert ; les autres pages restent agrandissables).

## Fluide

- FLUIDITÉ (30/12, 17 h 36, « ça saccade, ça met du temps à s'ouvrir »). Mesuré sur un processeur bridé 6 fois : une image 13 à 19 ms de calcul, puis 5 à 11. Essais : fin de `tests/cadre.py`.
  · JAMAIS de `toLocaleString` dans un dessin ou à chaque prix : `nFr` (01) garde la mise en forme prête, `cvMo` les mois. C'était la moitié du temps.
  · `cvStroke` ne trace que la partie visible d'un trait (une D1 en M15 court sur des dizaines d'écrans, tirets compris). Tout nouveau trait passe par lui.
  · `opHid` : graphique ouvert, les pages derrière ne suivent plus le prix ; `chartClose` les remet à jour.
  · LES À-COUPS (18 h 13, son idée : « c'est la petite vue, surtout l'encadré ») : vrai en partie. Trois causes, 40 à 50 ms d'un coup, 10 à 13 après : la petite vue refaite en entier 4 fois par seconde (deux couches depuis : `miBase` seulement si quelque chose change, `miFrame` à chaque image) ; l'Accueil refait derrière (`renderHome` attend `chartClose`) ; l'anneau animé caché (`body.cv-lock … animation-play-state`).
    Changer un élément n'importe où fait recalculer le style de TOUTE la page (`body:has(…)`) : pendant que le graphique est ouvert, ne toucher qu'au texte (`firstChild.data`), pas à `innerHTML`.
  · Ouverture : dessin dès les bougies reçues (avant, après deux réponses de plus), et `cvEarly` les demande à la connexion des ordres si elle est ouverte.
  · Trouvé en passant : après une absence plus longue que 400 bougies (13 h en M2), les vieilles bougies étaient collées aux neuves, trou caché. Corrigé dans `cvLoad`.

## Menu rond et neuf UT

- MENU ROND ET NEUF UT (24/12, 13 h 27, à sa demande ; `beta/js/47-menu-rond.js`, `23-graphique.js`). Essais : `tests/rond.py`.
  · En plein écran, toucher un trait ouvre une roue (`#cvRo`, `RO`, `roTap`) : Allonger (Raccourcir / Infini pour une horizontale, Bouts pour une flèche, Raccourcir / Longueur pour un biseau ou un triangle), Dupliquer, Verrouiller / Libérer, Supprimer (« Remettre »), Réglages = vue normale.
    Le graphique garde toute la place. Chaque choix appuie sur le bouton de `#cvSelBar` : aucune règle en double. Toucher ailleurs referme, puis le vide ramène l'écran. Inerte 220 ms à l'ouverture (près d'un bord, un bouton peut naître sous le doigt).
    Remplace la règle du 23/12 « en grand, un toucher n'attrape aucun trait ».
  · 4H, M10, M2 : dans le GRAPHIQUE seulement (`CV_UTS`, neuf). Fiches, analyses, robot et photos automatiques gardent les six (`CV_UT6`) ; `utNear` donne la plus proche (4H → H3, M10 → M15, M2 → M5) pour ranger une photo, compter les passages, le poids d'un niveau.
    La clé est « 4H », JAMAIS « H4 » : `h3Mig` transforme tout « H4 » en H3 à chaque ouverture. Dans un sélecteur : `[data-cvut="4H"]`, avec guillemets. Teintes de départ ajoutées pour ces trois-là seulement, il les règle lui-même.
  · Barre : neuf UT sur toute la largeur (44 px à 412) ; ✕, instrument, crayon, en cours, Ordre dessous. Le crayon remet en main le dernier outil (`cvToolSet`, `localStorage.cvTool`) ; les cinq outils prennent la rangée tant qu'on trace, « Fini » la rend. Ticket ouvert : crayon et instrument en haut à gauche.

## Le graphique sous le doigt

- LE GRAPHIQUE SOUS LE DOIGT (28/12 au soir, sa demande : « en grand, ça la sélectionne sans m'ouvrir le rond », « je préfère Dupliquer », et rendre les outils plus faciles). Essais : `tests/aise.py`, avec de vrais touchers (CDP).
  · Cause du rond absent : un toucher pendant l'élan (`quiet`) passait par le chemin de la vue normale. Maintenant `roTap` d'abord, toujours. Aussi : bout carré d'un trait déjà choisi, deux touchers rapides à deux endroits (`dbl` seulement à moins de 44 px), un autre trait touché = sa roue. Toucher : 20 px autour (`CV_TAP`) ; glisser ou viser pour un ordre : 16, inchangé.
  · `cvInert` : UN TOUCHER NE PRESSE PAS UN BOUTON NÉ SOUS LUI. Un trait touché en bas de l'écran ouvrait le ticket (« Entrer sur cette ligne ») ou passait en « Ancien », car ses réglages apparaissent là. Tout panneau qui s'ouvre sous le doigt doit l'appeler. Encore ainsi dans la version en service (v22).
  · Un trait choisi ne bouge qu'après 7 px (`CV_GO`, `ed.go`) : avant, un doigt qui tremble changeait son prix. Geste repris par le téléphone (`pointercancel`) = le trait revient (`cvEdBack`), rien n'est tracé.
  · Deux doigts : zoom même avec un outil en main ou un doigt sur le trait choisi (2ᵉ doigt dans les 350 ms, `CV.join`) ; et le graphique suit les deux doigts quand ils glissent.
  · Réticule : reste au lever, se pousse de n'importe où sans être sous le doigt, un toucher le ferme. Sa case dit aussi la taille de la bougie et la distance au prix, en points.
  · Trait choisi en bas : l'échelle remonte juste assez pour le voir au-dessus de ses réglages (`cvSelSee`), et revient après (`cvSelBack`), sauf s'il l'a bougée.
  · « Annuler » (`78-annuler.js`) : 8 s après chaque geste sur un trait, 20 pas. Branché dans `cvDrSet`. JAMAIS sur un trait dont dépend un ordre, une réserve ou une position.
  · Barre et roue : mêmes mots (Dupliquer, Verrouiller / Libérer, Supprimer, Raccourcir / Infini). Une phrase devant la rangée des UT du Style : essayée, retirée, elle agrandissait la palette (il la veut petite).

## Mieux lire : mesurer, zone, petite vue

- MESURER, ZONE, PETITE VUE (28/12, 21 h 41, son « Les 3 » et « la petite vue, je pourrais l'activer et la désactiver facilement ? »). Essais : `tests/lire.py`.
  · MESURER (`80-mesurer.js`) : la règle à côté de l'appareil photo, ou « Mesurer d'ici » au réticule (en grand aussi). Points, bougies, durée. Un outil (`CV.tool = 'mes'`) qui n'enregistre rien et n'est jamais « dernier outil ». S'en va en changeant d'UT.
  · ZONE (`79-zone.js`, `type: 'box'`, septième outil) : deux coins opposés aimantés ; `ext` = jusqu'au bord droit (« Infini »), son dernier choix vaut pour la suivante. Brouillon / au propre / ancien, note, style, roue : comme un trait.
    ORDRES : ses deux bords sont deux horizontales (`cvEdges`, « #0 » le haut, « #1 » le bas) : ticket, stop, objectif, robot v6 et v7 n'ont rien à apprendre.
    LECTURE : une seule ligne, son milieu, avec sa demi-hauteur comme tolérance (`cvReads`, `bxMid`) : passages, Confrontation (support ou résistance, entrée dedans = « sur ton entrée »), point du matin. Tout nouveau code qui LIT des traits passe par `cvReads`, tout code qui TRADE une ligne par `cvEdges`.
    `cvIsZone` veut dire canal / triangle / biseau, PAS cette zone (`cvIsBox`).
  · PETITE VUE (`81-petite-vue.js`) : fermée au départ. « Vue D1 » en haut à gauche l'ouvre, un toucher dessus la referme, son nom change l'UT (gardé par UT, `CT.cvMi`). Ses bougies (`rdBars`), ses traits au propre, le cadre clair = ce qu'il regarde en grand. Reste en grand si ouverte ; absente du ticket, des photos et en W1.
  · Case du réticule : sous la petite vue ; en bas si le réticule passe là. Réticule posé = les autres boutons du graphique s'effacent.

## Le graphique se range

- LE GRAPHIQUE SE RANGE (29/12, 16 h, son « Oui, mais avant fais quelques tests de ce type »). Essais : `tests/ranger.py` (40 échecs sur la version d'avant).
  · `cvBare(all)` (23) : trait choisi, réticule, style, liste des marchés, question en suspens (`mvOff`), note en cours s'en vont. Appelé quand le ticket s'ouvre (`ordOpen`), quand il commence à attendre un niveau (`ordPickRoom`), par « J'attends » et par la photo. Fermer le graphique fait pareil.
    `all` = l'outil en main aussi. Ticket déjà ouvert : flèche et note sont reposées, un outil qui trace une ligne reste (tracer la ligne du stop = la choisir).
    Avant : après « Entrer sur cette ligne », la barre du trait cachait 30 % du graphique ; en visant son stop on touchait « Dupliquer » ou « Supprimer ». Le trait déjà choisi ne pouvait pas devenir le stop. Le réticule mangeait le premier toucher.
  · Réticule ouvert par un doigt trop lent pendant qu'on vise : le toucher suivant pose le niveau.
  · Échelle à la main sans un quart d'écran libre du côté du stop ou de l'objectif : elle redevient automatique. Sinon la sienne reste.
  · Tout nouveau panneau posé sur le graphique : le fermer dans `cvBare`, et une ligne dans `tests/ranger.py`.

## D'un marché à l'autre

- GLISSER SUR LE NOM DU MARCHÉ (28/12, 23 h 49, son « Fais le numéro 3 » ; `uiInit`, `46-ut-palette.js`). Essais : `tests/marche.py`.
  · Ses instruments au-dessus du doigt, un cran tous les 44 px, dans l'ordre de la liste. Levé = on y va, même UT ; doigt remonté sur le graphique = on reste. Un toucher ouvre toujours la liste.
  · Le graphique ne change qu'au LEVER (les UT, elles, changent pendant) : le ticket ouvert suit le marché, il ne doit pas en traverser trois.
  · Ticket ouvert, téléphone couché ou tablette : le crayon et le marché tombaient derrière, hors d'atteinte ; sur tablette couchée, les boutons d'un trait choisi étaient sous la ligne des UT. Corrigés le 29/12, surveillés par `etatsgraph.py`.

## Graphique plus fin

- GRAPHIQUE PLUS FIN (25/12, 16 h 43, sa demande : « le code couleur, la grosseur… lisible au maximum. Pour l'instant c'est trop gros »). SES couleurs d'UT n'ont pas été touchées (interdit d'en proposer).
  · Traits affinés d'un tiers environ (`CV_UTW`, `CV_W` : un choix d'épaisseur déjà fait garde son rang, en plus fin), noms d'UT 10 px et jamais sous l'appareil photo, échelle 54 px au lieu de 66 (`CV_AX`), textes 10 px, axes plus discrets,
    bougies un ton plus calmes (`cUp` / `cDown`) que le dernier prix (`up` / `down`), étiquettes et flèche d'entrée plus petites. Les étiquettes `⇕` à tirer gardent 26 px.
  · Décimales selon le zoom (`cvDec`) ; niveau d'ordre exact sans zéros inutiles (`cvFit`). Le prix exact reste dans le ticket et la carte. Prix de la grille masqué sous une étiquette (`gl`).
  · Boutons du bas 44 px au lieu de 50, « Second regard » et appareil photo réduits mais touchables plus large (`::after`).

## Montrer l'endroit

- MONTRER L'ENDROIT (`83-montrer.js`, `mf*`, 30/12, 7 h 11, « ça peut s'illuminer un temps pour que je vois direct ? Le trait puis un rond qui me montre l'endroit exact »). Essais : `tests/montrer.py`.
  · Depuis « Pendant ton absence » : le reste s'assombrit, le trait s'allume de gauche à droite, un rond se referme sur la bougie, avec le mot et l'heure de la carte. 6 s, puis plus rien. Couleur = celle du dessin de la carte.
  · La carte dit l'heure de CLÔTURE d'une cassure (7 h 30) ; le rond est sur la bougie qui a cassé (ouverte à 7 h 15), donc `ev.at - P`. Une touche, elle, est datée de l'ouverture. Sur une grande UT : la bougie qui contient ce moment.
  · Attend les bougies de la bonne UT (`mfReady`). Moment hors de l'écran : le graphique y va. Ligne seulement proche : pas de rond.
  · FLUIDE (30/12, 10 h 46, « elle fait ralentie un peu ») : un calque `#mfL` au-dessus du graphique, trait lumineux dessiné une fois, ensuite `transform` et `opacity` seulement. Ne jamais redessiner le graphique à chaque image pour un effet (avant : 128 images sur 180 sur un processeur bridé, maintenant 177).
  · Dessin seulement : rien d'enregistré, jamais sur une photo ; un ticket, un outil, une autre UT l'arrêtent.

## Notes écrites

- NOTES ÉCRITES (`63-notes.js`, `nt*`, même message : « marquer une annotation en texte pour que j'explique et que je le vois sur le graphe »). Essais : `tests/notes.py`.
  · Dernier outil du crayon. `type: 'txt'` dans `cvDraws` : `a` = l'endroit (aimanté), `s` = le texte (240 signes), `ox` / `oy` = place du texte en pixels par rapport à l'endroit, choisie une fois (`ntPlace` : le moins de bougies et de traits cachés), puis à lui.
  · Sur SON UT : texte entier (4 lignes, tout une fois touchée) ; UT plus petites : une bulle, un toucher la lit ; plus grandes : rien (sa règle des traits). Toutes les UT, pas seulement W1 à H1.
  · Toucher encore = réécrire ; glisser le texte ou le rond ; quitter le graphique garde ce qui est écrit ; texte vidé = note effacée avec « Remettre ».
  · PAS une ligne (`cvEdges` = []) : ni passage, ni ordre, ni robot, ni élément. `ntFree(d)` = flèche ou note, à exclure partout où l'on veut des lignes. Texte jamais mis en HTML ; un fichier reçu est filtré (`ntClean`).
  · LE MOT D'UN TRAIT (27/12, 21 h 40, « je la voulais sur le trait, là où il y a marqué D1, W1, et que ça suive ») : `d.nt`, 80 signes, une ligne, tout trait sauf flèche et note. « Note » dans `#cvSelBar` et dans la roue du plein écran (on y reste pour écrire). Essais : `tests/notetrait.py`.
    `ntLab` prolonge le nom de l'UT : penché avec le trait (jusqu'à 60°), placé avant les autres noms, jamais sur un autre ; trop court = une bulle ; trait touché = tout le mot. Même UT que le trait, sur les photos, copié avec lui, dans les fichiers de tracés (`xtTrait`), redit dans la Confrontation quand la ligne est près de l'entrée. Vidé = enlevé, avec « Remettre ».
    Canal, triangle, biseau : une note PAR LIGNE (22 h 39, « haut du canal » et « bas du canal »), `nt` / `nt1`, celle de la ligne touchée (`ntKey`, `CV.selEdge`), avec ce mot tout prêt en premier ; la ligne du bas écrit dessous.
    La note posée (sixième outil) reste, pour expliquer un endroit qui n'est pas un trait.
  · Clavier : `mousedown` empêché sur le graphique, sinon la fin du même toucher le refermait ; case posée au-dessus du clavier par `visualViewport`. Pas essayé avec un vrai clavier Android.
