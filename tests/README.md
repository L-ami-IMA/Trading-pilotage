# Essais de la bêta

Tout est inventé : faux cTrader, fausses fiches, faux graphique. Aucune clé, aucune donnée réelle. Rien n'est envoyé à cTrader.

- `python3 tests/tout.py` : tout lancer. `python3 tests/tout.py ordres editeur` : seulement ceux-là. Il faut Python, Playwright, Pillow et `/usr/bin/google-chrome`.
- Essais : `accueil`, `plan` (plan du jour), `preparer`, `confrontation` (partir d'une analyse, lecture du graphique, refus et feu vert), `comportement` (ordre sans fiche, envies, clôture, bilan, règle, phrases), `journal`, `film` (bonne fiche, vraie sortie, trajet du prix), `origine` (vraie sortie : trois chemins, refus affiché), `regard` (zones proposées ; calcul seul : `node tests/zones.js`), `mise` (lot, droit du jour, centimes perdus), `historique` (jusqu'où remonte le graphique), `couleurs` (code couleur des UT, mise qui compte pour le droit), `memoire` (informations perdues dans les refontes puis remises), `arret` (« J'arrête pour aujourd'hui »), `evolution`, `ordres` (graphique, ticket, positions), `editeur` (captures),
  `onglets` (barre d'onglets, position prise ailleurs), `fiabilite` (réseau coupé, appli fermée, refus : jamais deux ordres), `suiveur` (stop suiveur activé à la main), `plein` (graphique seul, en grand), `robot` (entrée confiée au robot), `publication` (version en service générée dans une copie, sans rien publier).
- `reglages.py` : Réglages (rien de perdu, plus strict / plus souple, instruments, cTrader) et Mon état.
- `auto.py` : photos automatiques à l'entrée et à la sortie, barre des UT en bas.
- `pannes.py [numéros]` : pannes provoquées (tunnel, deux fenêtres, base fermée, mémoire pleine, autre compte, fiche ouverte pendant une clôture, fiche abîmée, minuit). `calculs.py` : positions, lots, R et jours recalculés à part, nombres tapés de toutes les façons, vitesse à 100 et 1 500 fiches.
- `reserve.py` (6 min) : la réserve, place manquante puis revenue, pannes, robot, fiche, pauses. À lancer après tout changement des ordres, des lignes ou de l’exposition. `robot6.py` (5 min) : la même réserve tenue par le robot v6 appli fermée, un seul ordre par entrée, autorisation du jour, et « une seule des deux » avec une entrée en réserve.
- `rond.py` : menu rond en plein écran, neuf UT, crayon. `garde.py` : une seule des deux, garde-spread, sortie à l'heure, filet (appli et robot v5). `feries.py` : après un jour fermé, dessin, ordre et robot au même prix. `multi.py` : plusieurs ordres au même moment, appli et robot (à lancer après toute modification des ordres). `ligne.py` : ligne d'arrêt du jour touchée, ce qui attendait est désarmé et rien d'autre. `respiration.py` : un brouillon par instrument, stop posé quelques points derrière sa ligne (ticket, fiche, suivi, robot). `robot4.py` : robot v4 (ligne d'arrêt appli fermée), historique des entrées désarmées et reprise le lendemain. `plusieurs.py` : plusieurs positions et ordres à la fois. `exposition.py` : part de la ligne d’arrêt, 0 % à break even, disponible, « Graph » d’un ordre. `notes.py` : notes écrites sur le graphique, décimales selon le zoom.
- `pouce.py` : glisser d’une UT à l’autre, même endroit dans le passé, palette au doigt, enchaîner les traits, ticket sur une ligne.
- `photo.py` : photo du graphique (analyse, position, journal, toutes les UT). `node tests/noms.js` : aucun nom déclaré dans deux fichiers.
- `hasard.py [graine] [cas,cas] [gestes]` : doigt au hasard sur tous les écrans, cherche erreurs, « NaN » et débordements (à lancer après un gros changement, pas dans `tout.py`).
- `disparus.py` : ce que les refontes ont enlevé par rapport à la version en service (liste à vérifier à l'écran, ce n'est pas un essai).
- Images : dans `/tmp/essais`. `captures_ordres.py <préfixe>` photographie le graphique et le ticket dans tous leurs états ; `planche.py sortie.png a.png b.png` les met côte à côte.
- `base.py` : ouverture de la page. `opened(navigateur, cas)` avec les cas matin, plein, stop, vide, perte, live, sansct, calme (`donnees.js`).
- `faux-ctrader.js` : le serveur imité (`__FK`). Prix : `__FK.px = 24340` ; `still` = prix immobile ; `reject` = ordre refusé ; `shut` = [[début, fin]] marché fermé ; `spread` = écart achat / vente ; `hol` = fériés annoncés ; `noCancel` = annulation refusée ; `log` = tout ce que l'appli a envoyé ; `tunnel()` / `retour()` = prise morte puis réseau revenu ; `cutAcc` = coupure pendant l'ouverture du compte ; `cancelRej` = retrait refusé.
- `entretien.py` (25/12, environ 1 min 30) : clé cTrader (renouvelée seule, partagée avec l'autre version, refusée, perdue), rappel du robot, copies automatiques et dossier, bilan prérempli.
- `paroles.py` (25/12, environ 1 min 30) : les phrases (nombre, doublons, longueur, banalités interdites), leur rotation, le moment où elles viennent, celles qu'il écrit.
- `idees.py` (24/12 au soir, environ 3 min) : une idée = un seul fil. Fiche unique et « Garder », « J'attends » surveillé (touche, clôture, oblique, rattrapage après 4 jours), idées sur le graphique, lectures comptées, leçon devant un setup pareil, point du matin. Prix imposés sur BTC, coté tout le temps : l'essai ne dépend pas de l'heure.
- `niveau.py` (4 min 30) : contre la tendance jusqu'à un niveau (figure cassée, objectif, traits rangés, achat et vente), et la Confrontation allégée selon la situation.
- `neutre.py` (2 min) : une réponse neutre partout (après une perte, Mon état, plan du jour, temps de vie) et la peur d'agir notée puis comptée.
- `tete.py` (3 min) : « Ta tête » dessinée, « ni chaud, ni froid », et la fenêtre avant l'ordre selon la situation et la préparation.
- `ecrire.py` (1 min) : le scénario face au graphique (place, clavier, prix touché, visée, photo, sans cTrader, retour du téléphone).
- `etats.py` (1 min) : brouillon, au propre, ancien ; ranger, réveil par le prix, canal quitté, milieu, halo ; un trait d'ordre ne se cache ni ne raccourcit jamais.
- `cadre.py` (1 min 30) : l'écran garde la taille du téléphone (onglets, UT, page trop large derrière), rien de mangé en bas ni à droite, photo comprise ; boutons du graphique séparés. Quatre tailles, dont la sienne (448 × 923).
- `ftmo.py` (1 min 30) : le compte FTMO (solde et jours lus écran ouvert, jamais pendant la synchro, coupure au milieu, autre compte, limite fixe ou qui monte, marge, position ouverte, tailles d'écran). `__FK.bal`, `__FK.reg`, `__FK.noTrader`.
- `depart.py` (1 min 30) : repartir à zéro une seule fois (refus au mauvais moment, archive, appui de 3 s, ce qui part et reste, cTrader et vieilles sauvegardes qui ne ramènent rien, 2e fois impossible, chiffres et suppression fermés après).
- `cote.py` (2 min) : stop et objectif du bon côté, par de vrais touchers (prix, horizontale, oblique, canal, triangle, étiquette tirée), achat et vente ; l'UT ne change pas sous le doigt.
- `visuel.py` (2 min) : dix-neuf écrans sans dessin de clavier, icônes à côté de leur mot, rien qui dépasse ; Journal en cartes séparées et « Comportement maintenant » (cases, réponse sous la rangée, rien ne bouge sous le doigt), quatre tailles d'écran.
- `relire.py` : relire une idée (lecture, scénario, une UT à la fois, gérer).
- `DECAL=-10` devant une commande : l'appli croit être 10 h plus tôt. L'heure des essais est fixe par défaut (mercredi 15 h 10) ; `QUAND=maintenant` = la vraie heure.
- `lecture.py` (1 min) : lire une UT sur le graphique (bulles, trois captures, écrire à côté de la photo, UT suivante, retour sans rien perdre, crayon, quatre tailles d'écran).
- `zoom.py` (1 min) : zoom d'une photo, en grand et en écrivant, par PETITS pas comme un vrai doigt (des bonds cachaient un zoom qui ne démarrait pas) ; page et boutons immobiles, un doigt déplace, glisser passe à la voisine, clavier gardé.
- `etapes.py` (1 min) : Préparer d'une étape à l'autre (« ‹ », une réponse validée montre la suite de la page, clavier compris) et la feuille des repères dessinés.
- `retour.py` (2 min 30) : après les captures, toujours Marché ; chaque étape s'ouvre en haut ; « Suivant » visible au-dessus du clavier et touche Entrée dans chaque question.
- `vie.py` (1 min) : « Ton temps de vie » dessiné, changer d'avis, et la position de la page après la dernière réponse.
- `raison.py` (30 s) : cartes vertes = étape verte = rien de réclamé en Confrontation (80 combinaisons), et la longueur minimale dite en écrivant.
- `bloque.py` (30 s) : « Passer l'ordre » éteint montre l'endroit qui bloque, sans message par-dessus, et rien ne part.
- Largeur de son téléphone (Pixel 8 Pro) : 448 px, pas 412. À ajouter dans tout nouvel essai d'écran.
- `faits.py` (4 min) : vert, orange, rouge sur plus de 20 000 combinaisons, puis au doigt sur quatre largeurs, à l'achat et à la vente ; exceptions, droit d'exposition, anciennes fiches.
- `matin.py` (30 s) : « Pendant ton absence », ce que chaque ligne a vécu, 6 000 nuits au hasard.
- `notetrait.py` (1 min) : le mot d'un trait : barre, roue du plein écran, suit le trait, autres UT, photos, fichiers.
- `fil.py` (2 min) : le Journal par étapes (où il s'ouvre, doigt, glissé, retour), rien de caché, idées rangées par ce qu'elles demandent, « Pas prise » en cours de saisie, cinq tailles d'écran.
- `portee.py` (1 min 30) : le rebond possible par passage sur des bougies connues, montré dans la décision sans juger, réseau lent ou refus ; le ratio dans Évolution.
- `retournement.py` (1 min 30) : la règle « Elle se retourne » sur tous ses cas, puis au doigt, à l'achat et à la vente.
- `risque.py` (30 s) : entrée sur ligne partie loin du prix prévu : risque, stop, échelle et R comptés depuis le stop réellement en place.
- `prixfixe.py` (2 min) : prix fixes gardés, « Cassure » jamais d'office, limite de distance (appli, robot v7, robot v6), ligne armée tirée au doigt.
