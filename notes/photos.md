# Photos et captures

> Paragraphes écrits au fil des jours. La racine et `beta/` sont identiques depuis le 25/12/2026 : « encore dans la version en service », « dans la bêta seulement » ou « pas encore publié » ne sont plus vrais.
> Ce fichier dit comment ça marche et pourquoi. Quand un comportement change, corriger le paragraphe au lieu d'en ajouter un.

## La photo du graphique

- LA PHOTO DU GRAPHIQUE (`beta/js/43-photo.js`, 24/12, son accord). Une capture = une photo de SON graphique, rangée toute seule.
  · « Photo » remplace « Capture » si cTrader est branché et l'instrument choisi (`phCan`) : UT et scénario de l'analyse et de la position, fiche du Journal. `phOpen` ouvre le graphique en mode photo (`PHO.mode`) : « Garder » à la place d'« Ordre »,
    une ligne dit où elle ira ; changer d'UT change la case. Scénario et position : entrée / stop / objectif (/ sortie) dessinés, et les lignes d'une AUTRE position ouverte cachées (`phSolo`). Galerie toujours à côté ; seule sinon, comme avant.
  · « Photo de mes UT » (toutes d'un coup) et la photo en un toucher : ENLEVÉES le 26/12 au soir, à sa demande (« je ne veux pas de ça »). Ne pas les reproposer. Voir « Lire une UT sur le graphique ».
  · Appareil photo sur le graphique (`phCam`) : demande « Où la ranger ? », Analyse ET Position toujours proposées, commencées ou non (24/12, 10 h, sa question : « d'office dans analyse, si je veux dans position ? »), plus les positions ouvertes ou préparées.
    Il choisit une fois : les suivantes du même instrument vont au même endroit jusqu'à la fermeture du graphique (`PHO.last`). « Changer » dans le message retire la photo et repose la question. Fiche vide = elle prend l'instrument ; fiche sur un autre instrument = pas proposée, et c'est dit.
  · `phShot` = même dessin que l'écran (`cvDraw`) sur un autre canevas, `CV.shot` (1 écran, 2 hors écran) coupe ce qui n'est pas le dessin. L'image garde `cv: { inst, ut, t }` → bouton « Graphique » de la visionneuse. Il ouvre le graphique à la même UT, au moment de la photo. Le trait vertical « Ta photo » est ENLEVÉ (26/12, 20 h 51 : gênant, pas utile).
    Toute nouvelle galerie doit recopier `cv` dans ses éléments. Essais : `tests/photo.py`.
  · Piège rencontré : `var PH` existait déjà (`12-calculs-etat.js`), le second effaçait le premier sans erreur → `node tests/noms.js` vérifie qu'aucun nom partagé n'est déclaré deux fois. À lancer après tout nouveau fichier.

## Lire une UT sur le graphique

- LIRE UNE UT SUR LE GRAPHIQUE (`beta/js/70-lecture-ut.js`, `lu*`, 26/12, 18 h 48 et 19 h 26, son organisation). Essais : `tests/lecture.py`.
  · L'appareil photo d'une ligne (`.ut-cam`) ouvre le graphique dans CETTE UT (`PHO.mode.read`). Les UT disparaissent, à leur place : Hausse, Baisse, Range. La bulle est la même donnée que la ligne (`newPUT[k].trend`), notée tout de suite.
  · Trois captures, toujours la même place : « Capturer et écrire » (`luWrite` : la photo, sa note à elle, puis UT suivante ou « Mes UT »), « Capturer » (retour à la liste), « Capturer, puis H3 » (le graphique passe à la prochaine UT sans photo, `luAfter`, sans se fermer).
    Toutes faites = plus de « puis », Capturer devient le bouton clair. Dans la liste, l'appareil de la prochaine ressort (`.nx`).
  · Rien ne se perd : « retour » ou ✕ garde la bulle, et le texte est écrit à chaque lettre. Photo sans bulle permise. Importer, crayon et ✕ sont en haut des bulles.
  · UNE PHOTO DE PLUS sur la même UT : derrière le « + », « Ajouter une photo » (`[data-luadd]`), même écran, rangée à côté des autres avec son propre texte. Là seulement quand la ligne a déjà une photo : sinon c'est l'appareil de la ligne. (« Cadrer moi-même », enlevé à 20 h 10, lui a manqué à 20 h 51.)
    En 4H, M10 ou M2 : l'appareil photo du graphique (`phCam`), qui range dans l'idée en cours (4H → H3, M10 → M15, M2 → M5).
  · ÉCRIRE DANS LA FICHE (26/12, 21 h 24, sa remarque : cadre qui grandit tout seul, rien pour finir, la croix d'à côté qui supprime). Dans la liste une note se LIT (`luNoteBtn`) ; la toucher ouvre la même feuille que « Capturer et écrire » (`luNoteAt`, sur `body`) : photo, texte, « Terminé » au-dessus du clavier.
    « Retour » du téléphone = Terminé. Toucher le texte sous une ligne fermée = le modifier tout de suite (deux textes : la ligne s'ouvre). Même chose pour les captures du scénario. « Écrire une note » n'est là que sur une ligne sans photo.
    « Terminé », « Mes UT », « Capturer » : retour à la liste, toutes les UT REFERMÉES et les six à l'écran, celle qu'il vient de faire s'éclaire (`luHome`, 26/12, 22 h 12). La feuille est `data-noswipe` : un glissé sur la photo changeait d'écran derrière.
  · FIN DES CAPTURES = MARCHÉ, TOUJOURS (27/12, 7 h 44, « parfois ça me redirige vers l'accueil »). M5 est la fin, même si une UT est sautée (`luAfter` ne remonte plus ; son appareil photo reste allumé). Croix, « retour », import, capture : `chartClose` appelle `luHome`. Trois causes reproduites :
    glisser un peu sur un bouton du graphique changeait l'écran DERRIÈRE (`swipeAllowed` : seulement dans une page) ; un deuxième toucher tombait sur la barre du bas (`LU.hold`, 450 ms) ; la page rechargée par Android repartait de l'Accueil (`luBack`, moins de 30 min). On ne sait pas laquelle il a eue.
  · REPÈRES (`luRepAt`, `LU_REP`, 27/12, 0 h 04, « un peu plus visuel ») : une feuille comme pour écrire, la photo en haut, dix dessins par deux, un toucher coche, retoucher enlève, « Terminé ». Toujours gardés à la fin de la note (« texte · Support · Cassure », `luTags` / `luJoin`) : rien à convertir ; en écrivant il ne voit que son texte.
  · SUPPRIMER UNE PHOTO (`phDel`, 26/12, 23 h 22, sa remarque : la poubelle était cachée dans la feuille du texte, en haut à droite). Sur la photo elle-même : miniature → « Supprimer » sur la rangée du pouce (`data-lbdel`, seulement pour les photos de Préparer, `del: true` dans `galleryItems`), ou la poubelle au coin de la miniature, ligne ouverte. Un toucher, « Annuler » 8 s.
    En grand, les messages passent devant, au-dessus des boutons (avant : derrière la photo, « Annuler » invisible). Quatre boutons : l'éditeur garde les mêmes places. Note seule : poubelle à gauche de « Terminé ».
    À RETENIR : avant de lui donner un écran, refaire le parcours ENTIER au doigt (prendre, écrire, corriger, supprimer, refaire) et compter les touchers. Trois retours de suite venaient d'un geste pas parcouru.
    Cause du cadre qui grandissait : `autoGrow` mesurait une zone étirée par sa rangée (flex), donc elle-même + 2 px à chaque lettre. Mesurée détachée depuis.
  · REFUSÉ par lui (26/12, 19 h 26) : reproposer sa lecture W1 / D1 / H3 d'une idée précédente (« toujours vraie ? »). Ne pas reproposer.

## La photo automatique

- LA PHOTO AUTOMATIQUE (`beta/js/44-photo-auto.js`, 24/12, à sa demande). Chaque position reliée à cTrader reçoit une photo à l'entrée (« pendant ») et une à la sortie (« après »), refaites avec les bougies jusqu'à la minute exacte (`apBars`, bougie du moment en M1).
  · Aucun prix d'après le moment, aucun trait tracé après (`CV.shotT` filtre `cvDrList`). Limite : un trait DÉPLACÉ depuis est à sa place d'aujourd'hui ; faite plus de 10 min après = « refaite » dans le nom.
  · Entrée : UT du mode, sinon celle du graphique. Sortie : la plus petite UT où tout le trade tient. `t.shots` = { in, out } : une photo effacée ne revient jamais. Rien avant `CT.apFrom` (2 jours avant l'arrivée de la fonction), 14 jours au plus.
  · Lancée après `opRun` et `ctSync` (`apSoon`), jamais pendant un appui maintenu, un glissé ou une synchro (`apWait`). Refus = 3 essais par ouverture. Réglages → cTrader : `CT.autoShot`. « Séparer » une fiche : ses photos automatiques partent, refaites pour la position.
  · Fiche en lecture : « À l'entrée » et « À la sortie » côte à côte en tête des captures (`apPairHtml`), hors de la comparaison avant / après, qui reste pour ses propres captures. Essais : `tests/auto.py`.
  · Défaut trouvé au passage : les changements d'UT n'étaient jamais comptés dans l'agitation (`AG.ut`, mauvais nom de bouton depuis le début) → corrigé ; les relevés d'avant le 24/12 disent 0 à tort.

## Une photo en grand

- UNE PHOTO EN GRAND (`openLightbox`, `01-base.js`, `lb-*`, 26/12, 7 h 34, sa demande : « les boutons graphique et annoter accessibles avec le pouce, au même niveau »). Essais : `tests/visionneuse.py` (cinq tailles).
  · Une seule visionneuse pour TOUTES les photos (Préparer, idée, fiche, photos automatiques). En bas : ‹ nom › puis Fermer, Graphique, Annoter. Annoter ne change jamais de place ; image importée = pas de Graphique, Fermer prend deux cases. Couché : une seule rangée.
  · ZOOM : `zpBind` (`71-zoom-photo.js`), refait le 26/12 à 22 h 12, le même en grand et dans la feuille pour écrire. Avant, un vrai pincé (petits pas) ne démarrait jamais : le seuil de 5 % s'appliquait à chaque pas. Essais : `tests/zoom.py`.
    Deux doigts ou deux touchers = la photo seule (26/12, vu sur sa capture de 8 h 41 : boutons décalés de 4 px) : avant, pincer agrandissait toute la page. Agrandie, un doigt la déplace ; sinon il passe à la voisine.
  · « Ne cote plus : dernière bougie à 6 h 55 » écrit sur la photo (`phOld`, 43) quand la dernière bougie est finie depuis plus de 10 min et une bougie (W1 et D1 : jamais ; photo d'un moment passé : jamais).
  · Avant : Graphique et Annoter en haut, coupés par la barre du téléphone (marge du haut oubliée), flèches posées sur les prix, et un doigt à côté d'un bouton fermait la photo.

## Éditeur de captures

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
