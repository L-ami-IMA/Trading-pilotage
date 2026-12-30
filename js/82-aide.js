/* ==========================================================================
   82. LE « ? » ET LE GUIDE (30/12, sa demande du 29/12 : « une partie dans l'app, une partie hors app avec des explications et des captures »)
   · Le « ? » explique SEULEMENT ce qu'il a sous les yeux : la carte ouverte, ou le verdict. Trois lignes au plus, avec les dessins de l'appli.
   · La fiche complète est une vraie page (beta/guide/), ouverte PAR-DESSUS l'appli : elle continue de tourner derrière (ses lignes armées, sa fiche en cours). Jamais un changement de page.
   · « Ta tête », « Si ça tourne mal » et « Le miroir » : le « ? » dit à quoi ça sert, jamais quelle réponse passe. Souffler la « bonne » réponse au moment de répondre viderait la question.
   · Où : Confrontation, le ticket d'ordre, « En cours ». L'entrée du guide entier est dans Réglages (`gdAll`). Seulement là où une règle décide sans qu'il la voie ; un écran qui montre ou qui se remplit n'en a pas (son accord du 30/12).
   Le mode d'emploi de ce fichier et des captures : notes/ecrans.md, « LE GUIDE ».
   ========================================================================== */
const GD_DOT = { ok: '#1f8a5b', no: '#c07a22', x: '#b03643' };
const gdRow = (d, t, s) => `<li>${GD_DOT[d] ? `<i class="gd-dot" style="background:${GD_DOT[d]}"><svg viewBox="0 0 24 24" aria-hidden="true">${FP_IC[d]}</svg></i>` : `<i class="gd-dr">${fxTrd(d, (typeof OR !== 'undefined' && OR.sheet && OT ? OT.side : sgn(cfV('tDirection'))) || 1)}</i>`}<span><b>${t}</b><small>${s}</small></span></li>`;
const gdTxt = (t, s) => `<li><span><b>${t}</b><small>${s}</small></span></li>`;
/* clé : [titre, lignes, endroit de la fiche complète] ; « tk… » = le ticket, fiche `ordre.html` ; « po… » = En cours, `en-cours.html` ; le reste = `confrontation.html` */
const GD = {
  lu: () => ['Le graphique', gdTxt('L’appli a relu tes traits', 'Ceux qui passent près de ton entrée, et ta tendance de l’étape Marché.') + gdTxt('« C’est bien ça »', 'Tu confirmes tout d’un coup.') + gdTxt('« Corriger »', 'Tu réponds toi-même, lieu par lieu.'), 'graphique'],
  fx: () => ['Le graphique', gdRow('lvl', 'Où es-tu ?', 'Touche chaque endroit qui compte. Plusieurs, c’est possible.') + gdRow('with', 'La grande tendance', 'Elle vient de l’étape Marché. Tu peux répondre autrement.') + gdRow('cas', 'Tu joues quoi ?', 'Ton plan. L’appli compare tout le reste à cette réponse.'), 'graphique'],
  head: () => ['Ta tête', gdTxt('Qui veut ce trade ?', 'Ton plan, ou ce qui vient de se passer. Toi seul peux le dire.') + gdTxt('Un refus ici te protège', 'Il ne juge pas ton analyse. Elle reste dans ton Journal.'), 'tete'],
  loss: () => ['Si ça tourne mal', gdTxt('Le montant exact', 'Ce que tu perds au stop. L’appli le compare à ton lot et à ton stop.') + gdTxt('Pourquoi il aurait mal fini', 'Une phrase. Tu la retrouveras dans ton bilan, face à ce qui s’est passé.'), 'perte'],
  life: () => ['Ton temps de vie', gdTxt('Facultatif', 'Quatre questions : ce trade va-t-il t’encombrer la tête ?') + gdTxt('Un signal de pollution', 'La Confrontation passe en version complète.'), 'temps'],
  mir: () => ['Le miroir', gdTxt('Ton trade, en une phrase', 'Le lot, le risque, ta raison, et ce qui vient de se passer.') + gdTxt('Tes chiffres dans le même cas', 'À partir de 3 trades. Les plus coûteux d’abord.'), 'miroir'],
  vd: () => ['Ce que dit le verdict', gdRow('ok', 'Vert', 'Tout va avec ton plan. Tu peux passer l’ordre.') + gdRow('no', 'Orange', 'Un fait contredit ton plan. Corrige-le, ou écris pourquoi tu passes : c’est une exception.') + gdRow('x', 'Rouge', 'Pas de position : tu n’es nulle part, ton plan se contredit, ou ta réponse dit non.'), 'verdict'],
  tk: () => ['Avant d’envoyer', gdTxt('Les cases', 'Touche Stop, Entrée, Objectif ou Lot : son réglage s’ouvre.') + gdTxt('« Maintiens 2 s »', 'Quelque chose sort de tes règles ou de ta fiche. La raison est écrite juste au-dessus.') + (sfOn(OT) ? gdTxt('Sans fiche', 'Trois questions d’abord. La position comptera « non préparée ».') : gdTxt('Pas de réponse de cTrader', 'L’appli vérifie si l’ordre est passé avant de te laisser recommencer.')), 'envoyer'],
  tkPx: () => ['L’entrée', gdTxt('Au marché', 'Tout de suite, au prix du moment.') + gdTxt('À un prix', 'L’ordre attend chez cTrader, même appli fermée.') + gdTxt('Sur une ligne', 'L’entrée suit ton trait. Tu choisis ensuite comment entrer.'), 'entree'],
  tkLn: () => ['Entrer sur une ligne', gdRow('lvl', 'Contact', 'Le prix touche ta ligne : tu entres à son prix.') + gdRow('cas', 'Cassure', 'Une bougie clôture de l’autre côté : tu entres au marché, pas au prix de la ligne.') + gdRow('sig', 'Retour', 'Une clôture de l’autre côté, puis le prix revient à la ligne. Pas de retour, pas de position.'), 'ligne'],
  tkSl: () => ['Le stop', gdTxt('Obligatoire', 'Sans stop, l’ordre ne part pas.') + gdTxt('Entrée et stop sur des lignes', 'Si elles s’écartent, le stop reste sur la sienne et le lot baisse.') + gdTxt('Respiration', 'Quelques points derrière la ligne, pour laisser passer les mèches.'), 'stop'],
  tkTp: () => ['La sortie', gdTxt('Objectif fixe', 'La position se ferme à ce prix.') + gdTxt('Suiveur', 'Le stop suit le meilleur prix. Il ne recule jamais.') + gdTxt('BE puis suiveur', 'Le stop va d’abord à ton entrée, puis il suit.'), 'sortie'],
  tkLot: () => ['Le lot', gdTxt('« max »', 'Le plus gros lot permis par ton risque, avec ce stop.') + gdTxt('Au-dessus du max', 'Possible, mais hors de tes règles : appui de 2 s.') + (x => x ? gdTxt('En ce moment', `Sans fiche, ${x.why} : moitié de ton droit.`) : '')(expoFree(OT)), 'lot'],
  tkRs: () => ['Il manque de la place', gdTxt('Mettre en réserve', 'Rien ne part. L’entrée s’armera seule quand il y aura la place.') + gdTxt('Quand même', 'Elle dépasse ta ligne d’arrêt du jour : appui de 2 s.'), 'reserve'],
  po: () => ['En cours', gdPoRows(), 'etats'],
  poTr: () => ['Le suiveur', gdTxt('Une fois en gain', 'Il démarre quand ton gain vaut la distance choisie. L’appli doit être ouverte à ce moment-là.') + gdTxt('Dès maintenant', 'Il suit tout de suite, à cette distance.') + gdTxt('Ensuite', 'cTrader fait suivre le stop, même appli fermée.'), 'boutons'],
  poEd: () => ['Changer le stop ou l’objectif', gdTxt('Rapprocher le stop', 'Permis. Ton trade reste propre.') + gdTxt('Éloigner le stop', 'Possible, mais compté comme un écart. Ta journée s’arrête là.') + gdTxt('L’objectif', 'La croix l’enlève. Le stop reste.'), 'boutons']
};
/* « En cours » : seulement ce qu'il a vraiment à l'écran ; rien = les trois attentes, pour savoir */
function gdPoRows() {
  const P = Object.keys(OR.pos).length, O = ordListOrds().length, L = lnList(), V = rsList(), rob = L.length ? L.every(s => s.robot) : ordRobotAlive(), none = !O && !L.length && !V.length;
  return (P ? gdTxt('Position ouverte', 'Son stop et son objectif sont chez cTrader : ils tiennent appli fermée.') : '')
    + (P && none ? gdTxt('Break even', 'Le stop va à ton prix d’entrée. Seulement si tu es en gain.') + gdTxt('Clôturer', 'Maintiens. La moitié, ou tout.') : '')
    + (O || !P && none ? gdTxt('Attend un prix', 'L’ordre est posé chez cTrader. Il part seul, même appli fermée.') : '')
    + (L.length || !P && none ? gdTxt('Attend ta ligne', rob ? 'Le robot surveille, même appli fermée.' : L.some(s => s.robot) ? 'Nuage : le robot surveille. Téléphone : seulement appli ouverte.' : 'Surveillée seulement tant que l’appli est ouverte.') : '')
    + (V.length || !P && none ? gdTxt('En réserve', 'Elle ne peut pas partir. Elle s’arme seule quand il y a la place.') : '');
}
/* ce qu'il a sous les yeux dans le ticket : la case ouverte, sinon le bas du ticket */
function gdTicket() {
  if (OR.tab === 'pos') return OR.trp ? 'poTr' : OR.edit ? 'poEd' : 'po';
  const T = OT; if (!T || T.state === 'done') return 'tk'; const f = ordFoc(T);
  if (f === 'price') return T.ln || T.pick === 'line' ? 'tkLn' : 'tkPx';
  return { sl: 'tkSl', tp: 'tkTp', lot: 'tkLot' }[f] || (document.querySelector('#orSendBox .rs-tk') ? 'tkRs' : 'tk');
}
/* ce qu'il a sous les yeux dans la Confrontation */
function gdHere() {
  const see = s => { const x = document.querySelector(s); return !!x && !!x.offsetParent; };
  if (CF.open === 'fx') return see('#cfCards [data-cf-ok]') ? 'lu' : 'fx';
  if (CF.open && GD[CF.open]) return CF.open; return see('#cfMir') ? 'mir' : 'vd';
}
function gdOpen(k) {
  if (document.querySelector('.nxs') || !GD[k]) return; const [t, L, at] = GD[k](), el = document.createElement('div'); el.className = 'nxs gds'; el.setAttribute('data-noswipe', '');
  el.innerHTML = `<div class="nx-scrim" data-nx-x></div><div class="nx-p" role="dialog" aria-modal="true" aria-label="Aide : ${t}"><div class="nx-h"><b>${t}</b><button type="button" class="or-x" data-nx-x aria-label="Fermer">${cvIc('x')}</button></div><ul class="gd-l">${L.replace(/ ([:;?!»])/g, '\u00a0$1').replace(/« /g, '«\u00a0')}</ul><button type="button" class="nx-go gd-more" data-gd-full="${at}" data-gd-p="${/^tk/.test(k) ? 'ordre' : /^po/.test(k) ? 'en-cours' : 'confrontation'}">La fiche complète${hmIc('go')}</button></div>`;
  document.body.appendChild(el); requestAnimationFrame(() => el.classList.add('on')); navPush({ ...(history.state || { page: curPage }), nx: 1 }); /* « retour » du téléphone : fermé par nxClose, comme les autres feuilles */
}
/* la fiche prend toute la feuille : un seul « retour » ramène à l'appli. Page demandée AVANT de l'afficher : hors ligne et jamais ouverte, il le lit ici au lieu d'un écran d'erreur */
const gdGet = async url => { try { return (await fetch(url, { cache: 'no-cache' })).ok; } catch { return false; } };
const gdPage = (url, back, nm) => `<div class="gd-f" role="dialog" aria-modal="true" aria-label="Guide"><button type="button" class="gd-b" data-nx-x>${hmIc('go')}${back}</button><iframe title="Guide" name="${nm}" src="${url}"></iframe></div>`;
const GD_OFF = 'Guide pas encore sur ce téléphone. Ouvre-le une fois avec du réseau.';
async function gdFull(at, b) {
  const el = document.querySelector('.gds'); if (!el || b.disabled) return; b.disabled = true; const pg = b.dataset.gdP, url = `guide/${pg}.html`;
  const ok = await gdGet(url); if (!el.isConnected) return; if (!ok) { b.disabled = false; toast(GD_OFF, true); return; }
  el.classList.add('full'); el.innerHTML = gdPage(`${url}#${at}`, { ordre: 'Revenir à mon ticket', 'en-cours': 'Revenir à « En cours »' }[pg] || 'Revenir à ma fiche', 'fiche');
}
/* tout le guide, depuis Réglages : la liste et la recherche ; « ‹ Le guide » y revient depuis une fiche (guide.js lit le nom du cadre) */
async function gdAll(b) {
  if (b.disabled || document.querySelector('.nxs')) return; b.disabled = true; const ok = await gdGet('guide/index.html'); b.disabled = false; if (!ok) { toast(GD_OFF, true); return; } if (curPage !== 'backup') return;
  const el = document.createElement('div'); el.className = 'nxs gds full on'; el.setAttribute('data-noswipe', ''); el.innerHTML = gdPage('guide/index.html', 'Revenir aux réglages', 'liste'); document.body.appendChild(el); navPush({ ...(history.state || { page: curPage }), nx: 1 });
}
$('setGuide').innerHTML = `<span class="hl-i">${hmIc('book')}</span><span class="hl-t"><b>Guide</b><small>Tes écrans et tes règles, expliqués. Avec recherche</small></span>${hmIc('go')}`;
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-gd]'); if (b) { ordVib(8); if (b.closest('.or-sheet') && OR.hold) return; gdOpen(b.dataset.gd === 'ici' ? gdHere() : b.dataset.gd === 'tk' ? gdTicket() : b.dataset.gd); return; }
  const f = e.target.closest && e.target.closest('[data-gd-full]'); if (f) { ordVib(8); gdFull(f.dataset.gdFull, f); return; }
  const g = e.target.closest && e.target.closest('#setGuide'); if (g) { ordVib(8); gdAll(g); }
});
