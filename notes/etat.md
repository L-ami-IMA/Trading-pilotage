# Où on en est

> Seulement le présent. On remplace, on n'empile pas. Le passé : `historique.md`.
> Mis à jour le 29/12/2026.

## En service

- Appli : `trading-v22`, publiée le 26/12 à 19 h 09. Dans la bêta seulement, pas encore publié : lire une UT sur le graphique (bulles, trois captures, écrire, zoom, supprimer depuis la photo), repères dessinés, « Photo de mes UT » enlevée (`photos.md`) ; « ‹ » et la suite de la page après une réponse validée, étapes ouvertes en haut, touche du clavier = question suivante, temps de vie dessiné, raison trop courte dite en écrivant, nouvelle Confrontation vert / orange / rouge sans points (`ecrans.md`, « LES FAITS FACE AU PLAN ») : il la teste dans la bêta depuis le 27/12, la vraie appli garde les points ; le rebond possible en points y est dit, par passage, sans juger ; le ratio n'est que dans Évolution (« Ton TP », avec « Tes rebonds »). À voir avec lui sur de vraies bougies : les points sont-ils justes ? Évolution adoucie, vue et aimée par lui le 28/12 ; « à une règle près » (hachuré) et « Préparer » du ticket qui garde ses réponses : à voir par lui. Attend sa réponse : garder 15 lettres pour la raison, ou accepter toute raison écrite. Publication de cette bêta : à ne reproposer qu'une fois la Confrontation validée par lui. Son ancien cadre de texte à croix, vu par lui le 27/12 dans Scénario, est celui de la vraie appli. Cadre du graphique (« Garder » entier en W1) : confirmé par lui le 26/12 au soir. Nouveau : brouillon / au propre / ancien, ligne du milieu, halo (`graphique.md`, « La vie d'un trait »). « Ton compte FTMO » : chiffres confirmés par lui. Pas encore vus sur son téléphone : la vie d'un trait, « Repartir à zéro », le stop tiré hors de sa ligne.
- **Robot v9 prêt, PAS installé** (29/12, remplace la v7 et la v8 jamais installées : mêmes règles que l'appli, dont le stop qui reste sur sa ligne). À installer avec la publication de la bêta, pas avant. D'ici là, la bêta garde les cassures elle-même, appli ouverte. À installer une seule fois, sur le PC ou depuis le téléphone (`.algo`).
- **La vraie appli (v22) a encore ces défauts**, corrigés dans la bêta (`ordres.md`, « COHÉRENCE DES ORDRES ») : entrée sur ligne faite par le robot, sortie « BE puis suiveur » ou suiveur à plus de 1 R, appli rouverte = stop collé au prix ; cassure à n'importe quelle distance ; ordre à franchir sans écart maximum ; « Inverser » ou « Infini » sur une ligne armée qui déplace ou retire l'ordre sans demander ; toucher un trait en bas de l'écran qui ouvre le ticket ou le met en « Ancien » (`graphique.md`). Lui proposer la publication.
  En attendant, dit le 28/12 : sur une ligne, un objectif ou un suiveur à 1 R.
- **Et ceux des deux relectures du 29/12** (`ordres.md`, « CE QUE LE VRAI CTRADER ENVOIE » et « LA DEUXIÈME RELECTURE »), corrigés dans la bêta seulement : stop suiveur qui recule, session coupée pas vue, réponse perdue puis renvoi = deux positions (rare), « Break even » juste après une entrée ou un « ½ » = objectif retiré, ancien objectif renvoyé, entrée sur ligne refusée puis renvoyée toutes les 15 s. Or il passe ses ordres depuis la vraie appli.
  Pas concernée par le plus grave (stop effacé après une entrée sur ligne prise au marché) : il n'était que dans la bêta, et serait parti avec elle.
  En attendant, dit le 29/12 : suiveur en marche = toucher au stop et à l'objectif dans cTrader, pas dans l'appli ; clôture refusée en anglais = quitter l'appli, revenir, ou fermer dans cTrader ; « Pas de confirmation » = regarder dans cTrader avant de renvoyer. Publication à lui de décider, après les six essais en démo ci-dessous.
- Robot : v6, en marche dans le cloud (démo, AUDCAD h1) depuis le 25/12 à 21 h 17. cTrader l'arrête seul vers le 1er janvier : à relancer depuis cTrader Mobile → Algo.
- Il ne passe plus d'ordres que depuis la vraie appli (la clé cTrader y est).
- cTrader est souvent en maintenance chez FTMO le samedi matin (ftmo.com/en/trading-updates) : regarder avant de chercher un défaut.
- Essais automatiques sur GitHub depuis le 26/12 : voir `essais.md`.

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

**Avant de publier les ordres (bêta, en démo, petit lot, un à la fois)** : ce que la 2ᵉ relecture n'a pu essayer qu'avec un faux cTrader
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
   En même temps, le défaut n° 1 du 29/12 : quand le stop avance dans cTrader, la carte de la vraie appli dit-elle « Le stop n’a pas encore bougé » ? (attendu : oui ; bêta : elle suit)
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

**La vie d'un trait** (en service depuis v20)
- Brouillon / au propre / ancien : les pointillés se lisent-ils ? Les anciens se réveillent-ils assez tôt ? La bande du bas prend-elle trop de place ? Le halo, gardé ou coupé ?

**Son avis, à l'usage**
- Écrans d'accord entre eux (bêta, 29/12, `ecrans.md`) : sa fiche en écriture refaite lui va-t-elle ? La touche qui s'éclaire, assez visible, trop ? Onglet ouvert en gris-bleu plutôt qu'en bleu plein ? Un des textes enlevés lui manque-t-il ?
- Une seule fiche : naturelle ? L'ancien écran Analyse lui manque-t-il ? « Garder » au bon endroit ? Relire une vraie idée.
- Préparer au milieu : sous son pouce ? Le mode à sa place ? L'appareil photo de chaque ligne : assez rapide, bien cadré ?
- Tablettes et ordinateur (bêta, 28/12) : l'a-t-il ouverte sur sa tablette, laquelle ? Ses données ne suivent pas d'un appareil à l'autre.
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

## Décisions qui lui appartiennent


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
