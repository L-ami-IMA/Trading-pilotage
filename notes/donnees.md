# Données, sauvegardes, clé cTrader, pannes

> Paragraphes écrits au fil des jours. La racine et `beta/` sont identiques depuis le 25/12/2026 : « encore dans la version en service », « dans la bêta seulement » ou « pas encore publié » ne sont plus vrais.
> Ce fichier dit comment ça marche et pourquoi. Quand un comportement change, corriger le paragraphe au lieu d'en ajouter un.

## Pannes et solidité

- PANNES ET SOLIDITÉ (24/12 au soir). Essais : `tests/pannes.py` (un cas par défaut, numérotés) et `tests/calculs.py`. Chaque défaut a été reproduit sur l'ancien code avant d'être corrigé.
  · SESSION COUPÉE PAR CTRADER (29/12) : prise ouverte mais compte fermé. Voir `ordres.md`, « CE QUE LE VRAI CTRADER ENVOIE ».
  · PRISE MORTE (tunnel, ascenseur) : `ctClient` note la dernière réponse (`seen`) ; 12 s de silence = une question (`alive`, 2124), pas de réponse = fermée puis rouverte (`watch`, connexions du graphique et des ordres).
    Juste avant tout ordre ou clôture : `c.fresh()`. Avant, un ordre écrit dans une prise morte partait au retour du réseau, à un autre prix (reproduit : 24 501 au lieu de 24 310), et le prix restait affiché comme vivant.
  · Réseau coupé pendant l'ouverture du compte : pris pour un jeton expiré, l'appli ne réessayait plus jamais. `x.tok` seulement si cTrader l'a dit.
  · UNE SEULE FENÊTRE (`WIN`, `01-base.js`, `localStorage`) : la dernière ouverte garde la main ; celle qui revient se recharge, celle restée visible s'arrête et le dit. `WIN.off` = plus d'écriture ni d'ordre. Avant, une fenêtre restée derrière réécrivait ses vieilles données.
  · BASE FERMÉE PAR LE TÉLÉPHONE : `dbSafe` rouvre et refait. Mémoire pleine : dit en français. Brouillons écrits quand l'appli passe derrière (`draftFlush`).
  · CHANGER DE COMPTE (`ctSwitch`, `CT_PER`, `CT.byAcc`) : tout ce qui appartient à un compte est rangé avec lui (entrées armées, filet, numéros d'instruments, brouillons, ordres autorisés en réel) et retrouvé au retour.
    Toute nouvelle clé de `CT` liée à un compte est à ajouter à `CT_PER`. Fiches d'un autre compte : `ctOther`.
  · FICHE OUVERTE PENDANT QUE CTRADER LA CHANGE : champ pas touché = la valeur la plus récente gagne (`lateFill`, `emLate` au Journal ; `EDT` dans Préparer). Avant, enregistrer remettait « en cours » une position fermée, ou effaçait l'exécution.
    Pendant une synchro, toujours relire la fiche avant d'écrire (`ctNow`).
  · Robot : nouveau plan seulement si l'ancien est vraiment retiré (`lnReplan`) ; prix attendu 4 s avant de confier une entrée (`ordParkSend`) ; « Arrêter le suiveur » arrête aussi le plan du robot (`ordPlanStop`), sinon il le relançait ;
    suiveur dès l'entrée renvoyé à chaque recalage de l'ordre (d'après la règle « champ absent = effacé », vraie pour les positions ; pas vérifié sur un ordre du vrai cTrader) ; stop retiré dans cTrader = le pilote le repose (`ordSlOf`) ; une entrée déjà refermée ne repart jamais (`In` dans le C#).
  · Saisie : `num` lit « 24 310,5 » (avant : 24) ; prix à moins de 40 % ou plus de 250 % du marché = « faute de frappe ? » (`ordFar`) ; lot jamais arrondi vers le haut.
  · VITESSE : `tIx` range les positions une fois par changement (`dataRev`, augmenté aussi par `upsert`). Un redessin complet passait de 0,6 s à 100 fiches à 8 s à 400 (ordinateur) ; maintenant 0,06 et 0,15 s. Mêmes réponses, vérifié contre l'ancien calcul.
    Ne jamais relire `trades` en entier dans une fonction appelée pour chaque position.
  · Fiche abîmée (`recFix`) : remise d'aplomb en mémoire ; avant, une seule vidait l'Accueil.
  · Limite connue : une fiche DÉJÀ enregistrée qu'on modifie dans Préparer n'a pas de brouillon ; si le téléphone ferme l'appli avant « Enregistrer », la modification est perdue.

## Entretien : clé, rappel du robot, copies

- ENTRETIEN (`56-entretien.js`, 25/12, à sa demande). Règle : l'appli s'en occupe, elle ne parle que si elle a besoin de lui. Essais : `tests/entretien.py`.
  · CLÉ (`ke*`) : 30 jours. Renouvelée seule après 20 jours (`keTick`, connexion à part, jamais pendant un ordre), bêta comprise. Renouveler ANNULE l'ancienne clé et coupe les sessions ouvertes (confirmé par le forum cTrader) : les autres connexions sont refermées, elles se rouvrent.
    Même clé dans l'autre version de l'appli (même téléphone, sa base est LUE, jamais créée : `keOther`) : rien ne part seul, ligne « Ta clé cTrader », un toucher la renouvelle et la donne aux deux (`keGive`, trois champs seulement). Renouvelée là-bas : reprise ici (`keHeal`).
    Refusée une fois (`CT.keBad`) = jamais redemandée ; réponse perdue = on peut redemander. Sans refresh token : prévenu 7 jours avant. Même clé collée sur le PC : le renouvellement du téléphone la casse là-bas (une clé par appareil).
  · ROBOT (`rb*`, `CT.rb` = { id, v, from, seen, gone, mute }) : heure de départ = `openTimestamp` de l'ordre « TP-robot », que le robot garde et prolonge ; même numéro d'ordre = l'heure la plus ancienne vue. Ligne « Relance ton robot » 26 h avant, lien Google Agenda (`rbCal`), « C'est fait, vérifie ». Compte réel : pas de limite. Rien à changer dans le C#.
  · COPIES (`bk*`, base à part `tradingCopies[Beta]`) : une par jour (7 jours, puis 4 semaines), images écrites une seule fois ; appli vide = jamais copiée ; copie « avant » à chaque restauration. Réglages → Sauvegarde → « Revenir en arrière » (`restoreAsk`, la même que pour un fichier).
    Dossier (`showDirectoryPicker`, Chrome Android 132 et plus) : un fichier NEUF par jour, relu, 7 gardés. Rappel de sauvegarde : 7 jours, ou 30 si un fichier s'écrit seul (`bkDue`). Une sauvegarde de l'autre version est signalée avant de remplacer.

## Reprendre de la bêta

- REPRENDRE DE LA BÊTA (`59-reprise.js`, `bt*`, 25/12, à sa demande : « enregistrer séparément l'analyse graphique des trades »). Essais : `tests/reprise.py` (deux vraies bases côte à côte, version en service générée dans /tmp).
  · Réglages → Sauvegarde et appli, version en service seulement (`#btRow` vide dans la bêta). Trois lignes à cocher : traits, idées et leurs photos, couleurs d'UT. Jamais une position ni une fiche préparée.
  · AJOUTE ce qui manque : même numéro ou même trait au même endroit = celui d'ici reste. Couleurs = seule chose qui remplace, décochée si des couleurs sont réglées ici. Traits et idées en UNE écriture (tout ou rien), copie « Avant ta reprise de la bêta », « Annuler la reprise ».
  · Idée suivie d'un trade là-bas = `end.k: 'beta'`, « déjà tradée » : ni à préparer, ni comptée dans « Tes lectures » (`rcGone`). Repris puis effacé ici = plus reproposé (meta `repris`). Instrument absent du graphique : ajouté aux favoris avec sa valeur du point s'il reste de la place (6), sinon dit.

## Tracés d'un appareil à l'autre

- TES TRACÉS D'UN APPAREIL À L'AUTRE (`60-traces.js`, `xt*`, 25/12, 8 h 37, sa demande : « exporter ces traits, canaux, triangles… sur une tablette, connecté ou pas à l'api… continuer le tracé, puis l'importer sur le téléphone. Ça ne concerne pas que la bêta »). Essais : `tests/traces.py` (téléphone branché ↔ tablette sans cTrader).
  · « Envoyer » / « Recevoir » : une ligne « Tes tracés » REPLIÉE, en HAUT de la liste des instruments (`xtPop`, `CV.xtO`), et Réglages → Sauvegarde. Son retour du 25/12, 9 h 48 : « ça gêne le switch des indices, liste trop longue » :
    cette liste sert d'abord à changer d'indice, ne rien y ajouter sous les instruments ; dépliée, ils ne bougent pas d'un pixel ; repliée à chaque ouverture ; couché : deux colonnes ; ticket ouvert : rien que les instruments. Sans cTrader, « Envoyer » remplace « Ordre » (`.cv.xf`). Fichier .txt (Android refuse de partager un .json) : `dr`, `up`, `del`, `sty`, `bars` ; ni trade, ni clé, ni compte.
  · QUI GAGNE : trait par trait, le changement le plus récent (`xtPlan`, `xtMerge`). Heures dans meta `cvDraws` : `up` { id: ms }, `del` { id: [ms, instrument] } (180 jours), posées par `cvDrMark` à chaque `cvDrSave` en comparant à la dernière photo. JAMAIS dans le trait lui-même : les ordres et le robot comparent les traits.
    Toute écriture directe de `cvDraws` doit garder `up` et `del` ({ ...rec, byInst }), puis `CV.drAll = null` et `cvDrLoad()`. La sauvegarde complète les porte (`drawMeta`). Sans heure (traits d'avant le 25/12) = leur date de création ; à égalité, celui d'ici reste.
  · SÉCURITÉ : un trait dont dépend une entrée armée, un stop ou un objectif ne bouge jamais par un fichier (`xtBound`, tous instruments ; cTrader injoignable = dans le doute, ceux des ordres de moins de 30 jours). Contenu du fichier filtré (`xtRead`, `xtTrait`).
  · SANS cTRADER : bougies du fichier (neuf UT, `XT_N`, page après page dans `xtBars` ; environ 5 Mo par instrument, une cinquantaine de demandes, gardées 10 min dans `XT.mem`) gardées dans meta `xtf` (liste) et `xtf-<instrument>`, hors sauvegarde. `xtShow` remplit `CV.bars`, `CV.xf` = leur heure. Horaires et jours fermés viennent avec (`xtSym`, `xtOff`), JAMAIS rangés dans `CT.cvSyms` (numéros d'un autre compte) :
    mêmes prix de ligne sur les deux appareils. Branché à cTrader, ces bougies sont ignorées.
    JUSQU'À QUAND elles vont : sous l'étiquette du dernier prix, à la place du compte à rebours (`xtWhen`), étiquette et ligne en gris ; pas d'aujourd'hui = la date, en orange. Avant, une bulle au milieu passait sur la petite vue (sa capture du 29/12). `cvOff` ne sert plus qu'à « Prix figé ».
  · DÉFAUT CORRIGÉ : lecture des traits ratée une fois = `CV.drAll` vide, et le trait suivant effaçait tous les autres. Maintenant `null`, rien n'est réécrit, nouvel essai après 3 s ; le suivi d'une ligne attend au lieu de la croire effacée.
  · Pas fait : ouvrir le fichier directement dans l'appli depuis le partage Android (demande un ajout au manifeste) ; synchro automatique.

## SÉCURITÉ

- SÉCURITÉ (`92-securite.js`, `sec*`, 02/01/2027, sa demande : « des tests de professionnels de la sécurité… je ne veux que personne puisse s'infiltrer »). Essais : `tests/securite.py` (1 min 30).
  · UN FICHIER N'EST JAMAIS CRU SUR PAROLE : tout ce qui entre par un fichier passe par `secData` (sauvegarde et copies, dans `restoreAsk`), `secDeep` (reprise de la bêta) ou `xtRead` (tracés). Numéro de fiche trafiqué = fichier refusé. Ses textes reviennent à l'identique, sauf « < » collé à une lettre, changé en « ‹ ».
    `dbRestore` écrit des champs nommés un par un, jamais un objet du fichier recopié en entier. Nouvelle porte d'entrée = la même règle, et un cas dans l'essai.
  · LA PAGE N'EXÉCUTE QUE SES FICHIERS (Content-Security-Policy, en tête d'`index.html`) : pas d'attribut `onclick="…"` (muet, et `controles.py` le refuse), mettre `data-do` et une ligne dans `SEC_DO`. Ni `eval`, ni `new Function`. Nouvelle adresse à joindre = l'ajouter à `connect-src`, avec son accord.
    Le petit script du manifeste est autorisé par son empreinte, calculée par `outils/publier-beta.py`.
  · « OUBLIER » ferme aussi les connexions ouvertes. La vraie appli montre si la bêta garde une clé et peut l'effacer (deux touchers) ; la bêta ne peut pas effacer celle de la vraie appli. `test-api.html` ne garde plus rien ; ce qu'elle avait gardé est effacé à l'ouverture de l'appli.
  · Une valeur venue d'un fichier ou de cTrader et écrite dans la page passe par `esc`, même un numéro.
  · Reste hors du code : qui entre dans son compte GitHub change l'appli. Double authentification, à lui de la mettre.

## Repartir à zéro, une seule fois

- REPARTIR À ZÉRO (`beta/js/68-depart.js`, `zr*`, Réglages → dernière ligne, 26/12, 13 h 25, sa demande : « repartir sur un historique propre… une option validée qu'une seule fois, après je garde mon historique et ne pourrais plus jamais le réinitialiser »). Essais : `tests/depart.py`.
  · Point de départ = `settings.zr` { at, n }, noté aussi dans `localStorage tp-depart` et la base des copies (`zrKeep` le remet s'il manque). La bêta a le sien. Il le fera APRÈS ses essais, pas avant.
  · Part : positions prises, « pas prises », relevés, lectures jugées, idées finies, compteurs (droit, règle du moment, envies, phrases, plans et journées passés). Reste : traits, idées en cours, fiches préparées, règles, couleurs, ses phrases, `drops` (signal de détresse), clé, et le compte FTMO (« je veux voir ce résultat car c'est la vérité »).
  · Refusé (`zrWhy`) : position ouverte, entrée qui attend, position prise aujourd'hui, pause, gage, cTrader pas branché ou injoignable. Sans ça, ce serait un moyen de remplir à nouveau la ligne d'arrêt du jour.
  · Appui de 3 s après une archive téléchargée ; écriture en un seul bloc (`dbRestore`). cTrader renvoie 30 jours : `ctPositions` ignore ce qui s'est fermé avant, `dbPut` le refuse.
  · Après : toute position fermée chez cTrader s'écrit seule, même prise ailleurs (`ogAdopt` ; 24 h si une fiche préparée peut correspondre). Chiffres pas modifiables (`zrLock`), remis par cTrader (`zrFix`), position pas supprimable. Restaurer ne ramène rien d'avant et n'enlève rien d'après (`zrRestore`).
  · Limite, dite à lui : effacer les données de Chrome efface l'appli, départ compris. L'archive ne revient pas dans l'appli.
