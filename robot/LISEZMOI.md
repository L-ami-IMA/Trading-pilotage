# Robot cloud Trading-pilotage (cBot cTrader)

Il fait, appli fermée, ce que l'appli fait quand elle est ouverte :

- **Pilote de sortie** : break even à +X R, puis suiveur cTrader (il ne recule jamais un stop, ne ferme jamais d'office).
- **Entrée sur ligne** : contact (dès le Nᵉ passage), cassure clôturée, cassure puis retour ; horizontale ou oblique.
- **Stop et objectif sur une ligne** (depuis la v3) : horizontale, oblique, bord de canal ou de triangle. Le stop suit sa ligne
  sans jamais reculer, l'objectif suit la sienne, avant et après l'entrée.
- **Ligne d'arrêt du jour** (depuis la v4) : dès que ta perte encaissée du jour l'atteint, il retire les entrées de l'appli qui attendent
  encore. Jamais une position ouverte, jamais un ordre posé ailleurs que dans l'appli.

Il n'a **aucun réglage** : l'appli écrit le plan de chaque ordre dans son commentaire (`TP-app … x=… L=…`).
Il ne touche **qu'aux ordres et positions envoyés par l'appli**. Un seul robot surveille tout le compte.

## Installation (une fois, sur un PC Windows)

1. Installe **cTrader** pour Windows (lien de téléchargement dans ton espace FTMO, ou ctrader.com) et connecte-toi
   avec **le même cTrader ID que sur ton téléphone**.
2. Sur le PC, ouvre ce fichier sur GitHub :
   `https://github.com/L-ami-IMA/Trading-pilotage/blob/main/robot/TradingPilotage.cs`
   puis clique sur l'icône **Copy raw file** (deux carrés, en haut à droite du code).
3. Dans cTrader : appli **Algo** (menu de gauche) → onglet **cBots** → **New** →
   nom `TradingPilotage`, langage **C#**, **From scratch** → **Create**.
4. Dans l'éditeur : `Ctrl+A` puis `Ctrl+V` (tu remplaces tout), `Ctrl+S`, puis **Build** (`Ctrl+B`).
   Attendu dans *Build result* : la compilation réussie (des avertissements jaunes ne gênent pas).
   En cas d'erreur rouge : photo de l'écran → à Claude.
5. **Add instance** : compte = ton compte **démo / challenge FTMO**, symbole `GER40.cash` (peu importe lequel),
   UT peu importe. Démarre-la **dans le cloud** (icône nuage, **Start cBot**). Pas en local : en local, il s'arrête avec le PC.
6. Vérifie le journal de l'instance : `🤖 Trading-pilotage robot v4 démarré` puis `💓 Battement posé`.
   Dans tes ordres apparaît un **achat limite à moitié prix, volume minimum, « TP-robot »** : c'est normal,
   **ne le supprime pas** (c'est lui qui dit à l'appli que le robot tourne ; il ne peut pas être exécuté).
7. Sur le téléphone, dans l'appli **bêta** : ⚡ Ordre → 📡 En cours → `☁️ Robot en marche`.
8. Sauvegarde : clic droit sur `TradingPilotage` → **Export** (fichier `.algo`) et envoie-le-toi par mail ou Drive.
   Sans PC, tu pourras le réinstaller en ouvrant ce fichier avec cTrader sur le téléphone.

## Mettre à jour le robot (nouvelle version du code)

1. Arrête l'exécution cloud (carré gris).
2. Ouvre `TradingPilotage.cs` dans cTrader → `Ctrl+A`, colle le nouveau code (bouton **Copy raw file** sur GitHub), `Ctrl+S`,
   **Construire** (`Ctrl+B`) → « Construction de l'algorithme réussie ».
3. Relance l'exécution cloud (▶ de la ligne au nuage). Le journal doit dire `robot v4` (ou plus).
   Dans l'appli : Ordre → En cours → « Robot en marche… ta ligne d'arrêt comprise », sans « Mise à jour à faire ».
4. Refais l'export `.algo` (avec code source) : l'ancien fichier est périmé.

## Ensuite, sans PC

- Le robot est synchronisé avec ton cTrader ID : il apparaît dans **cTrader Mobile → Algo**.
- Sur un compte démo / FTMO, cTrader **l'arrête tout seul au bout de 7 jours** (1 robot cloud à la fois).
  L'appli affiche alors `☁️ Robot arrêté` : cTrader Mobile → Algo → TradingPilotage → **Start**.
- Robot arrêté : rien n'est perdu. L'appli reprend la surveillance quand elle est ouverte, et le robot fait un
  rattrapage du pilote à son redémarrage (meilleur prix atteint depuis l'entrée).

## Bon à savoir

- Entrée sur ligne confiée au robot : l'appli pose tout de suite un ordre **garé** (limite très loin du prix,
  volume minimum) qui porte le plan. Le robot le pose sur la ligne avec ton vrai lot quand le scénario le demande.
  Sur une **oblique**, l'ordre expire seul 15 min après son dernier recalage : robot arrêté = jamais d'ordre figé.
- **Cassure** pendant que le robot était arrêté : pas d'entrée en retard (ordre retiré, le journal dit pourquoi).
- « arrêter » le pilote d'une position dans l'appli pose une petite marque garée `TP-stop` : le robot laisse alors
  cette position. « reprendre » la retire.
- Stop ou objectif sur une ligne : l'appli pose pour chacun une petite marque garée `TP-suit` (limite très loin, volume minimum)
  qui décrit la ligne. **Ne la supprime pas** : la retirer veut dire « ne suis plus ». Elle disparaît seule avec la position.
  Stop éloigné ou objectif changé à la main dans cTrader : le robot te laisse ce niveau et retire sa marque.
- Ligne d'arrêt : l'appli la garde dans un petit ordre garé `TP-ligne`, tant que des entrées attendent. **Ne le supprime pas.**
  Quand il coupe, le robot écrit `🛑 Ligne d'arrêt du jour touchée` dans son journal et laisse une trace `TP-coupe` ; l'appli la lit,
  te montre ce qui est parti, puis la retire. Il compte les clôtures de cTrader : une perte prise chez un autre courtier est comptée
  seulement si tu l'as notée dans l'appli avant de la fermer.
- Le plan tient dans le commentaire de l'ordre, limité à 100 caractères par cTrader : un plan trop chargé reste
  surveillé par l'appli seule (elle le dit).
- FTMO autorise les robots mais limite à 2 000 requêtes par jour : le robot en fait environ 150 (battement)
  + quelques recalages par heure et par oblique.
- Limites : jours fériés non gérés ; au changement d'heure, le prix d'une oblique tracée avant peut différer
  légèrement de celui de l'appli.
- Seuls les ordres envoyés par une version de l'appli qui écrit le plan (la bêta, pour l'instant) sont pris en charge.
