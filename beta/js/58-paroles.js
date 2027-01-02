/* ==========================================================================
   58. LES MOTS (25/12, à sa demande : « des messages positifs, de courage, de force de continuer, au bon endroit au bon moment.
   Pas du banal, de l'impactant… Idem pour le désamorçage, rajoute-en »)
   Règles : · un moment réel (un fait vérifié par l'appli), un seul mot à l'écran, jamais en boucle : une phrase ne revient pas avant que toutes soient passées.
   · À CHAUD on désamorce, À FROID on encourage. Jamais un encouragement qui pousse à prendre un trade, jamais d'argent, jamais le nombre de trades.
   · Jamais une phrase fausse : « perte propre » seulement si aucune règle n'est cassée ; sous la phrase, UNE preuve tirée de ses vraies positions, ou rien.
   · Il décide : une phrase touchée se garde ou s'écarte, et il peut écrire les siennes (Évolution → Mental → Tes phrases).
   ========================================================================== */

/* ---------- 1. la force ---------- */
const FW = {
  /* bilan d'une perte où tout a été tenu */
  clean: ['Tu as perdu ce que tu avais décidé de perdre. C’est exactement ça, tenir.', 'Le marché a pris ce trade. Il n’a pas pris ta méthode.', 'Le stop a fait mal et tu l’as laissé travailler. C’est le geste le plus dur du métier, et il est fait.',
    'Cette perte t’apprend une seule chose : tu sais perdre sans casser.', 'Rien à réparer. Même fiche, même taille, même calme.', 'Un jour, cette perte sera une ligne parmi cent. Tu pourras la relire sans baisser les yeux.', 'Perdre dans les règles, c’est payer le loyer. La boutique est toujours ouverte.',
    'Tu savais ce que ça pouvait coûter, et tu es entré les yeux ouverts. Ça, personne ne te l’enlève.', 'Ta journée tient debout parce que ton stop a tenu avant toi.', 'Demain, tu n’auras rien à te cacher. C’est rare après une perte.'],
  /* bilan d'un gain dans les règles */
  held: ['Tu as fait ce que tu avais écrit. Retiens le geste, le chiffre s’oubliera.', 'Ce trade existait sur ta fiche avant d’exister sur le marché.', 'Garde cette fiche en tête. Voilà à quoi ressemble ton travail quand il est bien fait.', 'Le plus précieux ici, c’est que tu saurais le refaire.',
    'Attendre, entrer, laisser faire, sortir. Tu l’as fait dans l’ordre.', 'Regarde-le deux minutes, puis referme. Le prochain trade ne saura rien de celui-ci.'],
  /* bilan honnête d'un écart */
  honest: ['Tu l’as écrit noir sur blanc. Un écart regardé en face n’a plus la même force.', 'Noter un écart demande plus de courage que noter un gain.', 'Tu ne t’es pas menti. Tout le reste se corrige.', 'Tu sais maintenant où ça a cédé. C’est là qu’il faut une barrière, nulle part ailleurs.',
    'La prochaine fois, une seule chose à mieux faire. Pas dix.', 'Cet écart est rangé. Il ne te suivra pas si tu ne le portes pas.', 'Tu aurais pu cocher « oui » et passer. Tu as choisi de progresser.', 'C’est noté, et c’est derrière. Garde la leçon, laisse le poids.'],
  /* plusieurs pertes de suite, aucune règle cassée */
  storm: ['C’est exactement le moment où tout pousse à craquer. Et tu tiens.', 'Une série de pertes arrive à toutes les méthodes. Ce qui décide de la suite, c’est ce que tu fais pendant.', 'Tu n’as pas besoin d’un gain pour aller mieux. Tu as besoin de rester celui qui a tenu les derniers.',
    'Continuer, aujourd’hui, ça peut vouloir dire ne rien prendre. C’est encore continuer.', 'Le creux est réel. Ton compte est encore debout parce que tes stops l’étaient aussi.', 'Tout ce que tu construis depuis des semaines se voit maintenant, quand c’est dur.', 'Personne ne voit les jours comme ceux-là. Ton journal, si.',
    'Trois ou quatre pertes ne jugent pas une méthode. Trente positions propres, oui.', 'Ne change rien pour te soulager. Change si les faits te le disent, à froid.', 'Le courage ici ne fait pas de bruit : une fiche, un stop, ou rien.'],
  /* premier regard après une journée dure ({J} = Hier, Vendredi…) */
  back: ['{J} est fermé. Ça a coûté ce que ça a coûté, et ça ne coûtera plus rien.', 'Tu es revenu. Après une journée comme celle-là, c’est déjà une décision.', 'Tu n’as pas à réparer {j} aujourd’hui. Juste à poser un plan et t’y tenir une fois.', 'Aujourd’hui, tu ne dois rien au marché. Et il ne te doit rien.',
    'La confiance revient avec les gestes, pas avant. Commence par le premier : lire, sans toucher.', 'Tu connais maintenant le prix exact de cette erreur. Elle ne te prendra plus par surprise.', 'Une mauvaise journée pèse lourd parce qu’elle est fraîche. Dans dix jours, elle aura la taille des autres.',
    'Ce qui compte de {j} tient en une phrase. Si elle est écrite, tu peux y aller.', 'Tu repars avec le même compte, les mêmes règles et une leçon de plus.'],
  /* retour après plusieurs jours sans ouvrir l'appli */
  ret: ['Quelques jours loin des graphiques, ce n’est pas du retard. Commence par lire, le reste suivra.', 'Reprendre, c’est regarder d’abord. Aucune position ne t’attend.', 'Tes règles n’ont pas bougé pendant ton absence. Elles sont prêtes, toi prends ton temps.', 'Tu as su t’éloigner. Beaucoup de comptes auraient été sauvés par ça.',
    'Le premier trade du retour est toujours celui qu’on veut trop. Laisse passer la première envie.'],
  /* hier : un plan, aucune position */
  empty: ['Hier, tu n’as rien pris. Rien perdu, rien forcé, rien à expliquer.', 'Tu avais un plan et le marché n’y est pas venu. Tu ne l’as pas inventé.', 'Une journée sans position, c’est une journée où tu as dit non toutes les heures.', 'Hier, ta patience a travaillé toute la journée. Elle est intacte.', 'Ton argent a dormi tranquille. Toi aussi, peut-être.'],
  /* une semaine où chaque jour tradé est tenu */
  week: ['Regarde tes jours tenus une seconde avant de continuer. C’est toi qui as fait ça.', 'Une semaine propre, ce sont des gestes. Et des gestes, ça se refait.', 'Tu n’as pas eu de la chance avec tes règles cette semaine. Tu les as tenues.', 'Cette semaine, tu as fait simple. Souviens-toi comment.', 'Le plus dur dans une bonne semaine, c’est la suivante. Même plan, même taille.'],
  /* palier d'exposition gagné, ou règle acquise */
  up: ['Ça, personne ne te l’a donné.', 'Il y a quelques semaines, c’était un effort. Aujourd’hui, c’est toi.', 'Tu l’as gagné les jours où personne ne regardait.', 'Garde l’habitude, oublie la récompense. C’est elle qui t’a amené là.', 'Un cran de plus, sans rien forcer. C’est comme ça qu’on monte.'],
  /* il vient de renoncer */
  pass: ['Tu viens de gagner quelque chose qui n’apparaîtra sur aucun relevé.', 'L’envie était là, le bouton aussi. Et c’est toi qui as décidé.', 'Ce non protège tous tes prochains oui.', 'Retiens ce que tu ressens, là. C’est la maîtrise, et c’est ton corps qui l’apprend.', 'Un bon trade de moins, peut-être. Une mauvaise habitude de moins, sûrement.',
    'Tu as laissé partir un trade. Tu as gardé ta journée.', 'Voilà ce que fait quelqu’un qui sera encore là dans un an.', 'Personne n’applaudit un trade qu’on ne prend pas. Moi, je le note.', 'Le bouton était sous ton pouce. Tu l’as laissé là.', 'La prochaine envie te trouvera un peu plus solide.', 'Rien à surveiller, rien à espérer. C’est toi qui viens de t’offrir ça.', 'Tu as eu envie et tu n’as rien fait. C’est ça, le métier.'],
  /* il arrête lui-même sa journée */
  stop: ['C’est toi qui as choisi la fin de ta journée. Le marché n’a pas eu à le faire.', 'Tu laisses un marché ouvert derrière toi sans te retourner. Peu de gestes sont plus durs.', 'Le reste de ta journée est à toi. Lui ne se rattrape pas.', 'Savoir s’arrêter, ça se muscle. Tu viens de faire une série.', 'Ce que tu emportes, c’est ton calme. Il vaut plus que le prochain trade.',
    'Demain commence mieux parce que tu as fermé maintenant.', 'Rien ne t’obligeait à arrêter. C’est ce qui donne sa valeur à ce que tu viens de faire.', 'La journée est rangée. Laisse-la là où elle est.'],
  /* limite du jour atteinte, sans aucun écart */
  end: ['Tu as touché ta limite sans la franchir. Elle a servi exactement à ça.', 'Mauvaise journée ou bonne journée, tes règles sont intactes. C’est la partie que tu contrôles.', 'Il te reste un compte, une méthode et une nuit. Il ne te faut rien d’autre pour demain.', 'Le plus dur commence : ne rien faire jusqu’à demain. Commence par fermer l’appli.',
    'Cette limite, tu l’as posée au calme pour un moment comme celui-ci. Elle vient de te rendre service.', 'Tu voulais être quelqu’un qui s’arrête à l’heure dite. C’est l’heure, et tu y es.'],
  /* position ouverte, prix entre l'entrée et le stop */
  holdL: ['Ton stop est posé. Il sait quoi faire. Toi aussi : rien.', 'Ce que tu vois là était prévu. Tu l’avais même chiffré.', 'Le trade respire. Toi aussi.', 'Tu n’as pas tort tant que ton stop tient. Et s’il lâche, tu auras tort au prix que tu avais choisi.', 'Rien de ce que tu feras dans les cinq prochaines minutes ne vaut ton plan.',
    'Pose le téléphone. Ton stop travaille aussi quand tu ne regardes pas.', 'Le pire cas est écrit, et tu l’as accepté. Laisse les autres cas arriver.', 'Une bougie contre toi n’est pas une réponse. Ta réponse, c’est le stop ou l’objectif.'],
  /* position ouverte, bien en gain, objectif pas encore atteint */
  holdW: ['Tu es dans la partie la plus dure : laisser gagner.', 'Tu as attendu ce moment. Ne le raccourcis pas parce qu’il est enfin là.', 'Le plan que tu as écrit à zéro vaut toujours en gain. Lui ne connaît pas la peur de rendre.', 'Ta sortie est décidée. Il ne te reste qu’à ne pas t’en mêler.', 'Ce gain n’est pas encore à toi, et c’est normal. Laisse-le aller au bout ou revenir, selon ton plan.',
    'Regarde moins, tu tiendras mieux.', 'Couper maintenant calmerait ta peur cinq minutes. Tenir t’apprend à ne plus lui obéir.', 'Tu n’as rien à faire, et c’est un vrai travail.'],
  /* feu vert : tout est écrit, aucune situation à risque */
  go: ['Ton risque est décidé, ta sortie est écrite. Le reste appartient au marché.', 'Que ça gagne ou que ça perde, tu as déjà réussi la partie qui dépend de toi.', 'Tu peux passer l’ordre ou laisser passer. Dans les deux cas, tu sais pourquoi.', 'Tu as cherché ce qui pouvait clocher avant de cliquer. C’est ça, être prêt.', 'Après l’envoi, ton seul travail sera de ne pas toucher.', 'Tu entres avec une raison, tu sortiras avec une raison.'],
  /* feu vert, mais les deux dernières positions étaient des pertes propres */
  goBack: ['La peur que tu sens vient des trades d’avant. Cette fiche-ci est neuve.', 'Tu as le droit d’avoir peur et de suivre ton plan quand même.', 'Un bon trade après des pertes, ça ressemble à ça : tout est écrit, et l’estomac est serré.', 'Tes dernières pertes n’ont pas leur mot à dire. Ta fiche, si.', 'À la taille prévue, ni plus pour te refaire, ni moins par peur.', 'Si tu ne le prends pas, que ce soit à cause du graphique. Pas à cause des pertes d’avant.'],
  /* « je n'y crois plus » : il l'a demandé lui-même */
  drop: ['Tu n’as pas à y croire aujourd’hui. Tu as juste à ne rien casser.', 'Fatigué, on voit tout en noir, même un compte qui tient debout.', 'Tu as le droit de poser ça quelques jours. Ce que tu sais faire ne s’efface pas.', 'Relis ta première fiche, puis la dernière. Mesure la distance avec tes yeux, pas avec ton humeur.', 'Ton compte dit où tu en es. Il ne dit pas qui tu es.',
    'Une mauvaise passe se traverse une journée propre à la fois. La prochaine suffit.', 'Si tu continues, continue petit. Si tu t’arrêtes, arrête-toi fier. Ce sont deux vraies décisions.', 'Personne ne te demande d’être fort. Sois exact : une entrée, un stop, une sortie.', 'Parles-en à quelqu’un aujourd’hui. Pas du trade, de toi.', 'Dors dessus. Aucune grande décision n’a besoin d’être prise aujourd’hui.', 'Si c’était facile, tu n’aurais rien construit ici.']
};
const FW_OWN = ['storm', 'back', 'drop', 'ret', 'goBack']; /* les siennes, « quand je doute », viennent là */

/* ---------- 2. le désamorçage : huit de plus par situation (les trois d'origine gardent leur numéro, donc leurs chiffres) ---------- */
const MSG_PLUS = {
  loss: ['Le marché n’a pas gardé ton argent pour te le rendre. Il ne sait même pas que tu as perdu.', 'Une position perdue, c’est une position. Entrer maintenant pour la rattraper, c’est exposer toute ta journée.', 'Ta mâchoire, tes épaules : si elles sont serrées, c’est ton corps qui veut trader.', 'Se refaire, c’est vouloir revenir en arrière. Le graphique ne va que vers la droite.',
    'Combien de fois une perte t’a coûté moins cher parce que tu as repris tout de suite ?', 'Lève-toi, bois un verre d’eau, reviens. Si l’envie n’a pas survécu à ça, ce n’était pas un setup.', 'Ce trade devrait être bon tout seul. S’il est bon parce que tu viens de perdre, il est mauvais.', 'Tu avais accepté cette perte avant d’entrer. Il reste à l’accepter après.'],
  gains: ['Tu te sens bien, et c’est justement le risque : tu vas moins vérifier.', 'Le marché n’est pas devenu plus facile depuis ce matin. C’est toi qui le trouves facile.', 'Ton prochain stop coûtera le prix normal. Ton lot aussi doit rester normal.', 'Relis ta dernière fiche gagnante. Tu as autant de raisons sur celle-ci ?',
    'Finir une journée sur un gain, ça s’apprend aussi. Tu peux t’arrêter là.', 'Avec deux pertes au lieu de deux gains, tu prendrais ce trade ?', 'Ce que tu appelles confiance a peut-être vingt minutes.', 'Rendre un gain fait plus mal que ne pas l’avoir eu. Tu connais déjà cette soirée.'],
  nth: ['La première, tu l’as attendue. Celle-ci, tu l’as cherchée ?', 'C’est le setup qui est apparu, ou ta patience qui a disparu ?', 'Raconte ce trade à voix haute, en une phrase. Si elle commence par « peut-être », laisse-le.', 'Ton meilleur trade de la journée est peut-être déjà fermé.',
    'Une position de plus, c’est aussi une soirée de plus à la surveiller.', 'Si tu la laisses passer, qu’est-ce que tu perds vraiment ?', 'Demain, en relisant ta journée, tu seras content de la trouver là ?', 'Compte les minutes depuis ta dernière position. C’est assez pour avoir relu le marché ?'],
  noprep: ['Entrée, stop, objectif : tu peux dire les trois sans regarder l’écran ?', 'Tu as l’impression d’être en retard. En retard sur quoi ?', 'Un trade improvisé qui gagne te coûte plus cher : il t’apprend à recommencer.', 'Si quelqu’un d’autre payait la perte, tu lui expliquerais ce trade comment ?',
    'Écris seulement où tu as tort. Dix secondes. C’est la ligne qui te protège.', 'Ton instinct a peut-être dix secondes. Ta méthode a des mois.', 'Sans fiche, tu n’apprendras rien de ce trade, même s’il gagne.', 'Le prix ira où il veut. Toi, tu vas où ?'],
  rush: ['Tu as rempli cette fiche pour toi, ou pour débloquer le bouton ?', 'Ferme les yeux et redonne ton stop. S’il ne vient pas, la fiche n’est pas encore dans ta tête.', 'Qu’est-ce qui te ferait dire non à ce trade ? Si rien ne vient, tu n’as pas cherché.', 'Regarde l’UT au-dessus une dernière fois. Elle dit la même chose que toi ?',
    'Une minute de plus ne change rien à un bon setup. Elle change tout pour un mauvais.', 'Si relire ta fiche te gêne, c’est que tu sais déjà ce que tu vas y trouver.', 'Le prix t’a pressé. Il ne t’a rien demandé.', 'Trois minutes de réflexion, pour combien d’heures à la surveiller ?'],
  big: ['Imagine le stop touché dans dix minutes. Tu fais quoi juste après ?', 'Plus de lot ne rend pas ta lecture plus juste. Ça rend ta main plus lourde.', 'À ce montant, tu vas regarder chaque bougie. À ton lot habituel, tu laisserais vivre le trade.', 'Si ce trade est si bon, il sera bon aussi avec ton lot normal.',
    'Qu’est-ce que tu veux gagner de plus, exactement ? Et pour quand ?', 'Une grosse perte ne se rattrape pas au même lot. Elle en réclame un plus gros encore.', 'Ton risque habituel, tu l’as choisi au calme. Celui-ci, tu l’as choisi quand ?', 'Dis le montant du stop à voix haute. S’il sonne trop fort, il est trop gros.'],
  overright: ['Ton droit monte tout seul quand tu tiens. Tu n’as rien à prendre d’avance.', 'Baisse le lot d’un cran et regarde ce que tu ressens. Si tu es déçu, tu sais ce qui t’attirait.', 'Un palier se gagne en semaines et se perd en une position.', 'La confiance se lit dans tes vingt derniers trades, pas dans celui que tu n’as pas encore pris.',
    'À ton niveau d’exposition, ce trade existe encore. Qu’est-ce qui te manque ?', 'Le jour où tu auras ce droit, ce lot ne te fera plus rien. Attends ce jour-là.', 'La limite que tu dépasses, c’est la tienne. Tu l’as gagnée, tu peux la reperdre.', 'Tu cherches à aller plus vite, ou à aller plus loin ?'],
  pol: ['Combien de fois vas-tu regarder ton téléphone si tu le prends ?', 'Tu peux gagner ce trade et perdre ta soirée.', 'Qu’est-ce que tu ferais de ce temps si ce trade n’existait pas ? Fais plutôt ça.', 'Tu l’as senti avant d’entrer. Après, ce sera trop tard pour avoir raison.',
    'Un trade qui a besoin de toi toutes les cinq minutes est mal placé ou mal choisi.', 'Ta tranquillité aussi est un compte. Regarde ce que ce trade y prend.', 'Tu vas payer ce trade deux fois : en risque et en attention.', 'À table, tu seras là. Ta tête, elle, sera restée sur le graphique.'],
  gage: ['Vingt-quatre heures, c’est court. Tu les as choisies parce que tu savais que ce moment viendrait.', 'Celui qui a posé ce gage te connaissait bien. C’était toi.', 'Si tu casses ton gage ici, le prochain ne vaudra plus rien.', 'Rien ne t’oblige à regarder. Ferme l’appli, le gage continue sans toi.',
    'Ce trade a peut-être raison. Toi, aujourd’hui, tu es au repos.', 'L’heure de fin arrive de toute façon, que tu trades ou non.', 'Tu ne rates pas un trade. Tu tiens une parole.', 'Regarde l’heure à laquelle tu as posé ce gage, et pourquoi.'],
  offplan: ['Ce matin, tu as décidé sans prix sous les yeux. Qui avait les idées les plus claires ?', 'Écris-le d’abord dans ton plan, puis regarde s’il te plaît toujours.', 'Si tu avais vu ce trade ce matin, tu l’aurais mis dans ton plan ?', 'Le plan ne t’empêche pas de gagner. Il t’empêche de chercher.',
    'Garde-le en idée pour demain. S’il est vraiment bon, il méritera une vraie place.', 'Ton plan avait une raison. Elle est devenue fausse, ou juste gênante ?', 'Un écart au plan commence toujours par « juste celle-là ».', 'Tu changes de plan parce que le marché a parlé, ou parce qu’il se tait ?'],
  late: ['Qu’est-ce que tu fais devant un graphique à cette heure-ci ? Réponds avant de cliquer.', 'Tu as tes heures, et tu les connais. Ce trade arrive en dehors.', 'Combien d’heures as-tu dormi cette nuit ? Un chiffre, puis décide.', 'À une heure creuse, il suffit parfois d’une mèche pour prendre ton stop.',
    'Pose-le en idée. Tu le reliras à ton heure, avec tes yeux d’habitude.', 'C’est le marché qui t’a fait ouvrir l’appli, ou le silence ?', 'Si un ami t’appelait maintenant pour te proposer ce trade, tu dirais quoi ?', 'Le trade que tu prends à cette heure, il faudra aussi le gérer à cette heure.']
};
Object.entries(MSG_PLUS).forEach(([k, L]) => { (MSG_X[k] = MSG_X[k] || []).push(...L); });
/* « J'ai envie » : la phrase d'origine (NV_K), puis celles-ci */
const NV_PLUS = {
  back: ['Ce que tu veux récupérer, c’est la sensation d’avant la perte. Elle reviendra sans trade.', 'Pendant ces dix minutes, ta perte ne grandit pas.', 'Ton compte a déjà tourné la page. Laisse à ta tête le temps de la rejoindre.', 'Tu avais accepté cette perte avant d’entrer. Relis ce que tu avais écrit.', 'Respire plus lentement que le prix.', 'Ton prochain vrai setup a besoin de toi calme. Commence maintenant.'],
  miss: ['Tu regardes un train qui roule. On monte à quai.', 'Entrer maintenant, c’est acheter la fin de l’histoire des autres.', 'Ce mouvement ne t’a rien coûté. Regarde ton compte : il n’a pas bougé.', 'Si tu l’avais vu venir, il y aurait une fiche. Sinon, il n’était pas pour toi.', 'Mets une ligne là où tu l’attendrais au retour. S’il revient, tu seras prêt.', 'Il y aura une bougie demain matin, et la suivante, et celle d’après.'],
  bored: ['Tu ne t’ennuies pas de trader. Tu t’ennuies, et le trade est sous ton pouce.', 'Un trade pris par ennui coûte plus cher qu’un café, un livre ou une marche.', '« Rien à faire », c’est aussi une lecture du marché. Et elle est peut-être juste.', 'Fais dix minutes de n’importe quoi d’autre. Vraiment n’importe quoi.', 'Le chasseur qui tire sur tout rentre bredouille, et sans cartouches.', 'L’ennui passe tout seul. Une position, non.'],
  more: ['Tu avais un plan ce matin. Il ne s’est pas agrandi tout seul.', '« Encore un » n’a jamais eu de fin. Choisis-la, toi.', 'Ferme l’appli pendant que tu souris.', 'Dans un mois, tu auras oublié le chiffre d’aujourd’hui. Tu sauras si tu as su t’arrêter.', 'Le gain est fait. Ce que tu risques maintenant, c’est le souvenir que tu en garderas.', 'Assez, c’est un chiffre aussi. Tu le connais ?'],
  prove: ['Avoir raison une heure trop tôt, c’est avoir tort au prix du stop.', 'Tu défends ton idée, ou ton compte ?', 'Le prix a déjà répondu. Tu voudrais juste qu’il réponde autre chose.', 'Note ta lecture. Si elle est juste, ton journal le dira mieux qu’une position.', 'Changer d’avis vite, c’est le luxe de celui qui n’est pas en position.', 'À qui veux-tu le montrer ? Il ne regarde pas.'],
  dunno: ['Une envie sans raison passe sans raison. Laisse-la faire.', 'Où est-ce que tu la sens : ventre, gorge, mains ? Reste là-dessus une minute.', 'Tu n’as rien à décider pendant ces dix minutes. C’est tout l’intérêt.', 'L’avoir notée, c’est déjà l’avoir vue venir.', 'Tu peux en avoir envie et ne rien faire. Les deux tiennent ensemble.', 'Regarde par la fenêtre jusqu’à ce que quelque chose bouge. Ensuite, reviens voir.']
};
/* deux secondes d'appui sur un bouton hors règles : le seul instant où on peut encore lever le doigt */
const HOT = {
  send: ['Ton pouce est encore là. Tu peux le lever.', 'Si tu cherches une raison de lâcher, tu viens d’en trouver une.', 'Qui appuie, là : toi ce matin, ou toi maintenant ?', 'Deux secondes, c’est long. C’est fait pour ça.', 'On regrette rarement d’avoir relâché.', 'Quand il partira, tu ne pourras plus que le subir.', 'Ton cœur bat plus vite que tout à l’heure ?', 'Lâche, relis, reviens. Il ne se passera rien de grave.'],
  widen: ['Ce stop, tu l’as posé quand tu voyais clair. Qu’est-ce que tu vois de mieux maintenant ?', 'Éloigner le stop ne change pas le marché. Ça change ce que tu vas payer.', 'Ton idée était fausse à ce prix-là. C’est toi qui l’as écrit.', 'Le trade te demande une rallonge. Tu la donnerais à un inconnu ?', 'Si tu n’étais pas déjà dedans, tu entrerais ici, avec ce stop ?',
    'Un stop touché fait mal dix minutes. Un stop éloigné, toute la soirée.', '« Juste cette fois », c’est ce que disent toutes les fois.', 'Tu achètes du temps, et tu le paies en perte.']
};
/* un écart est déjà fait aujourd'hui : empêcher le deuxième, sans accabler */
FW.broke = ['Un écart coûte. Le deuxième coûte plus cher, parce qu’il part de la colère.', 'C’est fait. La seule décision qui reste aujourd’hui, c’est de ne pas en ajouter.', 'Rien ne t’oblige à finir la journée sur un gain. Il suffit de la finir.', 'Ferme les graphiques avant de te juger. Le bilan attendra que ça refroidisse.', 'Un écart reste un écart. Deux écarts deviennent une soirée.',
  'Ce que tu ressens là va redescendre dans l’heure, sans trade.', 'On ne répare pas un moteur qui tourne. Coupe d’abord.', 'Le marché rouvrira. Reviens avec une autre tête, c’est la seule chose à changer.'];
/* pendant une pause */
FW.pause = ['Pas de graphique. Ton seul travail : redescendre.', 'Expire plus longtemps que tu n’inspires. Le reste suit.', 'Pose le téléphone face contre table. La pause se termine sans toi.', 'Regarde le point le plus loin que tu voies d’ici. Restes-y dix secondes.', 'Tes épaules sont où ? Laisse-les tomber.', 'Le temps passe à la même vitesse que tu regardes ou non. Ne regarde pas.', 'Va te passer de l’eau sur les mains. Reviens quand elles sont sèches.', 'La pause n’est pas une punition. C’est le moment où tu reprends la main.'];

/* ---------- 3. laquelle, et quand ---------- */
const FW_K = 'tp-mots' + (IS_BETA ? '-beta' : '');
const fwMem = () => { try { return JSON.parse(localStorage.getItem(FW_K) || '{}'); } catch { return {}; } }, fwPut = M => { try { localStorage.setItem(FW_K, JSON.stringify(M)); } catch { } };
const fwW = () => ({ ban: [], keep: [], own: [], ...(settings.words || {}) }), fwOwn = w => fwW().own.filter(x => x.w === w);
/* un numéro par phrase : « clean:3 », ou « o:<id> » pour les siennes */
const fwIds = k => { const W = fwW(), L = FW[k].map((_, i) => k + ':' + i); if (FW_OWN.includes(k)) W.own.forEach(x => { if (x.w === 'force') L.push('o:' + x.id); }); const ok = L.filter(i => !W.ban.includes(i)); return ok.length ? ok : L; };
const fwRaw = id => { const [k, i] = String(id).split(':'); return k === 'o' ? (fwW().own.find(x => x.id === i) || {}).t || '' : (FW[k] || [])[+i] || ''; };
const fwTxt = (id, J) => fwRaw(id).replace('{J}', J || 'Hier').replace('{j}', (J || 'Hier').toLowerCase());
/* même moment (ref) = même phrase ; sinon une jamais vue, puis on repart en laissant de côté la moitié la plus récente. Une phrase gardée revient plus souvent. */
function fwPick(k, ref) {
  const M = fwMem(), c = (M.w = M.w || {})[k], all = fwIds(k); ref = String(ref); if (c && c.ref === ref && all.includes(c.id)) return c.id;
  let seen = ((c && c.seen) || []).filter(x => all.includes(x)), L = all.filter(i => !seen.includes(i)); if (!L.length) { seen = seen.slice(-Math.floor(all.length / 2)); L = all.filter(i => !seen.includes(i)); }
  const kp = fwW().keep, P = L.flatMap(i => kp.includes(i) || i.startsWith('o:') ? [i, i, i] : [i]), id = P[Math.floor(Math.random() * P.length)] || all[0];
  M.w[k] = { ref, id, seen: [...seen, id] }; M.log = [id, ...(M.log || []).filter(x => x !== id)].slice(0, 8); fwPut(M); return id;
}
/* une phrase de désamorçage, d'origine ou à lui (« o<id> ») */
const msgTxt = (k, i) => typeof i === 'string' && i[0] === 'o' ? (fwOwn('calm').find(x => 'o' + x.id === i) || {}).t || '' : msgOpts(k)[+i] || '';
/* ne pas revoir tout de suite une phrase déjà lue sur l'Accueil, même après une fermeture */
const msgLast = k => ((fwMem().m || {})[k] || []).map(String), msgSeen = (k, i) => { const M = fwMem(); (M.m = M.m || {})[k] = [String(i), ...msgLast(k).filter(x => x !== String(i))].slice(0, 4); fwPut(M); };
/* « J'ai envie » : la phrase change à chaque envie, pas pendant qu'elle court */
const NV_OPT = k => [nvL(k)[2], ...(NV_PLUS[k] || [])];
function nvWord(e) { const k = nvL(e.k)[0], M = fwMem(), c = (M.n = M.n || {})[k] || {}, n = NV_OPT(k).length; if (c.at === e.at) return NV_OPT(k)[c.i] || nvL(k)[2]; let s = c.seen || []; if (s.length >= n) s = s.slice(-Math.floor(n / 2)); const L = NV_OPT(k).map((_, i) => i).filter(i => !s.includes(i)), i = L[Math.floor(Math.random() * L.length)] ?? 0; M.n[k] = { at: e.at, i, seen: [...s, i] }; fwPut(M); return NV_OPT(k)[i]; }

/* ---------- 4. la preuve : ses vraies positions, ou rien ---------- */
function fwProofs() {
  const now = Date.now(), O = [], X = trades.filter(isExec).sort((a, b) => execTsOf(b) - execTsOf(a)), C = X.filter(t => isClosed(t) && !processScore(t).pending), run = (L, f) => { let n = 0; for (const t of L) { if (!f(t)) break; n++; } return n; };
  const cl = run(C, t => processScore(t).n === 5); if (cl >= 3) O.push(`${cl} positions propres d’affilée`);
  const st = run(X, t => !stopWidened(t)); if (st >= 8) O.push(`Stop jamais éloigné sur tes ${st} dernières positions`);
  const p30 = nvStat(30).pass; if (p30 >= 3) O.push(`${p30} envies laissées passer en 30 jours`);
  const ac = acqList(); if (ac.length) O.push(ac.length > 1 ? `${ac.length} règles acquises` : `Règle acquise : ${ac[0][2].replace(/^./, c => c.toLowerCase())}`);
  const D = new Map(); X.forEach(t => { const ts = execTsOf(t); if (now - ts < 30 * 864e5) D.set(dayOf(ts), 1); }); const days = [...D.keys()].filter(k => k !== todayKey()), ok = days.filter(k => hmDay(k).st === 'ok').length; if (days.length >= 5 && ok / days.length >= .6) O.push(`${ok} jours tenus sur ${days.length} tradés en 30 jours`);
  const S = (a, b) => { const L = C.filter(t => { const d = (now - closedTs(t)) / 864e5; return d >= a && d < b; }); return L.length >= 5 ? Math.round(100 * L.filter(t => processScore(t).n === 5).length / L.length) : NaN; }, s1 = S(0, 30), s0 = S(30, 60); if (s1 - s0 >= 10) O.push(`${s1} % de positions propres ce mois-ci, ${s0} % le mois d’avant`);
  return O;
}
const fwProof = ref => { const L = fwProofs(); if (!L.length) return ''; let h = 0; for (const c of String(ref)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return L[h % L.length]; };

/* ---------- 5. où elle se montre ---------- */
/* dans une carte : une ligne, sans cadre */
const fwLine = (k, ref) => `<p class="fw-l">${hmNb(esc(fwTxt(fwPick(k, ref))))}</p>`;
/* une carte à elle (Accueil, « je n'y crois plus ») : la toucher propose de la garder ou de l'écarter */
const fwCard = (k, ref, J, proof) => { const id = fwPick(k, ref); return `<div class="fw" data-fw="${id}" data-fk="${k}" role="button" tabindex="0"><p>${hmNb(esc(fwTxt(id, J)))}</p>${proof ? `<small>${hmNb(esc(proof))}</small>` : ''}</div>`; };
/* juste après un geste : en bas, quelques secondes, sans rien bloquer ; un toucher la ferme */
function fwShow(k, sub, ref) {
  document.querySelectorAll('.fwo').forEach(x => x.remove()); const id = fwPick(k, ref || Date.now()), t = fwTxt(id), el = document.createElement('div'), ms = Math.min(11000, 4200 + (t.length + (sub || '').length) * 45);
  el.className = 'fwo'; el.setAttribute('role', 'status'); el.innerHTML = `<p>${hmNb(esc(t))}</p>${sub ? `<small>${hmNb(esc(sub))}</small>` : ''}<u style="animation-duration:${ms}ms"></u>`;
  const off = () => { el.classList.add('out'); setTimeout(() => el.remove(), 240); }; el.onclick = off; setTimeout(off, ms); document.body.appendChild(el); ordVib([18, 50, 18]);
}
/* renoncer : la phrase, puis ce qui vient d'être fait */
function fwPassed(what) { const n = nvStat(30).pass + patienceCount(); fwShow('pass', [what, n > 2 ? `${n} fois en 30 jours` : ''].filter(Boolean).join('. ')); }

/* position ouverte : selon où est le prix ; jamais si une règle est déjà cassée dessus */
const FWH = {};
function fwHoldK(t) {
  if (isClosed(t) || stopWidened(t) || addViolation(t)) return ''; const r = opNowR(t), c = FWH[t.id]; if (!Number.isFinite(r)) return '';
  const k = r < -.15 && r > -1.02 ? 'holdL' : r >= .5 ? 'holdW' : c && (c === 'holdL' ? r < .1 && r > -1.02 : c === 'holdW' && r > .2) ? c : ''; FWH[t.id] = k; return k;
}
const fwHoldHtml = t => { const k = fwHoldK(t); return `<div class="fw-h" data-fwh="${k}">${k ? fwLine(k, `${t.id}|${Math.floor((Date.now() - execTsOf(t)) / 72e5)}`) : ''}</div>`; };
/* le prix a changé de côté : la carte se redessine, mais jamais sous un doigt qui vient de toucher */
let fwTouch = 0; document.addEventListener('pointerdown', () => { fwTouch = Date.now(); }, true);
setInterval(() => { if (document.hidden || curPage !== 'home' || OR.hold || Date.now() - fwTouch < 4000) return; for (const el of document.querySelectorAll('#hLive [data-lv]')) { const t = trades.find(x => x.id === el.dataset.lv), h = el.querySelector('[data-fwh]'); if (t && h && h.dataset.fwh !== fwHoldK(t)) { renderHome(); return; } } }, 3000);

/* l'Accueil, avant la première position du jour : au plus une phrase, et seulement s'il s'est passé quelque chose */
function fwMoment(V) {
  if (!dataLoaded || V.vt === 'bad' || V.sk.length || V.pause > 0 || V.G || nvCur() || hmLiveN()) return null; const k0 = todayKey(); if (hmOn(k0).length) return null;
  const M = fwMem(), now = Date.now(), y = dayOf(now - 864e5);
  if (M.up && M.up.at === k0) return { k: 'up', ref: k0, proof: M.up.t };
  const C = trades.filter(t => isClosed(t) && now - closedTs(t) < 21 * 864e5).sort((a, b) => closedTs(b) - closedTs(a)); let n = 0; for (const t of C) { if (!isLossT(t) || hmBroke(t)) break; n++; }
  if (n >= 3) return { k: 'storm', ref: k0 + '|' + C[0].id, proof: `Tes ${n} dernières pertes : aucune règle cassée` };
  const last = trades.filter(isExec).sort((a, b) => execTsOf(b) - execTsOf(a))[0], ld = last ? dayOf(execTsOf(last)) : '';
  if (ld && now - execTsOf(last) < 4.5 * 864e5) { const D = hmDay(ld), S = dayStats(ld), L = (settings.dayLog || {})[ld], st = dayStopLine(); if (D.st === 'bad' || (L && !L.vol) || (st && -S.pnl >= .8 * st)) return { k: 'back', ref: k0, J: ld === y ? 'Hier' : new Date(ld + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long' }).replace(/^./, c => c.toUpperCase()), proof: fwProof(k0) }; }
  if (M.gapAt === k0) return { k: 'ret', ref: k0, proof: '' };
  if ((settings.dayPlans || {})[y] && !hmOn(y).length) return { k: 'empty', ref: k0, proof: '' };
  const W = Array.from({ length: 7 }, (_, i) => hmDay(dayOf(now - (i + 1) * 864e5))).filter(d => d.st !== 'rest'), wk = Math.floor((now / 864e5 + 3) / 7);
  if (W.length >= 3 && W.every(d => d.st === 'ok') && (!M.wk || M.wk.k !== wk || M.wk.d === k0)) { if (!M.wk || M.wk.k !== wk) { M.wk = { k: wk, d: k0 }; fwPut(M); } return { k: 'week', ref: k0, proof: `${W.length} jours tradés en une semaine, ${W.length} tenus` }; }
  return null;
}
const fwHome = V => { const m = fwMoment(V); return m ? fwCard(m.k, m.ref, m.J, m.proof) : ''; };
/* ouverture de l'appli : retour après 5 jours, palier gagné, règle acquise */
function fwOpen() {
  if (!dataLoaded || WIN.off) return; const M = fwMem(), now = Date.now(), k0 = todayKey(); if (M.last && now - M.last > 5 * 864e5) M.gapAt = k0; M.last = now;
  const X = expoLadder(), ac = acqList().map(r => r[0]); if (M.ac) { const nw = ac.filter(k => !M.ac.includes(k)); if (X && M.lvl !== undefined && X.lvl > M.lvl) M.up = { at: k0, t: `Nouveau palier : ${fpct(X.pct)} du compte` }; else if (nw.length) M.up = { at: k0, t: `Règle acquise : ${ruleOf(nw[0])[2].replace(/^./, c => c.toLowerCase())}` }; }
  M.ac = ac; if (X) M.lvl = X.lvl; fwPut(M);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - (fwMem().last || 0) > 36e5) fwOpen(); });
/* feu vert de la confrontation */
function fwGoK() { const C = trades.filter(isClosed).sort((a, b) => closedTs(b) - closedTs(a)).slice(0, 2); return C.length === 2 && C.every(t => isLossT(t) && !hmBroke(t)) ? 'goBack' : 'go'; }
/* limite atteinte : force si tout est tenu, sinon éviter le deuxième écart */
const fwEndLine = () => { const T = hmOn(todayKey()); return T.length ? fwLine(T.some(hmBroke) ? 'broke' : 'end', todayKey()) : ''; };

/* appui de 2 s hors règles : la phrase s'allume en haut, rien ne bouge sous le doigt, rien n'est retardé */
document.addEventListener('pointerdown', e => {
  const h = e.target.closest('[data-hold]'); if (!h || h.disabled || Number(h.dataset.ms) < 2000 || h.dataset.hold === 'zr') return; /* repartir à zéro : pas une impulsion à désamorcer */ const k = h.dataset.hold === 'edapply' ? 'widen' : 'send', M = fwMem(), c = (M.h = M.h || {})[k] || [], all = HOT[k].map((_, i) => i); let L = all.filter(i => !c.includes(i)); if (!L.length) { L = all.filter(i => i !== c.at(-1)); c.length = 0; }
  const i = L[Math.floor(Math.random() * L.length)]; M.h[k] = [...c, i]; fwPut(M);
  document.querySelectorAll('.fwt').forEach(x => x.remove()); const el = document.createElement('div'); el.className = 'fwt'; el.setAttribute('aria-hidden', 'true'); el.innerHTML = `<p>${hmNb(esc(HOT[k][i]))}</p>`; document.body.appendChild(el);
  const off = () => { ['pointerup', 'pointercancel'].forEach(n => removeEventListener(n, off, true)); setTimeout(() => el.remove(), 1500); }; ['pointerup', 'pointercancel'].forEach(n => addEventListener(n, off, true));
}, true);

/* ---------- 6. « Je n'y crois plus » : dans « J'ai envie », il le demande lui-même ---------- */
function nvDropHtml(ref) {
  const D = (settings.drops || []).filter(x => Date.now() - toTs(x) < 14 * 864e5).length, M = mtCalc(), P = fwProofs().slice(0, 3); if (M && M.n < MT_N) P.push(`${M.n} position${M.n > 1 ? 's' : ''} propre${M.n > 1 ? 's' : ''} sur ${MT_N} : trop tôt pour juger ta méthode`);
  const stop = !(settings.dayLog || {})[todayKey()];
  return `${fwCard('drop', ref)}${P.length ? `<div class="fw-p"><b>Ce qui est vrai aussi</b>${P.map(x => `<span>${hmIc('ok')}${hmNb(esc(x))}</span>`).join('')}</div>` : ''}${D >= 3 ? '<p class="fw-n">Troisième fois en deux semaines. Une vraie coupure de quelques jours, et en parler à quelqu’un de confiance, valent mieux que mes phrases.</p>' : ''}
    <button type="button" class="nx-go" data-nv="x">Ça va</button><div class="nv-b"><button type="button" data-fwa="more">Une autre</button>${stop ? '<button type="button" data-fwa="day">J’arrête pour aujourd’hui</button>' : ''}</div>`;
}

/* ---------- 7. ses phrases ---------- */
const fwSet = f => patchSettings(b => ({ words: f({ ban: [], keep: [], own: [], ...(b.words || {}) }) }));
function fwEvo() {
  const W = fwW(), log = (fwMem().log || []).filter(i => fwRaw(i) && !W.ban.includes(i)).slice(0, 5), n = Object.values(FW).reduce((a, L) => a + L.length, 0) + Object.keys(SIT_DEF).reduce((a, k) => a + msgOpts(k).length, 0) + NV_K.reduce((a, x) => a + NV_OPT(x[0]).length, 0) + HOT.send.length + HOT.widen.length;
  const row = (id, t, on) => `<div class="fw-r"><p>${hmNb(esc(t))}</p><button type="button" data-fwa="keep" data-id="${id}" class="${on ? 'on' : ''}" aria-pressed="${!!on}" aria-label="Elle me parle">${hmIc('star')}</button><button type="button" data-fwa="ban" data-id="${id}" aria-label="Plus celle-là">${hmIc('no')}</button></div>`;
  return { sub: `${W.own.length ? `${W.own.length} à toi, ` : ''}${n} dans l’appli`, html: `<p class="en">Les tiennes frappent plus fort que les miennes. Écris-en une au calme, elle reviendra quand il faut.</p><textarea id="fwNew" rows="2" maxlength="160" placeholder="Ex. : je préfère rater dix trades que perdre une soirée"></textarea>
    <div class="fw-w"><button type="button" data-fwa="add" data-w="force">Quand je doute</button><button type="button" data-fwa="add" data-w="calm">Quand j’ai envie de cliquer</button></div>
    ${W.own.length ? `<h5>À toi</h5>${W.own.map(x => `<div class="fw-r"><p>${hmNb(esc(x.t))}<small>${x.w === 'calm' ? 'Quand j’ai envie de cliquer' : 'Quand je doute'}</small></p><button type="button" data-fwa="del" data-id="${esc(x.id)}" aria-label="Effacer">${hmIc('no')}</button></div>`).join('')}` : ''}
    ${log.length ? `<h5>Lues récemment</h5>${log.map(i => row(i, fwTxt(i), W.keep.includes(i))).join('')}` : ''}${W.ban.length ? `<button type="button" class="linkbtn" data-fwa="unban">Remettre ${W.ban.length > 1 ? `les ${W.ban.length} phrases écartées` : 'la phrase écartée'}</button>` : ''}` };
}
document.addEventListener('click', async e => {
  const a = e.target.closest('[data-fwa]');
  if (a) {
    ordVib(8); const k = a.dataset.fwa, C = a.closest('[data-fw]'), id = a.dataset.id || (C && C.dataset.fw), nv = !!a.closest('.nvs'), again = () => { const M = fwMem(); if (C && M.w && M.w[C.dataset.fk]) { M.w[C.dataset.fk].ref = ''; fwPut(M); } if (nv) { nvKey = ''; nvDrop = Date.now(); nvDraw(); } else renderHome(); renderEvolution(); };
    try {
      if (k === 'more') { nvDrop = Date.now(); nvKey = ''; nvDraw(); return; }
      if (k === 'day') { nvClose(); go('home'); hmStopGo('ask'); setTimeout(() => $('hAct').scrollIntoView({ block: 'center', behavior: 'smooth' }), 250); return; }
      if (k === 'keep') { const on = !fwW().keep.includes(id); await fwSet(w => ({ ...w, keep: on ? [...w.keep, id] : w.keep.filter(x => x !== id) })); toast(on ? 'Gardée : elle reviendra plus souvent.' : 'Comme les autres.'); if (C) C.querySelector('.fw-a')?.remove(); renderEvolution(); }
      if (k === 'ban') { await fwSet(w => ({ ...w, ban: [...new Set([...w.ban, id])].slice(-200), keep: w.keep.filter(x => x !== id) })); toast('Écartée. Tu peux la remettre dans Évolution, Mental.'); again(); }
      if (k === 'unban') { await fwSet(w => ({ ...w, ban: [] })); renderEvolution(); }
      if (k === 'del') { if (!armOnce(a)) { toast('Touche encore pour l’effacer.'); return; } await fwSet(w => ({ ...w, own: w.own.filter(x => x.id !== id) })); renderEvolution(); }
      if (k === 'add') { const i = $('fwNew'), t = i.value.trim().replace(/\s+/g, ' '); if (t.length < 6) { toast('Écris-la d’abord, puis choisis le moment.', true); i.focus(); return; } await fwSet(w => ({ ...w, own: [...w.own, { id: Date.now().toString(36), t: t.slice(0, 160), w: a.dataset.w }].slice(-40) })); i.value = ''; i.blur(); toast('Elle est à toi. Elle reviendra au bon moment.'); renderEvolution(); }
    } catch (x) { toast('Erreur : ' + x.message, true); }
    return;
  }
  const f = e.target.closest('.fw[data-fw]'); if (!f) return; ordVib(8); const x = f.querySelector('.fw-a'); if (x) { x.remove(); return; }
  f.insertAdjacentHTML('beforeend', `<div class="fw-a"><button type="button" data-fwa="keep">${fwW().keep.includes(f.dataset.fw) ? 'Comme les autres' : 'Elle me parle'}</button><button type="button" data-fwa="ban">Plus celle-là</button></div>`);
});
