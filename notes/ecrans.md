# Écrans : Accueil, Préparer, Journal, Évolution, Réglages

> Paragraphes écrits au fil des jours. La racine et `beta/` sont identiques depuis le 25/12/2026 : « encore dans la version en service », « dans la bêta seulement » ou « pas encore publié » ne sont plus vrais.
> Ce fichier dit comment ça marche et pourquoi. Quand un comportement change, corriger le paragraphe au lieu d'en ajouter un.

## Les écrans d'accord entre eux

- UNE CHOSE = UNE ALLURE (29/12, étape 3 : « cohérence, fluidité visuelle et interactive »). Relevé sur 42 vues avant de toucher à quoi que ce soit. Style en fin d'`app.css`, essais : `tests/accord.py`, à relancer pour tout nouvel écran.
  · RETOUR AU TOUCHER : une seule règle pour tous les boutons (la touche s'éclaire). Avant, 187 ne bougeaient que d'un pixel (fiche, Mon état, Réglages, outils du graphique). `.or-hold` garde le sien.
  · BARRE DU BAS : même hauteur partout (`--navh`, 65 px) ; elle changeait de 5 px d'un écran à l'autre et coupait le bas des boutons de la fiche. Une autre barre au-dessus = « Préparer » redevient un onglet comme les autres. En « Stop » aussi (30/12) : relevé et transparent, il laissait voir la page dessous. Jamais d'opacité sur ce qui dépasse de la barre.
  · TOUCHE DE SYNCHRO (30/12) : `ctNowRow` (22), la même pour « À relier » et « Pas en direct » : taille fixe, le dessin tourne, « Vérification… » s'écrit à gauche. Toujours la rendre après `ctSyncNow` : sans réseau, rien n'est redessiné. Pas de marge négative dans un `.hl-b` (il coupe ce qui dépasse). Contrôle de tous les écrans : `tests/coupe.py`.
  · « x conforme(s) sur y jugés » (`confTxt`, 09) : un trade sans bilan n'est pas jugé, et ne met pas la carte en rouge.
  · ONGLET OUVERT = gris-bleu clair (Évolution, Mon état, comme Préparer) ; le bleu plein est pour ce qu'on touche. Le Journal garde ses couleurs : elles disent un état.
  · FICHE EN ÉCRITURE : elle était restée dans l'ancien style. Mêmes touches et mêmes champs que Préparer, plus de cadres dans des cadres. Une étape s'ouvre EN HAUT : le nom et le retour restent visibles (avant, cachés sous l'en-tête). « ‹ ③ » est devenu « ‹ Sortie ».
    Enlevé, parce que dit ailleurs sur le même écran : « prise avant exécution » quand c'est le cas (« après » reste affiché), « Lignes conformes (5) » sous « 5/5 conformes » (une seule ligne, qui s'ouvre), l'heure et l'écart d'entrée répétés dessous.
  · NIVEAUX : Stop, Entrée, Objectif, mêmes mots, même ordre, rouge / bleu / vert. « TP » reste pour les noms de réglages (« TP fixe », « Stop / TP ») et dans le film, où la place manque.
  · RÉSULTAT EN DIRECT : une décimale partout (`rL`), en blanc. Les derniers résultats en vert ou en rouge (carte ouverte, clôture, statistiques) sont blancs aussi.
  · UNE IDÉE = LA MÊME CARTE dans Préparer et dans le Journal ; la distance à l'entrée est bleue. Fiche d'une idée : le ratio n'est plus répété sous la barre, « Rien d'écrit » seulement si l'idée est vraiment vide.
  · ÉVOLUTION : le titre pouvait dire « Ta discipline baisse » au-dessus d'une dernière barre pleine. Dernière barre à contresens (2 positions au moins, 20 points d'écart) = « Un creux, puis tu repars » / « Mieux, puis un écart ».
  · FILM : sa place est gardée pendant qu'il arrive (`fmH`, la hauteur du dernier) ; la suite de la fiche descendait de 330 px sous le doigt.
  · Aucun texte sous 12 px, aucune touche sous 40 px (petits écrans : la même surface), sauf les commandes serrées du graphique et du ticket. « : » jamais en début de ligne : espace insécable (`\u00a0`) dans les phrases.

- RETROUVER SA PLACE, MÊMES MOTS (01/01, sa demande : « incohérences d'utilisation, d'affichage, d'écriture et de navigation »). Essai : `tests/retrouver.py`.
  · RETOUR : une fiche ou une idée ouverte depuis l'Accueil, Évolution ou Préparer y ramène en UN retour, à la même hauteur (`navDetail`, `navBack`, 08 ; `history.state.from`). Avant : la liste du Journal, puis un deuxième retour. Le bouton dit « Retour » dans ce cas, « Liste » depuis le Journal. Toute nouvelle fermeture voulue par lui = `navBack`, pas `closeDetail`.
  · RÉPONSES PAS ENREGISTRÉES (`89-reponses.js`) : une fiche quittée sans « Enregistrer » perdait tout sans le dire. Gardées à part, remises à la réouverture, champ par champ, sauf si la fiche a changé entre-temps. La fiche elle-même n'est jamais écrite sans lui.
  · PAS ENCORE PRISE : le bouton du bas dit « Modifier la préparation » (avant : « Compléter le bilan »). « Aller plus loin » n'est plus montré en lecture : rien ne s'y enregistrait.
  · DEUX CHIFFRES POUR UNE LIGNE D'ARRÊT : Réglages disait −750 €, l'Accueil −300 € (droit d'exposition). Réglages ajoute « Aujourd'hui, à … ».
  · MON ÉTAT : « tendu » était écrit en face de 5, qui est « Calme ». Chaque mot est à la hauteur de sa zone (`stateKey`), et le mot allumé est celui du titre.
  · « Ai-je un vrai avantage ? Forte proba… Casino » restait dans la fiche d'une position sans confrontation : remplacé par les faits du graphique (il ne veut pas noter une probabilité).
  · MOTS : « Stop » partout, plus « SL » (« TP » reste) ; « Plan respecté ? Oui / En partie / Non » aux trois endroits ; « Lecture gardée, sans niveaux » aux quatre ; « Support ou résistance », « Triangle ou biseau » ; « Version courte » et non « Contexte calme » dans la Confrontation (l'en-tête pouvait dire « 2 situations » juste au-dessus). Stop, Entrée, Objectif dans cet ordre aussi pour les idées de l'Accueil et les ordres qui attendent.
  · AFFICHAGE : barre de Préparer qui sortait de l'écran sur une fiche rouverte ; « Annuler » du graphique posé sur la liste des marchés ; consigne posée sur « Vue D1 » ; « Touche une tendance » dans l'étape Trade ; € et milliers manquants ; « 27 % » dit de quoi.

- COMPTER SANS MENTIR (01/01, sa capture : une perte propre, et « 0/1 position gagnante » juste au-dessus). Essai : `tests/retrouver.py`, rejoué avec zéro, une, plusieurs positions.
  · Zéro se dit « aucune », une seule dit ce qu'elle est (`winTxt`, 01-base). Jamais « 0/1 », « 0 gagnante », « (s) ». Une gagnante = `jUp` PARTOUT (le R d'abord), pas le montant.
  · Page d'une idée qui a donné UNE position : plus de résumé, la ligne suffit. Étiquette « Devenue une position », bouton « Préparer une autre position » (avant : « C'est arrivé » et « Préparer maintenant »).
  · On compte des POSITIONS (« 8 sur 20 positions propres »), on PARLE d'un trade (« ce trade », « 100 € par trade »). « Dans tes règles » partout, plus « conforme » pour une position.
  · Une règle que rien n'a encore jugée : barre grise (elle était rouge) et pas « Tes 5 règles tiennent » tant que des bilans manquent.
  · Objectif atteint puis prix plus loin = « Objectif atteint », plus « Coupé trop tôt » (`tkOf`, clé `tp`).
  · Entrée dépassée par le prix : « Pas prise » est le bouton plein, « Passer l'ordre » s'efface. Il marche toujours.
  · Évolution, détail des sorties : en R ; l'argent seulement si « Montrer les montants en argent » est allumé, toujours avec sa devise.
  · « 1er janvier » : `toLocaleDateString` et `toLocaleString` en 'fr-FR' sont corrigés dans 01-base. Une date d'événement = `evWhen`. Un négatif s'écrit « − », jamais « - » (`frN`).
  · « l'appli », « courtier », « avantage » (plus « proba »).

## Le « ? » et le guide

- LE GUIDE (30/12, sa demande du 29/12 : « une partie bien intégrée et une partie hors app avec des explications et des captures »). Deux niveaux, jamais mélangés :
  · LE « ? » (`82-aide.js`) : ce qu'il a sous les yeux, trois lignes au plus. Un par écran, en tête ; il suit la carte ouverte dans la Confrontation (`gdHere`), la case ouverte dans le ticket (`gdTicket`), et dans « En cours » il ne parle que de ce qui y est (`gdPoRows`), ou du réglage ouvert.
    OÙ (30/12, son accord) : Confrontation, ticket d'ordre, « En cours ». Nulle part ailleurs : un écran qui montre ou se remplit s'explique par ses mots. Réglages = une phrase sous CHAQUE option (`aide.py` échoue s'il en manque une) et l'entrée vers tout le guide (`#setGuide`, `gdAll`). Un autre dans le coin d'un verdict (`.gd-w`, montré par le style seul) : une ligne dessous empêchait le verdict de tenir en entier à l'écran (`enchaine.py`).
    Il ne souffle JAMAIS la réponse qui passe (« Ta tête », « Si ça tourne mal », « Le miroir ») : la question ne vaudrait plus rien. Les règles entières sont dans la fiche, qui se lit à froid.
  · LA FICHE (`beta/guide/*.html`, une par écran, `guide.css` et `guide.js` communs) : adresse à elle, et ouverte par-dessus l'appli (cadre dans la feuille `.gds`), jamais à sa place : changer de page arrêterait l'appli, donc ce qu'elle surveille.
    Dans le cadre, aucun lien n'ajoute à l'historique (`guide.js`) : un seul « retour » rend la fiche de trade.
  · CAPTURES : `python3 outils/guide-images.py` les refait toutes, avec des données inventées et les numéros posés sur les vrais boutons. Jamais une capture à la main ni venue de lui : dépôt et page publics.
  · POUR QUE LE GUIDE RESTE VRAI : `tests/aide.py` échoue si un mot de l'appli cité (`<b class="q">`) n'existe plus, si un lien est mort, ou si une capture ne ressemble plus à l'écran. Une RÈGLE changée ne se voit pas toute seule : changer une règle = relire sa fiche.
  · RECHERCHE (`guide/index.html`, `guide.js`) : elle lit les fiches elles-mêmes (titres, paragraphes, listes, tableaux), rien à tenir à jour. Ouvert depuis Réglages, le cadre s'appelle « liste » : c'est ce qui laisse voir « ‹ Le guide » dans une fiche.
  · AVANT DE DIRE « COMPLET » : comparer aux titres de TOUTES les notes et à chaque onglet de l'appli. Le 30/12, « complet » annoncé avec sept fiches : il a vu tout de suite trois oublis, et trois écrans n'avaient pas de fiche.
  · Nouvelle fiche : une page, une carte dans `guide/index.html`, ses captures dans le script. Écrite d'après le code, pas d'après les notes.
- HORS LIGNE (30/12) : `sw.js` rangeait TOUTE page ouverte à la place de l'appli dans la copie hors ligne (vu avec `test-api.html` : hors ligne, l'appli ne s'ouvrait plus). Corrigé dans `outils/publier-beta.py`, essayé dans `aide.py` ; en service à la prochaine publication.

## Allègement du 22/12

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
  · Brouillon du ticket : la clé contient les niveaux de la fiche (fiche modifiée = nouveaux niveaux). « Préparer » du ticket libre emporte ses niveaux (`ordToPrep`) et ses réponses (`sfToFiche`, 36) ; pareil pour une entrée armée sans fiche.
    Le lieu est coché dans « Où es-tu ? », sa question ouverte, corrigible ; un lieu déjà répondu n'est pas touché, et ce que l'appli lit sur ses traits passe devant (son lieu s'y ajoute). « Que fait-il » et « ce qui te pousse » sont seulement REDITS
    (`tFx.tk`, 6 h) : la fiche ne pose plus la première, et l'envie dite dans le ticket n'est pas cochée à sa place dans « Ta tête ».
  · Fiche d'une position cTrader : entrée, lot, heures, sortie, résultat, BE / partiel / suiveur en lignes de faits (`.ct-facts`, « corriger » pour ouvrir, `emFacts`) ;
    « en profit ? pic ? » rempli par les bougies M1 (`ctPeakScan`, 0,1 à 0,5 R = la question reste).
  · SÉCURITÉ : après un toucher sur le graphique, le ticket ignore 450 ms de clics (`ordTapGuard`) : il change de taille sous le doigt, le même toucher tombait sur « Vendre ».
    Sens contraire à la fiche = alerte lourde.
  · Non géré : les niveaux d'« entrée fractionnée » ne partent pas avec l'ordre (dit dans le ticket) et une 2ᵉ position ouverte à part est comptée sans fiche.

## Onglets

- ONGLETS (22/12 au soir, à sa demande) : Préparer · Graphique · Accueil · Journal · Évolution, icônes au trait dans `index.html` ; Réglages = bouton de l'en-tête (`go('backup')`, onglet sur écran large).
  « Graphique » (`data-page="chart"`) n'est pas une page : il ouvre `chartOpen()` par-dessus l'écran en cours, « retour » y ramène. Point bleu = position en cours, Préparer et Graphique
  pâlis en Stop sans position ouverte (`navSync`, jamais bloqués). Plus de bouton Graphique dans l'en-tête ni sur l'Accueil (doublons).
  · L'écran « Exécutée » N'EXISTE PLUS (ni `#exec`, ni les champs `x…`, ni le sas « Es-tu déjà dans le marché ? » ; `settings.sasLog` gardé). Ce qui le remplace, `beta/js/32-position-ailleurs.js` :
    position cTrader ouverte = fiche créée seule (26) ; déjà clôturée = une touche, « Créer sa fiche » (`nxFromCt` → `opAdopt` + `ctApplyPatch`) ; prise ailleurs ou sans cTrader = feuille `.nxs`
    (bas du Journal, et Accueil si cTrader n'est pas branché) : le strict nécessaire, le reste se remplit dans la fiche.
  · Fiche prise sans préparation : « Ce que montre le graphique » (faits, raisons, temps de vie ; `cFx`, préfixe `c`) au lieu de « Ai-je un vrai avantage ? », et plus de comparaison à un plan qui n'existe pas (`renderSnap`).

## Accueil

- L'ACCUEIL SANS ATTENTE (31/12, 9 h 20, « une position en cours, l'appli a un temps de latence pour aller dans Accueil »). Processeur bridé 6 fois, 36 traits dont des obliques de 6 jours à 2 ans et demi : 2,6 s à l'ouverture, puis 0,27. Essais : `tests/vite.py`.
  · « Pendant ton absence » : `lnSchedMs` recomptait chaque semaine depuis l'origine de l'oblique, pour chaque bougie. Maintenant les semaines entières d'un coup, et le résultat gardé ; `MN_C` ne rejuge que si une bougie, un trait ou un jour fermé change (30 s au plus). Le graphique et les entrées sur oblique y gagnent aussi, au même chiffre près.
  · PIÈGE : le faux serveur n'envoie pas d'horaires (`sched`), donc cette lenteur ne se voyait pas ici. `vite.py` les pose (`HOR`) : faire pareil pour toute mesure.
  · Prix en direct (2 fois par seconde, position ouverte) : ajouter ou enlever UN élément n'importe où recalcule le style de toute la page (une centaine de `:has(` dans `app.css`), 50 à 65 ms à chaque prix. `liveSet` (26) change les valeurs sur place. Tout ce qui suit le prix passe par lui, jamais `innerHTML`.
  · Position ouverte = bougies redemandées chaque minute au lieu de toutes les 5 (`rdBars`), donc Accueil refait 5 fois plus souvent : c'est pour ça qu'il le voyait surtout là.
- ACCUEIL (`beta/js/28-accueil.js`, refonte du 22/12, à sa demande : visuel, pratique, envie de venir). `renderHome` est là, tout en `hm*`, style en fin d'`app.css`.
  · PLUS LISIBLE (28/12, 12 h 45, sa demande). Avant : 1 550 à 2 650 px de haut, « À faire » sous la position ouverte, exposition dite deux fois, « Ton cap » à moitié vide. Maintenant, au calme, verdict, attention, plan et actions tiennent sur le premier écran (448 × 867).
  · Ordre : date + pastille cTrader · protocole · ANNEAU à gauche, verdict à côté (même place avec ou sans position) · positions ouvertes (`#hLive`, `#lane-live`) · une carte d'attention (`#hWatch`) · pause ·
    À FAIRE (`#hTodoSec` : `#hTodo`, une ligne par tâche, `#lane-<clé>`, puis les rappels `#hRemind`) · plan du jour · « Nouvelle idée » + Mon état, J'ai envie, J'arrête · Ta progression (UNE carte `.hz` : 7 jours, 20 cases, sa règle).
    Rien qui presse (idées en cours, relecture de la semaine) = À faire passe APRÈS les actions (`.late`, `hmTodoTop`). Toutes les lignes sont fermées au départ : on voit la liste avant d'ouvrir.
  · Enlevé : la phrase sous les 7 jours (les ronds le disent), « 80 € exposés » dans la carte d'une position seule quand la jauge de l'anneau le dit (sans ligne d'arrêt réglée, il reste), « 3 positions max » dans l'attention, le chiffre de l'anneau en Stop (une icône).
  · PIÈGE : `_hit` (un bloc touché se redessine toujours) se pose sur le bloc écrit par `hmSet`, pas sur l'enfant direct de l'Accueil ; sinon un bouton « Je regarde… » reste bloqué. Essais : `accueil.py`, 24 cas de place.
  · L'anneau (`hmRing`) = un segment par position permise (`dayMaxPos`). Il est ENTIER le matin et s'use : plein = disponible, fin = utilisé (✓ / ✕ / horloge = bilan à faire), bleu = en cours.
    Règle de fond : rien ne récompense le nombre de trades (étude OSC : des points pour trader → 39 % de trades en plus) ; un jour sans position est un jour tenu. Pas de prix qui défilent ni de gain en €.
    Position ouverte = anneau plus petit (`.mini`). Toucher l'anneau = d'où viennent les chiffres (`hmInfoHtml`).
  · « Clore ma séance » SUPPRIMÉ (plus de `syncLog` lu ; données anciennes gardées) : cTrader sait seul ce qui est ouvert, clôturé ou à relier → pastille `hmSync` (à jour / n à relier / injoignable), toucher = synchro.
  · Verdict : `hmVerdict` (ok / warn / bad). En Stop : ni « Préparer » ni « Graphique » proposés, « Relire mes positions du jour » si le jour a des positions.
  · Parade du plan affichée une seule fois : dans la carte d'attention si l'obstacle arrive (`hmRuleNow`), sinon dans la ligne du plan. Bilans attendus sous 48 h = 1ʳᵉ ligne d'À faire (`bil`).
  · `hmSet(id, html)` n'écrit que si ça change (panneau ouvert et animations gardés) ; jamais de redessin pendant une saisie (`hmTyping`) ni un appui maintenu. L'ouverture des lignes est posée APRÈS le rendu (`hmLaneShow`).
    Aller à une ligne depuis ailleurs : `hmGo('live' | 'ct' | …)` ; `goHomeTo(id)` ouvre la ligne qui contient la fiche.

## Préparer

- HORAIRES DES MARCHÉS (01/01/2027, 22 h 46, sa photo de cTrader : « je voudrais pouvoir voir ça sur l'app… je veux aussi Dax et DJ » ; `91-horaires.js`, `mk*`). Essais : `tests/horaires.py`.
  · L'Accueil : une ligne sous la date, trois marchés, ce qui change ensuite. Pas d'horaires reçus = pas de ligne. Pause de 30 min au plus (BTC chaque soir) : dite dans la dernière heure seulement. COULEURS (02/01, 10 h 12, sa demande) : vert ouvert, rouge fermé (nuit, week-end, férié), orange maintenance ; texte orange sous un point vert = fermeture annoncée dans les 24 h. Une heure du jour même s'écrit avec « à » : « ouvre 12 h » se lisait « dans 12 h ».
  · La feuille : sept jours à toucher, les trois marchés sur la même bande de 24 h (vert ouvert, rouge sombre fermé, rayé orange = maintenance, rayé rouge = férié, trait blanc = maintenant), puis « Fermetures prévues » sur 60 jours. Hauteur du jour le plus long gardée : rien ne bouge sous le doigt.
  · `schedule` et `holiday` du symbole, relus toutes les 6 h et à l'ouverture (`CT.mkH`, par compte). Affichage seulement : les ordres gardent `lnSchedMs` et `fmHol`.
  · À VÉRIFIER sur ses vraies données : mêmes heures que la fiche cTrader. Différence sur le week-end du BTC = séance à cheval sur la semaine, que `cvSymbol` (23) jette (`fin > début`) alors que la feuille la garde : corriger alors `cvSymbol` aussi, et le robot.
- PRÉPARER (depuis le 24/12 au soir : UNE seule fiche, voir « UNE IDÉE = UN SEUL FIL » ; tout ce qui est dit plus bas du formulaire Analyse, `ap*`, `#aFormTabs`, n'existe plus) (`beta/js/29-preparer.js`, refonte du 22/12, à sa demande : même esprit que l'Accueil). Mise en page seulement : les RÈGLES restent dans
  `updatePrepareStatus` / `renderWork` / `renderConfront`. Tout en `pp*` (position) et `ap*` (analyse), style `#prepare …` en fin d'`app.css`, sans cadres imbriqués.
  · LA PISTE (`#pTabs`, `#aFormTabs`, classe `.pt`, `ppTrack`) : un segment par étape, qui se REMPLIT (`ppRatios`, `apRatios`) ; l'anneau de l'Accueil s'use, la piste se remplit : on récompense la préparation, jamais le trade.
  · Le titre = le trade en cours (`ppHead` : instrument, sens, mode, UT dans le sens, ratio, risque). LA STRUCTURE = une case par UT, de W1 à M5 (`silBox`, dans `#pUtAlign`).
  · LA SILHOUETTE DE CHAQUE UT (`beta/js/87-silhouettes.js`, 31/12, sa remarque : « toutes les UT ne se ressemblent pas »). Avant : une ligne inventée, le même zigzag pour toutes les hausses. Maintenant : les vrais sommets et creux des 60 dernières bougies (`silPts`), sa réponse = la couleur, pas lue = gris. L'appli ne dit pas si forme et réponse vont ensemble.
    Immédiat : dernière forme gardée dans `localStorage` (`SIL_K`), au plus 2 bougies d'âge (15 min au moins), sinon pointillés. Bougies par `rdBars`, deux UT à la fois. `silFresh` ne touche que la rangée, jamais l'écran.
    Rangée avec la fiche (`uts[k].sh`, par `silStamp`) : une idée relue montre la forme du jour où elle a été gardée. Anciennes fiches : pointillés. Vignettes du Journal et de « Partir d'une idée » (86 px) : toujours l'ancien trait (`ppUtPath`), six formes n'y tiennent pas.
    Essayé puis retiré : un cadre clair montrant la place de l'UT suivante, trop chargé à cette taille. Essai : `tests/silhouettes.py`.
  · PARTIR D'UNE ANALYSE (`beta/js/34-partir-analyse.js`, 23/12, à sa demande) : plus de choix « Importer / Lier ». Fiche vide = une porte d'entrée (3 analyses vivantes, dessinées, une carte = une touche),
    puis « ou sans analyse ». `paState` dit ce que le prix a fait depuis (`rdSince` : distance, entrée touchée, stop touché = morte, objectif atteint = partie sans toi). Analyse reprise → étape Marché, UNE question :
    « Toujours vraie ? » (attente : « C'est arrivé ? »). Réponse : champ `tAnaOk` = `<id>|ok|chg|no|<date>`. Aucun blocage ajouté ; une analyse « j'attends » ne bloque plus le feu vert une fois répondu « c'est arrivé »
    (avant, il fallait la délier). Fiche commencée sans analyse : une seule proposition, même instrument, encore vivante.
  · CE QUE L'APPLI VOIT (`beta/js/33-lecture-graphique.js`) : `rdRead` (traits à moins de 3 tolérances ou ¼ du stop de l'entrée, passages et cassures par `lnEvents`), `rdTrend` (plus grande UT utile au mode), `rdChart`
    (petit graphique : bougies grises, lignes proches en jaune, trois prix en couleur ; le toucher ouvre le vrai). Lecture seule, connexion à part si besoin (`rdConn`). Elle ne propose que ce qu'il a TRACÉ, ne coche jamais seule.
  · CONFRONTATION (`beta/js/35-confrontation.js`, 23/12, à sa demande) : cartes, une ouverte à la fois : Le graphique → Ta tête → Si ça tourne mal → Ton temps de vie (facultatif) → Le miroir → verdict.
    TEMPS DE VIE DESSINÉ (27/12, 9 h 14, « plus visuel ») : quatre cases en haut (ce qu'il a répondu, en petit ; toucher = y revenir), une question, deux ou trois dessins (`FX_LD`). Dessins neutres avant la réponse : aucun ne souffle la « bonne ». Même hauteur d'une question à l'autre, double toucher ignoré (240 ms).
    LES FAITS FACE AU PLAN (`72-faits-plan.js`, 27/12, 15 h 16, « Vas-y. Faut que je teste ») : PLUS DE POINTS. Son reproche : passage, réaction, poids ne veulent rien dire pour tous les lieux, et un 1ᵉʳ passage peut être voulu.
    · Où il est : 8 lieux + « Au milieu » (`FP_PL`), chacun son UT et SA question (`FP_Q`) : passage pour un support, bord pour range, canal, triangle, première fois pour une zone, rien pour un prix rond. Gap et plus haut / plus bas ENLEVÉS (il ne s'en sert pas), « Niveau » fondu dans support / résistance.
    · Ce qu'il joue (`F.play`) : rebond court, grand rebond, cassure.
    · `fpFacts` compare. ROUGE (refusé) : nulle part, milieu de figure, mauvais bord s'il n'y a que lui, cassure avec ordre posé sur le niveau. ORANGE : endroit faible (ni H3 ou plus, ni deux UT), contre la tendance (sauf jusqu'à un niveau, plus bas), retournement sans ses conditions, ligne qui a cédé, stop devant sa ligne, rebond court avec objectif derrière sa ligne (H1 ou plus). Le ratio et la distance ne jugent RIEN avant l'entrée (17 h 40, sa demande ; ma limite en journées moyennes est enlevée).
    · Orange = il passe s'il écrit pourquoi (15 lettres), c'est une EXCEPTION (`F.exc`, `F.why`). Elle ne vaut que pour les faits lus (`F.exf`) : un fait contraire de plus la rouvre. Neutre pour le droit d'exposition, comptée par semaine (`fpWeek`), jamais une faute à l'exécution ; pas de mise réduite en plus.
    · `tProba` reste écrit pour le reste de l'appli : vert = high, orange = mid, contradiction = low, nulle part = casino. Fiches d'avant (sans `v: 2`) : ancien calcul et ancien affichage ; brouillon pas exécuté : repris par `fpMig`.
    · Bougies ou traits en route = « Je vérifie » (`vd: 'w'`, `fpBusy`, 8 s au plus), jamais vert : sans cela l'ordre s'allumait un quart de seconde avant l'orange.
    · `#cfExc` est fixe dans la page : redessiner le verdict n'efface pas ce qu'il écrit. `fpJudge` relit tout quand les bougies ou les traits arrivent (`rdDone`). Vérifié sur plus de 20 000 combinaisons : `tests/faits.py`.
    LE REBOND POSSIBLE (`73-portee.js`, 27/12, 19 h 14) : ce qu'il veut = le rebond en POINTS qu'il peut prendre selon le passage et la volatilité, DIT dans la décision ; le ratio R, lui, seulement dans Évolution. (À 17 h 40 j'avais mal compris et tout retiré de la décision.)
    · Montré : étape Trade (`#rbTrade`, les trois passages), Confrontation (`#rbFx`, son passage, la moitié du temps et 1 fois sur 3, son objectif sur le rail), verdict (ligne grise `reb`). Il informe : ni couleur, ni refus, ni attente. Rien pour une cassure.
    · `rbCalc` : creux ou sommets repérés par l'appli (pas ses lignes), 8 000 bougies au plus en UNE demande (`rbFetch`, limites cTrader 14 000 bougies, 5 et 35 semaines), gardé une heure. Passage = retour après s'être éloigné de 1,5 bougie ; fini quand le niveau casse ; mesuré en hauteurs de bougie puis remis à la volatilité du moment.
    · PIÈGE : un creux au prix d'un niveau vivant n'est pas un nouveau niveau, sinon son 2ᵉ passage compte aussi comme un 1ᵉʳ.
    · Marché au hasard : 1ᵉʳ passage à ± 20 %, 2ᵉ à ± 40 %, 3ᵉ souvent sous 20 cas (dit, sans chiffre). Jamais essayé sur de vraies bougies.
    · L'AVIS SUR LE TP (19 h 47) : Réaliste / Possible / Loin + « le prix est allé jusque-là 1 fois sur N » (`rbSay`). En points, jamais sur le R : un stop plus large que le TP est son droit (0,2 R passe au vert). Le vieux rappel « R hors du cadre » par mode RESTE, il le veut : il compare scalp, day et swing sans bloquer.
    · TES REBONDS (`tkCalc`, `tkOf`, dans `t.film.tk`, en points) : bien pris (à moins d'un quart du bout), coupé trop tôt, rendu au marché, pas de rebond (moins d'un quart du TP). Après la sortie, on ne compte que jusqu'au retour à l'entrée et la durée du mode. Une phrase en points dans la fiche fermée. Cassures exclues. Anciennes positions complétées à l'ouverture d'Évolution, 8 à la fois.
    · LE SUIVEUR TRANCHE (`tkTr`, 01/01, son « Oui ») : fermée à la main avec un suiveur, le prix a continué nettement → « Coupé trop tôt » seulement si le suiveur a fait mieux (ou si son stop est déjà au-delà de sa sortie) ; sinon « Mieux que ton suiveur » ou « Pareil que ton suiveur » (à 0,05 R près). Il court encore, ou pas touché en 24 h : pas comptée, dit sous le tableau. Rien ne change pour « Bien pris », « Rendu au marché », les autres sorties, ni sans suiveur. Une ligne neutre, jamais verte : fermer à la main reste un écart au plan.
    · Évolution › Résultats, « Ton TP » : R visé (dont moins de 1 R), touché, résultat, point d'équilibre ; TP face au rebond qu'il a vu (`tFx.rb`), sinon recalculé (`t.reach`) écran ouvert seulement, JAMAIS dans la synchro (essayé : elle retardait la lecture des positions).
    · ÉCARTÉ : « objectif touché avant le stop, comparé à 1 / (1 + R) » : le plafond se resserre quand le stop s'éloigne et saute de 0 à 140 points avec 36 cas.
    CONTRE ELLE, JUSQU'OÙ ? (28/12, son « Ok », après sa vente du DAX : biseau et canal cassés, retour vers son H3) : une question de plus (`F.to`). « Jusqu'à un niveau » = VERT, sans phrase, si la figure est cassée (triangle, canal, range ou oblique ; H1 ou plus, ou deux UT ; `fpFig`) et l'objectif sur sa prochaine ligne H3 ou plus, ou avant (`fpNext`). Sinon orange. « Plus loin » = orange.
    · Vérifié sur ses traits (`fpOut`) : dernière bougie close dehors, cassure de moins de 60 bougies, traits « ancien » compris (l'appli propose de les ranger juste après la cassure). Pas tracé = on le croit, et c'est dit. Après un signal : vert, l'ordre attend ; « Clôturé dehors » touché alors que ses bougies disent non = orange.
    · Cassure vue par l'appli : « Ordre posé sur le niveau, tu serais dedans avant la cassure » n'est plus dit (c'était faux). Depuis 12 h 45, son « Oui » : AVEC la tendance aussi. Pas encore cassé, ou pas tracé = refusé comme avant.
    · Compte pour le droit d'exposition comme un vert normal (il le sait). Sa ligne dans Évolution : « Retour vers un niveau ». L'autre trade de son image (achat du H3 devenu support, avec la tendance) passait déjà. Essais : `tests/niveau.py`.
    CONFRONTATION ALLÉGÉE (28/12, « une vraie usine à gaz », son « Ok ») : 2ᵉ position du jour ou heure inhabituelle, rien d'autre = le graphique puis « Ta tête » (`lastFx.mid`, `cfHeadOn`), sans perte acceptée, « mal fini » ni « Franchement ? ». Version longue : perte, série de gains, tendu ou chaud, risque au-dessus de l'habitude ou du droit, et aussi hors du plan du jour, gage, pollution (gardés : ce sont ses propres engagements).
    · « TA TÊTE » DESSINÉE (28/12, 14 h 14, « plus visuel mais aussi ergo ») : `SELF_D`, `SELF_ORD` (12), dix visages, trois par ligne, tous à l'écran en 448 × 867 ; « Oui » amène la suite (`fpSee`). Mêmes clés dans la fiche. Lire un moteur par `selfTx(b)`, jamais par le texte du bouton. « Ni chaud, ni froid » (`r: flat`) dans « Ton temps de vie » : neutre, ni pollution ni alerte.
    · « Ton temps de vie » : facultatif, rangé après les autres cartes (`order:9`), jamais ouvert tout seul, plus de bouton « Passer ».
    RETOURNEMENT (27/12, 12 h 12, ses règles) : « Elle se retourne » demande 3 éléments, et W1 ou D1 sur le niveau, H3 ou plus après un signal (sommet cassé, creux plus haut, figure cassée = clôture dehors ; l'inverse à la vente ; `F.et`, `F.tn`). Une condition manque = orange depuis 15 h 16, plus refusé. L'ordre attend le signal comme avant. Il veut les conditions en peu de mots.
    APRÈS LA DERNIÈRE (sa demande) : version courte = tout en bas de la page (`cfEnd`) ; version complète = carte suivante. « Ton temps de vie » fini n'ouvre rien : ce qui reste est dans le gros bouton du bas.
    À RETENIR : une réponse de la même couleur que la carte ouverte = plus de bouton visible (c'était le cas de toute la Confrontation).
    Coché mais pas tracé = dit, jamais bloqué. La tendance vient de l'étape Marché (`F.trA`), la contradiction est dite. Refus = verdict tout de suite, plus de questions inutiles, « Je ne la prends pas » (marche aussi fiche incomplète).
    `cfTrack` : réponse passée de non à oui après un refus → `tFx.chg`, redite dans le miroir. `tFx.seen` = éléments vus par l'appli. `renderConfront` : rd = refus, or = incomplet.
    Chiffres (`cfStats`) : en R, au moins 3 trades, les pires d'abord, 3 lignes au plus. « Suivant » dans la carte quand le clavier est ouvert. `fxHtml('c')` = mêmes tuiles pour la fiche du Journal.
  · Situation (`ppSitHtml` dans `#pStateCard`) : UNE fois, en tête de Marché, avec « Ton état ? » quand il est exigé (avant : affiché « facultatif » alors qu'il bloquait). `setPTab('state')` = étape Marché, en haut.
  · Barre du pouce (`ppSync`, `ppSyncA`) : « Reste ici » = ce qui manque à l'étape affichée (`prepTodo` + mode, type d'entrée, scénario, demandés mais non bloquants) ; UN gros bouton : « Suivant », puis « Passer l'ordre »
    à la dernière étape ou quand tout est vert. « Garder » seulement si la fiche est complète. Remarques (`#tCheckNotes`) seulement aux étapes Trade et Confrontation.
  · `newTrade()` reprend une fiche commencée au lieu de l'effacer (`ppDirty`) ; « Vider » = deux touches. Bandeau `#sessionBar` masqué sur Préparer. Première capture d'une analyse : l'éditeur de captures s'ouvre seul.

## Une idée = un seul fil (fiche unique)

- UNE IDÉE = UN SEUL FIL (24/12, 23 h 10, son accord : « ça passe toujours par une analyse qui finira par une position mise en place et une prise d'action ou une invalidation.
  Même si je ne le fais pas toujours, c'est vers quoi je tend »). Essais : `tests/idees.py`.
  · LA FICHE UNIQUE (`54-fiche-unique.js`) : le formulaire « Analyse » N'EXISTE PLUS (ni `#prepAna`, ni `#prepTabs`, ni les champs `a…`, ni `newUT` / `newA`). Un seul parcours, Marché · Scénario · Trade · Confrontation, et « Garder » à tout moment (`fuKeep`).
    Pas finie = une idée dans `analyses` (champs AF comme avant + `a.f` = tous les champs du formulaire, sauf ce qui se répond « maintenant », `FU_NOW`). Finie = une fiche dans `trades`, reliée à son idée. Deux stockages gardés, rien à convertir.
    `positionFromAnalysis` = rouvrir une idée, quel que soit l'endroit : question « toujours vraie ? » seulement si elle a plus d'une heure, sinon la première chose qui manque (`fuFirst`). Une idée déjà suivie d'une position n'est jamais réécrite : on en crée une autre.
    Ouvrir autre chose garde l'idée en cours toute seule (`fuPark`, avant : perdue) ; une fiche DÉJÀ enregistrée et modifiée à la main demande un 2ᵉ toucher (`fuFree`). Ancien brouillon d'analyse : converti une fois (`fuOldDraft`).
  · LISTE (`52-idees.js`, `idList`, `idLive`) : étapes came / prep / opp / armed / wait / draft. L'Accueil a UNE ligne, `#lane-idee` (avant : `prep`, `armed`, `opp`, `wait` ; `ID_KEY` redirige les anciens noms). Même liste en tête de Préparer (`renderBridge`).
    « Ranger » = `a.end` { k: inv | left, at }, avec « Remettre » ; elle reste dans Journal → Idées → « terminées ». Plus de 14 jours sans rien = hors de l'Accueil, sauf ce que l'appli surveille encore.
  · SUR LE GRAPHIQUE (`idDraw`, `idTap`, `idChrome`) : étiquette à gauche + pointillé fin, couleur du sens ; stop et objectif seulement une fois touchée ; une seule étiquette par bord pour ce qui est hors de l'écran. Rien pendant un ticket, un tracé, une photo, en grand ; jamais une idée morte. Réglage `CT.cvPlan`.
    Piège rencontré : la carte naît sous le doigt, le même toucher tombait sur « Préparer » → ses boutons sont inertes 400 ms (`ID.at`). Même garde pour le choix de l'attente.
  · « J'ATTENDS » SURVEILLÉ (`53-attentes.js`) : étape Trade → « J'attends » (`tKind`), posé sur une ligne ou un prix : touche, clôture au-dessus, clôture au-dessous (D1 à M5). `a.watch` { k, ut, inst, did, geo, p, at, on0 }, arrivé = `a.hit` { at, p }. Le trait déplacé est suivi ; oblique = jours fermés d'abord (`fmEnsure`).
    Appli ouverte : chaque minute si une connexion est déjà là, sinon toutes les 3 minutes. Fermée : rattrapé à l'ouverture, à la bonne heure, même après plusieurs jours (`wtBars` remonte les bougies). Prévient seulement : ne prépare rien, n'envoie rien. Tant qu'il attend, la fiche ne part pas (« ce que tu attends »).
    PAS POSSIBLE aujourd'hui : prévenir appli fermée (le robot n'a aucun moyen de notifier le téléphone).
  · POINT DU MATIN (`mn*`, même fichier, `#hMorn`) : après 4 h d'absence (`localStorage tp-matin…`), ce que ses lignes M15 et plus et ses idées ont vécu. L'HISTOIRE DANS L'ORDRE (28/12, `mnJudge`, sa remarque : « ça me dit qu'il a tenu alors qu'ensuite il a cassé ») : cassée (sens, heure, « avait tenu à… », retour dans le triangle ou sortie), en train de passer, dessus, cassée puis reprise, touchée et tenue, proche. Une cassure = deux clôtures M15. UNE clôture dehors puis rentré (son biseau DAX, 28/12, 9 h 54) n'est pas une cassure, mais se dit : « sorti par le bas à 9 h 00, rentré à 9 h 15 » (`fx`), plus « elle a tenu ». PIÈGE : prix posé sur la ligne au départ = on remonte dans les bougies d'avant pour savoir d'où il venait, sinon une cassure se lisait « elle a tenu ». BOUGIES PÉRIMÉES (`RD_OLD`, 33) : l'appli restée ouverte la nuit jugeait 3 s avec les bougies de la veille ; au-delà de 8 min `rdBars` rend null partout (Accueil, Confrontation, ordres désarmés), on affiche « je lis les bougies », et « pas reçues » si cTrader est muet, jamais « aucune ligne touchée ». Essais : `tests/matin.py`. Pas affiché journée finie. « Vu » le referme.
    UNE INFO EFFACÉE (86, 30/12, sa demande : « juste une par une ») : balayée à gauche ou à droite (35 % de la largeur, ou coup sec), « Annuler » 5 s. Gardé dans `off`, à côté de `from`, donc pour cette absence seulement. Elle revient si la ligne casse ou est reprise APRÈS (pas pour un nouveau contact), ou si l'idée change d'état. Le glissé d'un écran à l'autre ne part plus de ces lignes, seulement d'à côté. Carte jamais redessinée pendant le geste (`ME.late`). Essai : `tests/effacer.py`.
    Une ligne touchée ouvre le graphique et y MONTRE l'endroit (30/12, `83-montrer.js`) : voir `graphique.md`, « Montrer l'endroit ».
  · TES LECTURES (`55-lectures.js`, Évolution → Résultats) : entrée, stop et objectif écrits avant = une lecture, prise ou pas, jugée avec les bougies (M15, puis M1 dès qu'une bougie contient deux niveaux). `x.rd` { r: ok | ko | miss | inv | none | nd, at, k, R, t0 } ; niveaux changés = nouvelle lecture, l'ancienne reste dans `x.rdOld`.
    Comparées au hasard avec ses ratios (1 / (1 + R)) ; « trop tôt » sous 20 ; « mieux que le hasard » seulement à 1,6 écart type. JAMAIS d'argent ni de R manqué. Position sans fiche, fiche faite après coup, suiveur sans objectif : pas comptés.
  · TA LEÇON (`cfLesson`, 35) : sous « Le graphique » dans la Confrontation, une seule, même endroit et même réaction (à défaut même endroit), un trade avec écart d'abord. Rien de pareil = rien.
  · « FAITE DANS LA FOULÉE » (moins de 3 min avant l'entrée) : le compte part du moment où l'IDÉE a été gardée, pas de la fiche finie (son « Oui », 25/12, 3 h 01 ; `thinkTs`, `ideaTs` dans 19). Même instrument seulement, la plus ancienne des idées reliées ;
    sans idée, la fiche elle-même, comme avant. Les situations déjà figées dans une fiche (`t.sits`) ne changent pas.
  · Enlevé : la jauge d'état et « Analyse faite en état tendu » du formulaire Analyse (l'état est toujours gardé dans l'idée, `aState`), la question « opportunité ou attente ? » (déduite), « Remplacer le brouillon ? » (plus rien n'est perdu).

## Tablettes et ordinateur

- GRANDS ÉCRANS (28/12, 19 h 33 : « c'est juste un plus, ne change rien sur mon téléphone »). Tout est dans `css/large.css`, chargé avec `media="(min-width:1024px),(min-width:701px) and (min-height:560px),(min-width:701px) and (min-device-width:600px) and (min-device-height:600px)"` : un téléphone couché (moins de 1000 × 480) n'en applique rien. Preuve faite : 108 captures de six tailles de téléphone, identiques au pixel près, sauf ce qui bouge tout seul (prix en direct, lissage des traits du graphique).
  · SA TABLETTE (29/12) : 720 de large, Android. Le départ était à 740 et le téléphone s'arrête à 700 : entre les deux, l'ancienne barre d'onglets du haut revenait. Départ à 701, plus aucun trou. Les conditions « device » gardent l'affichage quand le clavier réduit la hauteur.
    Debout, elle suit les règles du téléphone : une autre barre au-dessus = Préparer redevient un onglet, barre du bilan sur toute la largeur, en-tête et barres cachés en écrivant, `main` en `overflow-x:clip` (sinon changer d'étape élargissait la page de 2 points).
    COUCHÉE (29/12, sa capture de 18 h 06) : l'appli INSTALLÉE restait une fenêtre verticale au milieu de l'écran, parce que `manifest.webmanifest` dit `orientation: portrait`. `screen.orientation.lock` ne peut rien : refusé sur tablette depuis Chrome 136, et réservé au plein écran sur téléphone (donc pas question d'ôter « portrait » pour tous : son téléphone tournerait).
    Solution : `manifest-tablette.webmanifest`, le même sans « orientation », écrit par `outils/publier-beta.py` et choisi par la page (`TABLETTE`). Même `id` = même appli pour Chrome, qui refait l'appli installée seul : en général un jour ou deux, appli fermée, en charge et en Wi-Fi. Dans un onglet de Chrome, elle tourne déjà.
    PIÈGE : une règle de téléphone écrite dans `app.css` sous `max-width:700px` n'arrive PAS sur sa tablette : la reprendre dans `large.css`. Rejouer un essai à sa taille : `TAILLE=720x1081 python3 tests/tout.py …` (certains échouent parce qu'ils visent un point du téléphone).
  · Debout (701 à 1023) : barre du bas du téléphone, colonne de 720 px, Accueil et Journal en deux colonnes dès 800, ticket sur toute la largeur.
  · Couché et ordinateur (1024 et plus) : écrans à gauche (`--rail`), deux colonnes partout, verdict à droite des questions (`cfCote`), ticket à droite du graphique (même principe que le téléphone couché).
  · COUCHÉE ET BASSE (30/12, 20 h 06, sa Xiaomi Pad 6 : « catastrophique quand ça se met en large dans Chrome »). Il s'en servira INSTALLÉE (20 h 15) : juger à 1152 × 696, pas à la taille de Chrome. Il reste 1152 × 590 dans Chrome (barres comprises), 696 installée ; les essais s'arrêtaient à 641. Préparer n'avait que 253 points utiles. Sous 820 de haut : en-tête dans la colonne des écrans (`setStack` compte 0 pour un en-tête `fixed`), icône à côté du mot dans les onglets, période d'Évolution sur la ligne des onglets, barre du bas sur une ligne, ticket seul à droite. Les petits portables en profitent aussi.
    Chrome peut ouvrir la page en « site pour ordinateur » sur cette tablette : la balise viewport est alors ignorée, donc `cvZoom` aussi ; le verrou `touch-action` reste.
  · Les colonnes : conteneurs `.w2` d'`index.html`, `display:contents` ailleurs. PIÈGE : un sélecteur `>` qui saute un `.w2` ne trouve plus rien.
  · PIÈGE : le clavier d'une tablette Android réduit la hauteur. D'où « 1024 de large » sans condition de hauteur ; sinon la page repassait en colonne étroite en écrivant.
  · Échap ferme le dessus (feuille, ticket, graphique). Jamais essayé sur une vraie tablette ni un vrai iPad. Essais : `tests/large.py`.

## La suite vient à lui

- LES ENCHAÎNEMENTS (28/12, 18 h 10 : « que je ne perde pas de temps à cliquer, à remonter, à changer »). `77-suite.js` : `flSee` (le plus petit mouvement qui montre la suite en entier ; déjà visible = rien), `flAfter` (après la barre et le clavier ; rien s'il a retouché l'écran), `flTrade` (étape Trade : ce qui manque APRÈS ce qu'il vient de toucher, jamais en arrière). Essais : `tests/enchaine.py`, à compléter pour tout nouveau parcours.
  · Arriver sur une étape = toujours en haut de la page (sa règle du 27/12) ; `flSee` ne sert qu'après une réponse.
  · Marché : instrument choisi → les six UT à l'écran (`luSix`). La phrase sous la structure garde sa hauteur : les lignes ne glissent plus.
  · Trade : sens → prix ; touche du clavier : entrée → stop → seulement ce qui est VIDE (`flKey`). Objectif vide = le clavier se ferme sur « 1 R, 2 R… ». Avant, il s'ouvrait sur le risque déjà rempli. Retour du graphique : ce qui manque est à l'écran.
  · Confrontation : graphique plus court et « C'est bien ça » collé au-dessus de la barre (`--barb`) ; « C'est franc » → le verdict entier.
  · Accueil : ligne ouverte, « Mon état », 2ᵉ question du bilan en entier ; état dit → retour à l'anneau. Doigt posé = pas de redessin (`hmDown`) : une synchro à cet instant faisait perdre le toucher.
  · Un message vert d'avant s'en va quand on change d'écran ou d'étape (`flToasts`) ; alertes et « Annuler » restent. Le rappel « au-dessus de ta médiane » attend l'entrée et le stop.
  · PIÈGE : `revealNextQ` (18) fait la même chose pour les autres écrans. Un seul moteur par écran, sinon la page bouge deux fois.

## Préparer sous le pouce

- PRÉPARER SOUS LE POUCE (26/12, 0 h 55, ses remarques). Essais : `tests/photo.py`, `preparer.py`, `onglets.py`.
  · BARRE DU BAS : Accueil · Graphique · PRÉPARER · Journal · Évolution. Préparer au centre, plus large et surélevé (« trop loin du pouce, défaut majeur, c'est l'étape la plus importante »), à plat dès qu'une autre barre est au-dessus. `SCREENS` (glissé) suit le même ordre.
  · LE MODE N'EST PLUS DEMANDÉ AU DÉBUT (« je n'en sais rien encore ») : étape Trade, sous l'objectif. Ce que l'objectif exclut est pâli, rien n'est choisi à sa place ; une fois choisi, les UT de ce mode pas encore lues sont dites, avec « Les lire ».
    Les six UT sont toujours affichées (plus de `utMore` ni de filtre) ; étape Marché pleine = instrument + 4 tendances. Règles de blocage inchangées.
  · UNE ÉTAPE S'OUVRE EN HAUT (27/12, 7 h 44, sa demande), d'où qu'on vienne : `scrollTo(0, 0)` dans `ppStepShown`. À RETENIR : la place d'une barre COLLÉE (`getBoundingClientRect` + `scrollY`) vaut « là où tu es », pas sa vraie place dans la page. À l'arrivée, ni carte ouverte ni clavier (`openFirstFold` enlevé).
  · TOUCHE EN BAS À DROITE DU CLAVIER (27/12) : valide et mène à la question suivante, dans toutes les questions à texte (`kbQst`, `kbEnter`, 20). Restent libres : texte à côté d'une photo, note libre du bilan (`KB_FREE`). Maj + Entrée = nouvelle ligne.
  · LE SCÉNARIO S'ÉCRIT FACE AU GRAPHIQUE (28/12, 11 h, `74-ecrire-face.js`, `EG`, « je n'ai plus rien en visuel, je dois tout faire de tête »). « Ton scénario » ouvre une feuille : ses UT, le graphique avec ses lignes, principal / alternative / invalidation un à la fois.
    Toucher ou glisser sur le graphique écrit le prix (`egSnap` : sa ligne, sinon un vrai creux ou sommet, sinon un prix arrondi) ; une ligne qui penche est nommée, avec son prix de maintenant. Mots courants en touches : pas besoin du clavier, il ne s'ouvre que s'il touche le texte.
    Les prix écrits se dessinent dans la couleur de leur branche. Rien de nouveau dans la fiche : tout passe par `brWrite`. Traits d'une UT plus petite cachés, comme sur le graphique. Ni cTrader ni photo de l'UT : les trois champs de la page servent comme avant (essais : `sans_feuille`, `base.py`).
    « Pourquoi elle mérite ton capital » et le signal s'écrivent encore dans la page, sans graphique : proposé le 28/12, sa réponse attendue.
  · « SUIVANT » SOUS LE CLAVIER (27/12) : le scénario arrêtait la frappe (`stopPropagation`), la page ne suivait plus ; et ses champs grandissaient à la première lettre. Tout part maintenant de la capture (20). Petit écran : le champ où il écrit passe avant le bouton.
  · « RAISON NON ÉCRITE » ALORS QU'ELLE L'EST (27/12, 10 h 15, son essai). La raison demande 15 lettres (`RAISON_MIN`, règle ancienne) et rien ne le disait : coche verte dans la carte, étape jamais verte, « non écrite » en Confrontation. Maintenant UNE règle (`foldMiss`, 11) pour la coche, l'étape et le verdict ; ce qui manque est dit en écrivant (`data-min`, `minShow`, aussi pour « ce trade a mal fini » : 10, et les trois autres phrases obligatoires).
    Le verdict gardait aussi « signal non écrit » après l'avoir écrit : relu à l'arrivée en Confrontation. Le minimum de 15 n'a PAS changé : c'est à lui d'en décider (question posée le 27/12).
  · « PASSER L'ORDRE » ÉTEINT (27/12, 11 h 24, sa capture) : plus de pavé rouge qui redisait cinq fois la même cause. `goWhy` (13) montre et éclaire l'endroit qui bloque : verdict, puis liste « Avant de passer l'ordre », puis les boutons du signal. Le blocage n'a pas changé.
  · REVENIR D'UN PAS (27/12, 0 h 04, sa demande) : « ‹ » (`#ppPrev`, `ppBack`), juste avant le bouton de l'étape suivante, partout sauf à la première. Dans la Confrontation il rend d'abord la carte d'avant, comme « Suivant » les avance. Rien n'est effacé.
  · RÉPONSE VALIDÉE = LA SUITE DE LA PAGE (`foldAfter`, 11) : quand plus rien d'indispensable ne suit (signal, raison, contexte), la carte validée monte sous les étapes ; refait quand le clavier s'est fermé, jamais s'il a repris la main. Essais : `tests/etapes.py`.
  · L'APPAREIL PHOTO DE CHAQUE LIGNE (`.ut-cam`, `phRow`), à côté du « + » : ouvre le graphique dans cette UT pour cadrer, dire sa tendance et capturer (`photos.md`, « Lire une UT sur le graphique ») ; ensuite sa miniature (toucher = grand, annoter).
    Derrière le « + » : Écrire une note (ligne sans photo) ou Ajouter une photo (ligne qui en a une), Repères, Importer une image, en toutes lettres. Deux dessins distincts : `CV_I.snap` (appareil plein de bougies), `CV_I.imp` (image et flèche).
  · « MON SCÉNARIO » n'ouvrait que la bibliothèque : reproduit SANS instrument choisi (le bouton retombait en silence sur la galerie). Maintenant « Dessiner mon scénario » ouvre toujours le graphique, même sans instrument (l'idée prend celui de la photo, `m.free`) ;
    il choisit l'UT, « Dessiner dessus » prend la photo et ouvre l'éditeur aussitôt (`phDraw`, après le « retour » du graphique : `phThen`). Importer = à côté, nommé, éditeur aussi. `#tFiles` n'existe plus.
  · Corrigé au passage : « + » puis « Note » ne faisait que replier ; on ne pouvait pas écrire sans photo.

## Relire une idée

- RELIRE UNE IDÉE (`66-lire-idee.js`, `av-*`, `utv-*`, même message : « lecture par unité de temps, catastrophique »). Essais : `tests/relire.py`.
  · `showA` : titre et distance à l'entrée → Ma lecture → Mon scénario (le principal en grand, puis alternative et annulation, prix à droite, photo) → Mes unités de temps → Mes niveaux ou Ce que j'attends → positions nées de l'idée → Gérer. Texte 16 px au moins, aucun cadre dans un cadre, plus d'onglets.
  · UNE UT À LA FOIS (`utReadBlocks`) : rangée à toucher ou image à glisser, texte d'abord, photo en grand. Même bloc dans la fiche d'une position. « Pourquoi elle mérite ton capital » est affiché (avant : nulle part).
  · Barre sous le pouce : Graphique + « Préparer la position » / « Reprendre cette idée ». Ranger et Supprimer en bas, chacun dit ce qu'il fait ; supprimer demande avant.

## Journal

- JOURNAL (`beta/js/30-journal.js`, refonte du 22/12, à sa demande : même esprit). `renderTrades`, `renderSkipped`, `renderAnalyses` sont là ; tout en `j*` / `a*`, style « JOURNAL » en fin d'`app.css`.
  · UNE COULEUR = UN SENS : vert = règles tenues, rouge = écart, bleu = bilan à faire (`jTone`, tiré de `hmTone`). Gain ou perte = hauteur (au-dessus / au-dessous de zéro), jamais la couleur ; le R est écrit en blanc.
  · LA FRISE (`jFrise`, 26 dernières clôturées, au doigt) ; sa légende (tenues / écarts / bilans) EST le filtre (`jStatus` = ok / ko / bil). Autres filtres dans le tiroir (`jFiltHtml`), seulement ceux qui ont des positions.
  · LE TRACÉ (`jTrace`, petit dans la liste, grand en tête de fiche) : schéma fait avec les vrais chiffres (entrée, partiel, plus haut `latAuto.r`, sortie, après), entre stop et objectif ; pas une courbe de prix.
  · PAR ÉTAPES (28/12, sa demande : « réfléchis aux positions en attente, en cours, fini, et aux idées », `76-journal-etapes.js`). Une seule rangée collée en haut : Idées (`#analyses`) · En attente · En cours · Finies (`#journal`, `jStep`, panneaux `data-jp`). Essais : `tests/fil.py`.
    Avant : deux rangées d'onglets l'une sur l'autre, une fiche prête sous la frise (hors de l'écran), les attentes dans des sous-onglets. S'ouvre sur ce qui vit (`jEnter`) ; une fiche refermée rend la liste où elle se trouve (`jStepFor`) ; `jGo` ne rajoute pas de page à « retour » ; le glissé suit la rangée (`SCREENS`).
    En attente : fiches prêtes, attend un prix, attend ta ligne, en réserve, puis fiches dépassées par le prix. En cours et En attente ne sont JAMAIS filtrés (un ordre posé ne se cache pas) ; les filtres sont pour les finies.
    « Finies » n'a pas de nombre exprès (rien ne récompense le nombre de trades), seulement un point s'il reste un bilan. Point bleu = quelque chose l'attend, rouge = position sans stop.
    IDÉES rangées par ce qu'elles demandent (`aGroups`) : c'est arrivé, à préparer, j'attends, à finir, dépassées ; repliées : oubliées (14 jours), terminées. Avant : par date, et une idée morte s'y disait « à préparer » alors que l'Accueil la disait dépassée. Le scénario est écrit sur la carte (trois « DAX · H3 » ne se distinguaient pas).
    Enlevé : la légende niveaux / attente / lecture, le compte total des idées, les filtres « Préparées » et « En cours », l'heure et l'UT dans le titre d'une idée (« il y a 3 h » à la place).
    Piège : `xcHandler` (« Pas prise ») s'attache à un conteneur précis ; une fiche prête affichée ailleurs a des boutons morts (`#jWait`, `#hTodo`, et `showA` depuis le 28/12).
  · Finies : liste par aujourd'hui / hier / semaine. « Plan respecté ? » se répond dans la liste (`jPlanSave`, même champ `close.plan` que le bilan). Le calendrier de discipline reste dans Évolution (pas de doublon).
  · Fiche : ‹ › passe à la voisine (`jIds`, sans empiler l'historique), 5 cases = les 5 règles ; en écriture, étapes qui se remplissent et UNE barre d'action (celle du bas).

## Des blocs qu'on distingue

- DES BLOCS QU'ON DISTINGUE (25/12, 21 h 26, sa capture du Journal : « les séparations ne sont pas assez claires, tout s'enchaîne »). Visuel seulement. Essais : `tests/visuel.py`.
  · Journal, Positions et Idées : un titre de groupe avec son filet et 32 px au-dessus, UNE position = UNE carte plus claire, 9 px entre deux, « Plan respecté ? » dans un bandeau plus sombre de SA carte. Ce qui est en cours est sur fond bleu (maintenant), le reste gris-bleu (passé).
    À garder pour toute liste : jamais deux lignes seulement séparées par un trait d'un pixel à peine visible.

## Niveaux de la fiche

- NIVEAUX DE LA FICHE (25/12, 23 h 32, sa capture : « ça ne s'inscrit pas »). Affichage seulement, aucune donnée perdue ni changée. Essais : `tests/visuel.py`.
  · DÉFAUT : dans « Prévu → réel », les chiffres étaient dans des cases de classe `cv`, le nom du graphique plein écran (`.cv{display:none}`) : cachés sur TOUTES les fiches depuis l'arrivée du graphique. Maintenant `cvl`. Corrigé en service depuis la v13.
    Piège à retenir : une classe courte (`cv`, `en`, `pl`, `lb`, `sl`…) est déjà prise ailleurs ; vérifier dans `app.css` avant d'en créer une. Aucun autre texte caché de cette façon (tous les écrans passés en revue).
  · Prise sans fiche (`source: 'retro'`) : plus jamais « conformes au plan » (`levelsHtml`) ; niveaux de l'entrée, puis de la fin s'ils ont bougé ; « pas vu » si le stop de départ n'a pas été lu. Perte au stop et gain visé calculés quand ils ne sont pas écrits.
  · R réalisé en blanc ; jusqu'à −1,1 R au stop = « prix un peu glissé », et plus « perte au-delà du stop initial ».

## Origine et clôture d'une position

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
    `ogHow` = la vraie sortie (objectif, stop, suiveur, BE, à l'heure prévue, à la main), prioritaire sur `autoHowOf` ; les anciennes devinées sont corrigées, jamais celles qu'il a choisies lui-même.
  · Fiche mal reliée : `ogWrong` → ligne « Fiche à vérifier » sur l'Accueil et carte en tête de fiche (« C'est bien elle » / « Séparer », `ogSplit`) ; sinon lien « Ce n'est pas cette position ? » (deux touches) dans toute fiche reliée.

## Le film d'une position

- LE FILM D'UNE POSITION (`beta/js/40-film.js`, 23/12, à sa demande ; `fm*`, style « LE FILM »). En tête d'une fiche clôturée, à la place du schéma (`jTrace` reste le repli : sans cTrader, hors ligne, bougies trop anciennes).
  · Trois temps, chacun à son échelle : un peu avant, pendant (blanc), jusqu'à 24 h après (gris), arrêté au premier niveau touché. Orientation du vrai prix (vente : objectif en bas). Stop déplacé = marche orange. Au doigt : heure, prix, R.
  · « Contre toi » / « Pour toi » (`mae`, `mfe`), puis UNE réponse (`fmSay`) : garder aurait donné quoi. Après un TP : jusqu'où c'est allé avant de revenir à l'entrée. Sous une sortie à la main, la moyenne (`fmAvg`, dès 5) : un cas ne prouve rien.
    Un écart au plan qui a bien tourné reste un écart, et c'est écrit.
  · Le meilleur moment a toujours son point et son heure sur le trajet, dès 0,02 R (30/12) : la ligne blanche ne relie que les clôtures, un creux d'une minute n'y est pas. Sous 0,1 R (et moins d'un quart de l'objectif) : « presque rien », pas un pourcentage.
  · Prudence : minutes entières seulement, stop testé avant l'objectif dans une même bougie, prix bid (spread non compté : un niveau effleuré peut différer de cTrader). Gardé dans meta `film-<id>` (hors sauvegarde), résumé dans `t.film`.
  · LE SUIVEUR CONTINUE SANS TOI (31/12, 22 h 15, son « Oui » ; sa question : « il va simuler le stop suiveur ? »). Bêta seulement. Essais : `tests/suitesuiveur.py`. Fermée à la main ou par l'heure, suiveur prévu (`exitPlanOf`) ou réglé en route (`trailMan`) : `fmTrail`, `fmTr0`, `fmStep`. Il part du stop EN PLACE à la sortie, suit le meilleur prix, 24 h, stop testé avant le meilleur prix dans une même minute.
    Avant : le film figeait le stop, et la carte « Écart au plan » faisait un autre calcul depuis l'entrée, 72 h : deux réponses opposées sur la même page. Maintenant la carte lit le film (`fmCmp` → `exitm.trailCmp`, `v: 2`) et, dans la fiche, n'écrit plus de chiffre. `ctTrailCmpScan` ne sert plus qu'à une sortie par l'objectif ou à un suiveur pas activé.
    Le texte en cours (01/01, il a cru à un défaut en lisant « Il te sortirait à 50 121 ») : « Ton suiveur court encore. Si le prix remonte à X, il sort à … Toi : … Il te bat seulement sous Y » (`fmBeat`, Y = ta sortie + la distance suivie, ou l'objectif s'il est plus près). Et `tkLine` ne dit « Coupé trop tôt » que si le suiveur a fait mieux que lui : avant, la phrase contredisait « Tu as bien fait de fermer ».
    Anciennes fiches (`fmOld`, pas de `film.tv`) : hors de la moyenne `fmAvg`, refaites à l'ouverture, à la synchro (14 jours) ou par Évolution. Sans objectif, il n'est plus cité ; « Entre X et X » ne s'écrit que si l'écart se voit.
  · LE FILM EN DIRECT (`88-film-direct.js`, 31/12, 20 h 21, sa demande : « la barre comme actuellement puis le graphique comme quand le trade est fini »). Bêta seulement. Essais : `tests/filmdirect.py`. Position ouverte et reliée à cTrader : sous la barre, à « Gestion » et dans « Lire la fiche ».
    Même dessin (`fmSvg`, `I.live`), sans la partie « après » ni verdict (« garder ou fermer » ne se juge que fini). Stop EN PLACE lu chez cTrader, rouge au départ puis orange avec son escalier (`stopLog`), vert entre l'entrée et lui = protégé. Bougies lues une fois, puis les nouvelles chaque minute, seulement si la fiche est à l'écran ; entre deux, le prix en direct (`hi`, `lo`). Rien n'est enregistré.
    Piège : deux exemplaires dans la page (lecture et gestion), un seul visible. Toujours partir de l'élément touché, jamais du premier trouvé.
  · Piège : la classe CSS `lb` est celle de la visionneuse (`popstate` la cherche) ; ne jamais la réutiliser.

## Évolution

- ÉVOLUTION (`beta/js/31-evolution.js`, refonte du 22/12, à sa demande : même esprit). `renderEvolution` est là, tout en `ev*`, style « ÉVOLUTION » en fin d'`app.css`. Onglets d'abord (clés inchangées
  week / disc / stats / mind = Bilan / Règles / Résultats / Mental), période (`ePer`), puis UNE réponse en titre (`evHead`) et UN dessin.
  · LA PENTE (`evSlope`) : une colonne par jour / semaine / mois, remplie à hauteur de la PART de règles tenues, jamais du nombre de trades. Le titre suit le dessin (2ᵉ moitié de la période face à la 1ʳᵉ), la période d'avant est écrite à côté.
  · Sous 50 % : plus de « stable », mais « 1 sur 29 dans tes règles » puis ce qui casse le plus (`evLever`, les 5 règles). La pente montre en hachuré vert les positions « à une règle près » (`evOne` : UN seul écart ET le bilan fait).
    PIÈGE : sans sa réponse « plan respecté ? », on ne peut pas dire « le seul écart » ; ces positions-là (`evAsk`) sont proposées à part, à répondre sur place. « À travailler en premier » (`evReach`) : ce que ce seul geste aurait changé, au même compte que le titre.
    Hachuré n'est PAS tenu : le chiffre au-dessus de la barre ne compte que le vert plein.
    « À refaire » (`evModel`) : la dernière position où tout a tenu, choisie par la date, jamais par le gain.
  · Toucher une barre (28/12) : elle seule prend un liseré, les autres ne bougent pas ; appui bref = choisir ou relâcher, glisser de côté = parcourir, défiler ne choisit rien. « Voir » ouvre ses positions dessous. L'éclair bleu du navigateur est coupé sur tout l'écran : tout élément ajouté ici doit donc réagir lui-même.
  · Rouge adouci (`--bdq`) sur les grandes surfaces, vert inchangé. Les « Compteur à zéro » du droit d'exposition tiennent sur une ligne.
    PIÈGE : un titre collant se fige SOUS la marge haute de la fenêtre qui défile. Marge haute sur le titre (`.exi-h`), jamais sur la fenêtre (`tests/titre.py`).
  · Mêmes couleurs et mêmes comptes que le Journal (`evCnt` → `jTone`) ; un résultat s'écrit en blanc. Violet = lecture du marché (à ne pas confondre avec la discipline).
  · Résultats : deux lignes (règles tenues / écarts), au doigt ; face à face seulement avec `CMP_MIN` positions de chaque côté, les autres nommés en une phrase. Détail rare replié (`evLane`, conclusion sur la ligne).
  · Chaque chiffre s'ouvre sur ses positions (`evRow`, `evLists`, lignes `jRow` du Journal). Point faible = `topWeakness(jours)`, le même que sur l'Accueil. Graphiques au doigt : `data-noswipe` (sinon le glissé change d'écran).

## Ton compte FTMO

- TON COMPTE FTMO (`beta/js/67-ftmo.js`, `ft*`, style « TON COMPTE FTMO », 26/12, son accord). Évolution → Résultats, sous les chiffres. Essais : `tests/ftmo.py`.
  · Son accord porte sur : une seule barre, en %, JAMAIS sur l'Accueil, pour ne pas pousser vers l'argent. Donc jamais « encore tant à gagner » ni compte à rebours. En argent seulement si « montants » est allumé.
  · Le rail d'une position, à l'échelle du compte : limite rouge, départ bleu, objectif vert, point blanc = solde ; hachuré = ce que coûteraient tous les stops ouverts (`exNow`). La marge se compte stops touchés.
  · Lu à part (`ftLook` → `ftScan`), sur sa connexion, seulement écran ouvert : solde (2121), jours d'ouverture et soldes de fin de journée (transactions). JAMAIS dans `ctSync` : la ligne d'arrêt et la clé attendent la fin de la synchro.
    L'historique complet une seule fois (`CT.ftmo.full`, `cov`) ; coupé au milieu = jours pas affichés. `CT.ftmo` et `CT.ftStep` sont dans `CT_PER`.
  · L'étape (1, 2, compte FTMO, essai gratuit) : choisie par lui, une touche, par compte. cTrader ne la donne pas.
  · Règles (ftmo.com, lues le 26/12/2026) : `FT_S`. 2 étapes : 10 % fixe sous le départ, objectif 10 puis 5 %, 4 jours avec une position OUVERTE. 1 étape : limite qui monte avec le plus haut solde de fin de journée ; la règle du meilleur jour n'est que rappelée.
    Certains comptes Swing achetés depuis le 17/12/2026 ont d'autres chiffres (6 % à l'étape 2, 3 % par jour) : pas gérés. Journée FTMO = heure de Prague (`ftDay`).
  · Pas fait : le robot ne surveille pas la perte totale (il faudrait une v7). Le ticket n'en dit rien.

## Réglages

- RÉGLAGES (`beta/js/45-reglages.js`, 24/12, à sa demande ; `st-*`, style « RÉGLAGES »). En haut « Sauvegarder » et cTrader, puis sa journée dessinée (`setDrawHtml` : une case par position, trait rouge = ligne d'arrêt), qui suit la saisie.
  · Dix lignes dépliables (`set-<clé>` : lim, risk, etat, sty, gage, inst, ct, acct, aff, sav), valeur du moment écrite dessus, une seule ouverte ; y aller d'ailleurs : `setGo(clé)`. Mêmes champs et mêmes id qu'avant, liste vérifiée dans l'essai.
  · Barre du pouce `#setDock` seulement si quelque chose a changé (`setDiff`) : « Tout de suite » / « Demain ». Contrat d'Ulysse INCHANGÉ ; la raison (`#sWhy`) n'est demandée que pour assouplir, dans une feuille avec « Garder ma règle ». Quitter sans enregistrer = saisie gardée et dite (`setLeave`, `SET.keep`).
  · DÉFAUT CORRIGÉ : « Enregistrer les réglages » ne gardait qu'une liste de champs et effaçait couleurs des UT (`utSty`), sortie par défaut (`exitDef`), options de suiveur (`trailOpts`). Maintenant tout est gardé (`setRead` part de `settings`). **Encore dans la version en service** pour les deux derniers.
  · Favoris et valeurs du point = une table (`pvTable`), qui écrit dans `sFavs` et `sPv` (formats inchangés). La fausse phrase « ne passe jamais d'ordre » a disparu du branchement cTrader.

## Mon état

- MON ÉTAT (`02-activation.js`, 24/12, à sa demande ; `en-*`, style « MON ÉTAT »). Deux colonnes réglées au doigt (ressenti, envie de cliquer ; pointillé = seuil rouge) à la place de la jauge et des deux curseurs ; trois vues (`actShow`, `goAct`) : Maintenant, Ma journée (courbe, entrées à toucher, relevés), Mes chiffres.
  Relevé, seuils, pauses, respiration : inchangés. Les phrases sont SOUS les colonnes : au-dessus, elles les faisaient bouger sous le doigt. Déclencheurs en icônes au trait (`TRIG_IC`), partout. Essais des deux écrans : `tests/reglages.py`.

## Comportement maintenant

- LE BOUTON S'ALLUME SOUS LE DOIGT (31/12, 10 h 27, « ça se met en gris, ça attend un moment et passe en vert »). Mesuré comme « L'ACCUEIL SANS ATTENTE » : 3 à 7,4 s, puis 0,06 à 0,14. Essais : fin de `tests/vite.py`.
  · Ordre : mémoire et bouton d'abord (`momentTap`, `moShow`), écriture ensuite (`momentSave`, une à la fois), les autres écrans 0,9 s après le dernier toucher (`moLater`). Écriture refusée = le bouton s'éteint et l'appli le dit.
  · Trouvé en passant : des touchers rapprochés partaient tous de la même fiche, seul le dernier restait. Corrigé, y compris quand cTrader change le stop au même instant (`moHas`, `moAdd`).
  · « Calme » ou « Tendu » faisait descendre la page vers « Quelque chose à signaler ? » : plus depuis ce volet (`quickAct(…, stay)`). La question reste en bas.
- LE VOLET SE REFERME SEUL (31/12, 12 h 19, « quand j'ai fini, ça ne se ferme pas » : le texte l'annonçait, rien ne le faisait). `moTick`, `moShut` (14), même chose dans la fiche.
  · Trois questions répondues = fini : fermé 4 s après le dernier toucher, plus si la réponse est longue à lire. Sinon 3 min. Ouvert sans rien toucher : il reste ouvert. Rouvert exprès : il ne se referme pas une deuxième fois avant les 3 min.
  · Jamais doigt posé ; son titre reste à l'écran ; s'il est plus bas dans la page, ce qu'il lit ne bouge pas. `MO.shut` : un redessin ne le rouvre pas (avant, replié à la main, il se rouvrait). Ouvert de sa main : `MO.on` effacé, sinon un relevé fini ailleurs le refermait aussitôt.
- COMPORTEMENT MAINTENANT (même message : « on remet le visuel et l'agencement au goût du jour ? » ; `14-suivi-direct.js`, `livePsyHtml`, `mo-*`, icônes `MO_I`). Le même bloc sur l'Accueil et dans la fiche (Gestion).
  · Trois questions, 18 cases alignées, icônes au trait au lieu des dessins de clavier ; éteinte = calme, allumée = pleine (vert, orange, rouge). La réponse s'écrit SOUS la rangée touchée (`data-mo`), une seule à la fois ; rien ne bouge sous le doigt (vérifié).
    « ✓ Ajouté au relevé » n'existe plus : la case pleine et « Relevé en cours » le disent. Données et historique inchangés (les libellés d'origine restent dans `SELFG`, `URGES`, `LV_STATES`, `moTxt` enlève le dessin à l'affichage).

## Le même habillage partout

- LE MÊME HABILLAGE PARTOUT (25/12, 21 h 57, sa demande : « s'il y a d'autres endroits où l'on peut faire cette refonte visuelle, le faire »). Visuel seulement. Essais : `tests/visuel.py` (19 écrans, deux tailles).
  · ICÔNES (`65-icones.js`, `TX_M` = emoji → dessin et couleur, `TX_P` = dessins) : le code et les données gardent leurs emojis, un observateur les remplace À L'AFFICHAGE, avant que l'écran se peigne. L'emoji reste dans `<desc>` : `textContent` rend le même texte, `inner_text` non.
    Nouvel emoji dans un écran = l'ajouter à `TX_M`, sinon l'essai le signale. Exclus : champs qu'il tape, feuille d'ordre, graphique, éditeur de captures (`TX_OUT`). Un emoji écrit par lui dans une note est aussi dessiné au trait quand elle s'affiche ; sa note n'est pas modifiée.
    Une boîte en colonne (flex column, grid) sépare l'icône de son mot : mettre les deux dans un `<span>`. Ne jamais comparer `innerHTML` à ce qu'on vient d'écrire (il a changé) : garder `el._h`.
  · Cartes nettement plus claires que le fond (`--hs`), un filet et 32 px à chaque titre de groupe (Accueil, Évolution, Préparer, Réglages), une idée = une carte. Piège (28/12) : une liste en `display:grid` prend la largeur de son texte le plus long et sort de l'écran ; toujours `grid-template-columns:minmax(0,1fr)` (essai : `cadre.py`). Fiche du Journal : plus de cadre dans un cadre ni de barre à gauche.
  · Carte « En cours » : Stop, Entrée, Objectif, Lot en quatre cases, dans l'ordre de la barre ; mêmes boutons, mêmes gestes, mêmes sécurités.
  · Corrigé au passage : à 320 px, la fiche en gestion dépassait de 14 px.
  · Pas touchés : graphique et ticket (déjà au trait).
