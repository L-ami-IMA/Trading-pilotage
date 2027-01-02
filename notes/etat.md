# Où on en est

> Seulement le présent. On remplace, on n'empile pas. Le passé : `historique.md`.
> Mis à jour le 02/01/2027.

## En service

- Appli : `trading-v40`, publiée le 02/01 vers 12 h 52, identique à la bêta : sécurité (`donnees.md`, « SÉCURITÉ »). Plus tôt, v39 : couleurs des horaires, et curseurs du scalp jusqu'au double. Plus tôt ce matin, v38 : horaires du DAX, du DJ et du BTC sur l'Accueil (`ecrans.md`, « HORAIRES DES MARCHÉS »). La veille, v37 : la partie appli du robot v11 (`robot.md`, « V11 »), et « Suiveur 1 R » ajouté après l'entrée qui démarre enfin. Le 01/01 aussi : v36 « Tes rebonds » (`ecrans.md`, « LE SUIVEUR TRANCHE »), v35 audit des ordres et filet contre les doublons (`ordres.md`, « L'AUDIT DU 1/1 » et « LE FILET »). « Dans la bêta seulement » ou « pas encore publié », écrit avant dans les notes, n'est plus vrai.
- À revoir par lui (v40), essayé ici seulement : l'appli s'ouvre-t-elle normalement, cTrader connecté, prix en direct ? Réglages → cTrader : « La bêta garde aussi une clé » apparaît-il ?
- À faire quand plus aucun agent ne travaille, avec son accord : réécrire l'historique pour enlever son adresse mail et les numéros de compte. Double authentification GitHub : à lui.
- À revoir par lui (v36), essayé ici seulement : après 22 h 07, son BTC du 31/12 est-il rangé à la bonne place dans « Tes rebonds » ?
- À revoir par lui (v35), tout essayé ici seulement : le ticket pendant une pause (« cette entrée sera un écart », 2 s) se comprend-il ? Un vrai armement sur ligne avec le robot : un seul ordre dans cTrader ?
- À lui demander après : un ordre armé AVANT une perte, qui part pendant la pause, doit-il compter comme un écart ? Aujourd'hui, oui.
- À revoir par lui (v34), tout essayé ici seulement : la ligne d'arrêt qui passe à « 0 € » puis monte se comprend-elle d'un coup d'œil ? La touche « Lot … » du ticket, utile ? Un scalp préparé fait-il bien avancer le compteur après son bilan ?
- À revoir par lui (v38), essayé ici seulement : les heures du DAX, du DJ et du BTC sont-elles les mêmes que dans ses fiches cTrader, week-end du BTC compris ?
- À revoir par lui (v39), essayé ici seulement : le trait blanc du scalp se comprend-il ? Un vrai scalp au-delà du trait : stop et objectif à la bonne distance chez cTrader ?
- **Dans la bêta, pas publié (02/01)** : « ouvre à 12 h » au lieu de « ouvre 12 h » (horaires, Accueil, `b3c6d48`). Il a décidé à 11 h 53 : PAS de publication à part, ça part avec la prochaine publication de l'autre agent, quand il aura fini. Cet agent lui demande son accord comme d'habitude, et le lui dit.
- **Robot v11 : il l'installe le 02/01 au matin** (sur son PC, `robot/LISEZMOI.md`, « Mettre à jour le robot »). Jusque-là le v10 tourne et l'appli demande la mise à jour : normal. À vérifier avec lui après : « Robot en marche » sans « Mise à jour à faire », export `.algo` refait. Jamais vu avec le vrai cTrader : commencer par un suiveur « une fois en gain », petit lot en démo, appli fermée. Le réinstaller repousse de 7 jours l'arrêt automatique.
- À revoir par lui (v33) : son BTC du 31/12, fermé à la main à 22 h 07 (+2,6 R, stop alors à +1,16 R), premier vrai cas : où son suiveur l'aurait-il sorti ? Tranché au plus tard le 1er janvier à 22 h 07.
- À revoir par lui (v32), tout essayé ici seulement : sur son BTC ouvert, la carte dit-elle « cTrader le fait suivre » et le graphique avance-t-il ? « Break even » et « Stop / TP » trop bas dans la fiche ? Scalp : la moitié au lancement, puis la même place en changeant de durée. Silhouettes dans Préparer : reconnaît-il ses vraies UT d'un coup d'œil, assez de détail, trop ?
- À revoir par lui (v31) : le volet se referme 4 s après son dernier toucher, trop court, trop long ? Ses scalps du 30/12, reclassés à la première synchro ?
- Vu en vrai par lui (31/12, 17 h 10, BTC, démo) : le suiveur de la sortie prévue tourne chez cTrader (« TSL »), son stop avance à la distance affichée et la vraie appli reçoit le nouveau niveau. Pas prouvé : que le robot le fait seul, appli fermée (essai B).
- Vu par lui (v30, 12 h 19) : les cases s'allument vite. À revoir, une position ouverte : l'Accueil s'ouvre-t-il d'un coup ? Tablette couchée (`ecrans.md`, « COUCHÉE ET BASSE »), à lui montrer sur sa Xiaomi Pad 6. Vu ici seulement, données inventées.
- À revoir par lui (v29) : fluidité, téléphone et tablette, petite vue ouverte. Tablette couchée, appli installée encore réduite le 30/12 à 19 h 07 : la fiche d'installation sans « portrait » est en ligne depuis le 29/12 à 19 h 43, Chrome doit refaire l'appli ; demandé d'essayer dans un onglet. Toujours réduite le 1er janvier = chercher un autre moyen.
- À revoir par lui (v27) : un ordre dont le stop est sur un biseau, le ticket dit-il bien quand il finit ? (v26) : « Raccourcir » son biseau H1 presque vertical, au doigt, téléphone et tablette ; sa tablette qui tourne (Chrome refait l'appli installée seul, un jour ou deux) ; « Passages » et l'heure du fichier.
- **Robot v10 en marche** (démo), vu dans l'appli principale le 30/12 à 16 h 55 (« tes garde-fous et ta réserve compris »). cTrader l'arrête seul au bout de 7 jours en démo, donc vers le 6 janvier : à relancer depuis cTrader Mobile → Algo.
- Publiée avant les essais en démo ci-dessous : rien de ce qui touche aux ordres depuis le 26/12 n'a été vu avec le vrai cTrader.
- Il ne passe plus d'ordres que depuis la vraie appli (la clé cTrader y est).
- cTrader est souvent en maintenance chez FTMO le samedi matin (ftmo.com/en/trading-updates) : regarder avant de chercher un défaut.
- Essais automatiques sur GitHub depuis le 26/12 : voir `essais.md`.

## À la suite, pour l'agent qui travaille en ce moment (31/12, 12 h 15, sa demande)

> Fait = l'effacer d'ici. Rien ci-dessous n'est commencé, sauf ce qui est dit « fait ».

1. **Avant d'envoyer : repartir de `main`.** v31 publiée vers 14 h 45, avec ton travail sur « À l'heure prévue ». `git fetch`, puis poser tes changements dessus ; ne jamais renvoyer une copie entière d'un de ces fichiers d'avant 9 h 50.
   Changés dans `beta/` : `css/app.css` (une règle `.or-closes`), `js/` 08, 09, 14, 18, 24, 25, 26, 53, 61 ; puis encore 05, 14 et 28 (volet qui se referme seul, choix d'une phrase) ; aussi `tests/vite.py`, `tests/tout.py`, `essais.yml`. Son « Oui » de 14 h 32 valait pour v31 seulement : pour une autre publication, lui redemander.
2. **Fait (31/12, 13 h 30), ne pas refaire** : les choix sous une phrase de l'Accueil ne se referment plus seuls (`hmSet`, 28 ; essai dans `paroles`). C'était bien ce qui faisait planter `paroles` sur GitHub.
3. **À lui demander, ne rien changer avant : « Calme » après une perte.** Lu dans le code, pas rejoué : si la respiration s'ouvre et qu'il l'annule, l'appli dit « Relevé annulé », mais « Calme » reste noté dans la position (`momentTap`, 14 ; `quickAct`, 09). Déjà ainsi avant v30. Le rejouer, puis lui demander s'il doit s'effacer.

**À respecter pour garder la vitesse** (`ecrans.md`, « L'ACCUEIL SANS ATTENTE » et « LE BOUTON S'ALLUME SOUS LE DOIGT »)
- Ce qui suit le prix passe par `liveSet`, jamais par `innerHTML`. Mesurer avec de vrais horaires (`HOR` dans `vite.py`), sinon la lenteur ne se voit pas.
- Un toucher allume d'abord, enregistre ensuite, refait les écrans en dernier. Relancer `vite` après tout changement de l'Accueil ou de la carte d'une position.

## Prochain rendez-vous : lundi 28/12, essais en démo sur le DAX ou le Dow

Son choix du 26/12 : pas sur BTC. Le guider pas à pas, une étape à la fois, dans la vraie appli.
Vérifier d'abord que l'appli voit toujours le robot (« ta réserve compris »).

**Essai G : la réserve, appli fermée**
1. Réglages → Limites du jour → Perte max par jour : 30 € (immédiat).
   À LUI DIRE AVANT : remonter à 750 € demande une raison, attend 24 h, puis un moment sans position ouverte ni prise ce jour-là
   (`ulyssesPending`, `applyPending`, fichier 18). Sa limite reste donc à 30 € au moins jusqu'au lendemain, même heure.
   Faire l'essai G après ses autres essais du jour, et demander 750 € aussitôt fini.
2. Une petite position, environ 20 € exposés.
3. Une 2ᵉ entrée à un prix LOIN du marché, environ 20 € exposés → le ticket dit « Il manque… » → « Mettre en réserve ».
4. Dès que la 1ʳᵉ est en gain : appli FERMÉE, puis son stop à l'entrée depuis cTrader.
5. Une minute, rouvrir : la 2ᵉ doit être passée de « En réserve » à « Attend un prix », UNE seule fois.
6. Annuler la 2ᵉ, fermer la 1ʳᵉ, demander le retour à 750 €. Ces positions comptent « sans fiche ».

Ce qui peut la bloquer sans être un défaut : positions du jour (3), pause après une perte, prix déjà passé, Mon état chaud.
Si rien ne s'arme : une capture d'Ordre → En cours et le journal du robot (lignes 📦).
Jamais vu en vrai : un ordre accepté à 30 % / 190 % du prix, et la valeur du point lue par le robot.

**Ensuite, un seul à la fois, appli fermée**
- C : ligne d'arrêt basse, deux entrées armées, une petite perte → les deux retirées.
- D : « Une seule des deux », deux horizontales proches.
- E : sortie à l'heure, petite position, 1 h.
- F : filet, montant bas, petite perte. Puis lui demander le montant de son vrai filet (ligne d'arrêt 750 €, limite FTMO 5 000 €).

Tant que C à G n'ont pas marché en vrai, il ne doit pas compter dessus.

**Quand tous ses essais sont finis** : lui rappeler Réglages → « Repartir à zéro », un matin avant sa première position. Une seule fois. Pas avant : les essais compteraient dans son vrai historique.

## À essayer par lui

**À essayer en premier (en démo, petit lot, un à la fois)** : ce que la 2ᵉ relecture n'a pu essayer qu'avec un faux cTrader
1. Entrée sur ligne au contact, appli ouverte : dans cTrader, le stop et l'objectif sont-ils bien là ? (le plus important)
2. Ordre au marché, « ½ », puis « Break even » tout de suite : l'objectif est-il encore là ?
3. Suiveur en marche, puis changer seulement l'objectif : la distance reste-t-elle la même ?
4. Un ordre que le prix doit franchir (stop limite) : FTMO l'accepte-t-il ? Si le prix saute, cTrader le retire-t-il ou attend-il ?
5. Mode avion juste après l'appui, puis réseau remis : un seul ordre, et l'appli le dit seule ?
6. Appli fermée : le robot fait-il « BE puis suiveur » ? (c'est l'essai B)

**Ordres et robot (en démo), du plus utile au moins utile**
1. Un petit ordre avec le nouveau ticket (au marché, puis à un prix), clôture ½ et tout.
2. Essai B du robot : ordre au marché, sortie « BE puis suiveur », appli fermée → BE à +1 R, suiveur à +2 R dans cTrader (le n° 6 ci-dessus).
3. Stop / TP sur une oblique, appli ouverte puis avec le robot (horaires DAX FTMO).
4. Suiveur à la main : « une fois en gain » puis « dès maintenant » ; le stop avance-t-il à la distance affichée ?
   (Suiveur d’une sortie prévue : vu en vrai le 31/12, le stop avance.)
5. Deux entrées sur ligne armées ensemble, avec le robot, appli fermée.
6. Réserve : le nombre de positions du jour la bloque-t-il trop souvent ?
7. Une position fermée en deux fois ou renforcée : le film montre-t-il les bons gestes, aux bonnes heures ?
8. Photo automatique : les deux photos sont-elles dans la fiche, avec la bonne UT ?
9. Couper le réseau sur le graphique : « Prix figé » apparaît-il ?
10. Une cassure avec stop de la fiche : lot réduit, stop au bon prix, raison lisible quand rien ne part.

**À vérifier sur son téléphone**
- Monnaie de son compte affichée partout (bêta) ; la valeur du point du DAX et du BTC dans Réglages est-elle bien dans cette monnaie ?
- Alignement des bougies H3 avec cTrader ; aimant des traits au doigt ; son canal W1 en place en D1.
- Éditeur de captures : couleur en glissant depuis le trait, flèche recolorée, mots au clavier, zoom à deux doigts, geste « retour ».
- Séparer la fiche mal reliée du 23/12 (Accueil → « Fiche à vérifier »), puis lire le film d'une position fermée.
- Réglages → Sauvegarde → « Choisir » : Android accepte-t-il le dossier ? Le lendemain, un fichier de plus dedans ?
- Un vrai renouvellement de clé cTrader ; l'heure de départ du robot affichée.
- Reprendre de la bêta : rien en double sur le graphique ? Ses couleurs d'UT et ses réglages d'état sont-ils encore là ?
- Tracés vers la tablette : comment passe le fichier, la tablette l'ouvre-t-elle, le retour est-il juste ? Android ou iPad ?
- Bilan prérempli : les faits sont-ils les bons sur ses vraies positions ?

- Glisser sur le nom du marché (bêta, 29/12) : le geste vient-il tout seul ? Un cran de 44 px, bon pas ?
- Mesurer, zone, petite vue (bêta, 28/12 au soir) : la petite vue assez grande, au bon endroit, ou cache-t-elle ses bougies ? D1 par défaut, est-ce le bon choix depuis M15 et H1 ? La zone assez visible, assez discrète ? Mesure : manque-t-il quelque chose ?
- Graphique sous le doigt (bêta, 28/12 au soir) : la roue s'ouvre-t-elle à chaque fois en grand ? Le réticule qui reste, plus pratique ou gênant ? « Annuler » au bon endroit ? Le zoom à deux doigts avec un outil en main ?
- Bêta du 28/12 : fiche « après un signal » → le ticket dit-il assez clairement « ton prix » ? Tirer une ligne armée → la question apparaît-elle, et seulement là ?

- Le graphique se range (v25, 29/12) : après « Entrer sur cette ligne », le bas du graphique est-il libre ? Le stop se pose-t-il du premier toucher ?

**La vie d'un trait** (en service depuis v20)
- Brouillon / au propre / ancien : les pointillés se lisent-ils ? Les anciens se réveillent-ils assez tôt ? La bande du bas prend-elle trop de place ? Le halo, gardé ou coupé ?

**Son avis, à l'usage**
- Écrans d'accord entre eux (bêta, 29/12, `ecrans.md`) : sa fiche en écriture refaite lui va-t-elle ? La touche qui s'éclaire, assez visible, trop ? Onglet ouvert en gris-bleu plutôt qu'en bleu plein ? Un des textes enlevés lui manque-t-il ?
- Une seule fiche : naturelle ? L'ancien écran Analyse lui manque-t-il ? « Garder » au bon endroit ? Relire une vraie idée.
- Préparer au milieu : sous son pouce ? Le mode à sa place ? L'appareil photo de chaque ligne : assez rapide, bien cadré ?
- Sa tablette (Android, 720 de large debout) : ouverte le 29/12, elle montrait l'ancienne barre d'onglets du haut ; corrigé et publié (v24), à revoir par lui, clavier ouvert aussi. Debout : « c'est top » (29/12, 18 h 09). Couchée : l'appli installée ne tournait pas, corrigé, pas encore publié. Ses données ne suivent pas d'un appareil à l'autre.
- Enchaînements (bêta, 28/12) : avec son vrai clavier, la suite arrive-t-elle au bon endroit ? La page bouge-t-elle quand il ne veut pas ?
- La peur d'agir (bêta, 28/12) : note-t-il « J'ai eu peur d'y aller » ? À relire vers 5 fiches laissées, avec la ligne d'Évolution.
- Plus de fenêtre avant l'ordre quand la fiche est au vert et préparée avant (bêta, 28/12) : à relire vers 10 trades, ses positions « 2ᵉ du jour » et « après une perte » font-elles mieux ou moins bien ?
- Journal par étapes (bêta, 28/12) : trouve-t-il tout de suite ce qu'il cherche ? S'ouvrir sur « En cours », bon choix ? Les idées rangées par ce qu'elles demandent, plutôt que par marché ? Les terminées repliées lui manquent-elles ?
- Accueil réorganisé (bêta, 28/12) : trouve-t-il tout ? Les lignes fermées au départ lui font-elles oublier un bilan ? L'anneau plus petit lui manque-t-il ?
- « Contre elle, jusqu'à un niveau » (bêta, 28/12) : ses figures sont-elles bien vues cassées sur de vraies bougies ? Confrontation allégée : assez légère, trop ? (à revoir vers 10 trades, avec sa ligne dans Évolution)
- Scénario face au graphique (bêta, 28/12) : le prix touché est-il le bon sous son doigt ? Les mots en touches sont-ils les siens ?
- Lire une UT (bêta) : les trois captures se comprennent-elles sans réfléchir ? Écrire avec le vrai clavier : la photo reste-t-elle assez grande ? Le 4H lui manque-t-il ici ? « Elle se retourne » : assez exigeant, trop ? (à revoir vers 10 trades). Les dessins du temps de vie se comprennent-ils sans réfléchir ? Après M5, revient-il toujours à Marché ? La touche du clavier mène-t-elle à la suite partout ? « ‹ » bien placé ? Les dessins des repères parlent-ils ?
- Appareil photo du graphique : photos rangées là où il les attend ?
- Idées sur le graphique : utiles ou de trop ? « J'attends » : l'heure annoncée est-elle la bonne ? Le point du matin ?
- Ticket sur une ligne : trouve-t-il le lot, la sortie, l'entrée à un prix sans chercher ? La case de la palette, assez grande ?
- Graphique en grand : le quart de seconde d'attente le gêne-t-il ? Menu rond gênant près d'un trait qu'il regarde ?
- Neuf UT : M10 et M2 utiles ? Touches à côté ? Change-t-il d'UT sans le vouloir ? Le crayon coûte-t-il un toucher de trop ?
- Couleurs des UT : manque-t-il un réglage ? Ses choix faits, lui proposer d'en faire le départ.
- Respiration du stop : bonne valeur par défaut sur son DAX ? Le repère des mèches lui parle-t-il ? L'étiquette tirée derrière la ligne ?
- Entrées désarmées : la phrase sur ce que le prix a fait l'aide-t-elle ? Assez visible le matin ?
- Plusieurs positions : la ligne en dit-elle assez sans l'ouvrir ? Retrouve-t-il la bonne quand deux sont sur le même instrument ?
- Sans fiche : les trois touches puis « Laisser passer » ; « J'ai envie » pour de vrai ; clôture à la main ; bilan depuis l'Accueil.
- Les phrases : lesquelles tombent juste, lesquelles l'agacent ? Trop, pas assez ? En a-t-il écrit ?
- Mon état et Réglages : quelque chose lui manque-t-il ?
- Second regard : après quelques jours, est-ce que ça l'aide ? Sinon on l'efface. Lire « Tiennent-ils mieux que le hasard ? ».
- Dans quelques semaines : « Tes lectures » (20 au moins), quelles phrases le font renoncer, l'agitation (20 positions au moins).

- Suivre le prix et « Visible jusqu'en » (v28, 30/12) : ses anciens traits se sont-ils allongés à bon escient ? 8 bougies, bonne limite ? La rangée de plus prend-elle trop de place ?
- **Mode scalp (v28, 30/12)** : essayé en vrai par lui le 30/12 à 11 h 44 (stop, objectif, fermeture à l'heure). Appui de 0,8 s, refus au-delà de ses limites : pas encore vu par lui. Puis (13 h 06) neutre, pause = éteint, zone obligatoire après trop de pertes : essayé ici seulement. À décider : ses 3 positions du jour comptent les scalps, donc après 3 scalps la zone ne sert plus à rien ; le ticket sans fiche pendant ce blocage ; la limite de distance (1 fois sur 20) bonne sur ses vrais DAX et BTC ? Sa fiche : `beta/guide/scalp.html`, à relire si ses règles changent.
- **Sortie à l'heure prévue (v31, 31/12)** : un scalp fermé seul est écrit « À l'heure prévue », plus « coupée en manuel avant le TP ». Ses anciennes fiches se reclassent à la première synchro. Essayé ici seulement. À revoir par lui : ses scalps du 30/12. Voir `ordres.md`, « SORTIE PAR L'HEURE ».
- L'endroit montré (v28, 30/12) : toucher une ligne de « Pendant ton absence » → le trait puis le rond se voient-ils du premier coup ? Assez long, trop ?
- Effacer une info de « Pendant ton absence » en la balayant (v28, 30/12) : le geste vient-il du premier coup, sans effacer sans le vouloir ?
- Guide (v28, 30/12) : trois « ? » (Confrontation, ticket, « En cours »), douze fiches (bien démarrer, accueil, graphique, préparer, confrontation, ordre, en cours, journal et évolution, mode scalp, droit d'exposition, gains protégés, robot), Réglages → Guide avec recherche. Il avait relevé trois oublis (30/12, 10 h 34 : « Pendant ton absence » et l'endroit montré, le graphique en grand, la roue) : ajoutés, avec trois fiches entières qui manquaient. Essayé ici seulement.
- Droit d'exposition (v28, 30/12) : ordre sans fiche réduit de moitié dans les moments à risque ; deux gains préparés ne demandent plus rien. Voir `comportement.md`.

## Décisions qui lui appartiennent

- Vu le 01/01, rien changé : une position encore OUVERTE chez cTrader montre déjà, dans sa fiche, « Comment la position s'est clôturée ? » (Sortie) et « Plan respecté ? » (Bilan). Les cacher jusqu'à la clôture ? À lui de dire.
- Trouvé en écrivant le guide (30/12, rejoué), RIEN n'a été changé, à lui de choisir :
  · Après une perte : version complète pendant 60 min (`loss`), mais « Séquence à risque » dure 120 min. Entre les deux, le bandeau dit « Contexte calme » et la question dit « Il y a 90 min : perte ».


- Règles de blocage : seuil Faible / Moyenne / Forte, heure inhabituelle.
- Entrées fractionnées envoyées par l'appli et rattachées à la même fiche.
- Une même ligne peut compter deux fois dans l'avantage (niveau + cassure, S/R + 3ᵉ passage). Question posée le 23/12.
- Le résultat en € en tête d'une fiche clôturée : toujours, ou seulement si « montants » est allumé (aujourd'hui).
- Le stop de secours (positions ouvertes sans stop directement dans cTrader) : s'en sert-il encore ? Demandé deux fois.
- Couleurs du sens dans le ticket (cyan / violet au lieu de vert / rouge) : montrées, à remettre s'il le demande.

**Refusé, ne pas reproposer** : « même idée » (la 2ᵉ entrée s'efface si la 1ʳᵉ perd) ; une cinquième palette de couleurs d'UT.

## Idées pas commencées

- Proposé le 26/12, à lui de choisir : entraînement sur bougies passées.
- Rejouer les trades « pas pris » avec les bougies ; revoir l'agencement de la fiche en écriture.

## Repères

- Compte de test : FTMO Demo (GER40.cash = DAX, 1 € / point / lot), jeton « Trading » sur le téléphone. Une clé cTrader par appareil.
- Il n'aura bientôt plus de PC, seulement son téléphone Android. GitHub compile le robot sans PC et en sort un `.algo` ; l'installer depuis le téléphone n'a jamais été essayé. Rien à faire sur le PC (v6 en marche, export `.algo` fait).
