# Essais de la bêta

Tout est inventé : faux cTrader, fausses fiches, faux graphique. Aucune clé, aucune donnée réelle. Rien n'est envoyé à cTrader.

- `python3 tests/tout.py` : tout lancer. `python3 tests/tout.py ordres editeur` : seulement ceux-là. Il faut Python, Playwright, Pillow et `/usr/bin/google-chrome`.
- Essais : `accueil`, `plan` (plan du jour), `preparer`, `confrontation` (partir d'une analyse, lecture du graphique, refus et feu vert), `comportement` (ordre sans fiche, envies, clôture, bilan, règle, phrases), `journal`, `film` (bonne fiche, vraie sortie, trajet du prix), `origine` (vraie sortie : trois chemins, refus affiché), `regard` (zones proposées ; calcul seul : `node tests/zones.js`), `mise` (lot, droit du jour, centimes perdus), `historique` (jusqu'où remonte le graphique), `couleurs` (code couleur des UT, mise qui compte pour le droit), `memoire` (informations perdues dans les refontes puis remises), `arret` (« J'arrête pour aujourd'hui »), `evolution`, `ordres` (graphique, ticket, positions), `editeur` (captures),
  `onglets` (barre d'onglets, position prise ailleurs), `fiabilite` (réseau coupé, appli fermée, refus : jamais deux ordres), `suiveur` (stop suiveur activé à la main), `plein` (graphique seul, en grand), `robot` (entrée confiée au robot), `publication` (version en service générée dans une copie, sans rien publier).
- `reglages.py` : Réglages (rien de perdu, plus strict / plus souple, instruments, cTrader) et Mon état.
- `auto.py` : photos automatiques à l'entrée et à la sortie, barre des UT en bas.
- `rond.py` : menu rond en plein écran, neuf UT, crayon. `multi.py` : plusieurs ordres au même moment, appli et robot (à lancer après toute modification des ordres). `ligne.py` : ligne d'arrêt du jour touchée, ce qui attendait est désarmé et rien d'autre. `respiration.py` : un brouillon par instrument, stop posé quelques points derrière sa ligne (ticket, fiche, suivi, robot). `robot4.py` : robot v4 (ligne d'arrêt appli fermée), historique des entrées désarmées et reprise le lendemain.
- `pouce.py` : glisser d’une UT à l’autre, même endroit dans le passé, palette au doigt, enchaîner les traits, ticket sur une ligne.
- `photo.py` : photo du graphique (analyse, position, journal, toutes les UT). `node tests/noms.js` : aucun nom déclaré dans deux fichiers.
- `hasard.py [graine] [cas,cas] [gestes]` : doigt au hasard sur tous les écrans, cherche erreurs, « NaN » et débordements (à lancer après un gros changement, pas dans `tout.py`).
- `disparus.py` : ce que les refontes ont enlevé par rapport à la version en service (liste à vérifier à l'écran, ce n'est pas un essai).
- Images : dans `/tmp/essais`. `captures_ordres.py <préfixe>` photographie le graphique et le ticket dans tous leurs états ; `planche.py sortie.png a.png b.png` les met côte à côte.
- `base.py` : ouverture de la page. `opened(navigateur, cas)` avec les cas matin, plein, stop, vide, perte, live, sansct, calme (`donnees.js`).
- `faux-ctrader.js` : le serveur imité (`__FK`). Prix : `__FK.px = 24340` ; `still` = prix immobile ; `reject` = ordre refusé ; `noCancel` = annulation refusée ; `log` = tout ce que l'appli a envoyé.
